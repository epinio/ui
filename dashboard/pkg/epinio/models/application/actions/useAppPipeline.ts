import { ref, computed, watch } from "vue";
import { BuildCache } from "./restage";
import { useCreateApplication, useUpdateApplication, useStoreApplicationArchive, useBuildApplication, useDeployApplication } from "../../../queries/useApplicationMutations";
import { useBindConfiguration, useUnbindConfiguration } from "../../../queries/useConfigurationMutations";
import { useBindServiceInstance, useUnbindServiceInstance } from "../../../queries/useServiceMutations";
import { extractErrorMessage } from "../../../utils/errors";
import { AppForm, App } from "../ui-types";
import { appFormToCreateRequest, appFormToUpdateRequest, appFormToAppStageRequest, appFormToAppDeployRequest, toApp } from "../mappers";
import { epinioQueryClient } from "../../../api/queryClient";
import { useCluster } from "../../../queries/useCluster";
import { FormState } from "../form/useAppForm";
import { useApplicationState } from "../../../queries/useApplicationQueries";
import { showStagingLog } from "./logs";
import { ResourceQueryOptions } from "../../../models/resource/ui-types";
import { createEpinioClient } from "../../../api/client";
import { applicationsApi } from "../../../api/applications";

// How many fresh app state responses may arrive without the operation
// before it counts as never started (about 30 s at the 2 s poll). Counted
// in responses, not time, so a paused poll cannot fake a lost operation.
const OPERATION_APPEAR_POLLS = 15;

export type StepState = 'pending' | 'running' | 'success' | 'fail';
export interface PipelineStep {
  action: string;
  state: StepState;
  stateMessage?: string;
}

export function useAppPipeline(store: any) {
  const steps = ref<PipelineStep[]>([]);
  const running = ref(false);
  const failed = ref(false);
  const isDone = ref(false);
  const buildCache = ref<BuildCache>({});
  const app = ref<App | null>(null);
  const appName = computed(() => app.value?.meta.name || '');
  const appNamespace = computed(() => app.value?.meta.namespace || '');
  const hasAppBeenCreated = ref(false);
  const showedStagingLog = ref(false);

  const t = store.getters['i18n/t'];

  function updateBuildCacheBlobUid(blobUid: string) {
    buildCache.value.blobUid = blobUid;
  }

  const { data: cluster } = useCluster(store);
  const isExtension = computed(() => !!store.getters['isSingleProduct'] === false);

  const { mutateAsync: createApp } = useCreateApplication(store);
  const { mutateAsync: updateApp } = useUpdateApplication(store);
  const { mutateAsync: storeArchive } = useStoreApplicationArchive(store, updateBuildCacheBlobUid);
  const { mutateAsync: buildApp } = useBuildApplication(store);
  const { mutateAsync: deployApp } = useDeployApplication(store);
  const { mutateAsync: bindConfig } = useBindConfiguration(store);
  const { mutateAsync: unbindConfig } = useUnbindConfiguration(store);
  const { mutateAsync: bindService } = useBindServiceInstance(store);
  const { mutateAsync: unbindService } = useUnbindServiceInstance(store);

  const stateQueryOptions = ref<ResourceQueryOptions>({ enabled: false, polling: true, isTablePagination: false });
  const { data: appState, dataUpdatedAt } = useApplicationState(
    store,
    appNamespace,
    appName,
    stateQueryOptions,
  );

  // Watch for a stageId to appear on the appState, and if it does, show the staging log
  watch(appState, (newState) => {
    if (newState?.stageId && app.value && !showedStagingLog.value) {
      showStagingLog(store, {...app.value, stageId: newState.stageId});
      showedStagingLog.value = true;
    }
  });

  // Wait for an operation to finish, reporting each phase it passes
  // through. The server owns the build and deploy deadlines and fails
  // the operation when one runs out, so there is no overall timer here.
  // The server keeps operations in memory: one that disappears, or never
  // shows up, was lost to a server restart.
  const waitForState = async (
    operationId: string,
    onPhase?: (phase: string) => void,
  ) => {
    let seen = false;
    let lastUpdate = dataUpdatedAt.value;
    let missedPolls = 0;
    stateQueryOptions.value.enabled = true;

    try {
      while (true) {
        const op = appState.value?.operation;
        const fresh = dataUpdatedAt.value !== lastUpdate;

        lastUpdate = dataUpdatedAt.value;

        if (op?.id === operationId) {
          seen = true;
          onPhase?.(op.phase);
          if (op.phase === 'succeeded') {
            return;
          }
          if (op.phase === 'failed') {
            throw new Error(op.error || 'Operation failed');
          }
        } else if (!fresh) {
          // No new response since the last look: nothing to judge yet.
        } else if (seen) {
          throw new Error(
            'The operation was lost, the server may have restarted',
          );
        } else if (++missedPolls >= OPERATION_APPEAR_POLLS) {
          throw new Error(
            'The operation never started, the server may have restarted',
          );
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } finally {
      stateQueryOptions.value.enabled = false;
    }
  };

  async function run(params: {
    mode: 'create' | 'edit';
    form: AppForm;
    state: FormState;
    initialForm: AppForm;
    initialApp: App | null; // populated for edit
    deployOnly: boolean;
  }) {
    const { mode, form, initialForm, initialApp, state, deployOnly } = params;
    const { details, source, bindings } = form;
    const isEdit = mode === 'edit';
    const isNew = !isEdit && !deployOnly;
    const rebuild = isNew
      || state.source.dirty.value
      || state.buildOptions.rebuild.value;

    app.value = initialApp;
    steps.value = buildSteps(mode, form, state, deployOnly);
    running.value = true;
    failed.value = false;
    isDone.value = false;
    buildCache.value = {};
    hasAppBeenCreated.value = isEdit;
    showedStagingLog.value = false;

    if (!cluster?.value) {
      throw new Error('Cluster not found');
    }

    const epinioClient = createEpinioClient(cluster.value, isExtension.value);

    const stepRunner = makeStepRunner(steps.value);

    try {
      // 1. Create or update app record
      if (isNew) {
        await stepRunner('create', async () => {
          await createApp({
            namespace: details.namespace,
            body:      appFormToCreateRequest(form),
          });
          hasAppBeenCreated.value = true;
        });
      } else if (state.details.dirty.value || state.bindings.dirty.value || state.buildOptions.dirty.value) {
        await stepRunner('update', async () => {
          const updateOperation = await updateApp({
            namespace: details.namespace,
            app:       details.name,
            body:      appFormToUpdateRequest(form, false, app.value?.status === 'running' && !!app.value.imageUrl),
          });

          if ('id' in updateOperation) {
            await waitForState(updateOperation.id);
          }
        });
      }

      // update the app value after update/create
      app.value = toApp(await applicationsApi(epinioClient).getApp(details.namespace, details.name))

      // 2. Bind configurations (create only)
      if (isNew && bindings.configurations.length) {
        await stepRunner('bindConfigurations', () =>
          bindConfig({ namespace: details.namespace, appName: details.name, request: { names: bindings.configurations } })
        );
      } else if (state.bindings.dirty.value) {
        await stepRunner('updateConfigurations', async () => {
          const currentConfigs = [...form.bindings.configurations, ...form.bindings.serviceConfigurations];
          const initialConfigs = [...initialForm.bindings.configurations, ...initialForm.bindings.serviceConfigurations];

          const bindConfigs = currentConfigs.filter(name => !initialConfigs.includes(name));
          const unbindConfigs = initialConfigs.filter(name => !currentConfigs.includes(name));

          if (bindConfigs.length) {
            await bindConfig({ namespace: details.namespace, appName: details.name, request: { names: bindConfigs } })
          }

          if (unbindConfigs.length) {
            await Promise.all(unbindConfigs.map(name =>
              unbindConfig({ namespace: details.namespace, appName: details.name, configName: name })
            ));
          }
        });
      }

      // 3. Bind services (create only)
      if (isNew && bindings.services.length) {
        await stepRunner('bindServices', () =>
          Promise.all(bindings.services.map(name =>
            bindService({ namespace: details.namespace, serviceName: name, request: { appName: details.name } })
          ))
        );
      } else if (state.bindings.dirty.value) {
        await stepRunner('updateServices', async () => {
          const currentServices = form.bindings.services;
          const initialServices = initialForm.bindings.services;

          const bindServices = currentServices.filter(name => !initialServices.includes(name));
          const unbindServices = initialServices.filter(name => !currentServices.includes(name));

          if (bindServices.length) {
            await Promise.all(bindServices.map(name =>
              bindService({ namespace: details.namespace, serviceName: name, request: { appName: details.name } })
            ));
          }

          if (unbindServices.length) {
            await Promise.all(unbindServices.map(name =>
              unbindService({ namespace: details.namespace, serviceName: name, request: { appName: details.name } })
            ));
          }
        });
      }

      // 4. Upload. Only new sources are uploaded: a build settings change
      // rebuilds from the stored blob or the git origin.
      if (isNew || state.source.dirty.value) {
        if (source.type === 'archive' || source.type === 'folder') {
          const tarball = source.type === 'archive' ? source.archive!.tarball : source.folder!.tarball;
          if (!tarball) {
            throw new Error(`Tarball not found for source type: ${source.type}`);
          }
          await stepRunner('upload', () =>
            storeArchive({ namespace: details.namespace, app: details.name, tarball })
          );
        }
      }

      if (rebuild) {
        // 5. Build
        const needsBuild = ['archive', 'folder', 'gitUrl', 'github', 'gitlab'].includes(source.type) && !form.buildOptions.deploy;
        if (needsBuild) {
          const request = appFormToAppStageRequest(form, {blobUid: buildCache.value.blobUid, createdAt: app.value?.meta?.createdAt});
          await stepRunner('build', async () => {
            if (!app.value) {
              throw new Error('App is not available');
            }
            
            const response = await buildApp({
              namespace: details.namespace,
              app: app.value,
              request,
            });

            await waitForState(response.id);
          });
          
        }
        
      }

      // 6. Deploy. The server stages then deploys in one operation; its
      // phase moves the pipeline from the Build step to the Deploy step.
      if ((rebuild || deployOnly) && form.buildOptions.deploy) {
        // Reusing the last stage and image skips the build, so only a
        // deploy that needs no rebuild may pass them.
        const lastImage = app.value?.builtImageUrl || app.value?.imageUrl;
        const request = appFormToAppDeployRequest(
          form,
          {
            blobUid: buildCache.value.blobUid,
            createdAt: app.value?.meta?.createdAt,
            stageId: rebuild ? undefined : app.value?.stageId,
            imageUrl: rebuild ? undefined : lastImage || undefined,
          }
        );
        const buildStep = steps.value.find(s => s.action === 'build');
        const deployStep = steps.value.find(s => s.action === 'deploy')!;
        // Called again after success: polling can miss a short deploying
        // phase, and Build must still end green.
        const toDeploying = () => {
          if (buildStep) buildStep.state = 'success';
          deployStep.state = 'running';
        };

        (buildStep ?? deployStep).state = 'running';
        try {
          if (!app.value) {
            throw new Error('App is not available');
          }

          const response = await deployApp({
            namespace: details.namespace,
            app: app.value,
            request,
          });

          await waitForState(response.id, (phase) => {
            if (phase === 'deploying') toDeploying();
          });
          toDeploying();
          deployStep.state = 'success';
        } catch (err) {
          const current = deployStep.state === 'running'
            ? deployStep
            : buildStep ?? deployStep;

          current.state = 'fail';
          current.stateMessage = extractErrorMessage(err);
          throw err;
        }
      }

      store.dispatch('growl/success', {
        title: params.mode === 'edit'
          ? t('epinio.growl.application.update.success.title')
          : form.buildOptions.deploy 
          ? t('epinio.growl.application.deploy.success.title')
          : t('epinio.growl.application.build.success.title'),
        message: params.mode === 'edit'
          ? t('epinio.growl.application.update.success.message', { name: form.details.name })
          : form.buildOptions.deploy 
          ? t('epinio.growl.application.deploy.success.message', { name: form.details.name })
          : t('epinio.growl.application.build.success.message', { name: form.details.name }),
      });
      epinioQueryClient.invalidateQueries({ queryKey: ['applications', cluster.value.id] });
      isDone.value = true;
    } catch (err) {
      const errDetails = err instanceof Error ? err.message : String(err);
      failed.value = true;
      store.dispatch('growl/error', {
        title: params.mode === 'edit'
          ? t('epinio.growl.application.update.error.title')
          : form.buildOptions.deploy
          ? t('epinio.growl.application.deploy.error.title')
          : t('epinio.growl.application.build.error.title'),
        message: params.mode === 'edit'
          ? t('epinio.growl.application.update.error.message', { name: form.details.name, error: errDetails })
          : form.buildOptions.deploy
          ? t('epinio.growl.application.deploy.error.message', { name: form.details.name, error: errDetails })
          : t('epinio.growl.application.build.error.message', { name: form.details.name, error: errDetails }),
      });
      throw err;
    } finally {
      running.value = false;
    }
  }

  return { steps, running, failed, isDone, buildCache, hasAppBeenCreated, run };
}

// Finds the step and updates its state, then runs the executor
function makeStepRunner(steps: PipelineStep[]) {
  return async (action: string, executor: () => Promise<any>) => {
    const step = steps.find(s => s.action === action);
    if (!step) return;

    step.state = 'running';
    try {
      const result = await executor();
      step.state = 'success';
      return result;
    } catch (err: any) {
      step.state        = 'fail';
      step.stateMessage = extractErrorMessage(err);
      throw err;
    }
  };
}

function buildSteps(mode: 'create' | 'edit', form: AppForm, state: FormState, deployOnly: boolean): PipelineStep[] {
  const { source, bindings } = form;
  const isEdit = mode === 'edit';
  const isNew = !isEdit && !deployOnly

  const isArchiveOrFolder = ['archive', 'folder'].includes(source.type);
  const isGit = ['gitUrl', 'github', 'gitlab'].includes(source.type);
  const needsBuild = isArchiveOrFolder || isGit;

  const steps: PipelineStep[] = [];

  // 1. Create or update
  if (isNew) {
    steps.push(makeStep('create'));
  } else if (state.details.dirty.value || state.bindings.dirty.value || state.buildOptions.dirty.value) {
    steps.push(makeStep('update'));
  }

  // 2. Bind/unbind configurations
  if (isNew && bindings.configurations.length) {
    steps.push(makeStep('bindConfigurations'));
  } else if (state.bindings.dirty.value) {
    steps.push(makeStep('updateConfigurations'));
  }

  // 3. Bind/unbind services
  if (isNew && bindings.services.length) {
    steps.push(makeStep('bindServices'));
  } else if (state.bindings.dirty.value) {
    steps.push(makeStep('updateServices'));
  }

  // A build settings change rebuilds without a new source to upload.
  const rebuild = isNew
    || state.source.dirty.value
    || state.buildOptions.rebuild.value;

  // 4. Upload archive/folder if needed
  if ((isNew || state.source.dirty.value) && isArchiveOrFolder) {
    steps.push(makeStep('upload'));
  }
  // 5. Build if needed. On the deploy path the server builds inside
  // the deploy operation; the step tracks its staging phase.
  if (rebuild && needsBuild) steps.push(makeStep('build'));

  // 6. Deploy (always last)
  if ((rebuild || deployOnly) && form.buildOptions.deploy) {
    steps.push(makeStep('deploy'));
  }

  return steps;
}

function makeStep(action: string): PipelineStep {
  return {
    action,
    state:        'pending',
    stateMessage: undefined,
  };
}

