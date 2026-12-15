<script setup lang="ts">
import { ref, computed, Ref } from 'vue';
import day from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useRouter } from 'vue-router';
import { formatSi } from '../../utils/units';
import Tabs from '../components/shared/Tabs.vue';
import {
  makeStateTag,
  makeActionMenu,
  makeCommitShaCell,
  makeCommitAuthorCell,
} from '../../utils/table-formatters';
import AppModal from '../components/applications/AppModal.vue';
import ExportAppModal from '../components/applications/ExportAppModal.vue';
import AppDeleteModal from '../components/applications/AppDeleteModal.vue';
import InstanceErrorModal from '../components/applications/InstanceErrorModal.vue';
import { useApplication } from '../../queries/useApplicationQueries';
import { toAppForm } from '../../models/application/mappers';
import { ResourceQueryOptions, ResourceTableRow } from '../../models/resource/ui-types';
import { GitProxyGitRepo, GitProxyGitBranch, GitProxyGitCommit } from '../../models/gitproxy/ui-types';
import { useUser } from '../../queries/useUserQueries';
import { App, AppForm, AppPodInfo } from '../../models/application/ui-types';
import { showAppShell } from '../../models/application/actions/shell';
import { showAppLog, showStagingLog } from '../../models/application/actions/logs';
import { restageApp, restartApp } from '../../models/application/actions/restage';
import { useGitConfig } from '../../queries/useGitConfigQueries';
import { useGitBaseUrl, useGitProxyUserType, useGitProxyRepos, useGitProxyBranches, useGitProxyCommits } from '../../queries/useGitProxyQueries';
import { useRoute } from 'vue-router';
import AppDetailErrors from '../components/applications/AppDetailErrors.vue';
import InstancesCard from '../components/applications/InstancesCard.vue';
import TimingsCard from '../components/applications/TimingsCard.vue';
import SourceCard from '../components/applications/SourceCard.vue';
import ServicesTable from '../components/applications/ServicesTable.vue';
import ConfigsTable from '../components/applications/ConfigsTable.vue';
import { formatDuration } from '../../utils/units';
import { t } from '../i18n';

day.extend(relativeTime);

const router = useRouter();
const route = useRoute();

// Application modals
const appModal = ref<InstanceType<typeof AppModal> | null>(null);
const exportAppModal = ref<InstanceType<typeof ExportAppModal> | null>(null);
const appDeleteModal = ref<InstanceType<typeof AppDeleteModal> | null>(null);

// Instance modal
const instanceErrorModal = ref<InstanceType<typeof InstanceErrorModal> | null>(null)

// Fetch user for permissions
const { data: user } = useUser();

// Fetch application details
const appRequestOptions = ref<ResourceQueryOptions>({
  enabled: true,
  polling: true,
  isTablePagination: false,
});
const { data: application, isLoading: isApplicationLoading, isError: isApplicationError, error: applicationError, refetch: refetchApplication } = useApplication(route.params.namespace as string, route.params.application as string, appRequestOptions);

const isDeployedApp = computed(() => {
  return !!application.value?.deployment;
});

const isLastBuildRunning = computed(() => {
  // if there is no last build return true, since apps created before will not have
  if (!application.value?.lastBuild) return true;
  return application.value?.stageId === application.value?.lastBuild?.stageId
})

// Convert app to form data for easy access
const appFormData = computed<AppForm | null>(() => {
  if (!application.value) {
    return null;
  }
  return toAppForm(application.value);
});

// Tab configuration
const activeDeploymentTab = ref<string | number>('overview');
const deploymentTabs = computed(() => [
  {
    id: 'overview',
    label: t('epinio.applications.detail.tables.overview'),
    completed: false,
    valid: true,
    disabled: false,
    visible: true
  },
  {
    id: 'gitCommits',
    label: t('epinio.applications.detail.tables.gitCommits'),
    completed: false,
    valid: true,
    disabled: false,
    visible: !!application.value?.origin.git?.revision,
  }
])
const activeResourceTab = ref<string | number>('instances');
const resourceTabs = ref([
  {
    id: 'instances',
    label: t('epinio.applications.detail.tables.instances'),
    completed: false,
    valid: true,
    disabled: false,
    visible: true,
  },
  {
    id: 'services',
    label: t('epinio.applications.detail.tables.services'),
    completed: false,
    valid: true,
    disabled: false,
    visible: true,
  },
  {
    id: 'configs',
    label: t('epinio.applications.detail.tables.configs'),
    completed: false,
    valid: true,
    disabled: false,
    visible: true,
  }
]);

// Permissions for various app actions
const canEditApp = computed(() => {
  return user.value?.permissions?.app_update || user.value?.permissions?.app_write || user.value?.permissions?.app;
});
const canDeleteApp = computed(() => {
  return user.value?.permissions?.app_delete || user.value?.permissions?.app_write || user.value?.permissions?.app;
});
const canExportApp = computed(() => {
  return user.value?.permissions?.app_export || user.value?.permissions?.app_write || user.value?.permissions?.app;
});
const canExecApp = computed(() => {
  return user.value?.permissions?.app_exec  || user.value?.permissions?.app;
});
const canLogsApp = computed(() => {
  return user.value?.permissions?.app_logs || user.value?.permissions?.app;
});
const canStageApp = computed(() => {
  return user.value?.permissions?.app_stage || user.value?.permissions?.app_write || user.value?.permissions?.app;
});
const canRestartApp = computed(() => {
  return user.value?.permissions?.app_restart || user.value?.permissions?.app_write || user.value?.permissions?.app;
});
const canDeployApp = computed(() => {
  return user.value?.permissions?.app_deploy || user.value?.permissions?.app_write || user.value?.permissions?.app;
});

// Application actions for display in the top right action menu
const openEditAppModal = (app: App, appDeploy?: boolean) => {
  appModal.value?.openEdit(app, null, appDeploy);
};
const openDeleteAppModal = (app: App) => {
  appDeleteModal.value?.openDelete(app);
};
const appAvailableActions = computed(() => {
  if (!application.value) return [];
  return [{
    label: 'App Shell',
    action: () => showAppShell(application.value),
    enabled: canExecApp.value && application.value.status === 'running',
    visible: canExecApp.value && application.value.status === 'running',
  }, {
    label: 'App Logs',
    action: () => showAppLog(application.value),
    enabled: canLogsApp.value && (application.value.status === 'running' || application.value.status === 'error'),
    visible: canLogsApp.value && (application.value.status === 'running' || application.value.status === 'error'),
  }, {
    label: 'Last Build Logs',
    action: () => showStagingLog(application.value),
    enabled: canLogsApp.value && !!application.value.stageId,
    visible: canLogsApp.value && !!application.value.stageId,
  }, {
    label: 'Export',
    action: () => exportAppModal.value?.openExport(application.value),
    enabled: canExportApp.value && application.value.status === 'running',
    visible: canExportApp.value && application.value.status === 'running',
  }, {
    label: 'Restage',
    action: () => restageApp(application.value),
    enabled: canStageApp.value && application.value.canRetryBuild,
    visible: canStageApp.value && application.value.canRetryBuild,
  }, {
    label: 'Restart',
    action: () => restartApp(application.value),
    enabled: canRestartApp.value && application.value.status === 'running',
    visible: canRestartApp.value && application.value.status === 'running',
  }, {
    label: isDeployedApp.value ? 'Edit' : 'Deploy',
    action: () => openEditAppModal(application.value, !isDeployedApp.value),
    enabled: isDeployedApp.value ? canEditApp.value : canDeployApp.value,
    visible: isDeployedApp.value ? canEditApp.value : canDeployApp.value,
  }, {
    label: 'Delete',
    action: () => openDeleteAppModal(application.value),
    enabled: canDeleteApp.value,
    visible: canDeleteApp.value,
    danger: true,
  }];
});

// Columns for the instances table
const instanceColumns = [
  {
    field: 'stateDisplay',
    label: 'State',
    width: '100px',
    formatter: (_v: any, row: any) => makeStateTag(row)
  },
  {
    field: 'name',
    label: 'Name',
    formatter: (_v: any, row: AppPodInfo) => {
      const nameText = document.createElement('p');
      nameText.textContent = row.name;
      nameText.style.whiteSpace = 'normal';
      nameText.style.wordBreak = 'break-word';
      return nameText;
    }
  },
  {
    field: 'millicpus',
    label: 'Mill CPUs',
    formatter: (value: unknown, row: AppPodInfo) => {
      if (row.metricsOk && row.millicpus === 0) {
        return "< 1m"
      }
      const formattedVal = formatMetricValue(value, row);
      return typeof formattedVal === 'number' ? `${formattedVal}m` : formattedVal;
    }
  },
  {
    field: 'memoryBytes',
    label: 'RAM',
    formatter: (value: number, row: AppPodInfo) => {
      if (row.metricsOk === false) {
        return t('epinio.intro.metrics.notAvailableShort');
      }
      return formatSi(value, { suffix: 'iB', firstSuffix: 'B', increment: 1024 });
    }
  },
  {
    field: 'restarts',
    label: 'Restarts'
  },
  {
    field: 'startupMs',
    label: 'Startup',
    formatter: (value: unknown) => typeof value === 'number' ? formatDuration(value) : value
  },
  {
    field: 'createdAt',
    label: 'Age',
    formatter: 'age'
  }
];

const openInstanceErrorModal = (podInfo: AppPodInfo) => {
  instanceErrorModal.value?.openModal(podInfo);
};

const instanceRows = computed(() => {
  if (!application.value?.deployment?.replicas) {
    return [];
  }

  const instances = (Object.values(application.value.deployment.replicas)).map((i) => ({
    ...i,
    status: i.failureReason ? 'error' :  i.ready ? 'ready' : 'not-ready',
    stateDisplay: i.failureReason ? 'Error' : i.ready ? 'Ready' : 'Not Ready',
    availableActions: [
      {
        label: 'View Error',
        action: () => {
          openInstanceErrorModal(i);
        },
        enabled: !!i.failureReason,
        visible: !!i.failureReason,
      },
    ],
  }));
  return instances;
});

function formatMetricValue(value: unknown, row: { metricsOk?: boolean }) {
  if (row.metricsOk === false) {
    return t('epinio.intro.metrics.notAvailableShort');
  }

  return value;
}

// Initial git values from the application form data
const sourceType = computed(() => appFormData.value?.source.type);
const gitUsername = computed(() => {
  if (!appFormData.value || !sourceType.value) {
    return '';
  }
  return appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.userOrOrg;
});
const gitConfig = computed(() => {
  if (!appFormData.value || !sourceType.value) {
    return null;
  }
  return appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.gitConfig || null;
});

// Fetch git config details if needed for use in git requests
const gitConfigRequestOptions = computed<ResourceQueryOptions>(() => ({
  enabled: !!appFormData.value && !!gitConfig.value && (sourceType.value === 'github' || sourceType.value === 'gitlab'),
  polling: false,
}));
const {data: selectedGitConfig} = useGitConfig(appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.gitConfig || '', gitConfigRequestOptions);

// Compute the base URL for the selected git provider using the fetched git config
const gitBaseUrl = useGitBaseUrl(sourceType as Ref<'github' | 'gitlab'>, selectedGitConfig);

// Git User
const gitUserRequestOptions = computed<ResourceQueryOptions>(() => ({
  enabled: !!appFormData.value && !!gitBaseUrl.value && !!gitUsername.value,
  polling: false,
}));
const { data: gitUser } = useGitProxyUserType(
  sourceType as Ref<'github' | 'gitlab'>,
  gitUsername as Ref<string>,
  gitConfig,
  gitBaseUrl as Ref<string>,
  gitUserRequestOptions,
);

// Git Repository
const gitRepo = computed(() => {
  if (!appFormData.value || !sourceType.value) {
    return '';
  }
  return appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.repository;
});
const gitRepoRequestOptions = computed<ResourceQueryOptions>(() => ({
  enabled: gitBaseUrl.value !== null && !!gitUser.value?.username && !!gitRepo.value,
  polling: false,
}));
const { data: gitRepos } = useGitProxyRepos(
  sourceType as Ref<'github' | 'gitlab'>,
  gitUser as Ref<{ username: string, userType: string | null }>,
  gitConfig,
  gitBaseUrl as Ref<string>,
  gitRepo as Ref<string>,
  gitRepoRequestOptions,
);
const selectedRepo = computed(() => {
  return gitRepos.value?.find(repo => repo.name === gitRepo.value) || null;
});

// Git Branch
const gitBranch = computed(() => {
  if (!appFormData.value || !sourceType.value) {
    return '';
  }
  return appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.branch;
});
const gitBranchRequestOptions = computed<ResourceQueryOptions>(() => ({
  enabled: gitBaseUrl.value !== null && !!gitUser.value && !!selectedRepo.value,
  polling: false,
}));
const { data: gitBranches } = useGitProxyBranches(
  sourceType as Ref<'github' | 'gitlab'>,
  gitUser as Ref<{ username: string, userType: string | null }>,
  gitConfig,
  gitBaseUrl as Ref<string>,
  selectedRepo as Ref<GitProxyGitRepo>,
  gitBranch as Ref<string>,
  gitBranchRequestOptions,
);
const selectedBranch = computed(() => {
  return gitBranches.value?.find(branch => branch.name === gitBranch.value) || null;
})

// Git Commit
const gitCommit = computed(() => {
  if (!appFormData.value || !sourceType.value) {
    return '';
  }
  return appFormData.value?.source[sourceType.value as 'github' | 'gitlab']?.commit;
});
const gitCommitRequestOptions = computed<ResourceQueryOptions>(() => ({
  enabled: gitBaseUrl.value !== null && !!gitUser.value && !!selectedRepo.value && !!selectedBranch.value,
  polling: false,
}));
const { data: gitCommits } = useGitProxyCommits(
  sourceType as Ref<'github' | 'gitlab'>,
  gitUser as Ref<{ username: string, userType: string | null }>,
  gitConfig,
  gitBaseUrl as Ref<string>,
  selectedRepo as Ref<GitProxyGitRepo>,
  selectedBranch as Ref<GitProxyGitBranch>,
  gitCommitRequestOptions,
);
const selectedCommit = computed(() => {
  return gitCommits.value?.find(commit => commit.sha === gitCommit.value) || null;
});

// Git commits table columns for display in the UI
const gitCommitsColumns = computed(() => [
  {
    field: 'sha',
    label: t(`epinio.applications.gitSource.${ sourceType.value }.tableHeaders.sha.label`),
    width: '90px',
    sortable: false,
    formatter: (_v: any, row: GitProxyGitCommit) => makeCommitShaCell(
      row,
      application.value?.origin.git?.revision,
      t('epinio.applications.detail.deployment.details.git.deployed')
    )
  },
  {
    field: 'author',
    label: t(`epinio.applications.gitSource.${ sourceType.value }.tableHeaders.author.label`),
    width: '190px',
    sortable: false,
    formatter: (_v: any, row: GitProxyGitCommit) => makeCommitAuthorCell(
      row,
      t(`epinio.applications.gitSource.${ sourceType.value }.tableHeaders.author.unknown`)
    )
  },
  {
    field: 'message',
    label: t(`epinio.applications.gitSource.${ sourceType.value }.tableHeaders.message.label`),
    sortable: false,
  },
  {
    field: 'date',
    label: t(`epinio.applications.gitSource.${ sourceType.value }.tableHeaders.date.label`),
    width: '220px',
    sortable: false,
    formatter: (_v: any, row: GitProxyGitCommit) => {
      const span = document.createElement('span');

      if (row.date) {
        span.textContent = new Date(row.date).toLocaleString();
      }

      return span;
    }
  },
]);

// Git commit table rows for display in the UI
const gitCommitRows = computed(() => {
  if (!gitCommits.value) {
    return [];
  }
  const rows: ResourceTableRow<GitProxyGitCommit>[] = (gitCommits.value ?? []).map((c) => ({
    ...c,
    id: c.sha, // stable, unique per namespace
    availableActions: [{
      label: isDeployedApp.value ? 'Redeploy' : 'Deploy',
      action: () => {
        if (!application.value) {
          return;
        }
        appModal.value?.openEdit(application.value, c.commitId, !isDeployedApp.value)
      },
      enabled: canEditApp.value && !!application.value && c.commitId !== application.value?.origin.git?.revision,
      visible: canEditApp.value && !!application.value && c.commitId !== application.value?.origin.git?.revision,
    }],
  }));
  return rows;
});

function handleDeleted() {
  // navigate back to the applications list after deletion
  router.push({
    name: 'epinio-c-cluster-applications',
    params: route.params,
  });
}

</script>

<!-- eslint-disable vue/no-deprecated-slot-attribute -->
<!--
  trailhand-* are Web Components, not Vue components. The HTML standard
  slot="x" attribute is correct here; eslint-plugin-vue's deprecation rule
  only applies to Vue component slots.
-->
<template>
  <div v-if="isApplicationLoading" class="page-loading">
    <trailhand-loading-spinner size="large" />
  </div>
  <div v-else-if="isApplicationError">Error loading application data: {{ applicationError?.message || 'Error fetching application data'}}</div>
  <div v-else class="content">
    <div class="heading">
      <div class="heading-row">
        <div class="title-content">
          <h1>Application: {{ application?.meta.name }}</h1>
          <p>{{ application?.stateDisplay }}</p>
        </div>
        <trailhand-action-menu
          v-if="appAvailableActions.length > 0"
          :actions="appAvailableActions"
        />
      </div>
      <h3>Namespace: {{ application?.meta.namespace }}</h3>
      <ul>
        <li
          v-for="(appRoute, index) in application?.configuration.routes"
          :key="`${appRoute}-${index}`"
        >
          <a
            v-if="application?.status === 'running'"
            :key="`${appRoute}-${index}-a`"
            :href="`https://${appRoute}`"
            target="_blank"
            rel="noopener noreferrer nofollow"
          >{{ `https://${appRoute}` }}</a>
          <span
            v-else
            :key="`${appRoute}-${index}-b`"
          >{{ `https://${appRoute}` }}</span>
        </li>
      </ul>
    </div>
    <AppDetailErrors v-if="application" :app="application" />
    <trailhand-banner
      v-if="application?.status === 'running' && !isLastBuildRunning"
      variant="primary"
      :title="t('epinio.applications.detail.warnings.stale.title')"
      :description="t('epinio.applications.detail.warnings.stale.text')"
    ></trailhand-banner>
    <div class="number-cards">
      <trailhand-card class="dashboard-card" variant="info">
        <div slot="title">
          <p class="number-text"><span class="number">{{ Object.keys(application?.configuration.environment || {}).length ?? 0 }}</span> {{ t('epinio.applications.detail.counts.envVars') }}</p>
        </div>
      </trailhand-card>
      <trailhand-card class="dashboard-card" variant="info">
        <div slot="title">
          <p class="number-text"><span class="number">{{ application?.configuration.services?.length ?? 0 }}</span> {{ t('epinio.applications.detail.counts.services') }}</p>
        </div>
      </trailhand-card>
      <trailhand-card class="dashboard-card" variant="info">
        <div slot="title">
          <p class="number-text"><span class="number">{{ application?.configuration.boundConfigurations?.filter(config => config.type === "custom").length ?? 0 }}</span> {{ t('epinio.applications.detail.counts.config') }}</p>
        </div>
      </trailhand-card>
    </div>

    <div
      v-if="application"
      class="deployment"
    >
      <h3>
        {{ t('epinio.applications.detail.deployment.label') }}
      </h3>
      <!-- Source information -->
      <Tabs  v-model="activeDeploymentTab" :tabs="deploymentTabs" variant="underline">
        <template #overview>
          <div class="simple-box-row app-instances">
            <div class="vertical-container">
              <InstancesCard 
                :application="application"
                :user="user"
                :onInstanceChange="refetchApplication"
              />
              <TimingsCard 
                :application="application"
              />
            </div>
            <SourceCard 
              :application="application"
              :appFormData="appFormData"
              :selectedCommit="selectedCommit"
              :selectedRepo="selectedRepo"
            />
          </div>
        </template>
        <template #gitCommits>
          <trailhand-banner
            variant="info"
            class="redeploy-info"
            :description="t('epinio.applications.detail.deployment.commits.redeploy')"
          />
          <trailhand-table
            v-if="gitCommits && gitCommits.length"
            :ref="(el: any) => { if (el) el.renderActions = makeActionMenu; }"
            :rows="gitCommitRows"
            :columns="gitCommitsColumns"
            key-field="sha"
            :searchable="true"
            :paginated="true"
            :rows-per-page="10"
          />
        </template>
      </Tabs>
    </div>  

    <div>
      <h3>
        {{ t('epinio.applications.detail.tables.label') }}
      </h3>
      <Tabs v-model="activeResourceTab" :tabs="resourceTabs" variant="underline">
        <template #instances>
          <trailhand-table
            :ref="(el: any) => { if (el) el.renderActions = makeActionMenu; }"
            :columns="instanceColumns"
            :rows="instanceRows"
            :searchable="false"
            :paginated="false"
          />
        </template>
        <template #services>
          <ServicesTable />
        </template>
        <template #configs>
          <ConfigsTable />
        </template>
      </Tabs>
    </div>
  </div>
  <AppModal ref="appModal" />
  <ExportAppModal ref="exportAppModal" />
  <AppDeleteModal ref="appDeleteModal" @deleted="handleDeleted" />
  <InstanceErrorModal ref="instanceErrorModal" />
</template>

<style lang="scss" scoped>
.content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.page-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}

.heading {
  display: flex;
  flex-direction: column;
  gap: 8px;

  .heading-row {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .title-content {
      display: flex;
      align-items: flex-end;
      gap: 10px;

      h1 {
        margin: 0;
        font-size: 24px;
        font-weight: 500;
        color: var(--th-color-text-primary);
      }

      p {
        margin: 0;
        font-size: 14px;
        font-weight: 500;
        color: var(--th-color-primary);
      }
    }

    trailhand-action-menu {
      --sortable-table-row-hover-bg: var(--sortable-table-hover-bg)
    }
  }

  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 400;
    color: var(--th-color-text-secondary);
  }

  ul {
    margin: 0;
    padding: 0;
    display: flex;
    gap: 10px;

    li {
      list-style: none;
      font-size: 14px;

      a {
        color: var(--th-color-link);
        text-decoration: none;

        &:hover {
          text-decoration: underline;
        }
      }
    }
  }
}

.number-cards {
  display: flex;
  gap: 8px;

  trailhand-card::part(body) {
    display: none;
  }

  trailhand-card::part(action) {
    display: none;
  }

  .dashboard-card {
    .number-text {
      font-size: 14px;
      color: var(--th-color-text-secondary);
      font-weight: 400;
    }

    .number {
      font-size: 24px;
      font-weight: 600;
      color: var(--th-color-text-primary);
    }
  }
}

.instances {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .instances-controls {
    display: flex;
    justify-content: space-between;
  }
}

.content {
  max-width: 1600px;
}

trailhand-table {
  --sortable-table-row-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-sorted-bg: var(--sortable-table-hover-bg);
}

.search-container {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
}

.simple-box-row {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  grid-gap: 10px;

//   @media only screen and (max-width: map-get($breakpoints, '--viewport-9')) {
//     grid-auto-flow: row;
//   }
}

.origin-link {
  color: var(--th-color-link);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.sortable-table {
  &-avatar {
    display: flex;
    align-items: center;
    justify-content: flex-start;

    img {
      width: 30px;
      height: 30px;
      border-radius: var(--border-radius);
      margin-right: 10px;
    }
  }

  &-commit {
    display: flex;
  }
}

.redeploy-info {
  margin: 0;
}

.live-date{
  color: red !important;
}

:deep(.spaced-row.metadata) {
  display: none !important;
}

.vertical-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>
