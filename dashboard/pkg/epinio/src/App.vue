<script setup lang="ts">
import NotificationToaster from './components/shared/NotificationToaster.vue';
</script>

<template>
  <div>
    <RouterView />
    <NotificationToaster />
  </div>
</template>
