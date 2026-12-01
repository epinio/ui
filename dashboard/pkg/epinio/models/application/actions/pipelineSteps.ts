import { AppForm } from "../ui-types";

export type StepState = 'pending' | 'running' | 'success' | 'fail';
export interface PipelineStep {
  action: string;
  state: StepState;
  stateMessage?: string;
}

export function buildSteps(
  mode: 'create' | 'edit',
  form: AppForm,
  isSourceDirty: boolean,
  isBindingsDirty: boolean,
  deployOnly = false,
): PipelineStep[] {
  const { source, bindings } = form;
  const isEdit = mode === 'edit';

  const isArchiveOrFolder = ['archive', 'folder'].includes(source.type);
  const isGit = ['gitUrl', 'github', 'gitlab'].includes(source.type);
  const needsBuild = isArchiveOrFolder || isGit;

  const steps: PipelineStep[] = [];

  // 1. Create or update
  if (!isEdit) {
    steps.push(makeStep('create'));
  } else {
    steps.push(makeStep('update'));
  }

  // 2. Bind/unbind configurations
  if (!isEdit && bindings.configurations.length) {
    steps.push(makeStep('bindConfigurations'));
  } else if (isEdit && isBindingsDirty) {
    steps.push(makeStep('updateConfigurations'));
  }

  // 3. Bind/unbind services
  if (!isEdit && bindings.services.length) {
    steps.push(makeStep('bindServices'));
  } else if (isEdit && isBindingsDirty) {
    steps.push(makeStep('updateServices'));
  }

  // Source steps only when source is dirty or creating app
  if (!isEdit || isSourceDirty) {
    // 4. Upload archive/folder if needed
    if (isArchiveOrFolder) steps.push(makeStep('upload'));
    // 5. Build if needed
    if (needsBuild && !form.buildOptions.deploy) steps.push(makeStep('build'));
    // 6. Deploy (always last)
    else steps.push(makeStep('deploy'));
  } else if (deployOnly) {
    // Deploy the last build as is; the source cannot change here.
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
