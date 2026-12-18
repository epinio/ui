<script setup lang="ts">
import { computed } from 'vue';
import { useStore } from 'vuex';
import { App, AppForm } from '../models/application/ui-types';
import { GitProxyGitCommit, GitProxyGitRepo } from '../models/gitproxy/ui-types';
import { toAppSourceDetails } from '../models/application/mappers';
import day from 'dayjs';

const props = defineProps<{
  application: App;
  appFormData: AppForm | null;
  selectedCommit?: GitProxyGitCommit | null;
  selectedRepo?: GitProxyGitRepo | null;
}>();

const store = useStore();
const t = store.getters['i18n/t'];

const appSourceDetails = computed(() => {
  if (!props.appFormData) {
    return null;
  }

  return toAppSourceDetails(props.appFormData, t);
});

function formatURL(str: string) {
  const matchGit = str.match('^(https|git)(:\/\/|@)([^\/:]+)[\/:]([^\/:]+)\/(.+)(.git)*$'); // eslint-disable-line no-useless-escape
  return `${matchGit?.[4]}/${matchGit?.[5]}`;
}

function formatDate(date: string, from: boolean) {
  return from ? day(date).fromNow() : day(date).format('DD MMM YYYY');
}

</script>

<template>
    <trailhand-card v-if="appSourceDetails" variant="info" class="dashboard-card">
        <div slot="title" class="deployment__origin__list" >
            <table>
                <tbody>
                    <tr>
                        <td class="origin-prop">
                            {{ t('epinio.applications.detail.deployment.details.origin') }}
                        </td>
                        <td class="origin-value">
                            {{ appSourceDetails.label }}
                        </td>
                    </tr>
                    <tr v-for="d of appSourceDetails.details" :key="d.label">
                        <td class="origin-prop">{{ d.label }}</td>
                        <td v-if="d.value && d.value.startsWith('http')" class="origin-value">
                        <a
                            :href="d.value"
                            target="_blank"
                            class="origin-link"
                        >{{ formatURL(d.value) }}</a>
                        </td>
                        <td v-else-if="selectedCommit && d.value && d.value.match(/^[a-f0-9]{40}$/)" class="origin-value">
                        <a
                            :href="`${selectedCommit.htmlUrl}/commit/${d.value}`"
                            target="_blank"
                            class="origin-link"
                        >{{ d.value }}</a>
                        </td>
                        <td v-else class="origin-value">{{ d.value }}</td>
                    </tr>
                    <tr v-if="selectedRepo && selectedRepo.createdAt">
                        <td class="origin-prop">
                            {{ t('epinio.applications.detail.deployment.details.git.created') }}
                        </td>
                        <td class="origin-value">
                            {{ formatDate(selectedRepo.createdAt, false) }}
                        </td>
                    </tr>
                    <tr v-if="selectedRepo && (selectedRepo.updatedAt || selectedRepo.lastActivityAt)">
                        <td class="origin-prop">
                            {{ t('epinio.applications.detail.deployment.details.git.updated') }}
                        </td>
                        <td class="origin-value">
                            {{ formatDate(selectedRepo.updatedAt || selectedRepo.lastActivityAt || '', true) }}
                        </td>
                    </tr>
                    <tr v-if="application.deployment">
                        <td class="origin-prop">
                            {{ t('epinio.applications.tableHeaders.deployedBy') }}
                        </td>
                        <td class="origin-value">
                            {{ application.deployment.username }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </trailhand-card>
</template>

<style lang="scss" scoped>

.deployment__origin__list {
  table {
    width: 100%;
    border-collapse: collapse;
    tr {
      td {
        padding: 8px 4px;
        word-break: break-word;

        &.origin-prop {
            font-size: 12px;
            color: var(--th-color-text-secondary);
            font-weight: 600;
        }

        &.origin-value {
            font-size: 16px;
            color: var(--th-color-text-primary);
            font-weight: 500;
        }
        }
    }
  }
}

.origin-link {
  color: var(--th-color-link);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

</style>
