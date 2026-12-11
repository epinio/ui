<script setup lang="ts">
/**
 * Dex popup callback route (/epinio/auth/verify/).
 *
 * Extension (Rancher): oidc-client signinPopup lands here with ?code&state —
 * must call dexRedirect so the popup completes.
 * Standalone / server-session: after EPINIO-837, /me may already succeed via
 * EPINIO_SESSION; otherwise start server OIDC.
 */
import { onMounted, ref } from 'vue';
import { useStore } from 'vuex';
import Banner from '@components/Banner/Banner.vue';
import epinioAuth from '../../utils/auth';
import { dashboardUrl } from '../../utils/embedded-helpers';

const store = useStore();
const error = ref<string>('');

onMounted(async() => {
  const query = store.$router.currentRoute._value.query;
  const {
    error: routeError,
    error_description: errorDescription,
    code,
    state,
  } = query;

  error.value = errorDescription || routeError;

  if (error.value) {
    console.error('Dex indicates failure', error.value);

    return;
  }

  // Extension Dex popup: complete oidc-client before any server-flow fallback.
  if (code && state) {
    const dexUrl = sessionStorage.getItem('epinio-dex-url');

    if (!dexUrl) {
      error.value = 'Missing Dex URL for popup callback (epinio-dex-url). Restart login from the extension.';
      console.error(error.value);

      return;
    }

    try {
      await epinioAuth.dexRedirect(store.$router.currentRoute, {
        dexUrl,
        dashboardUrl: dashboardUrl(),
      });
    } catch (e: any) {
      console.error('Dex popup callback failed', e);
      error.value = e?.message || 'Dex login failed';
    }

    return;
  }

  try {
    const me = await fetch('/api/v1/me', { credentials: 'include' });

    if (me.ok) {
      await epinioAuth.syncShellSession();
      await store.dispatch('auth/getUserPrincipal');
      store.$router.replace('/');

      return;
    }
  } catch {
    // fall through
  }

  // Standalone: no popup params and no server session — start server OIDC.
  window.location.assign('/api/v1/auth/oidc/start');
});
</script>

<template>
  <main class="main-layout">
    <Banner
      v-if="error"
      color="error"
      :label="error"
    />
    <h1 class="text-center mt-50">
      Logging In&hellip;
    </h1>
  </main>
</template>
