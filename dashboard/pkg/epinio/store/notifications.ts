import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';

export type NotificationLevel = 'success' | 'info' | 'warning' | 'error';

/** A record of something that happened. Kept in the Notification Center. */
export interface Notification {
  id: string;
  level: NotificationLevel;
  title: string;
  message?: string;
  createdAt: number;
  read: boolean;
}

/** A short-lived popup. Info toasts have no notificationId because info isn't recorded. */
export interface Toast {
  id: string;
  level: NotificationLevel;
  title: string;
  message?: string;
  notificationId?: string;
}

export interface NotifyPayload {
  title: string;
  message?: string;
}

// One shared key for now. Switch to a per-user key once the app knows who is logged in.
const STORAGE_KEY = 'epinio:notifications';
const MAX_TOASTS = 5;
const MAX_NOTIFICATIONS = 50;
const EXPIRY_MS = 14 * 24 * 60 * 60 * 1000;

// Most severe first, for the bell's unread dot
const SEVERITY: NotificationLevel[] = ['error', 'warning', 'success', 'info'];

let nextId = 0;

// crypto.randomUUID needs a secure context, which a plain-http Epinio install isn't
function makeId() {
  nextId += 1;

  return `${ Date.now() }-${ nextId }`;
}

function readSaved(): Notification[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

    if (!Array.isArray(parsed)) return [];

    const cutoff = Date.now() - EXPIRY_MS;

    return parsed
      .filter((n) => n && typeof n.id === 'string' && typeof n.title === 'string' && n.createdAt > cutoff)
      .slice(0, MAX_NOTIFICATIONS);
  } catch {
    return []; // storage unavailable or corrupt: start empty
  }
}

export const useNotificationsStore = defineStore('notifications', () => {
  const notifications = ref<Notification[]>(readSaved()); // newest first
  const toasts = ref<Toast[]>([]); // newest first

  /** While the Notification Center is open, new notifications are recorded but not toasted. */
  const centerOpen = ref(false);

  const unreadLevel = computed<NotificationLevel | null>(() => {
    const unread = new Set(notifications.value.filter((n) => !n.read).map((n) => n.level));

    return SEVERITY.find((level) => unread.has(level)) ?? null;
  });

  function notify(level: NotificationLevel, { title, message }: NotifyPayload) {
    let notificationId: string | undefined;

    // Info is toast only, so it never shows up in the Notification Center
    if (level !== 'info') {
      notificationId = makeId();
      notifications.value = [
        { id: notificationId, level, title, message, createdAt: Date.now(), read: false },
        ...notifications.value,
      ].slice(0, MAX_NOTIFICATIONS);
    }

    if (!centerOpen.value) {
      toasts.value = [
        { id: makeId(), level, title, message, notificationId },
        ...toasts.value,
      ].slice(0, MAX_TOASTS);
    }
  }

  const success = (payload: NotifyPayload) => notify('success', payload);
  const info = (payload: NotifyPayload) => notify('info', payload);
  const warning = (payload: NotifyPayload) => notify('warning', payload);
  const error = (payload: NotifyPayload) => notify('error', payload);

  /** A user closing a toast counts as reading it. A timeout doesn't. */
  function dismissToast(id: string, reason: 'close' | 'timeout') {
    const toast = toasts.value.find((t) => t.id === id);

    toasts.value = toasts.value.filter((t) => t.id !== id);

    if (reason === 'close' && toast?.notificationId) {
      setRead(toast.notificationId, true);
    }
  }

  function setRead(id: string, read: boolean) {
    const notification = notifications.value.find((n) => n.id === id);

    if (notification) notification.read = read;
  }

  function markAllRead() {
    notifications.value.forEach((n) => {
      n.read = true;
    });
  }

  function clearAll() {
    notifications.value = [];
  }

  function setCenterOpen(open: boolean) {
    centerOpen.value = open;
  }

  // Remember the history across reloads. Deep, because read state changes in place.
  watch(notifications, (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // storage can be full or blocked; history just won't persist
    }
  }, { deep: true });

  return {
    notifications,
    toasts,
    centerOpen,
    unreadLevel,
    notify,
    success,
    info,
    warning,
    error,
    dismissToast,
    setRead,
    markAllRead,
    clearAll,
    setCenterOpen,
  };
});
