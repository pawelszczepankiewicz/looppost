import { defineStore } from 'pinia';
import {
  getFirestore, collection, query, where, onSnapshot,
} from 'firebase/firestore';
import type { SocialAccount } from '~/types';
import { useAuthStore } from './auth';

export const useAccountsStore = defineStore('accounts', () => {
  const authStore = useAuthStore();
  const accounts = ref<SocialAccount[]>([]);
  const loading = ref(true);

  let unsubscribe: (() => void) | null = null;
  let stopWatcher: (() => void) | null = null;

  function startQuery(orgId: string) {
    unsubscribe?.();
    const firestore = getFirestore();
    const q = query(
      collection(firestore, 'social_accounts'),
      where('orgId', '==', orgId)
    );

    unsubscribe = onSnapshot(q, (snap) => {
      accounts.value = snap.docs.map(d => ({ id: d.id, ...d.data() }) as SocialAccount);
      loading.value = false;
    });
  }

  function listen() {
    if (authStore.orgId) {
      startQuery(authStore.orgId);
      return;
    }

    stopWatcher?.();
    stopWatcher = watch(
      () => authStore.loading,
      (isLoading) => {
        if (!isLoading) {
          stopWatcher?.();
          stopWatcher = null;
          if (authStore.orgId) {
            startQuery(authStore.orgId);
          } else {
            loading.value = false;
          }
        }
      },
      { immediate: true }
    );
  }

  function stop() {
    unsubscribe?.();
    unsubscribe = null;
    stopWatcher?.();
    stopWatcher = null;
  }

  const activeAccounts = computed(() =>
    accounts.value.filter(a => a.isActive)
  );

  const connectedPlatforms = computed(() =>
    [...new Set(activeAccounts.value.map(a => a.platform))]
  );

  return {
    accounts, loading, activeAccounts, connectedPlatforms,
    listen, stop,
  };
});
