import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  getFirestore,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
} from 'firebase/firestore';
import type { Campaign, PostVariant, Post, Insight } from '~/types';

export function useCampaign(campaignId: string) {
  const firestore = getFirestore();
  const campaign = ref<Campaign | null>(null);
  const variants = ref<PostVariant[]>([]);
  const posts = ref<Post[]>([]);
  const insights = ref<Insight[]>([]);
  const loading = ref(true);

  const unsubs: (() => void)[] = [];

  function listen() {
    // Campaign doc
    unsubs.push(
      onSnapshot(doc(firestore, 'campaigns', campaignId), (snap) => {
        campaign.value = snap.exists() ? { id: snap.id, ...snap.data() } as Campaign : null;
        loading.value = false;
      })
    );

    // Variants
    const variantsQuery = query(
      collection(firestore, 'campaigns', campaignId, 'variants'),
      orderBy('createdAt', 'desc')
    );
    unsubs.push(
      onSnapshot(variantsQuery, (snap) => {
        variants.value = snap.docs.map(d => ({ id: d.id, ...d.data() }) as PostVariant);
      })
    );

    // Posts
    const postsQuery = query(
      collection(firestore, 'campaigns', campaignId, 'posts'),
      orderBy('createdAt', 'desc')
    );
    unsubs.push(
      onSnapshot(postsQuery, (snap) => {
        posts.value = snap.docs.map(d => ({ id: d.id, ...d.data() }) as Post);
      })
    );

    // Insights
    const insightsQuery = query(
      collection(firestore, 'campaigns', campaignId, 'insights'),
      orderBy('createdAt', 'desc')
    );
    unsubs.push(
      onSnapshot(insightsQuery, (snap) => {
        insights.value = snap.docs.map(d => ({ id: d.id, ...d.data() }) as Insight);
      })
    );
  }

  onUnmounted(() => {
    unsubs.forEach(u => u());
  });

  return { campaign, variants, posts, insights, loading, listen };
}

export function useCampaignActions() {
  const functions = getFunctions();
  const loadingAction = ref<string | null>(null);
  const error = ref<string | null>(null);

  function isLoading(action: string) {
    return computed(() => loadingAction.value === action);
  }

  const anyLoading = computed(() => loadingAction.value !== null);

  async function create(data: Record<string, unknown>) {
    loadingAction.value = 'create';
    error.value = null;
    try {
      const fn = httpsCallable(functions, 'createCampaign');
      const result = await fn(data);
      return result.data as { campaignId: string };
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function launch(campaignId: string) {
    loadingAction.value = 'launch';
    try {
      const fn = httpsCallable(functions, 'launchCampaign');
      await fn({ campaignId });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function pause(campaignId: string) {
    loadingAction.value = 'pause';
    try {
      const fn = httpsCallable(functions, 'pauseCampaign');
      await fn({ campaignId });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function remove(campaignId: string) {
    loadingAction.value = 'delete';
    try {
      const fn = httpsCallable(functions, 'deleteCampaign');
      await fn({ campaignId });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function clone(campaignId: string) {
    loadingAction.value = 'clone';
    try {
      const fn = httpsCallable(functions, 'cloneCampaign');
      const result = await fn({ campaignId });
      return result.data as { campaignId: string };
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function updateVariant(campaignId: string, variantId: string, data: {
    textContent?: Record<string, string | null>;
    status?: 'approved' | 'rejected';
  }) {
    loadingAction.value = 'updateVariant';
    try {
      const fn = httpsCallable(functions, 'updateVariant');
      await fn({ campaignId, variantId, ...data });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function rename(campaignId: string, name: string) {
    loadingAction.value = 'rename';
    try {
      const fn = httpsCallable(functions, 'renameCampaign');
      await fn({ campaignId, name });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function update(campaignId: string, updates: Record<string, unknown>) {
    loadingAction.value = 'update';
    try {
      const fn = httpsCallable(functions, 'updateCampaign');
      await fn({ campaignId, updates });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  async function markPostDeleted(campaignId: string, postId: string) {
    loadingAction.value = 'markPostDeleted';
    try {
      const fn = httpsCallable(functions, 'markPostDeleted');
      await fn({ campaignId, postId });
    } catch (err: any) {
      error.value = err.message;
      throw err;
    } finally {
      loadingAction.value = null;
    }
  }

  return { create, launch, pause, remove, clone, updateVariant, rename, update, markPostDeleted, isLoading, anyLoading, error };
}
