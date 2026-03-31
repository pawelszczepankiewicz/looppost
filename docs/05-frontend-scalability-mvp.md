# 5. Frontend (Nuxt 3), Scalability, Security & MVP Plan

## Nuxt 3 Project Structure

```
frontend/
├── nuxt.config.ts
├── app.vue
├── assets/
│   └── scss/
│       ├── _variables.scss        # Colors, spacing, breakpoints
│       ├── _mixins.scss           # Reusable SCSS mixins
│       ├── _typography.scss       # Font definitions
│       ├── _reset.scss            # CSS reset
│       └── main.scss              # Global styles
├── components/
│   ├── layout/
│   │   ├── AppHeader.vue
│   │   ├── AppSidebar.vue
│   │   └── AppFooter.vue
│   ├── campaign/
│   │   ├── CampaignCard.vue
│   │   ├── CampaignWizard.vue     # Multi-step campaign builder
│   │   ├── CampaignStatus.vue     # Status badge component
│   │   ├── VariantPreview.vue     # Shows generated content
│   │   └── PlatformSelector.vue
│   ├── analytics/
│   │   ├── MetricCard.vue         # Single metric display
│   │   ├── EngagementChart.vue    # Chart.js wrapper
│   │   ├── PerformanceTable.vue
│   │   └── InsightCard.vue        # AI-generated insight display
│   ├── social/
│   │   ├── ConnectAccountButton.vue
│   │   ├── AccountCard.vue
│   │   └── PlatformIcon.vue
│   ├── billing/
│   │   ├── PricingTable.vue
│   │   ├── CurrentPlanCard.vue
│   │   └── UsageBar.vue
│   └── ui/
│       ├── BaseButton.vue
│       ├── BaseCard.vue
│       ├── BaseModal.vue
│       ├── BaseInput.vue
│       ├── BaseSelect.vue
│       ├── LoadingSpinner.vue
│       └── ToastNotification.vue
├── composables/
│   ├── useAuth.ts                 # Firebase Auth composable
│   ├── useFirestore.ts            # Firestore real-time listeners
│   ├── useCampaign.ts             # Campaign CRUD operations
│   ├── useAnalytics.ts            # Analytics data fetching
│   └── useStripe.ts               # Stripe checkout integration
├── layouts/
│   ├── default.vue                # Authenticated layout with sidebar
│   ├── auth.vue                   # Login/signup layout
│   └── blank.vue                  # No chrome (OAuth popups, etc.)
├── middleware/
│   ├── auth.ts                    # Redirect if not logged in
│   └── onboarding.ts              # Redirect if onboarding incomplete
├── pages/
│   ├── index.vue                  # Landing page (unauthenticated)
│   ├── login.vue
│   ├── signup.vue
│   ├── onboarding.vue             # Post-signup flow
│   ├── dashboard.vue              # Main dashboard
│   ├── campaigns/
│   │   ├── index.vue              # Campaign list
│   │   ├── new.vue                # Campaign creation wizard
│   │   └── [id].vue               # Campaign detail + analytics
│   ├── analytics.vue              # Global analytics overview
│   ├── accounts.vue               # Connected social accounts
│   ├── billing.vue                # Subscription management
│   └── settings.vue               # Org settings
├── plugins/
│   ├── firebase.client.ts         # Firebase SDK initialization
│   └── chartjs.client.ts          # Chart.js registration
├── stores/
│   ├── auth.ts                    # Pinia: auth state
│   ├── org.ts                     # Pinia: organization data
│   ├── campaigns.ts               # Pinia: campaigns list/active
│   └── ui.ts                      # Pinia: toasts, modals, sidebar
├── types/
│   └── index.ts                   # TypeScript interfaces
└── utils/
    ├── formatters.ts              # Date, number formatting
    └── validators.ts              # Form validation rules
```

## Key Composables

### `useAuth.ts`

```typescript
// composables/useAuth.ts
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

export function useAuth() {
  const auth = getAuth();
  const user = ref<User | null>(null);
  const loading = ref(true);

  onAuthStateChanged(auth, (firebaseUser) => {
    user.value = firebaseUser;
    loading.value = false;
  });

  async function login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function signup(email: string, password: string) {
    return createUserWithEmailAndPassword(auth, email, password);
  }

  async function logout() {
    await signOut(auth);
    navigateTo('/login');
  }

  return { user, loading, login, signup, logout };
}
```

### `useFirestore.ts`

```typescript
// composables/useFirestore.ts
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  type Query,
  type DocumentData,
} from 'firebase/firestore';

export function useCollection<T = DocumentData>(
  collectionPath: string,
  constraints: any[] = []
) {
  const db = getFirestore();
  const data = ref<T[]>([]);
  const loading = ref(true);
  const error = ref<Error | null>(null);

  const q = query(collection(db, collectionPath), ...constraints);

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      data.value = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as T[];
      loading.value = false;
    },
    (err) => {
      error.value = err;
      loading.value = false;
    }
  );

  onUnmounted(unsubscribe);

  return { data, loading, error };
}

export function useDocument<T = DocumentData>(docPath: string) {
  const db = getFirestore();
  const data = ref<T | null>(null);
  const loading = ref(true);

  const unsubscribe = onSnapshot(doc(db, docPath), (snapshot) => {
    data.value = snapshot.exists()
      ? ({ id: snapshot.id, ...snapshot.data() } as T)
      : null;
    loading.value = false;
  });

  onUnmounted(unsubscribe);

  return { data, loading };
}
```

## Pinia Stores

### `stores/auth.ts`

```typescript
// stores/auth.ts
import { defineStore } from 'pinia';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';

export const useAuthStore = defineStore('auth', () => {
  const firebaseUser = ref(null);
  const userProfile = ref(null);   // Firestore user doc
  const organization = ref(null);  // Firestore org doc
  const subscription = ref(null);  // Firestore subscription doc
  const loading = ref(true);

  function init() {
    const auth = getAuth();
    const db = getFirestore();

    onAuthStateChanged(auth, async (user) => {
      firebaseUser.value = user;

      if (user) {
        // Listen to user profile
        onSnapshot(doc(db, 'users', user.uid), (snap) => {
          userProfile.value = snap.data();

          if (snap.data()?.orgId) {
            // Listen to organization
            onSnapshot(doc(db, 'organizations', snap.data().orgId), (orgSnap) => {
              organization.value = { id: orgSnap.id, ...orgSnap.data() };
            });

            // Listen to subscription
            onSnapshot(doc(db, 'subscriptions', snap.data().orgId), (subSnap) => {
              subscription.value = subSnap.data();
            });
          }
        });
      } else {
        userProfile.value = null;
        organization.value = null;
        subscription.value = null;
      }

      loading.value = false;
    });
  }

  const isAuthenticated = computed(() => !!firebaseUser.value);
  const tier = computed(() => organization.value?.tier || 'free');
  const orgId = computed(() => userProfile.value?.orgId);

  return {
    firebaseUser, userProfile, organization, subscription,
    loading, isAuthenticated, tier, orgId, init,
  };
});
```

### `stores/campaigns.ts`

```typescript
// stores/campaigns.ts
import { defineStore } from 'pinia';
import {
  getFirestore, collection, query, where, orderBy, onSnapshot,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';

export const useCampaignsStore = defineStore('campaigns', () => {
  const authStore = useAuthStore();
  const campaigns = ref([]);
  const loading = ref(true);

  function listen() {
    if (!authStore.orgId) return;

    const db = getFirestore();
    const q = query(
      collection(db, 'campaigns'),
      where('orgId', '==', authStore.orgId),
      orderBy('createdAt', 'desc')
    );

    onSnapshot(q, (snap) => {
      campaigns.value = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      loading.value = false;
    });
  }

  async function createCampaign(data: any) {
    const functions = getFunctions();
    const fn = httpsCallable(functions, 'createCampaign');
    const result = await fn(data);
    return result.data;
  }

  async function launchCampaign(campaignId: string) {
    const functions = getFunctions();
    const fn = httpsCallable(functions, 'launchCampaign');
    await fn({ campaignId });
  }

  async function pauseCampaign(campaignId: string) {
    const functions = getFunctions();
    const fn = httpsCallable(functions, 'pauseCampaign');
    await fn({ campaignId });
  }

  const activeCampaigns = computed(() =>
    campaigns.value.filter(c => c.status === 'active')
  );

  return {
    campaigns, loading, activeCampaigns,
    listen, createCampaign, launchCampaign, pauseCampaign,
  };
});
```

## Key Pages

### Dashboard Page

```vue
<!-- pages/dashboard.vue -->
<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const campaignsStore = useCampaignsStore();

onMounted(() => {
  campaignsStore.listen();
});

const usage = computed(() => authStore.organization?.usage || {});
const tier = computed(() => authStore.tier);
</script>

<template>
  <div class="dashboard">
    <h1>Dashboard</h1>

    <div class="dashboard__stats">
      <MetricCard
        label="Active Campaigns"
        :value="campaignsStore.activeCampaigns.length"
      />
      <MetricCard
        label="Posts This Month"
        :value="usage.postsThisMonth || 0"
      />
      <MetricCard
        label="AI Calls Used"
        :value="usage.aiCallsThisMonth || 0"
      />
    </div>

    <div class="dashboard__usage">
      <UsageBar
        label="Posts"
        :current="usage.postsThisMonth || 0"
        :limit="tierLimits[tier].postsPerMonth"
      />
      <UsageBar
        label="AI Calls"
        :current="usage.aiCallsThisMonth || 0"
        :limit="tierLimits[tier].aiCallsPerMonth"
      />
    </div>

    <div class="dashboard__campaigns">
      <h2>Active Campaigns</h2>
      <CampaignCard
        v-for="campaign in campaignsStore.activeCampaigns"
        :key="campaign.id"
        :campaign="campaign"
      />
      <BaseButton @click="navigateTo('/campaigns/new')">
        New Campaign
      </BaseButton>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.dashboard {
  padding: 2rem;

  &__stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
  }

  &__usage {
    margin-bottom: 2rem;
  }

  &__campaigns {
    h2 {
      margin-bottom: 1rem;
    }
  }
}
</style>
```

### Campaign Builder Page

```vue
<!-- pages/campaigns/new.vue -->
<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: ['auth'] });

const campaignsStore = useCampaignsStore();
const step = ref(1);
const totalSteps = 4;

const form = reactive({
  name: '',
  goal: '',
  targetAudience: '',
  tone: 'professional',
  topics: [] as string[],
  callToAction: '',
  linkUrl: '',
  platforms: [] as string[],
  socialAccountIds: [] as string[],
  postsPerDay: 2,
  preferredTimes: ['09:00', '14:00'],
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

async function submit() {
  try {
    const result = await campaignsStore.createCampaign(form);
    navigateTo(`/campaigns/${result.campaignId}`);
  } catch (err) {
    // Show error toast
  }
}
</script>

<template>
  <div class="campaign-wizard">
    <h1>Create Campaign</h1>

    <div class="campaign-wizard__progress">
      <div
        v-for="s in totalSteps"
        :key="s"
        class="campaign-wizard__step"
        :class="{ 'is-active': s === step, 'is-complete': s < step }"
      />
    </div>

    <!-- Step 1: Basic Info -->
    <div v-if="step === 1" class="campaign-wizard__section">
      <BaseInput v-model="form.name" label="Campaign Name" />
      <BaseInput v-model="form.goal" label="Campaign Goal" type="textarea" />
      <BaseInput v-model="form.targetAudience" label="Target Audience" />
      <BaseSelect v-model="form.tone" label="Tone" :options="toneOptions" />
    </div>

    <!-- Step 2: Content -->
    <div v-if="step === 2" class="campaign-wizard__section">
      <!-- Topic tags input -->
      <BaseInput v-model="form.callToAction" label="Call to Action" />
      <BaseInput v-model="form.linkUrl" label="Link URL (optional)" />
    </div>

    <!-- Step 3: Platforms -->
    <div v-if="step === 3" class="campaign-wizard__section">
      <PlatformSelector v-model="form.platforms" />
      <!-- Shows connected accounts filtered by selected platforms -->
    </div>

    <!-- Step 4: Schedule -->
    <div v-if="step === 4" class="campaign-wizard__section">
      <BaseSelect v-model="form.postsPerDay" label="Posts Per Day" :options="[1,2,3,5]" />
      <!-- Time picker for preferred times -->
    </div>

    <div class="campaign-wizard__actions">
      <BaseButton v-if="step > 1" variant="secondary" @click="step--">Back</BaseButton>
      <BaseButton v-if="step < totalSteps" @click="step++">Next</BaseButton>
      <BaseButton v-if="step === totalSteps" @click="submit">Create Campaign</BaseButton>
    </div>
  </div>
</template>
```

## Nuxt Config

```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  ssr: false,  // SPA mode — Firebase SDK is client-side only

  css: ['~/assets/scss/main.scss'],

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "~/assets/scss/_variables" as *; @use "~/assets/scss/_mixins" as *;',
        },
      },
    },
  },

  modules: [
    '@pinia/nuxt',
  ],

  runtimeConfig: {
    public: {
      firebaseApiKey: '',
      firebaseAuthDomain: '',
      firebaseProjectId: '',
      firebaseStorageBucket: '',
      firebaseMessagingSenderId: '',
      firebaseAppId: '',
      stripePublishableKey: '',
    },
  },

  app: {
    head: {
      title: 'AI Marketing Platform',
      meta: [
        { name: 'description', content: 'AI-powered social media marketing automation' },
      ],
    },
  },
});
```

---

## Scalability Strategy

### Firebase Auto-Scaling

| Component | Scaling Behavior | Limit to Watch |
|-----------|-----------------|----------------|
| Firestore | Automatic. Scales reads/writes horizontally. | 10,000 writes/sec per DB. Use batch writes. |
| Cloud Functions | Auto-scales instances (0 to 1000+ concurrently). | Cold start latency (use min instances for critical paths). |
| Cloud Storage | Unlimited. | Egress bandwidth costs. |
| Pub/Sub | Unlimited throughput. | Subscriber acknowledgment deadline (10 min). |

### When to Offload

| Trigger | Action |
|---------|--------|
| >1000 active campaigns | Shard loop orchestrator by orgId hash |
| AI response time >30s consistently | Queue with Cloud Tasks (15-min timeout) instead of Pub/Sub |
| Analytics data >10GB | Move historical analytics to BigQuery, keep only recent in Firestore |
| Image storage >100GB | Add CDN (Cloud CDN or Cloudflare) in front of Storage |
| >50 concurrent image generations | Use a dedicated queue with concurrency limits |

### Heavy AI Workload Handling

```typescript
// Instead of direct Pub/Sub for AI calls, use Cloud Tasks for better control
import { CloudTasksClient } from '@google-cloud/tasks';

async function enqueueAIGeneration(campaignId: string, priority: number) {
  const client = new CloudTasksClient();
  const project = process.env.GCLOUD_PROJECT!;
  const queue = 'ai-generation';
  const location = 'us-central1';

  const parent = client.queuePath(project, location, queue);

  await client.createTask({
    parent,
    task: {
      httpRequest: {
        httpMethod: 'POST',
        url: `https://${location}-${project}.cloudfunctions.net/processAIGeneration`,
        body: Buffer.from(JSON.stringify({ campaignId })).toString('base64'),
        headers: { 'Content-Type': 'application/json' },
      },
      // Schedule based on priority (0 = immediate, higher = later)
      scheduleTime: {
        seconds: Math.floor(Date.now() / 1000) + priority * 60,
      },
    },
  });
}
```

### Cloud Functions Configuration for Scale

```typescript
// Set min instances for critical paths to avoid cold starts
export const publishPost = onMessagePublished({
  topic: 'campaign.publish',
  timeoutSeconds: 120,
  memory: '512MiB',
  minInstances: 1,     // Always warm
  maxInstances: 50,    // Cap concurrent publishing
  concurrency: 10,     // Process 10 messages per instance
});

// AI functions need more resources
export const generateVariants = onMessagePublished({
  topic: 'campaign.generate',
  timeoutSeconds: 300,  // 5 min for AI calls
  memory: '1GiB',
  maxInstances: 20,     // Limit AI concurrency (cost control)
  concurrency: 1,       // One AI call per instance (CPU-bound)
});
```

---

## Security

### API Protection

```typescript
// All callable functions verify auth context
export const createCampaign = onCall(async (request) => {
  // 1. Auth check
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be logged in');
  }

  // 2. Org membership check
  const userDoc = await db.collection('users').doc(request.auth.uid).get();
  const orgId = userDoc.data()?.orgId;
  if (!orgId) throw new HttpsError('permission-denied', 'No organization');

  // 3. Tier check
  await checkUsageLimit(orgId, 'aiCallsPerMonth');

  // 4. Input validation (Zod)
  const validated = campaignSchema.parse(request.data);

  // 5. Proceed with business logic
  // ...
});
```

### Input Validation with Zod

```typescript
// functions/src/utils/validators.ts
import { z } from 'zod';

export const campaignSchema = z.object({
  name: z.string().min(1).max(100),
  goal: z.string().min(10).max(500),
  targetAudience: z.string().min(5).max(300),
  tone: z.enum(['professional', 'casual', 'witty', 'authoritative', 'friendly']),
  topics: z.array(z.string().max(50)).min(1).max(10),
  callToAction: z.string().min(5).max(200),
  linkUrl: z.string().url().optional().or(z.literal('')),
  platforms: z.array(z.enum(['facebook', 'twitter', 'linkedin'])).min(1),
  socialAccountIds: z.array(z.string()).min(1),
  postsPerDay: z.number().int().min(1).max(10),
  preferredTimes: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1).max(6),
  timezone: z.string(),
});
```

### Token Encryption Summary

- Social OAuth tokens encrypted with AES-256-GCM before Firestore write
- Encryption key stored ONLY in Cloud Functions environment variables
- Firestore rules block client reads of encrypted fields
- Tokens decrypted only inside Cloud Functions at publish/metrics time
- Token refresh handled by scheduled function (every 30 min checks expiring tokens)

### CORS & Function Protection

```typescript
// nuxt.config.ts — only the frontend domain can call functions
// Cloud Functions automatically handle CORS for callable functions

// For HTTP functions (webhooks), validate signatures:
// - Stripe: verify webhook signature
// - Social OAuth: verify state parameter matches stored session
```

---

## MVP Plan (1-2 Weeks)

### Week 1: Foundation

| Day | Task | Details |
|-----|------|---------|
| 1 | Project setup | Firebase project, Nuxt scaffold, Cloud Functions init, SCSS setup |
| 1 | Auth system | Firebase Auth (email/password), user/org creation trigger, login/signup pages |
| 2 | Firestore schema | Deploy collections, security rules, composite indexes |
| 2 | Dashboard shell | Layout, sidebar, basic dashboard with placeholder data |
| 3 | Campaign builder | Multi-step form, save campaign to Firestore |
| 3 | Content generation | Claude integration, single-platform text generation (X only for MVP) |
| 4 | X integration | OAuth flow, token storage, publish function |
| 4 | Manual publish | Button to publish a generated variant to X |
| 5 | Analytics ingestion | Pull X metrics, display basic engagement data |

### Week 2: Loop + Polish

| Day | Task | Details |
|-----|------|---------|
| 6 | Autonomous loop v1 | Cloud Scheduler → generate → publish → collect metrics |
| 6 | Learning engine v1 | Claude analysis of performance, store insights |
| 7 | Mutation engine | Evolve winning variants, second iteration cycle |
| 7 | Stripe integration | Checkout, webhook handler, tier enforcement |
| 8 | Facebook + LinkedIn | OAuth flows and publish functions for remaining platforms |
| 8 | Image generation | Stability API integration, basic image per variant |
| 9 | Analytics dashboard | Charts, per-campaign breakdown, insight display |
| 9 | Self-promotion mode | Bootstrap self-promo campaign |
| 10 | Testing + deploy | End-to-end test of loop, deploy to Firebase Hosting |

### MVP Simplifications

| Full Version | MVP Approach |
|-------------|-------------|
| 3 platforms simultaneously | Start with X only, add FB/LI in week 2 |
| Multiple variants + mutation | Start with 2 variants, simple "pick best" selection |
| Complex learning engine | Simple insight generation without persistent pattern matching |
| Stripe with 3 tiers | Hardcode "free" tier, add Stripe in week 2 |
| Real-time Firestore listeners | Simple `getDoc` fetches initially, add listeners later |
| Image generation | Optional — text-only posts for first few days |
| Multi-tenant organizations | Single-user per org initially |

### Deployment

```bash
# 1. Deploy Cloud Functions
cd functions && npm run build && firebase deploy --only functions

# 2. Deploy Firestore rules + indexes
firebase deploy --only firestore:rules,firestore:indexes

# 3. Build and deploy frontend
cd frontend && npm run generate && firebase deploy --only hosting

# 4. Set up Cloud Scheduler jobs
gcloud scheduler jobs create pubsub loop-tick \
  --schedule="every 4 hours" \
  --topic=campaign.iterate \
  --message-body='{"triggeredBy":"scheduler"}'

gcloud scheduler jobs create pubsub analytics-tick \
  --schedule="every 6 hours" \
  --topic=analytics.ingest \
  --message-body='{"triggeredBy":"scheduler"}'
```

### Launch Checklist

- [ ] Firebase project created (Blaze plan for Cloud Functions)
- [ ] Environment variables set in Cloud Functions config
- [ ] Stripe products and prices created
- [ ] Social platform developer apps registered (FB, X, LinkedIn)
- [ ] Anthropic API key provisioned
- [ ] Stability AI API key provisioned
- [ ] Domain configured for Firebase Hosting
- [ ] SSL certificate provisioned (automatic with Firebase)
- [ ] Firestore security rules deployed
- [ ] At least one self-promo campaign bootstrapped
- [ ] Monitoring enabled (Firebase Crashlytics, Cloud Logging)
