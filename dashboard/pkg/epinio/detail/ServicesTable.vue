<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { EPINIO_TYPES } from '../types';
import {
  makeStateTag,
  makeActionMenu,
} from '../utils/table-formatters';
import ServiceInstanceModal from '../components/service/ServiceInstanceModal.vue';
import ServiceDeleteModal from '../components/service/ServiceDeleteModal.vue';
import { ListResourceRequestParams, ResourceQueryOptions, ResourceTableRow } from '../models/resource/ui-types';
import { ServiceInstance } from '../models/service/ui-types';
import { debounce } from 'lodash';
import { useNamespacedServices } from '../queries/useServiceQueries';
import { makeNameLinks } from '../utils/table-formatters';
import { useUser } from '../queries/useUserQueries';
import { useRoute } from 'vue-router';

const store = useStore();
const router = useRouter();
const route = useRoute();
const t = store.getters['i18n/t'];

// Fetch user for permissions
const { data: user } = useUser(store);

// Service modals
const serviceModal = ref<InstanceType<typeof ServiceInstanceModal> | null>(null);
const serviceDeleteModal = ref<InstanceType<typeof ServiceDeleteModal> | null>(null);

// Fetch services for table
const servicesRequestParams = ref<ListResourceRequestParams>({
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
const servicesSearchQuery = ref<string>('');
watch(servicesSearchQuery, (newQuery) => {
  onServicesSearch(newQuery);
});
const onServicesSearch = debounce(async (query: string) => {
  servicesRequestParams.value.page = 1;
  servicesRequestParams.value.search = query;
}, 500);
const {data: services, isLoading: isLoadingServices} = useNamespacedServices(store, route.params.namespace as string, servicesRequestParams, requestOptions);

// Columns for the services table
const serviceColumns = [
  {
    field: 'stateDisplay',
    label: 'State',
    width: '100px',
    formatter: (_v: any, row: ServiceInstance) => makeStateTag(row)
  },
  {
    field: 'nameDisplay',
    label: 'Name',
    formatter: (_v: any, row: ServiceInstance) => {
      const el = document.createElement('a');

      el.textContent = row.meta?.name || '';
      el.style.cursor = 'pointer';
      el.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        serviceModal.value?.openView(row);
      });

      return el;
    }
  },
  {
    field: 'catalogService',
    label: 'Catalog Service',
    sortable: false,
    formatter: (_v: any, row: ServiceInstance) => makeNameLinks(
      [row.catalogService],
      { cluster: store.getters['clusterId'], resource: EPINIO_TYPES.CATALOG_SERVICE },
      router
    )
  },
  {
    field: 'catalogServiceVersion',
    label: 'Catalog Service Version'
  },
  {
    field: 'meta.createdAt',
    label: 'Age',
    formatter: 'age'
  }
];

// Service actions and display logic
const canEditService = computed(() => {
  return user.value?.permissions?.service_write || user.value?.permissions?.service;
});
const canDeleteService = canEditService;
const openDeleteServiceModal = (service: ServiceInstance) => {
  serviceDeleteModal.value?.openDelete(service);
};
const openEditServiceModal = (service: ServiceInstance) => {
  serviceModal.value?.openEdit(service);
};
const displayServiceRows = computed(() => {
  if (!services.value) {
    return [];
  }

  // Add custom namespace delete action to replace the built in rancher shell flow.
  // Gate by namespace write perms so view-only / app-only roles don't see Delete.
  const rows: ResourceTableRow<ServiceInstance>[] = (services.value.items ?? []).map((s) => ({
    ...s,
    id: s.meta.name, // stable, unique per namespace
    availableActions: [
      {
        label: 'Edit',
        action: () => openEditServiceModal(s),
        enabled: canEditService.value,
        visible: canEditService.value,
      },
      {
        label: 'Delete',
        action: () => openDeleteServiceModal(s),
        enabled: canDeleteService.value,
        visible: canDeleteService.value,
        danger: true,
      },
    ],
    canDelete: canDeleteService.value,
  }));
  return rows;
});

</script>

<template>
    <div class="search-container">
        <trailhand-text-input
            :value="servicesSearchQuery"
            placeholder="Search..."
            @text-input-change="(e: CustomEvent) => servicesSearchQuery = e.detail.value"
        ></trailhand-text-input>
    </div>
    <trailhand-table
        :ref="(el: any) => { if (el) el.renderActions = makeActionMenu; }"
        :rows="displayServiceRows"
        :columns="serviceColumns"
        :searchable="false"
        :server-side="true"
        :total-items="services?.totalItems ?? 0"
        :current-page="servicesRequestParams.page"
        :loading="isLoadingServices"
        key-field="id"
        @page-change="(e: CustomEvent) => { servicesRequestParams.page = e.detail.page; }"
    />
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
