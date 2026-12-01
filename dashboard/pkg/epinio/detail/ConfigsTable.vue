<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useStore } from 'vuex';
import {
  makeActionMenu,
} from '../utils/table-formatters';
import ConfigurationModal from '../components/configuration/ConfigurationModal.vue';
import ConfigurationDeleteModal from '../components/configuration/ConfigurationDeleteModal.vue';
import { ListResourceRequestParams, ResourceQueryOptions, ResourceTableRow } from '../models/resource/ui-types';
import { ConfigurationResponse } from '../models/configuration/ui-types';
import { debounce } from 'lodash';
import { useNamespacedConfigurations } from '../queries/useConfigurationQueries';
import { useUser } from '../queries/useUserQueries';

import { makeEmptyCell } from '../utils/table-formatters';
import { useRoute } from 'vue-router';

const store = useStore();
const route = useRoute();
const t = store.getters['i18n/t'];

// Fetch user for permissions
const { data: user } = useUser(store);

// Configuration modals
const configModal = ref<InstanceType<typeof ConfigurationModal> | null>(null);
const configDeleteModal = ref<InstanceType<typeof ConfigurationDeleteModal> | null>(null);

// Fetch configurations for table
const configurationsRequestParams = ref<ListResourceRequestParams>({
  page: 1,
  pageSize: 10,
  search: '',
  app: route.params.id as string,
});
const requestOptions = ref<ResourceQueryOptions>({
  enabled: true,
  polling: true,
  isTablePagination: true,
});
const configurationsSearchQuery = ref<string>('');
watch(configurationsSearchQuery, (newQuery) => {
  onConfigurationsSearch(newQuery);
});
const onConfigurationsSearch = debounce(async (query: string) => {
  configurationsRequestParams.value.page = 1;
  configurationsRequestParams.value.search = query;
}, 500);
const {data: configurations, isLoading: isLoadingConfigurations} = useNamespacedConfigurations(store, route.params.namespace as string, configurationsRequestParams, requestOptions);

// Columns for the configurations table
const configurationColumns = [
  {
    field: 'nameDisplay',
    label: 'Name',
    width: '200px',
    formatter: (_v: any, row: ConfigurationResponse) => {
      const el = document.createElement('a');

      el.textContent = row.meta?.name || '';
      el.style.cursor = 'pointer';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        configModal.value?.openView(row);
      });

      return el;
    }
  },
  {
    field: 'configuration.origin',
    label: 'Service',
    width: '150px',
    sortable: false,
  },
  {
    field: 'configuration.variableCount',
    label: 'No. of Variables',
    width: '150px'
  },
  {
    field: 'configuration.user',
    label: 'Created By',
    width: '150px',
    formatter: (_v: any, row: ConfigurationResponse) => row.configuration?.user || makeEmptyCell()
  },
  {
    field: 'meta.createdAt',
    label: 'Age',
    width: '50px',
    formatter: 'age'
  }
];

// Configuration actions and display logic
const canEditConfiguration = computed(() => {
  return user.value?.permissions?.configuration_write || user.value?.permissions?.configuration;
});
const canDeleteConfiguration = canEditConfiguration;
const openDeleteConfigurationModal = (configuration: ConfigurationResponse) => {
  configDeleteModal.value?.openDelete(configuration);
};
const openEditConfigurationModal = (configuration: ConfigurationResponse) => {
  configModal.value?.openEdit(configuration);
};
const displayConfigurationRows = computed(() => {
  if (!configurations.value) {
    return [];
  }

  // Add custom namespace delete action to replace the built in rancher shell flow.
  // Gate by namespace write perms so view-only / app-only roles don't see Delete.
  const rows: ResourceTableRow<ConfigurationResponse>[] = (configurations.value.items ?? []).map((c) => ({
    ...c,
    id: c.meta.name, // stable, unique per namespace
    availableActions: [
      {
        label: 'Edit',
        action: () => openEditConfigurationModal(c),
        enabled: canEditConfiguration.value && !c.configuration.origin,
        visible: canEditConfiguration.value && !c.configuration.origin,
      },
      {
        label: 'Delete',
        action: () => openDeleteConfigurationModal(c),
        enabled: canDeleteConfiguration.value,
        visible: canDeleteConfiguration.value,
        danger: true,
      },
    ],
    canDelete: canDeleteConfiguration.value,
  }));
  return rows;
});

</script>

<template>
    <div class="search-container">
        <trailhand-text-input
            :value="configurationsSearchQuery"
            placeholder="Search..."
            @text-input-change="(e: CustomEvent) => configurationsSearchQuery = e.detail.value"
        ></trailhand-text-input>
    </div>
    <trailhand-table
        :ref="(el: any) => { if (el) el.renderActions = makeActionMenu; }"
        :rows="displayConfigurationRows"
        :columns="configurationColumns"
        :searchable="false"
        :server-side="true"
        :total-items="configurations?.totalItems ?? 0"
        :current-page="configurationsRequestParams.page"
        :loading="isLoadingConfigurations"
        key-field="id"
        @page-change="(e: CustomEvent) => { configurationsRequestParams.page = e.detail.page; }"
    />
  <ConfigurationModal ref="configModal" />
  <ConfigurationDeleteModal ref="configDeleteModal" />
</template>

<style lang="scss" scoped>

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

</style>

