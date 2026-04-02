import {
  getFirestore,
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
} from 'firebase/firestore';
import { useAuthStore } from '~/stores/auth';
import type { Campaign, Post } from '~/types';

export interface CalendarPost extends Post {
  campaignName: string;
  isProjected?: boolean;
}

const PROJECTION_DAYS = 30;

export function useCalendarPosts() {
  const authStore = useAuthStore();
  const firestore = getFirestore();
  const posts = ref<CalendarPost[]>([]);
  const campaigns = ref<Campaign[]>([]);
  const loading = ref(true);

  const unsubs: (() => void)[] = [];
  let postUnsubs: (() => void)[] = [];

  function listen() {
    if (!authStore.orgId) {
      loading.value = false;
      return;
    }

    const campaignsQuery = query(
      collection(firestore, 'campaigns'),
      where('orgId', '==', authStore.orgId)
    );

    unsubs.push(
      onSnapshot(campaignsQuery, (campaignSnap) => {
        postUnsubs.forEach(u => u());
        postUnsubs = [];

        campaigns.value = campaignSnap.docs.map(d => ({
          id: d.id,
          ...d.data(),
        })) as Campaign[];

        if (campaignSnap.docs.length === 0) {
          posts.value = [];
          loading.value = false;
          return;
        }

        const campaignNames: Record<string, string> = {};
        const buckets: Record<string, CalendarPost[]> = {};
        let initialized = 0;
        const total = campaignSnap.docs.length;

        for (const campaignDoc of campaignSnap.docs) {
          const campaign = campaignDoc.data() as Campaign;
          campaignNames[campaignDoc.id] = campaign.name;
          buckets[campaignDoc.id] = [];

          const postsQuery = query(
            collection(firestore, 'campaigns', campaignDoc.id, 'posts'),
            orderBy('createdAt', 'desc')
          );

          const unsub = onSnapshot(postsQuery, (postsSnap) => {
            buckets[campaignDoc.id] = postsSnap.docs.map(d => ({
              id: d.id,
              ...d.data(),
              campaignName: campaignNames[campaignDoc.id] || 'Unknown',
            })) as CalendarPost[];

            posts.value = Object.values(buckets).flat();

            initialized++;
            if (initialized >= total) {
              loading.value = false;
            }
          });

          postUnsubs.push(unsub);
        }
      })
    );
  }

  // Generate projected future posts for active campaigns
  const projectedPosts = computed<CalendarPost[]>(() => {
    const result: CalendarPost[] = [];
    const now = new Date();
    const todayKey = toDateKey(now);

    for (const campaign of campaigns.value) {
      if (campaign.status !== 'active') continue;

      const postsPerDay = campaign.postsPerDay || 1;
      const platforms = campaign.platforms || [];
      const preferredTimes = campaign.preferredTimes?.length > 0
        ? campaign.preferredTimes
        : ['09:00'];

      // Project for each day starting from today
      for (let dayOffset = 0; dayOffset <= PROJECTION_DAYS; dayOffset++) {
        const date = new Date(now);
        date.setDate(date.getDate() + dayOffset);
        const dateKey = toDateKey(date);

        // Check how many real posts already exist for this day+campaign
        const existingCount = posts.value.filter(p => {
          if (p.campaignId !== campaign.id) return false;
          const ts = p.publishedAt || (p as any).scheduledFor || p.createdAt;
          if (!ts) return false;
          const d = ts.seconds ? new Date(ts.seconds * 1000) : ts.toDate ? ts.toDate() : null;
          return d && toDateKey(d) === dateKey;
        }).length;

        const slotsNeeded = Math.max(0, postsPerDay - existingCount);
        if (slotsNeeded === 0) continue;

        // Distribute across preferred times and platforms
        let slotIdx = 0;
        for (let s = 0; s < slotsNeeded; s++) {
          const time = preferredTimes[slotIdx % preferredTimes.length];
          const platform = platforms[slotIdx % platforms.length];
          const [hours, minutes] = time.split(':').map(Number);

          const scheduledDate = new Date(date);
          scheduledDate.setHours(hours, minutes, 0, 0);

          result.push({
            id: `projected-${campaign.id}-${dateKey}-${s}`,
            campaignId: campaign.id,
            variantId: '',
            platform: platform as any,
            socialAccountId: '',
            platformPostId: null,
            publishedUrl: null,
            textContent: `Planned: ${campaign.name}`,
            imageUrl: null,
            status: 'planned',
            publishedAt: null,
            failureReason: null,
            campaignName: campaign.name,
            isProjected: true,
            // Store as a fake timestamp for sorting
            scheduledFor: { seconds: Math.floor(scheduledDate.getTime() / 1000) },
            createdAt: { seconds: Math.floor(scheduledDate.getTime() / 1000) },
          } as any);

          slotIdx++;
        }
      }
    }

    return result;
  });

  const postsByDate = computed(() => {
    const allPosts = [...posts.value, ...projectedPosts.value];
    const map = new Map<string, CalendarPost[]>();
    for (const post of allPosts) {
      const ts = post.publishedAt || (post as any).scheduledFor || post.createdAt;
      if (!ts) continue;
      const date = ts.seconds
        ? new Date(ts.seconds * 1000)
        : ts.toDate ? ts.toDate() : null;
      if (!date) continue;
      const key = toDateKey(date);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(post);
    }
    return map;
  });

  onUnmounted(() => {
    unsubs.forEach(u => u());
    postUnsubs.forEach(u => u());
  });

  return { posts, postsByDate, loading, listen };
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
