import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';

const STORAGE_KEY = 'epinio:selected-namespaces';

function readSaved(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'string') : [];
  } catch {
    return []; // storage unavailable or corrupt: start with no selection
  }
}

/**
 * Client state only: which namespaces the user has chosen to filter by.
 * The list of namespaces itself lives in TanStack Query.
 */
export const useNamespaceStore = defineStore('namespaces', () => {
  const selected = ref<string[]>(readSaved()); // empty means "all namespaces"

  const isFiltering = computed(() => selected.value.length > 0);

  /** For client-side filtering: items.filter((i) => store.matches(i.namespace)) */
  function matches(namespace: string) {
    return !isFiltering.value || selected.value.includes(namespace);
  }

  /** Replaces the selection. Sorted and de-duplicated so the same set is always the same query key */
  function setSelected(names: string[]) {
    selected.value = [...new Set(names)].sort();
  }

  function toggle(namespace: string) {
    setSelected(
      selected.value.includes(namespace)
        ? selected.value.filter((n) => n !== namespace)
        : [...selected.value, namespace],
    );
  }

  function clear() {
    selected.value = [];
  }

  /**
   * Drops selections for namespaces that no longer exist (e.g. deleted since last visit).
   * Only call this with a successfully loaded list; an empty list from a failed query would wipe the selection.
   */
  function prune(existing: string[]) {
    const keep = selected.value.filter((n) => existing.includes(n));

    if (keep.length !== selected.value.length) selected.value = keep;
  }

  // Remember the selection across reloads
  watch(selected, (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // storage can be blocked; the filter just won't persist
    }
  });

  return { selected, isFiltering, matches, setSelected, toggle, clear, prune };
});