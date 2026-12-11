import { createRouter, createWebHistory } from 'vue-router';
// import routes from '../routing/epinio-routing';
import Layout from './layouts/Layout.vue';
import Dashboard from './Dashboard.vue';
import LoginView from './views/LoginView.vue';
import NamespacesView from './views/NamespacesView.vue';
import ApplicationsView from './views/ApplicationsView.vue';
import epinioAuth from '../utils/auth.js';
import {
  fetchStandaloneCluster,
} from '../queries/useCluster.js';
import { epinioQueryClient } from '../api/queryClient.js';
import { EpinioAuthTypes } from '../utils/auth.js';
// import Dashboard from "../pages/c/_cluster/dashboard.vue";


const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path:'/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/', 
      component: Layout,
      meta: {
        requiresAuth: true
      },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: Dashboard,
        },
        {
          path: '/namespaces',
          name: 'namespaces',
          component: NamespacesView,
        },
        {
          path: '/applications',
          name: 'applications',
          component: ApplicationsView,
        }
      ]
    },
  ],
});

router.beforeEach(async (to) => {
  console.log('router.beforeEach', to.name, to.fullPath, to.meta.requiresAuth);
  if (!to.meta.requiresAuth && to.name !== 'login') {
    return true;
  }
  console.log('fetching cluster for auth check');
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