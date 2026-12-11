<script lang="ts">
export interface NavChild {
  id: string;
  label: string;
  /** Passed to <trailhand-icon name="..."> */
  icon?: string;
}

export interface NavItem extends NavChild {
  /** One level only. If present, the item becomes a dropdown and is not selectable itself */
  children?: NavChild[];
}
</script>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  items: NavItem[];
  /** id of the currently active leaf item; its parent group opens automatically */
  activeId?: string | null;
}>();

const emit = defineEmits<{ (e: 'select', item: NavChild): void }>();

const openIds = ref<Record<string, boolean>>({});

// Open the group that holds the active item, e.g. after a deep link or reload
watch(
  () => props.activeId,
  (id) => {
    const group = id ? props.items.find((g) => g.children?.some((c) => c.id === id)) : undefined;
    if (group) openIds.value = { ...openIds.value, [group.id]: true };
  },
  { immediate: true },
);

function toggle(group: NavItem) {
  openIds.value = { ...openIds.value, [group.id]: !openIds.value[group.id] };
}

function hasActiveChild(group: NavItem) {
  return !!group.children?.some((c) => c.id === props.activeId);
}
</script>

<template>
  <nav class="sidenav" aria-label="Main">
    <ul class="sn-list">
      <li v-for="item in items" :key="item.id">
        <!-- Dropdown group -->
        <template v-if="item.children?.length">
          <button
            type="button"
            class="sn-row"
            :class="{ 'has-active-child': hasActiveChild(item) }"
            :aria-expanded="!!openIds[item.id]"
            :aria-controls="`sn-panel-${item.id}`"
            @click="toggle(item)"
          >
            <span class="sn-icon" aria-hidden="true">
              <trailhand-icon v-if="item.icon" :name="item.icon" />
            </span>
            <span class="sn-label">{{ item.label }}</span>
            <svg
              class="sn-chevron"
              :class="{ 'is-open': openIds[item.id] }"
              viewBox="0 0 16 16"
              width="14"
              height="14"
              aria-hidden="true"
            >
              <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <div :id="`sn-panel-${item.id}`" class="sn-panel" :class="{ 'is-open': openIds[item.id] }">
            <ul class="sn-sublist">
              <li v-for="child in item.children" :key="child.id">
                <button
                  type="button"
                  class="sn-row"
                  :class="{ 'is-active': child.id === activeId }"
                  :aria-current="child.id === activeId ? 'page' : undefined"
                  @click="emit('select', child)"
                >
                  <span class="sn-icon" aria-hidden="true">
                    <trailhand-icon v-if="child.icon" :name="child.icon" />
                  </span>
                  <span class="sn-label">{{ child.label }}</span>
                </button>
              </li>
            </ul>
          </div>
        </template>

        <!-- Plain option -->
        <button
          v-else
          type="button"
          class="sn-row"
          :class="{ 'is-active': item.id === activeId }"
          :aria-current="item.id === activeId ? 'page' : undefined"
          @click="emit('select', item)"
        >
          <span class="sn-icon" aria-hidden="true">
            <trailhand-icon v-if="item.icon" :name="item.icon" />
          </span>
          <span class="sn-label">{{ item.label }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* Colors come from the global --th-* tokens, so light/dark follows [data-theme] */
.sidenav {
  --sn-width: 15rem;

  box-sizing: border-box;
  width: var(--sn-width);
  height: 100%;
  padding: 0.75rem 0.5rem;
  overflow-y: auto;
  background: var(--th-color-background-muted);
  color: var(--th-color-text-primary);
  font: inherit;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.sn-list > li + li {
  margin-top: 0.125rem;
}

.sn-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  padding: 0.5rem 0.625rem;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.sn-row:hover {
  background: var(--th-color-background-hover);
}

.sn-row:focus-visible {
  outline: 2px solid var(--th-color-primary-outline);
  outline-offset: -2px;
}

/* Fixed icon column keeps labels aligned even when an item has no icon */
.sn-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  color: var(--th-color-text-secondary);
}

.sn-icon trailhand-icon {
  display: block;
  width: 1.125rem;
  height: 1.125rem;
  font-size: 1.125rem;
}

.sn-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sn-chevron {
  flex: none;
  color: var(--th-color-text-secondary);
  transition: transform 0.2s ease;
}

.sn-chevron.is-open {
  transform: rotate(90deg);
}

/* A collapsed group still shows that it contains the current page */
.has-active-child {
  font-weight: 600;
}

.has-active-child .sn-icon {
  color: var(--th-color-primary-outline);
}

/* Keep after :hover so the active row does not change on hover */
.sn-row.is-active {
  background: var(--th-color-primary-fill);
  color: var(--th-color-text-primary);
  font-weight: 600;
}

.sn-row.is-active .sn-icon {
  color: var(--th-color-primary-outline);
}

/* Sub-options: animated height, hidden from tab order and screen readers when closed */
.sn-panel {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition: grid-template-rows 0.2s ease, visibility 0s linear 0.2s;
}

.sn-panel.is-open {
  grid-template-rows: 1fr;
  visibility: visible;
  transition-delay: 0s;
}

.sn-sublist {
  min-height: 0;
  overflow: hidden;
  /* margin-left: 1.19rem;
  padding-left: 0.5rem;
  border-left: 1px solid color-mix(in srgb, var(--th-color-text-muted) 40%, transparent); */
}

.sn-panel.is-open .sn-sublist {
  margin-top: 0.125rem;
  margin-bottom: 0.25rem;
}

.sn-sublist > li + li {
  margin-top: 0.125rem;
}

@media (prefers-reduced-motion: reduce) {
  .sn-panel,
  .sn-chevron {
    transition: none;
  }
}
</style>