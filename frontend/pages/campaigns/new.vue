<script setup lang="ts">
import { useCampaignActions } from '~/composables/useCampaign';
import { useUiStore } from '~/stores/ui';
import { useAuthStore } from '~/stores/auth';
import { useTierGate } from '~/composables/useTierGate';
import { useTemplates } from '~/composables/useTemplates';
import { where } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { SocialAccount } from '~/types';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const { create, isLoading, error } = useCampaignActions();
const loading = isLoading('create');
const uiStore = useUiStore();
const authStore = useAuthStore();
const { isBusinessPlus } = useTierGate();
const route = useRoute();

const step = ref(1);
const totalSteps = 4;

const form = reactive({
  name: '',
  goal: '',
  targetAudience: '',
  tone: 'professional',
  topics: '' as string,
  callToAction: '',
  linkUrl: '',
  platforms: [] as string[],
  socialAccountIds: [] as string[],
  postsPerDay: 2,
  variantsPerIteration: 5,
  preferredTimes: ['09:00', '14:00'],
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  autoApprove: false,
  language: 'English',
  imageDirection: '',
  knowledgeBaseUrls: '',
  includeHashtags: false,
  allowTextInImage: false,
  imagePlatforms: [] as string[],
  recycleTopPosts: false,
  recycleCooldownDays: 30,
});

// Template prefill
onMounted(async () => {
  const templateId = route.query.templateId as string | undefined;
  if (templateId && isBusinessPlus.value) {
    try {
      const functions = getFunctions();
      const fn = httpsCallable(functions, 'getTemplates');
      const result = await fn({});
      const templates = (result.data as any).templates || [];
      const tmpl = templates.find((t: any) => t.id === templateId);
      if (tmpl) {
        form.name = `${tmpl.name} Campaign`;
        form.goal = tmpl.goal || '';
        form.targetAudience = tmpl.targetAudience || '';
        form.tone = tmpl.tone || 'professional';
        form.topics = (tmpl.topics || []).join(', ');
        form.callToAction = tmpl.callToAction || '';
        form.linkUrl = tmpl.linkUrl || '';
        form.platforms = tmpl.platforms || [];
        form.postsPerDay = tmpl.postsPerDay || 2;
        form.variantsPerIteration = tmpl.variantsPerIteration || 5;
        form.language = tmpl.language || 'English';
        form.imageDirection = tmpl.imageDirection || '';
        form.knowledgeBaseUrls = (tmpl.knowledgeBaseUrls || []).join('\n');
        form.includeHashtags = tmpl.includeHashtags || false;
        form.allowTextInImage = tmpl.allowTextInImage || false;
        form.recycleTopPosts = tmpl.recycleTopPosts || false;
        form.recycleCooldownDays = tmpl.recycleCooldownDays || 30;
        uiStore.showToast('Template loaded!', 'success');
      }
    } catch {
      // Silently fail template load
    }
  }
});

// Load connected accounts
const { data: accounts } = useCollection<SocialAccount>(
  'social_accounts',
  [where('orgId', '==', authStore.orgId), where('isActive', '==', true)]
);

const filteredAccounts = computed(() =>
  accounts.value.filter(a => form.platforms.includes(a.platform))
);

const toneOptions = [
  { label: 'Professional', value: 'professional' },
  { label: 'Casual', value: 'casual' },
  { label: 'Witty', value: 'witty' },
  { label: 'Authoritative', value: 'authoritative' },
  { label: 'Friendly', value: 'friendly' },
  { label: 'Edgy', value: 'edgy' },
];

const languageOptions = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
  'Dutch', 'Polish', 'Swedish', 'Norwegian', 'Danish', 'Finnish',
  'Czech', 'Romanian', 'Hungarian', 'Japanese', 'Korean', 'Chinese',
  'Arabic', 'Hindi', 'Turkish', 'Ukrainian', 'Russian',
];

async function submit() {
  try {
    const result = await create({
      ...form,
      topics: form.topics.split(',').map(t => t.trim()).filter(Boolean),
      postsPerDay: Number(form.postsPerDay),
      variantsPerIteration: Number(form.variantsPerIteration),
      knowledgeBaseUrls: form.knowledgeBaseUrls.split('\n').map((u: string) => u.trim()).filter(Boolean),
      recycleCooldownDays: Number(form.recycleCooldownDays),
    });
    uiStore.showToast('Campaign created!', 'success');
    navigateTo(`/campaigns/${result.campaignId}`);
  } catch {
    uiStore.showToast(error.value || 'Failed to create campaign', 'error');
  }
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Create Campaign</h1>

    <BaseCard>
      <!-- Progress -->
      <div class="wizard-progress mb-lg">
        <div
          v-for="s in totalSteps"
          :key="s"
          class="wizard-progress__step"
          :class="{ 'is-active': s === step, 'is-complete': s < step }"
        >
          {{ s }}
        </div>
      </div>

      <!-- Step 1: Brief -->
      <div v-if="step === 1">
        <h2 class="mb-md">Campaign Brief</h2>
        <BaseInput v-model="form.name" label="Campaign Name" placeholder="e.g., Q1 Product Launch" required />
        <BaseInput v-model="form.goal" label="Goal" type="textarea" placeholder="What do you want to achieve?" required />
        <BaseInput v-model="form.targetAudience" label="Target Audience" placeholder="e.g., SaaS founders, 25-45" required />
        <BaseSelect v-model="form.tone" label="Tone" :options="toneOptions" />
        <BaseSelect v-model="form.language" label="Language" :options="languageOptions" />
      </div>

      <!-- Step 2: Content -->
      <div v-if="step === 2">
        <h2 class="mb-md">Content Strategy</h2>
        <BaseInput v-model="form.topics" label="Topics (comma-separated)" placeholder="AI marketing, social media, automation" required />
        <BaseInput v-model="form.callToAction" label="Call to Action" placeholder="e.g., Sign up for a free trial" required />
        <BaseInput v-model="form.linkUrl" label="Link URL (optional)" type="url" placeholder="https://..." />
        <BaseInput v-model="form.imageDirection" label="Image Direction (optional)" type="textarea" placeholder="e.g., Use flat illustrations with blue/purple palette, include abstract tech elements" />
        <div class="mt-md">
          <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer">
            <input type="checkbox" v-model="form.allowTextInImage" />
            <span>
              <strong>Allow Text in Images</strong>
              <br />
              <span class="text-muted" style="font-size: 0.8125rem">
                By default, AI-generated images contain no text. Enable this to allow text overlays, but note that AI image generators often produce garbled or misspelled text.
              </span>
            </span>
          </label>
        </div>

        <div v-if="form.platforms.length > 0" class="mt-md">
          <label style="font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; display: block">
            Generate Images For
          </label>
          <span class="text-muted" style="font-size: 0.8125rem; display: block; margin-bottom: 0.5rem">
            Select which platforms should get AI-generated images. Unselected platforms will post text only.
          </span>
          <div v-for="p in form.platforms" :key="p" class="mb-xs">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer">
              <input type="checkbox" :value="p" v-model="form.imagePlatforms" />
              {{ p.charAt(0).toUpperCase() + p.slice(1) }}
            </label>
          </div>
        </div>

        <BaseInput v-model="form.knowledgeBaseUrls" label="Knowledge Base URLs (optional, one per line)" type="textarea" placeholder="https://yoursite.com/about&#10;https://yoursite.com/product" />

        <div v-if="isBusinessPlus" class="mt-md">
          <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer">
            <input type="checkbox" v-model="form.includeHashtags" />
            <span>
              <strong>Include Hashtags</strong>
              <br />
              <span class="text-muted" style="font-size: 0.8125rem">
                AI will add 3-5 relevant, platform-appropriate hashtags to each post.
              </span>
            </span>
          </label>
        </div>
      </div>

      <!-- Step 3: Platforms -->
      <div v-if="step === 3">
        <h2 class="mb-md">Platforms & Accounts</h2>
        <PlatformSelector v-model="form.platforms" />

        <div v-if="filteredAccounts.length > 0" class="mt-md">
          <label style="font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; display: block">
            Select Accounts
          </label>
          <div v-for="account in filteredAccounts" :key="account.id" class="mb-sm">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer">
              <input
                type="checkbox"
                :value="account.id"
                v-model="form.socialAccountIds"
              />
              <PlatformIcon :platform="account.platform" :size="24" />
              {{ account.platformUserName }}
            </label>
          </div>
        </div>

        <p v-else-if="form.platforms.length > 0" class="text-muted mt-md">
          No connected accounts for selected platforms.
          <NuxtLink to="/accounts">Connect accounts first.</NuxtLink>
        </p>
      </div>

      <!-- Step 4: Schedule -->
      <div v-if="step === 4">
        <h2 class="mb-md">Schedule</h2>
        <BaseSelect
          v-model="form.postsPerDay"
          label="Posts Per Day"
          :options="[1, 2, 3, 5, 10]"
        />
        <BaseSelect
          v-model="form.variantsPerIteration"
          label="Variants Per Iteration"
          :options="[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]"
        />
        <BaseInput
          v-model="form.timezone"
          label="Timezone"
          :placeholder="Intl.DateTimeFormat().resolvedOptions().timeZone"
        />

        <div class="auto-pilot-toggle mt-lg">
          <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer">
            <input type="checkbox" v-model="form.autoApprove" />
            <span>
              <strong>Auto-Pilot Mode</strong>
              <br />
              <span class="text-muted" style="font-size: 0.8125rem">
                Skip manual approval — AI-generated content goes straight to publishing. The loop runs fully autonomously: generate, publish, analyze, learn, improve, repeat.
              </span>
            </span>
          </label>
        </div>

        <div v-if="isBusinessPlus" class="mt-lg">
          <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer">
            <input type="checkbox" v-model="form.recycleTopPosts" />
            <span>
              <strong>Content Recycling</strong>
              <br />
              <span class="text-muted" style="font-size: 0.8125rem">
                Automatically re-post your top-performing content after a cooldown period.
              </span>
            </span>
          </label>
          <div v-if="form.recycleTopPosts" class="mt-sm" style="margin-left: 2rem">
            <BaseSelect
              v-model="form.recycleCooldownDays"
              label="Cooldown Period (days)"
              :options="[{ label: '14 days', value: 14 }, { label: '30 days', value: 30 }, { label: '60 days', value: 60 }, { label: '90 days', value: 90 }]"
            />
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div style="display: flex; gap: 1rem; margin-top: 1.5rem">
        <BaseButton v-if="step > 1" variant="secondary" @click="step--">Back</BaseButton>
        <BaseButton v-if="step < totalSteps" @click="step++">Next</BaseButton>
        <BaseButton v-if="step === totalSteps" :loading="loading" @click="submit">Create Campaign</BaseButton>
      </div>
    </BaseCard>
  </div>
</template>

<style lang="scss" scoped>
.wizard-progress {
  display: flex;
  gap: 0;

  &__step {
    @include flex-center;
    width: 40px;
    height: 40px;
    border: $border-style;
    border-radius: 0;
    font-size: $font-size-sm;
    font-weight: 700;
    background: $color-surface;
    color: $color-text-muted;

    & + & { margin-left: -2px; }

    &.is-active { background: $color-primary; color: #000000; position: relative; z-index: 1; }
    &.is-complete { background: #000000; color: $color-primary; }
  }
}
</style>
