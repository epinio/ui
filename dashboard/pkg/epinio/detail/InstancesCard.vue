<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useStore } from 'vuex';
import day from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { formatSi } from '../utils/units';
import { toInstanceStats } from '../models/application/mappers';
import { AppUpdateRequest } from '../models/application/ui-types';
import { debounce } from 'lodash';
import { App, } from '../models/application/ui-types';
import { User } from '../models/user/ui-types';
import { useUpdateApplication } from '../queries/useApplicationMutations';

day.extend(relativeTime);

const props = defineProps<{
  application: App;
  user?: User;
  onInstanceChange: () => void;
}>();

const store = useStore();
const t = store.getters['i18n/t'];

// Update app mutation for increasing/decreasing instances
const { mutateAsync: updateApp, isPending: isUpdatingApp } = useUpdateApplication(store, props.onInstanceChange);

const canScaleApp = computed(() => {
  return props.user ? (props.user.permissions?.app_scale || props.user.permissions?.app_write || props.user.permissions?.app) && !!props.application.deployment : false;
});


// Data handling for instance metrics
const showMetricsUnavailable = computed(() => {
  const replicas = props.application.deployment?.replicas ?? {};
  const hasReplicas = Object.keys(replicas).length > 0;
  const allReplicasMetricsOk = hasReplicas ?
    Object.values(replicas).every((r) => r.metricsOk) : false;
  return !allReplicasMetricsOk;
});

const instanceMemory = computed(() => {
    const stats = toInstanceStats(Object.values(props.application.deployment?.replicas ?? {}), 'memoryBytes');
    const opts = {
      suffix:      'iB',
      firstSuffix: 'B',
      increment:   1024,
    };

    return {
      min: formatSi(stats.min, opts),
      max: formatSi(stats.max, opts),
      avg: formatSi(stats.avg, opts),
    };;
});

const instanceCpu = computed(() => {
  const stats = toInstanceStats(Object.values(props.application.deployment?.replicas ?? {}), 'millicpus');

  const fmt = (n: number): string => (n < 1 ? '< 1m' : `${Math.round(n)}m`);

  return {
    min:   fmt(stats.min),
    max:   fmt(stats.max),
    avg:   fmt(stats.avg),
    total: fmt(stats.total),
  };
});

// When the application data is loaded set the initial desired instances
const desiredInstances = ref<number>(props.application?.deployment?.desiredReplicas ?? 0);
watch(props.application, (newApp) => {
  desiredInstances.value = newApp?.deployment?.desiredReplicas ?? 0;
});

// Watch for changes in the desired instances and trigger the update handler
watch(desiredInstances, (newValue) => {
  onInstancesChange(newValue);
});

// Debounced handler for updating the desired instances
const onInstancesChange = debounce(async (newInstances: number) => {
  if (!props.application) {
    return;
  }

  // If the new instance count matches the current desired replicas, no update is needed
  if (newInstances === props.application.deployment?.desiredReplicas) {
    return;
  }

  const updateRequest: AppUpdateRequest = {
    appChart: props.application.configuration.appChart,
    configurations: props.application.configuration.configurations || [],
    environment: props.application.configuration.environment || {},
    routes: props.application.configuration.routes,
    replaceEnv: true,
    restart: true,
    settings: props.application.configuration.settings || null,
    instances: newInstances
  };

  updateApp({namespace: props.application.meta.namespace, app: props.application.meta.name, body: updateRequest});
}, 500);

async function updateInstances(newInstances: number) {
  desiredInstances.value = newInstances;
}

const showScaleSpinner = computed(() => isUpdatingApp.value);

</script>

<template>
    <trailhand-card variant="info" class="dashboard-card simple-box">
        <div slot="title" class="consumption-card">
            <div class="instances">
                <trailhand-progress-bar label="Instances" :value="application?.deployment?.readyReplicas" :total="desiredInstances"></trailhand-progress-bar>
                <div class="instances-controls">
                <trailhand-button v-if="canScaleApp" variant="secondary" size="small" :disabled="isUpdatingApp || desiredInstances <= 0" @button-click="updateInstances(desiredInstances - 1)">
                    <trailhand-icon name="minus" />
                </trailhand-button>
                <div
                    v-if="showScaleSpinner"
                    class="scale-instances__spinner mt-5"
                >
                    <i class="icon-spinner animate-spin" />
                </div>
                <trailhand-button v-if="canScaleApp" variant="secondary" size="small" :disabled="isUpdatingApp" @button-click="updateInstances(desiredInstances + 1)">
                    <trailhand-icon name="plus" />
                </trailhand-button>
                </div>
            </div>
            <div class="deployment__origin__row">
                <trailhand-banner
                    v-if="showMetricsUnavailable"
                    variant="warning"
                    :description="t('epinio.intro.metrics.notAvailable')"
                ></trailhand-banner>
                <div v-else-if="application?.deployment?.readyReplicas === 1" class="single-stats">
                    <table class="mt-15">
                        <tbody>
                            <tr>
                                <td>{{ t('tableHeaders.memory') }}</td>
                                <td>{{ instanceMemory.avg }}</td>
                            </tr>
                            <tr>
                                <td>{{ t('tableHeaders.cpu') }}</td>
                                <td>{{ instanceCpu.avg }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div
                    v-else
                    class="stats-table"
                >
                    <table class="mt-15">
                        <thead>
                        <tr>
                            <th />
                            <th>Min</th>
                            <th>Max</th>
                            <th>Avg</th>
                        </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>{{ t('tableHeaders.memory') }}</td>
                                <td>{{ instanceMemory.min }}</td>
                                <td>{{ instanceMemory.max }}</td>
                                <td>{{ instanceMemory.avg }}</td>
                            </tr>
                            <tr>
                                <td>{{ t('tableHeaders.cpu') }}</td>
                                <td>{{ instanceCpu.min }}</td>
                                <td>{{ instanceCpu.max }}</td>
                                <td>{{ instanceCpu.avg }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <a
                href="https://docs.epinio.io/how-to/operator/operations/monitor_with_grafana"
                target="_blank"
                class="origin-link align-self"
            >Additional Observability</a>
        </div>
    </trailhand-card>
            
</template>

<style lang="scss" scoped>

.instances {
  display: flex;
  flex-direction: column;
  gap: 10px;

  .instances-controls {
    display: flex;
    justify-content: space-between;
  }
}

.consumption-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.align-self {
    align-self: flex-end;
}

.search-container {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  margin-bottom: 1rem;
}

.simple-box-row {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  grid-gap: 10px;

  @media only screen and (max-width: map-get($breakpoints, '--viewport-9')) {
    grid-auto-flow: row;
  }
  .simple-box {
    width: 100%;
    ul {
      word-break: break-all;
    }
    &:not(:last-of-type) {
      margin-right: 20px;
    }
    .deployment__origin__row {
      display: flex;
      flex-direction: column;
      h4:first-of-type {
        font-weight: bold;
        margin-bottom: 0;
      }
      h4:last-of-type {
        word-break: break-all;
      }
      &:last-of-type {
        h4:last-of-type {
          margin-bottom: 0;
        }
      }
      thead {
        tr {
          th {
            text-align: left;
            color: var(--muted);
            font-weight: 300;
          }
        }
      }
    }

    .scale-instances {
      display: flex;
      align-items: center;

      .plus-minus {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }
  }
}

.stats-table {
  display: flex;
  width: 100%;

  table {
    width: 100%;
  }
}

.single-stats {
  display: flex;
  width: 100%;

  table {
    width: 50%;
  }
}

.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin: 12px 0;
  position: relative;

  & > div:nth-child(2) {
    display: flex;
    flex-direction: column;
    // align-items: flex-end;
  }

  h3 {
    font-size: 18px;
    font-weight: 500;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;

    li {
      list-style: none;
      font-size: 16px;
      font-weight: 500;

      span {
        font-size: 12px;
        font-weight: 600;
        color: var(--th-color-text-secondary);
      }
    }
  }

  // For the second div in stats, style the ul differently
  & > div:nth-child(2) ul {
    // align-items: flex-end;
  }

}

.scale-instances__spinner {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  color: var(--muted-text);
}

.origin-link {
  color: var(--th-color-link);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}
</style>
