import { createApp } from 'vue';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { epinioQueryClient } from '../api/queryClient';
import App from './App.vue';
import router from './router';
import i18n from './i18n';
import { initTheme } from './theme';
import '@krumio/trailhand-ui';
import './assets/styles/overrides.scss';

initTheme();

createApp(App)
  .use(router)
  .use(VueQueryPlugin, { queryClient: epinioQueryClient })
  .use(createPinia())
  .use(i18n)
  .mount('#app');