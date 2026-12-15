<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router';
import { computed, ref, watchEffect, watch } from 'vue';
import { debounce } from 'lodash';
import { EPINIO_TYPES } from '../../types';
import { makeStateTag } from '../../utils/table-formatters';
import ServiceDeleteModal from '../components/services/ServiceDeleteModal.vue';
import ServiceInstanceModal from '../components/services/ServiceInstanceModal.vue';
import { makeActionMenu } from '../../utils/table-formatters';
import CatalogServiceModal from '../components/services/CatalogServiceModal.vue';
import CatalogServiceDeleteModal from '../components/services/CatalogServiceDeleteModal.vue';
import { ResourceQueryOptions } from '../../models/resource/ui-types';
import { useServices } from '../../queries/useServiceQueries';
import { CatalogService } from '../../models/catalogservice/ui-types';
import { ServiceInstance, ListServiceInstancesRequestParams } from '../../models/service/ui-types';
import { ResourceTableRow } from '../../models/resource/ui-types';
import { makeNameLinks } from '../../utils/table-formatters';
import { useCatalogService } from '../../queries/useCatalogServicesQueries';
import { useUser } from '../../queries/useUserQueries';
import { useNamespaceStore } from '../../store/namespaces';
import { t } from '../i18n';
import { storeToRefs } from 'pinia';

const router = useRouter();
const route = useRoute();

const namespacesStore = useNamespaceStore();
const { selected: activeNamespaces } = storeToRefs(namespacesStore);

// Fetch user for permissions
const { data: user } = useUser();

const serviceDeleteModal = ref<InstanceType<typeof ServiceDeleteModal> | null>(null);
const serviceModal = ref<InstanceType<typeof ServiceInstanceModal> | null>(null);
const catalogServiceModal = ref<InstanceType<typeof CatalogServiceModal> | null>(null);
const catalogServiceDeleteModal = ref<InstanceType<typeof CatalogServiceDeleteModal> | null>(null);
const tableEl = ref<any>(null);

const requestParams = ref<ListServiceInstancesRequestParams>({
  page: 1,
  pageSize: 10,
  search: '',
  namespaces: undefined,
  catalogService: route.params.service as string,
});

const requestOptions = ref<ResourceQueryOptions>({
  enabled: true,
  polling: true,
  isTablePagination: true,
});

const searchQuery = ref<string>('');

watch(searchQuery, (newQuery) => {
  onSearch(newQuery);
});

const onSearch = debounce(async (query: string) => {
  requestParams.value.page = 1;
  requestParams.value.search = query;
}, 500);

const {data: catalogService, isError: isErrorCatalogService, error: catalogServiceError} = useCatalogService(ref(route.params.service as string));
const {data: services, isLoading: isLoadingServices, isError: isErrorServices, error: servicesError} = useServices(requestParams, requestOptions);

const canEditService = computed(() => {
  return user.value?.permissions?.service_write || user.value?.permissions?.service;
});
const canDeleteService = canEditService;
const canCreateService = canEditService;


const canEditCatalogService = computed(() => {
  return user.value?.permissions?.catalog_service_write || user.value?.permissions?.catalog_service;
});
const canDeleteCatalogService = canEditCatalogService;

const availableActions = computed(() => {
  if (!catalogService.value) {
    return [];
  } 

  const rowActions = (row: CatalogService) => {
    const out: any[] = [];

    if (canCreateService.value) {
      out.push({
        label: t('epinio.services.create.label'),
        enabled: true,
        action: () => serviceModal.value?.openCreate(row.meta.name)
      });
    }
    if (canEditCatalogService.value) {
      out.push({
        label: t('generic.edit'),
        enabled: true,
        action: () => catalogServiceModal.value?.openEdit(row),

      });
    }
    if (canDeleteCatalogService.value) {
      out.push({
        enabled: true,
        label: t('generic.delete'),
        action: () => catalogServiceDeleteModal.value?.openDelete(row),
      });
    }

    return out;
  };

  return rowActions(catalogService.value);
});

const displayRows = computed(() => {
  if (!services.value) {
    return [];
  }
  
  const rows: ResourceTableRow<ServiceInstance>[] = (services.value.items ?? []).map((s) => ({
    ...s,
    id: s.meta.name, // stable, unique per namespace
    availableActions: [{
      label: 'Delete',
      action: () => openServiceDeleteModal(s),
      enabled: canDeleteService.value,
      visible: canDeleteService.value,
      danger: true,
    }, {
      label: 'Edit',
      action: () => openServiceEditModal(s),
      enabled: canEditService.value,
      visible: canEditService.value,
    }],
    canDelete: canDeleteService.value,
  }));
  return rows;
});

// Watch for changes to the active namespace cache and update the request params accordingly
watchEffect(() => {
  if (activeNamespaces.value && activeNamespaces.value.length > 0) {
    requestParams.value.namespaces = activeNamespaces.value;
  } else {
    requestParams.value.namespaces = undefined;
  }
});

const openServiceDeleteModal = (service: ServiceInstance) => {
  serviceDeleteModal.value?.openDelete(service);
};

const openServiceEditModal = (service: ServiceInstance) => {
  serviceModal.value?.openEdit(service);
};

// Services without service_write/service permission on that row can't be
// individually deleted, so they're excluded from bulk selection too.
const isRowSelectable = (row: any) => row.canDelete;

// NOTE: must be a named function declared here, not an inline arrow function
// in the template, see feedback_vue_ref_unwrap_bug.md. Vue auto-unwraps
// top-level refs inside template expressions, so referencing `tableEl`
// directly in an inline template callback gives the already-unwrapped
// (initially null) value instead of the Ref object, and `tableEl.value = el`
// throws, silently aborting the rest of the block.
const setTableRef = (el: any) => {
  if (el) {
    tableEl.value = el;
    el.renderActions = makeActionMenu;
    el.rowSelectable = isRowSelectable;
  }
};

const handleNavigate = (event: CustomEvent) => {
  router.push(event.detail.url);
};

const columns = [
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
    field: 'meta.namespace',
    label: 'Namespace'
  },
  {
    field: 'catalogService',
    label: 'Catalog Service',
    sortable: false,
    formatter: (_v: any, row: ServiceInstance) => makeNameLinks(
      [row.catalogService],
      { resource: EPINIO_TYPES.CATALOG_SERVICE },
      router
    )
  },
  {
    field: 'catalogServiceVersion',
    label: 'Catalog Service Version'
  },
  {
    field: 'boundApps',
    label: 'Bound Applications',
    sortable: false,
    formatter: (_v: any, row: ServiceInstance) => makeNameLinks(
      row.boundApps,
      { namespace: row.meta?.namespace, resource: EPINIO_TYPES.APP },
      router
    )
  },
  {
    field: 'meta.createdAt',
    label: 'Age',
    formatter: 'age'
  }
];

function handleDeleted() {
  router.push('/services/catalog')
}
</script>

<template>
  <div id="modal-container-element">
    <div class="heading-row">
        <div class="title-content">
            <h1>{{ t('epinio.catalogService.detail.servicesTitle', { catalogService: catalogService?.meta.name }) }}</h1>
            <trailhand-action-menu
                v-if="availableActions.length > 0 && canEditCatalogService"
                :actions="availableActions"
            />
            <div v-else></div>
        </div>
        <p>{{ catalogService?.description ?? '' }}</p>
    </div>
    <trailhand-banner
      v-if="isErrorServices || isErrorCatalogService"
      variant="error"
      :description="servicesError?.message || catalogServiceError?.message || t('epinio.service.errors.fetchAll')"
    />  
    <trailhand-table
      :ref="setTableRef"
      :rows="displayRows"
      :columns="columns"
      :searchable="false"
      :server-side="true"
      :total-items="services?.totalItems ?? 0"
      :current-page="requestParams.page"
      :loading="isLoadingServices"
      key-field="id"
      @navigate="handleNavigate"
      @page-change="(e: CustomEvent) => { requestParams.page = e.detail.page; }"
    />
    <ServiceDeleteModal ref="serviceDeleteModal" />
    <ServiceInstanceModal ref="serviceModal" />
    <CatalogServiceModal ref="catalogServiceModal" />
    <CatalogServiceDeleteModal ref="catalogServiceDeleteModal" @deleted="handleDeleted" />
  </div>
</template>

<style lang="scss" scoped>
.description {
  max-width: 60%;
  color: var(--deemphasized);
}
.title-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
trailhand-table {
  --sortable-table-row-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-sorted-bg: var(--sortable-table-hover-bg);
}
</style>
