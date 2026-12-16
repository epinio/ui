<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useNotificationsStore } from '../../../store/notifications';

const store = useNotificationsStore();
const toaster = ref<HTMLElement | null>(null);

// Modals and the drawer use <dialog>, which renders in the browser's top layer above any z-index.
// A manual popover lives in the top layer too, and showing it again moves it to the top,
// so a new toast always lands above whatever modal is open.
// The store replaces the toasts array on every change, so this sees each add and dismiss.
watch(() => store.toasts, async (toasts, previous = []) => {
  await nextTick();

  const el = toaster.value;

  if (!el) return;

  const isOpen = el.matches(':popover-open');

  if (toasts.length === 0) {
    if (isOpen) el.hidePopover();

    return;
  }

  // Re-raise only for a toast that wasn't there before. Checking the length instead
  // misses new toasts at the cap, where the oldest is dropped as the newest arrives.
  const newest = toasts[0];
  const isNew = !previous.some((t) => t.id === newest.id);

  if (isNew) {
    if (isOpen) el.hidePopover();
    el.showPopover();
  }
});
</script>

<template>
  <div ref="toaster" class="toaster" popover="manual">
    <trailhand-toast
      v-for="toast in store.toasts"
      :key="toast.id"
      :variant="toast.level"
      :title="toast.title"
      :description="toast.message ?? ''"
      @toast-dismiss="(e: CustomEvent) => store.dismissToast(toast.id, e.detail.reason)"
    ></trailhand-toast>
  </div>
</template>

<style lang="scss" scoped>
// Undo the browser's default popover box (centered, bordered, opaque)
.toaster {
  inset: 1rem 1rem auto auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: visible;

  // Only set display while open, or it would override the browser hiding a closed popover
  &:popover-open {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
}
</style>
