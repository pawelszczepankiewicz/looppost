import { defineStore } from 'pinia';
import {
  getFirestore, collection, query, where, orderBy, onSnapshot,
} from 'firebase/firestore';
import type { Campaign } from '~/types';
import { useAuthStore } from './auth';

export const useCampaignsStore = defineStore('campaigns', () => {
  const authStore = useAuthStore();
  const campaigns = ref<Campaign[]>([]);
  const loading = ref(true);

  let unsubscribe: (() => void) | null = null;
  let stopWatcher: (() => void) | null = null;

  function startQuery(orgId: string) {
    unsubscribe?.();
    const firestore = getFirestore();
    const q = query(
      collection(firestore, 'campaigns'),
      where('orgId', '==', orgId),
      orderBy('createdAt', 'desc')
    );

    unsubscribe = onSnapshot(q, (snap) => {
      campaigns.value = snap.docs.map(d => ({ id: d.id, ...d.data() }) as Campaign);
      loading.value = false;
    });
  }

  function listen() {
    // If orgId is already available, start immediately
    if (authStore.orgId) {
      startQuery(authStore.orgId);
      return;
    }

    // Otherwise wait for auth to finish loading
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
            // User has no org — no campaigns to load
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

  const activeCampaigns = computed(() =>
    campaigns.value.filter(c => c.status === 'active')
  );

  const draftCampaigns = computed(() =>
    campaigns.value.filter(c => c.status === 'draft')
  );

  const pausedCampaigns = computed(() =>
    campaigns.value.filter(c => c.status === 'paused')
  );

  return {
    campaigns, loading, activeCampaigns, draftCampaigns, pausedCampaigns,
    listen, stop,
  };
});
