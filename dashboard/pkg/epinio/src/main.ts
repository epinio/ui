import { createApp } from 'vue';
import { VueQueryPlugin } from '@tanstack/vue-query';
import { createPinia } from 'pinia';
import { epinioQueryClient } from '../api/queryClient';
import App from './App.vue';
import router from './router';
import i18n from './i18n';
import '@krumio/trailhand-ui';
import './assets/styles/overrides.scss';


createApp(App)
  .use(router)
  .use(VueQueryPlugin, { queryClient: epinioQueryClient })
  .use(createPinia())
  .use(i18n)
  .mount('#app');