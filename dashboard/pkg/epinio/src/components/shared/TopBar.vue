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
import NotificationCenter from './NotificationCenter.vue';
import ThemeToggle from './ThemeToggle.vue';
import { useNotificationsStore, type NotificationLevel } from '../../../store/notifications';

// Temporary: dev-only button for testing toasts until the create/edit/delete flows work again
const isDev = import.meta.env.DEV;
const notify = useNotificationsStore();
const testLevels: NotificationLevel[] = ['success', 'error', 'warning', 'info'];
let testCount = 0;

function sendTestNotification(e: CustomEvent) {
  const level = testLevels[testCount % testLevels.length];

  testCount += 1;
  const n = testCount;
  const send = () => notify.notify(level, { title: `Test ${ level } ${ n }`, message: `This is test notification #${ n }.` });

  // Shift+click waits 3s, so there's time to open a modal and check the toast lands above it
  const shiftKey = (e.detail?.originalEvent as MouseEvent | undefined)?.shiftKey;

  if (shiftKey) {
    setTimeout(send, 3000);
  } else {
    send();
  }
}
import logo from "../../assets/images/logo-epinio.svg";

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
      <div class="epinio">
        <img :src="logo" alt="Epinio Logo" width="30" />
        <span class="topbar-title">EPINIO</span>
      </div>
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
        <ThemeToggle />
        <NotificationCenter />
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
  padding: 0.5rem 1rem;
  background: var(--th-color-background);
  border-bottom: 1px solid var(--th-color-border);

  .epinio {
    display: flex;
    align-items: center;
    gap: 8px;

    .topbar-title {
      font-weight: 600;
      font-size: large;
      color: var(--th-color-primary)
    }
  }

  .topbar-actions {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
}
</style>