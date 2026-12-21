<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { t } from '../../i18n';
import { useNotificationsStore, type NotificationLevel } from '../../../store/notifications';

const store = useNotificationsStore();
const { notifications, unreadLevel } = storeToRefs(store);

const open = ref(false);

const ICONS: Record<NotificationLevel, string> = {
  success: 'circleCheck',
  info:    'info',
  warning: 'warning',
  error:   'error',
};

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

// Recomputed on each render, which happens every time the drawer opens
function age(createdAt: number) {
  const seconds = Math.round((createdAt - Date.now()) / 1000);
  const abs = Math.abs(seconds);

  if (abs < 60) return relative.format(seconds, 'second');
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour');

  return relative.format(Math.round(seconds / 86400), 'day');
}

function onOpen() {
  store.setCenterOpen(true);
}

function onClose() {
  open.value = false;
  store.setCenterOpen(false);
}

// If the top bar unmounts with the drawer open (e.g. a redirect to login), drawer-close may
// never reach us. Without this, centerOpen would stay true and suppress every toast after.
onUnmounted(() => store.setCenterOpen(false));
</script>

<template>
  <button
    type="button"
    class="bell"
    :aria-label="unreadLevel ? t('epinio.notifications.openUnread') : t('epinio.notifications.open')"
    @click="open = true"
  >
    <trailhand-icon name="bell"></trailhand-icon>
    <span v-if="unreadLevel" class="bell-dot" :class="`level-${ unreadLevel }`"></span>
  </button>

  <trailhand-drawer
    :open="open"
    side="right"
    @drawer-open="onOpen"
    @drawer-close="onClose"
  >
    <div slot="header" class="center-header">
      <h2 class="center-title">{{ t('epinio.notifications.title') }}</h2>
      <div v-if="notifications.length" class="center-actions">
        <button
          type="button"
          class="icon-action"
          :title="t('epinio.notifications.markAllRead')"
          :aria-label="t('epinio.notifications.markAllRead')"
          :disabled="!unreadLevel"
          @click="store.markAllRead()"
        >
          <trailhand-icon name="envelopeOpen"></trailhand-icon>
        </button>
        <button
          type="button"
          class="icon-action"
          :title="t('epinio.notifications.clearAll')"
          :aria-label="t('epinio.notifications.clearAll')"
          @click="store.clearAll()"
        >
          <trailhand-icon name="trash"></trailhand-icon>
        </button>
      </div>
    </div>

    <ul v-if="notifications.length" class="list">
      <li
        v-for="n in notifications"
        :key="n.id"
        class="item"
        :class="{ unread: !n.read }"
      >
        <trailhand-icon :name="ICONS[n.level]" class="item-icon" :class="`level-${ n.level }`"></trailhand-icon>
        <div class="item-body">
          <div class="item-title">{{ n.title }}</div>
          <p v-if="n.message" class="item-message">{{ n.message }}</p>
          <span class="item-age">{{ age(n.createdAt) }}</span>
        </div>
        <button
          type="button"
          class="read-toggle"
          :aria-label="n.read ? t('epinio.notifications.markUnread') : t('epinio.notifications.markRead')"
          @click="store.setRead(n.id, !n.read)"
        >
          <span class="read-dot"></span>
        </button>
      </li>
    </ul>
    <p v-else class="empty">{{ t('epinio.notifications.empty') }}</p>
  </trailhand-drawer>
</template>

<style lang="scss" scoped>
// Base variant colors, not the *-outline tokens: those are the same in light
// mode but switch to near-white pastels in dark mode.
.level-success { color: var(--th-color-green); }
.level-info { color: var(--th-color-blue); }
.level-warning { color: var(--th-color-yellow); }
.level-error { color: var(--th-color-red); }

.bell {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  font-size: 1.125rem;
  color: var(--th-color-text-primary);
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    background: var(--th-color-background-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--th-color-primary);
  }
}

.bell-dot {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 2px var(--th-color-background);
}

.center-header {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.center-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 500;
}

.center-actions {
  display: flex;
  gap: 0.25rem;
}

.icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  font-size: 1rem;
  color: var(--th-color-primary);
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--th-color-background-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--th-color-primary);
  }

  &:disabled {
    color: var(--th-color-text-secondary);
    cursor: default;
  }
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: flex;
  gap: 0.75rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--th-color-border);
}

.item-icon {
  flex: none;
  margin-top: 0.25rem;
}

.item-body {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.item-title {
  color: var(--th-color-text-primary);

  .unread & {
    font-weight: 600;
  }
}

.item-message {
  margin: 0.125rem 0 0;
}

.item-age {
  font-size: 0.75rem;
  color: var(--th-color-text-secondary);
}

.read-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  padding: 0;
  background: none;
  border: 0;
  border-radius: 4px;
  cursor: pointer;

  &:hover {
    background: var(--th-color-background-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--th-color-primary);
  }
}

// Filled when unread, hollow when read
.read-dot {
  width: 0.5rem;
  height: 0.5rem;
  border: 2px solid var(--th-color-primary);
  border-radius: 50%;

  .unread & {
    background: var(--th-color-primary);
  }
}

.empty {
  margin: 2rem 0;
  text-align: center;
}
</style>
