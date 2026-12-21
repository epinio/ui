<script setup lang="ts">
import { isDark, setTheme } from '../../theme';
</script>

<template>
  <trailhand-toggle-switch
    :checked="isDark"
    left-label="Light"
    right-label="Dark"
    @toggle-change="(e: CustomEvent<{ checked: boolean }>) => setTheme(e.detail.checked)"
  />
</template>
