<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SideNav, { type NavItem } from '../components/shared/SideNav.vue';
import TopBar from '../components/shared/TopBar.vue';
import EpinioDock from '../components/shared/EpinioDock.vue';

const route = useRoute();
const router = useRouter();

// Placeholders: replace with your real sections. Each id must match a route name
// so that select -> router.push and route.name -> activeId stay in sync.
const items: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'gauge' },
  { id: 'applications', label: 'Applications', icon: 'table'},
  { id: 'namespaces', label: 'Namespaces', icon: 'list'},
  {
    id: 'services',
    label: 'Services',
    icon: 'rocket',
    children: [
      { id: 'instances', label: 'Instances', icon: 'database' },
      { id: 'catalog', label: 'Catalog', icon: 'shoppingBag' },
    ],
  },
  {
    id: 'advanced',
    label: 'Advanced',
    icon: 'folderPlus',
    children: [
      { id: 'configurations', label: 'Configurations', icon: 'sliders' },
      { id: 'charts', label: 'Application Charts', icon: 'chartLine' },
      { id: 'images', label: 'Builder Images', icon: 'hammer' },
      { id: 'gitconfigs', label: 'Git Configurations', icon: 'codeBranch' },
    ],
  },
    {
    id: 'system',
    label: 'System',
    icon: 'gears',
    children: [
      { id: 'about', label: 'About', icon: 'info' },
    ],
  },
];

const activeId = computed(() => route.name?.toString() ?? null);

function onSelect(item: { id: string }) {
  router.push({ name: item.id });
}
</script>

<template>
  <div class="layout">
    <TopBar />

    <SideNav class="layout-nav" :items="items" :active-id="activeId" @select="onSelect" />

    <main class="page-content">
      <RouterView />
    </main>
    <EpinioDock class="layout-dock" />
  </div>
</template>

<style lang="scss" scoped>
.layout {
  --layout-topbar-height: 3.25rem;

  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  // The dock row is auto so it follows trailhand-dock's own height, and
  // collapses to 0 when the dock is closed (display: none).
  grid-template-rows: var(--layout-topbar-height) minmax(0, 1fr) auto;
  grid-template-areas:
    'topbar topbar'
    'nav    content'
    'dock   dock';
  height: 100vh;
  height: 100dvh; // accounts for mobile browser chrome where supported
  background: var(--th-color-background);
  color: var(--th-color-text-primary);
}

// Class on a child component lands on its root element, so this positions the nav in the grid
.layout-nav {
  grid-area: nav;
  min-height: 0;
  border-right: 1px solid var(--th-color-border);
}

.layout-dock {
  grid-area: dock;
  min-width: 0;
}

.page-content {
  grid-area: content;
  min-width: 0;
  min-height: 0;
  overflow: auto; // only the page content scrolls; top bar and nav stay put
  padding: 1.5rem;
}
</style>