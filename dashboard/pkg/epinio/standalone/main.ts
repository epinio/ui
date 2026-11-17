// standalone/main.ts
import { createApp } from 'vue';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { epinioQueryClient } from '../api/queryClient';
import App from './App.vue';
import router from './router';
import i18n from './i18n';
import '@krumio/trailhand-ui';

createApp(App)
  .use(router)
  .use(VueQueryPlugin, { queryClient: epinioQueryClient })
  .use(i18n)
  .mount('#app');