<script setup lang="ts">
import axios from 'axios';
import { useStore } from 'vuex';
import { computed, ref, watchEffect, onMounted } from 'vue';

import epinioAuth, { EpinioAuthTypes } from '../../utils/auth';
// import { stringify, exceptionToErrorsArray } from '@shell/utils/error';
import { useStandaloneCluster } from '../../queries/useCluster';
import { authApi } from '../../api/auth';
import { clusterApi } from '../../api/cluster';
import { createEpinioClient } from '../../api/client';
import { toClusterInfo } from '../../models/cluster/mappers';
import { ClusterInfo } from '../../models/cluster/ui-types';
import { useRouter } from 'vue-router';

// import { Banner } from '@components/Banner';

const store = useStore();
const router = useRouter();

const PROVIDER_TYPES = {
  LOCAL: 'local',
  DEX:   'dex',
};

const username = ref<string>('');
const password = ref<string>('');
const selectedAuthType = ref<string>('');
const loggingIn = ref<boolean>(false);
// const cluster = ref<EpinioCluster | null>(null);
const epinioClient = createEpinioClient(false);
const clusterInfo = ref<ClusterInfo | null>(null);

let errors: Error[] = [];
let selectedTab: string;

// const {data: cluster} = useStandaloneCluster()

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
  errors = [];
  selectedAuthType.value = type as string;
}

const login = async (provider: string) => {
  console.log('login: ', provider);
  loggingIn.value = true;
  
  errors = [];

  try {
    switch (provider) {
      case PROVIDER_TYPES.LOCAL:
        if (!username.value) {
          errors.push(new Error('Username'));
        }
        if (!password.value) {
          errors.push(new Error('Password'));
        }
        if (errors.length) {
          throw new Error(`${ errors.join('/') } Required`);
        }

        console.log('attempting local login');
        await authApi(epinioClient).login({ username: username.value, password: password.value });
        break;
      case PROVIDER_TYPES.DEX:
        console.log('attempting dex login');
        // await epinioAuth.login(cluster.value!.createAuthConfig(EpinioAuthTypes.DEX));
        break;
    }
    router.push({ name: 'dashboard' });

  } catch (err) {

  }

  loggingIn.value = false;
}

</script>

<template>
      <div
        class="local"
      >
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
            style="width: 100%;"
            @text-input-change="(e: CustomEvent) => username = e.detail.value"
          />
          <trailhand-text-input
            id="password"
            :value="password"
            :label="t('epinio.login.password')"
            :required="true"
            size="large"
            style="width: 100%;"
            type="password"
            @text-input-change="(e: CustomEvent) => password = e.detail.value"
          />
          <trailhand-button
            size="medium"
            :disabled="loggingIn"
            type="submit"
            @keydown.enter.prevent="!loggingIn && login(PROVIDER_TYPES.LOCAL)"
          >
            {{ t(clusterInfo && clusterInfo.oidcEnabled ? 'epinio.login.loginWithLocal' : 'epinio.login.login') }}
          </trailhand-button>
        </form>
      </div>
      <div
        v-if="clusterInfo && clusterInfo.oidcEnabled"
        class="mt-20 text-center"
      >
        <trailhand-button
          variant="secondary"
          size="small"
          :disabled="loggingIn"
          type="button"
          @button-click="!loggingIn && login(PROVIDER_TYPES.DEX)"
          @keydown.enter.prevent="!loggingIn && selectType(PROVIDER_TYPES.DEX)"
        >
          {{ t('epinio.login.useGenericProvider', {}) }}
        </trailhand-button>
      </div>
</template>

<style lang='scss' scoped>
$min-width: 400px;
.modal-content {
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 240px;

  .login-form {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    width: 100%;
  }

  .banner {
    min-width: $min-width;
  }

  .local {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;

    .labeled-input, .password {
      min-width: $min-width;
    }
  }
}
</style>
