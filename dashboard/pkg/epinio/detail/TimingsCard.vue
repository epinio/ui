<script setup lang="ts">
import { useStore } from 'vuex';
import { App } from '../models/application/ui-types';

const props = defineProps<{
  application: App;
}>();

const store = useStore();
const t = store.getters['i18n/t'];

</script>

<template>

    <trailhand-card 
        variant="info" 
        class="dashboard-card"
        v-if="!!application.lastBuild || !!application.lastDeploy"
    >
        <div slot="title">
            <p>{{ t('epinio.applications.detail.timings.title') }}</p>
            <div class="timings-container">
                <table class="mt-15">
                    <tbody>
                        <tr v-if="!!application.lastBuild">
                            <td>{{ t('epinio.applications.detail.timings.build') }}</td>
                            <td>{{ application.lastBuild.durationMs }} ms</td>
                        </tr>
                        <tr v-if="!!application.lastDeploy">
                            <td>{{ t('epinio.applications.detail.timings.deploy') }}</td>
                            <td>{{ application.lastDeploy.durationMs }} ms</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
        </div>
    </trailhand-card>
</template>

<style lang="scss" scoped>

.timings-container {
  display: flex;
  width: 100%;

  table {
    width: 50%;
  }
}

</style>
