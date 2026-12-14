<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watchEffect, watch } from 'vue';
import { debounce } from 'lodash';
import { useRouter, useRoute } from 'vue-router';
import { EPINIO_TYPES } from '../../types';
import { makeStateTag, makeNameLinks, makeActionMenu } from '../../utils/table-formatters';
import ServiceDeleteModal from '../components/services/ServiceDeleteModal.vue';
import ServiceInstanceModal from '../components/services/ServiceInstanceModal.vue';
import BulkDeleteModal from '../components/shared/BulkDeleteModal.vue';
import { ListResourceRequestParams, ResourceQueryOptions, ResourceTableRow } from '../../models/resource/ui-types';
import { useServices } from '../../queries/useServiceQueries';
import { useBulkRemoveServiceInstances, useUnbindServiceInstance } from '../../queries/useServiceMutations';
import { ServiceInstance } from '../../models/service/ui-types';
import { useUser } from '../../queries/useUserQueries';
import { DEFAULT_SORT_FIELD_MAP } from '../../utils/server-table-sort';
import { useNamespaceStore } from '../../store/namespaces';
import { t } from '../i18n';
import { storeToRefs } from 'pinia';

defineProps<{
  schema: object,
}>();

const router = useRouter();
const route = useRoute();

const namespacesStore = useNamespaceStore();
const { selected: activeNamespaces } = storeToRefs(namespacesStore);

const resource: string = EPINIO_TYPES.SERVICE_INSTANCE;
const serviceModal = ref<InstanceType<typeof ServiceInstanceModal> | null>(null);
const deleteModal = ref<InstanceType<typeof ServiceDeleteModal> | null>(null);
const bulkDeleteModal = ref<InstanceType<typeof BulkDeleteModal> | null>(null);

const { data: user, isError: isErrorUser, error: userError } = useUser();

const requestParams = ref<ListResourceRequestParams>({
  page: 1,
  pageSize: 10,
  search: '',
  namespaces: undefined,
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

const {data: services, isLoading: isLoadingServices, isError: isErrorServices, error: servicesError} = useServices(requestParams, requestOptions);
const { mutateAsync: bulkRemove } = useBulkRemoveServiceInstances();
const { mutateAsync: unbindServiceInstance } = useUnbindServiceInstance();

const tableEl = ref<any>(null);
const selectedRows = ref<ResourceTableRow<ServiceInstance>[]>([]);

const canEdit = computed(() => {
  return user.value?.permissions?.service_write || user.value?.permissions?.service;
});
const canDelete = canEdit;
const canCreate = canEdit;

const displayRows = computed(() => {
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
        action: () => openEditModal(s),
        enabled: canEdit.value,
        visible: canEdit.value,
      },
      {
        label: 'Delete',
        action: () => openDeleteModal(s),
        enabled: canDelete.value,
        visible: canDelete.value,
        danger: true,
      },
    ],
    canDelete: canDelete.value,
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

const windowWidth = ref(window.innerWidth);
const onResize = () => { windowWidth.value = window.innerWidth; };


onMounted(async () => {
  window.addEventListener('resize', onResize);

  if (route.query.mode === 'openModal') {
    serviceModal.value?.openCreate()
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', onResize);
});

async function openCreateModal() {
  serviceModal.value?.openCreate();
}

function openDeleteModal(service: ServiceInstance) {
  deleteModal.value?.openDelete(service);
}

function openEditModal(service: ServiceInstance) {
  serviceModal.value?.openEdit(service);
}

// Services without service_write/service permission on that row can't be
// individually deleted, so they're excluded from bulk selection too.
const isRowSelectable = (row: any) => row.canDelete;

const handleSelectionChange = (event: CustomEvent) => {
  selectedRows.value = event.detail.selectedRows;
};

const handleBulkDelete = async (items: ServiceInstance[], deleteImage: boolean) => {
  const servicesToUnbind = items.filter((item) => item.boundApps ? item.boundApps.length > 0 : false);
  if (servicesToUnbind.length > 0) {
    for (const service of servicesToUnbind) {
      await Promise.all([
        ...service.boundApps!.map((a: string) => unbindServiceInstance({ namespace: service.meta?.namespace || '', serviceName: service.meta?.name || '', request: { appName: a } })),
      ]);
    }
  }
  await bulkRemove({items,  deleteImage });
};

const handleBulkDeleteClick = () => {
  bulkDeleteModal.value?.openDelete(selectedRows.value);
};

const handleBulkDeleted = () => {
  selectedRows.value = [];
  tableEl.value?.clearSelection();
};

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

const allColumns = [
  {
    field: 'stateDisplay',
    label: 'State',
    width: '100px',
    formatter: (_v: any, row: ServiceInstance) => makeStateTag(row)
  },
  {
    // meta.name so server-side sort keys resolve to a real string value.
    field: 'meta.name',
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

const columns = computed(() => {
  const w = windowWidth.value;
  const hide = new Set<string>();

  if (w < 1700) hide.add('catalogServiceVersion');
  if (w < 1600) hide.add('catalogService');
  if (w < 1150) hide.add('meta.createdAt'); 

  return allColumns.filter(col => !hide.has(col.field));
});

</script>

<template>
  <div id="modal-container-element">
    <div class="heading">
      <h1>Services</h1>
      <div class="actions">
        <trailhand-button
          v-if="selectedRows.length"
          variant="destructive"
          @click="handleBulkDeleteClick"
        >
          <trailhand-icon name="trash" />
          Delete ({{ selectedRows.length }})
        </trailhand-button>
        <trailhand-button
          v-if="canCreate"
          variant="primary"
          @click="openCreateModal"
        >
          {{ t('generic.create') }}
        </trailhand-button>
        <trailhand-text-input
          :value="searchQuery"
          placeholder="Search..."
          @text-input-change="(e: CustomEvent) => searchQuery = e.detail.value"
        ></trailhand-text-input>
      </div>
    </div>
    <trailhand-banner
      v-if="isErrorServices"
      variant="error"
      :description="servicesError?.message || t('epinio.service.errors.fetch')"
    />
    <trailhand-banner
      v-if="isErrorUser"
      variant="error"
      :description="userError?.message || t('epinio.user.errors.fetch')"
    />
    <trailhand-table
      :ref="setTableRef"
      :rows="displayRows"
      :columns="columns"
      :searchable="false"
      :selectable="canDelete"
      :server-side="true"
      :total-items="services?.totalItems ?? 0"
      :current-page="requestParams.page"
      :loading="isLoadingServices"
      key-field="id"
      @navigate="handleNavigate"
      @page-change="(e: CustomEvent) => { requestParams.page = e.detail.page; }"
      @column-sort="(e: CustomEvent) => { requestParams.sort = DEFAULT_SORT_FIELD_MAP[e.detail.columnField]; requestParams.sortDir = e.detail.sortDirection; requestParams.page = 1; }"
      @selection-change="handleSelectionChange"
    />
    <ServiceInstanceModal ref="serviceModal" />
    <ServiceDeleteModal ref="deleteModal" />
    <BulkDeleteModal
      ref="bulkDeleteModal"
      resource-label="service instance"
      :resource-type="resource"
      :show-unbind-notice="true"
      :bulk-remove="handleBulkDelete"
      @settled="handleBulkDeleted"
    />
  </div>
</template>

<style lang="scss" scoped>

.heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 1rem;

  h1 {
    margin: 0;
  }
}

.actions {
  display: flex;
  align-items: flex-end;
  gap: 1rem;
}

trailhand-table {
  --sortable-table-row-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-hover-bg: var(--sortable-table-hover-bg);
  --sortable-table-header-sorted-bg: var(--sortable-table-hover-bg);
}

.modal-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 500px;
  max-width: 100%;
}

</style>
