import { createRouter, createWebHistory } from 'vue-router';
import { routes } from './config';
import store from '$store';

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  if (!to.meta?.requiresAuth) {
    return true;
  }

  if (store.getters['user/self']) {
    return true;
  }

  try {
    await store.dispatch('user/getSelfInfo');
    if (store.getters['user/self']) {
      return true;
    }
  } catch {
    // not logged in
  }

  if (to.path === '/oidc/consent' && to.query.client_id) {
    sessionStorage.setItem('oidc_request', JSON.stringify(to.query));
  }

  return {
    path: '/auth/login',
    query: to.query,
  };
});

export default router;
