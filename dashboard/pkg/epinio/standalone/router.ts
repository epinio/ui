import { createRouter, createWebHistory } from 'vue-router';
// import routes from '../routing/epinio-routing';
import Dashboard from './Dashboard.vue';
import Login from './Login.vue';
import epinioAuth from '../utils/auth.js';
import {
  fetchStandaloneCluster,
} from '../queries/useCluster';
import { epinioQueryClient } from '../api/queryClient';
import { EpinioAuthTypes } from '../utils/auth.js';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/', 
      name: 'dashboard',
      component: Dashboard,
      meta: {
        requiresAuth: true
      }
    },
    {
      path:'/login',
      name: 'login',
      component: Login,
    }
  ],
});

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth && to.name !== 'login') {
    return true;
  }

  const cluster = await epinioQueryClient.ensureQueryData({
    queryKey: ['epinio', 'standalone-cluster'],
    queryFn: fetchStandaloneCluster,
    staleTime: Infinity,
  });

  console.log(cluster);

  const config = cluster.createAuthConfig(EpinioAuthTypes.LOCAL);

  console.log(config);

  const loggedIn = await epinioAuth.isLoggedIn(config);

  console.log(loggedIn);

  if (to.meta.requiresAuth && !loggedIn) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    };
  }

  if (to.name === 'login' && loggedIn) {
    return {
      name: 'dashboard',
    };
  }

  return true;
});

export default router;