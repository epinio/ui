<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { authApi } from '../../../api/auth';
import { createEpinioClient } from '../../../api/client';
import { useNamespaces } from '../../../queries/useNamespaceQueries';
import { ListResourceRequestParams, ResourceQueryOptions } from '../../../models/resource/ui-types';
import { debounce } from 'lodash';
import { useNamespaceStore } from '../../../store/namespaces';
import { storeToRefs } from 'pinia';

const router = useRouter();
const store = useNamespaceStore();
const { selected } = storeToRefs(store);

const epinioClient = createEpinioClient(false);

const namespaceRequestParams = ref<ListResourceRequestParams>({ page: 1, pageSize: 25, search: '' });
const namespaceRequestOptions = ref<ResourceQueryOptions>({ enabled: true, polling: false });
const {data: namespaces, isLoading: isLoadingNamespaces, isError: isErrorNamespaces } = useNamespaces(namespaceRequestParams, namespaceRequestOptions);

const namespaceOpts = computed(() => {
  return namespaces?.value?.items.map((ns) => ({ label: ns.meta.name, value: ns.meta.name })) || [];
});

const onNamespaceFilter = debounce((query: string) => {
  namespaceRequestParams.value.page = 1;
  namespaceRequestParams.value.search = query;
}, 500);

const handleLogout = async () => {
  try {
    await authApi(epinioClient).logout();
    router.push({ name: 'login' });
  } catch (err) {
    console.error('Failed to logout:', err);
  }
};

</script>

<template>
    <header class="topbar">
      <span class="topbar-title">Epinio</span>
      <div class="topbar-actions">
        <trailhand-dropdown
          style="width: 100%"
          :options="namespaceOpts"
          :values="selected"
          placeholder="Select a namespace"
          filterable
          multiselect
          :isLoading="isLoadingNamespaces"
          @dropdown-change="(e: CustomEvent) => {
            store.setSelected(e.detail.values);
          }"
          @dropdown-filter="(e: CustomEvent<{ filter: string }>) => { onNamespaceFilter(e.detail.filter); }"
        ></trailhand-dropdown>
        <trailhand-button
          variant="primary"
          @button-click="handleLogout"
        >
          Logout
        </trailhand-button>
      </div>
    </header>
</template>

<style lang="scss" scoped>

.topbar {
  grid-area: topbar;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0 1rem;
  background: var(--th-color-background);
  border-bottom: 1px solid var(--th-color-border);
}

.topbar-title {
  font-weight: 600;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>