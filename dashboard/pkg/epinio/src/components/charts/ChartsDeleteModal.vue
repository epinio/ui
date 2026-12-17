<script setup lang="ts">
import { ref } from 'vue';
import { useDeleteAppChart } from '../../../queries/useAppChartsMutations';
import { AppChart } from '../../../models/appcharts/ui-types';
import { t } from '../../i18n';
import { useNotificationsStore } from '../../../store/notifications';

const notify = useNotificationsStore();

const showDeleteModal = ref<boolean>(false);
const chartToDelete = ref<AppChart | null>(null);
const hasAssociatedApps = ref<boolean>(false);

const {mutate: deleteAppChart, isPending: isDeletingAppChart, isError: deleteAppChartError, error: deleteAppChartErrorData} = useDeleteAppChart( handleSuccess);

function openDelete(row: AppChart) {
  chartToDelete.value = row;
  showDeleteModal.value = true;
  hasAssociatedApps.value = !!row.boundApps;
}

function closeDelete() {
showDeleteModal.value = false;
hasAssociatedApps.value = false;
chartToDelete.value = null;
}

async function onSubmitDelete() {
    if (!chartToDelete.value) {
        return;
    }
    const chartName = chartToDelete.value.meta.name;
    deleteAppChart({ name: chartName });
}

function handleSuccess() {
    notify.success({
        title:   t('epinio.growl.appCharts.delete.success.title'),
        message: t('epinio.growl.appCharts.delete.success.message', { name: chartToDelete.value?.meta.name }),
    });
    emit('deleted');
    closeDelete();
};

defineExpose({
  openDelete
});
const emit = defineEmits(['deleted']);
</script> 

<template>
    <trailhand-modal
        :open.prop="showDeleteModal"
        title="Are you sure?"
        :show-dismiss-button="true"
        @modal-close="closeDelete"
    >
        <div class="modal-content">
        <p>You are attempting to delete the Chart <strong>{{ chartToDelete?.meta.name }}</strong>.</p>
        <p>Are you sure you want to proceed?</p>
        <trailhand-banner v-if="hasAssociatedApps" variant="warning" description="This chart is currently associated with one or more applications. Deleting it will prevent future rebuilds." />
        <trailhand-banner
            v-if="deleteAppChartError"
            variant="error"
            :description="deleteAppChartErrorData?.message || t('epinio.appCharts.errors.delete')"
        />
        </div>
        <div slot="footer" class="modal-footer">
        <trailhand-button variant="secondary" class="mr-10" @button-click="closeDelete"
            >Cancel</trailhand-button
        >
        <trailhand-button :disabled="isDeletingAppChart" variant="destructive" @button-click="onSubmitDelete"
            >{{ isDeletingAppChart ? t('generic.deleting') : t('generic.delete') }}</trailhand-button
        >
        </div>
    </trailhand-modal>
</template>

<style lang="scss" scoped>
.modal-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 500px;
  max-width: 100%;
}
</style>