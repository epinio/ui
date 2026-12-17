<script setup lang="ts">
import { ref, watchEffect, onMounted } from 'vue';
import { useRouter } from 'vue-router';

import { authApi } from '../../api/auth';
import { clusterApi } from '../../api/cluster';
import { createEpinioClient } from '../../api/client';
import { toClusterInfo } from '../../models/cluster/mappers';
import { ClusterInfo } from '../../models/cluster/ui-types';
import { t } from '../i18n';
import logo from '../assets/images/logo-epinio.svg';

const router = useRouter();

const PROVIDER_TYPES = {
  LOCAL: 'local',
  DEX:   'dex',
};

const username = ref<string>('');
const password = ref<string>('');
const selectedAuthType = ref<string>('');
const loggingIn = ref<boolean>(false);
const errorMessage = ref<string>('');
const epinioClient = createEpinioClient(false);
const clusterInfo = ref<ClusterInfo | null>(null);

onMounted(async () => {
  try {
    const apiClusterInfo = await clusterApi(epinioClient).getInfo();
    clusterInfo.value = toClusterInfo(apiClusterInfo);
  } catch (err) {
    console.error('Failed to fetch cluster info:', err);
  }
});

watchEffect(() => {
//   if (!cluster.value?.oidcEnabled) {
//     selectedAuthType.value = PROVIDER_TYPES.LOCAL;
//   } else {
    selectedAuthType.value = PROVIDER_TYPES.DEX;
//   }
});

const selectType = (type: string) => {
  errorMessage.value = '';
  selectedAuthType.value = type as string;
}

const login = async (provider: string) => {
  loggingIn.value = true;
  errorMessage.value = '';

  try {
    switch (provider) {
      case PROVIDER_TYPES.LOCAL: {
        const missing = [
          !username.value && t('epinio.login.username'),
          !password.value && t('epinio.login.password'),
        ].filter(Boolean);

        if (missing.length) {
          throw new Error(t('epinio.login.required', { fields: missing.join(' / ') }));
        }

        await authApi(epinioClient).login({ username: username.value, password: password.value });
        break;
      }
      case PROVIDER_TYPES.DEX:
        // await epinioAuth.login(cluster.value!.createAuthConfig(EpinioAuthTypes.DEX));
        break;
    }
    router.push({ name: 'dashboard' });
  } catch (err: any) {
    errorMessage.value = err?.message || t('epinio.login.failed');
  }

  loggingIn.value = false;
}
</script>

<template>
  <div class="login-page">
    <trailhand-form-card class="login-card" shadow>
      <div class="login-header">
        <div class="brand">
          <img :src="logo" alt="" width="48" height="40" />
          <span class="wordmark">EPINIO</span>
        </div>
        <h1>{{ t('epinio.login.title') }}</h1>
        <p class="tagline">{{ t('epinio.login.tagline') }}</p>
      </div>

      <trailhand-banner
        v-if="errorMessage"
        variant="error"
        :description="errorMessage"
        :dismissable="true"
        @banner-dismiss="errorMessage = ''"
      />

      <form
        class="login-form"
        @submit.prevent="!loggingIn && login(PROVIDER_TYPES.LOCAL)"
      >
        <trailhand-text-input
          id="username"
          :value="username"
          :label="t('epinio.login.username')"
          :required="true"
          size="large"
          autocomplete="username"
          @text-input-change="(e: CustomEvent) => username = e.detail.value"
        />
        <trailhand-text-input
          id="password"
          :value="password"
          :label="t('epinio.login.password')"
          :required="true"
          size="large"
          type="password"
          autocomplete="current-password"
          @text-input-change="(e: CustomEvent) => password = e.detail.value"
        />
        <trailhand-button
          class="login-submit"
          size="large"
          :disabled="loggingIn"
          type="submit"
          @keydown.enter.prevent="!loggingIn && login(PROVIDER_TYPES.LOCAL)"
        >
          {{ loggingIn
            ? t('epinio.login.loggingIn')
            : t(clusterInfo && clusterInfo.oidcEnabled ? 'epinio.login.loginWithLocal' : 'epinio.login.login') }}
        </trailhand-button>
      </form>

      <div
        v-if="clusterInfo && clusterInfo.oidcEnabled"
        class="login-provider"
      >
        <span class="divider">{{ t('epinio.login.or') }}</span>
        <trailhand-button
          variant="secondary"
          size="medium"
          :disabled="loggingIn"
          type="button"
          @button-click="!loggingIn && login(PROVIDER_TYPES.DEX)"
          @keydown.enter.prevent="!loggingIn && selectType(PROVIDER_TYPES.DEX)"
        >
          {{ t('epinio.login.useGenericProvider', {}) }}
        </trailhand-button>
      </div>

      <p class="login-footer">
        {{ t('epinio.login.newToEpinio') }}
        <a href="https://docs.epinio.io" target="_blank" rel="noopener noreferrer">{{ t('epinio.login.readDocs') }}</a>
      </p>
    </trailhand-form-card>
  </div>
</template>

<style lang="scss" scoped>
.login-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: 1.5rem;
  box-sizing: border-box;
  background: #003366 url('../assets/images/login-background.svg') center / cover no-repeat;
  color: var(--th-color-text-primary);
}

.login-card {
  width: 100%;
  max-width: 440px;
  --th-form-card-shadow-bg: var(--th-color-background);
  --th-form-card-padding: 2.75rem 2.5rem 2rem;
  --th-form-card-radius: 12px;
  --th-form-card-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
  --th-form-card-gap: 1.5rem;
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;

  .brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }

  .wordmark {
    font-size: 2rem;
    font-weight: 700;
    color: #0086ff;
    letter-spacing: 0.02em;
  }

  h1 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
  }

  .tagline {
    margin: 0;
    font-size: 0.875rem;
    color: var(--th-color-text-secondary);
  }
}

.login-footer {
  margin: 0;
  text-align: center;
  font-size: 0.8125rem;
  color: var(--th-color-text-secondary);

  a {
    color: #0086ff;
    font-weight: 600;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;

  trailhand-text-input {
    width: 100%;
  }
}

.login-submit {
  width: 100%;
  margin-top: 0.25rem;
}

.login-provider {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;

  .divider {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    font-size: 0.75rem;
    text-transform: uppercase;
    color: var(--th-color-text-secondary);

    &::before,
    &::after {
      content: '';
      flex: 1;
      border-top: 1px solid var(--th-color-border);
    }
  }
}

// Phones: the card takes the full width (minus a small gutter) at full text
// size, so the fields stay large and easy to tap.
@media (max-width: 600px) {
  .login-page {
    padding: 0.75rem;
  }

  .login-card {
    max-width: none;
    --th-form-card-padding: 2.5rem 1.5rem 2rem;
  }
}

// Very small phones: thinner gutter and padding to keep the fields wide.
@media (max-width: 360px) {
  .login-page {
    padding: 0.5rem;
  }

  .login-card {
    --th-form-card-padding: 2rem 1rem 1.5rem;
  }
}

// Short screens (landscape phones): start at the top so the card can scroll
// instead of being clipped by vertical centering.
@media (max-height: 640px) {
  .login-page {
    align-items: flex-start;
  }
}
</style>
