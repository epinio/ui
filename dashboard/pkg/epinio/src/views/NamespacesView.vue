<script setup lang="ts">
import { ref, onMounted, computed, watchEffect, watch } from 'vue';
import { attachActionMenu } from '../../utils/table-formatters';
import { debounce } from 'lodash';
import { useNamespaces } from '../../queries/useNamespaceQueries';
import { ListResourceRequestParams, ResourceQueryOptions } from '../../models/resource/ui-types';
import { Namespace } from '../../models/namespace/ui-types';
import NamespaceModal from '../components/namespaces/NamespaceModal.vue';
import NamespaceDeleteModal from '../components/namespaces/NamespaceDeleteModal.vue';
import { ResourceTableRow } from '../../models/resource/ui-types';
import { useUser } from '../../queries/useUserQueries';
import { useRouter, useRoute } from 'vue-router';
import { DEFAULT_SORT_FIELD_MAP } from '../../utils/server-table-sort';
import { useNamespaceStore } from '../../store/namespaces';
import { t } from '../i18n';
import { storeToRefs } from 'pinia';

defineProps<{
  schema: object,
  rows: Array<Namespace>,
}>();

const store = useNamespaceStore();
const { selected } = storeToRefs(store);

const router = useRouter();
const route = useRoute();

const namespaceModal = ref<InstanceType<typeof NamespaceModal> | null>(null);
const namespaceDeleteModal = ref<InstanceType<typeof NamespaceDeleteModal> | null>(null);

const { data: user, isError: isErrorUser, error: userError } = useUser();

const searchQuery = ref<string>('');

watch(searchQuery, (newQuery) => {
  onSearch(newQuery);
});

const requestParams = ref<ListResourceRequestParams>({
  page: 1,
  pageSize: 10,
  search: '',
  namespaces: []
});
const requestOptions = ref<ResourceQueryOptions>({ enabled: true, polling: true, isTablePagination: true });
const {data: namespaces, isLoading: isLoadingNamespaces, isError: isErrorNamespaces, error: namespacesError} = useNamespaces(requestParams, requestOptions);
const tableEl = ref<any>(null);

const onSearch = debounce(async (query: string) => {
  requestParams.value.page = 1;
  requestParams.value.search = query;
}, 500);

watch(selected, (namespaces) => {
  if (namespaces && namespaces.length > 0) {
    requestParams.value.namespaces = namespaces;
  } else {
    requestParams.value.namespaces = undefined;
  }
});

// Strict RBAC: only show Create/Delete when the user has namespace write perms (admin).
// Defined ahead of the watchEffect that consumes them to avoid a TDZ on first run.
const canCreateNamespace = computed(() => {
  return user.value?.permissions?.namespace_create;
});
// Per-namespace delete is namespaced (server authorizes it against the role for
// the namespace being deleted), so it stays on the flat namespace_write and is
// further gated per-row by row.canDelete below.
const canDelete = computed(() => {
  return user.value?.permissions?.namespace_write || user.value?.permissions?.namespace;
});

const displayRows = computed<ResourceTableRow<Namespace>[]>(() => {
  if (!namespaces.value) {
    return [];
  }

  return (namespaces.value.items ?? []).map((n) => ({
    ...n,
    id: n.meta.name, // stable, unique per namespace
    availableActions: [{
      label: 'Delete',
      action: () => openDeleteModal(n),
      enabled: canDelete.value,
      visible: canDelete.value,
      danger: true,
    }]
  }));
});

onMounted(() => {
  // Opens the create namespace modal if the query is passed as query param
  if (route.query.mode === 'openModal') {
    namespaceModal.value?.openCreate()
  }
});

async function openCreateModal() {
  namespaceModal.value?.openCreate();
}

function openDeleteModal(namespace: Namespace) {
  namespaceDeleteModal.value?.openDelete(namespace);
}

const columns = [
  {
    field: 'meta.name',
    label: t('epinio.namespace.name'),
  },
  {
    field: 'appCount',
    label: t('epinio.namespace.tableHeaders.appCount'),
    formatter: (_v: any, row: Namespace) => {
      if (!row.apps || row.apps.length === 0) {
        return '0';
      }
      const link = '';
      const onLinkClick = (e: Event) => {
        e.preventDefault();
        store.setSelected([row.meta.name]);
        router.push(link);
      };
      const a = document.createElement('a');
      a.href = router.resolve(link).href;
      a.addEventListener('click', onLinkClick);
      a.textContent = row.apps.length.toString();
      return a;
    }
  },
  {
    field: 'configCount',
    label: t('epinio.namespace.tableHeaders.configCount'),
    formatter: (_v: any, row: Namespace) => {
      if (!row.configurations || row.configurations.length === 0) {
        return '0';
      }
      const link = '';
      const onLinkClick = (e: Event) => {
        e.preventDefault();
        store.setSelected([row.meta.name]);
        router.push(link);
      };
      const a = document.createElement('a');
      a.href = router.resolve(link).href;
      a.addEventListener('click', onLinkClick);
      a.textContent = row.configurations.length.toString();
      return a;
    }
  },
  {
    field: 'serviceInstanceCount',
    label: t('epinio.namespace.tableHeaders.serviceInstanceCount'),
    formatter: (_v: any, row: Namespace) => {
      if (!row.services || row.services.length === 0) {
        return '0';
      }
      const link = '';
      const onLinkClick = (e: Event) => {
        e.preventDefault();
        store.setSelected([row.meta.name]);
        router.push(link);
      };
      const a = document.createElement('a');
      a.href = router.resolve(link).href;
      a.addEventListener('click', onLinkClick);
      a.textContent = row.services.length.toString();
      return a;
    }
  },
  {
    field: 'meta.createdAt',
    label: t('epinio.namespace.tableHeaders.age'),
    formatter: 'age'
  }
];

const setTableRef = (el: any) => {
  if (el) {
    tableEl.value = el;
    el.renderActions = attachActionMenu;
  }
};

</script>

<template>
  <div id="modal-container-element">
    <div class="heading">
      <h1>{{ t('typeLabel.withoutCount.namespaces') }}</h1>
      <div class="actions">
        <trailhand-button
          v-if="canCreateNamespace"
          variant="primary"
          @click="openCreateModal"
        >
          {{ t('generic.create') }}
        </trailhand-button>
        <trailhand-text-input
          :value="searchQuery"
          :placeholder="t('generic.search')"
          @text-input-change="(e: CustomEvent) => searchQuery = e.detail.value"
        ></trailhand-text-input>
      </div>
    </div>
    <trailhand-banner
      v-if="isErrorNamespaces"
      variant="error"
      :description="namespacesError?.message || t('epinio.namespace.errors.fetch')"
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
      :server-side="true"
      :total-items="namespaces?.totalItems ?? 0"
      :current-page="requestParams.page"
      :loading="isLoadingNamespaces"
      :searchable="false"
      key-field="id"
      @page-change="(e: CustomEvent) => { requestParams.page = e.detail.page; }"
      @column-sort="(e: CustomEvent) => { requestParams.sort = DEFAULT_SORT_FIELD_MAP[e.detail.columnField]; requestParams.sortDir = e.detail.sortDirection; requestParams.page = 1; }"
    />
    <NamespaceModal ref="namespaceModal"/>
    <NamespaceDeleteModal ref="namespaceDeleteModal"/>
  </div>
</template>

<style lang='scss' scoped>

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

</style>

