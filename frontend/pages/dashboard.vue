<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useCampaignsStore } from '~/stores/campaigns';
import { useAccountsStore } from '~/stores/accounts';
import { TIER_LIMITS } from '~/types';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const campaignsStore = useCampaignsStore();
const accountsStore = useAccountsStore();

onMounted(() => {
  campaignsStore.listen();
  accountsStore.listen();
});

const usage = computed(() => authStore.usage);
const tier = computed(() => authStore.tier);
const limits = computed(() => TIER_LIMITS[tier.value]);

const totalCampaigns = computed(() => campaignsStore.campaigns.length);
const recentCampaigns = computed(() => campaignsStore.campaigns.slice(0, 5));

const stepsComplete = computed(() => ({
  accounts: accountsStore.activeAccounts.length > 0,
  campaign: totalCampaigns.value > 0,
  launched: campaignsStore.activeCampaigns.length > 0,
}));

const showOnboarding = computed(() =>
  !campaignsStore.loading && !accountsStore.loading &&
  (!stepsComplete.value.accounts || !stepsComplete.value.campaign || !stepsComplete.value.launched)
);
</script>

<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center" class="mb-lg">
      <div>
        <h1>Dashboard</h1>
        <p class="text-muted mt-xs">Welcome back{{ authStore.userProfile?.displayName ? `, ${authStore.userProfile.displayName}` : '' }}</p>
      </div>
      <BaseButton @click="navigateTo('/campaigns/new')">New Campaign</BaseButton>
    </div>

    <!-- Onboarding -->
    <BaseCard v-if="showOnboarding" class="mb-lg onboarding-card">
      <h2 class="mb-md">Get Started with LoopPost</h2>
      <p class="text-secondary mb-lg">Set up your AI-powered marketing loop in 3 steps:</p>
      <div class="onboarding-steps">
        <div class="onboarding-step" :class="{ 'is-done': stepsComplete.accounts }">
          <div class="onboarding-step__indicator">
            <span v-if="stepsComplete.accounts" class="onboarding-step__check">&#10003;</span>
            <span v-else>1</span>
          </div>
          <div>
            <h4>Connect Accounts</h4>
            <template v-if="stepsComplete.accounts">
              <p class="text-success">
                {{ accountsStore.activeAccounts.length }} account{{ accountsStore.activeAccounts.length > 1 ? 's' : '' }} connected:
                {{ accountsStore.activeAccounts.map(a => a.platformUserName || a.platform).join(', ') }}
              </p>
            </template>
            <template v-else>
              <p class="text-muted">Link your Twitter, Facebook, or LinkedIn accounts.</p>
              <BaseButton size="sm" variant="secondary" class="mt-sm" @click="navigateTo('/accounts')">
                Connect Account
              </BaseButton>
            </template>
          </div>
        </div>
        <div class="onboarding-step" :class="{ 'is-done': stepsComplete.campaign }">
          <div class="onboarding-step__indicator">
            <span v-if="stepsComplete.campaign" class="onboarding-step__check">&#10003;</span>
            <span v-else>2</span>
          </div>
          <div>
            <h4>Create a Campaign</h4>
            <template v-if="stepsComplete.campaign">
              <p class="text-success">{{ totalCampaigns }} campaign{{ totalCampaigns > 1 ? 's' : '' }} created</p>
            </template>
            <template v-else>
              <p class="text-muted">Define your goal, audience, and content strategy.</p>
              <BaseButton size="sm" variant="secondary" class="mt-sm" @click="navigateTo('/campaigns/new')">
                Create Campaign
              </BaseButton>
            </template>
          </div>
        </div>
        <div class="onboarding-step" :class="{ 'is-done': stepsComplete.launched }">
          <div class="onboarding-step__indicator">
            <span v-if="stepsComplete.launched" class="onboarding-step__check">&#10003;</span>
            <span v-else>3</span>
          </div>
          <div>
            <h4>Launch & Learn</h4>
            <template v-if="stepsComplete.launched">
              <p class="text-success">{{ campaignsStore.activeCampaigns.length }} active campaign{{ campaignsStore.activeCampaigns.length > 1 ? 's' : '' }} running</p>
            </template>
            <template v-else>
              <p class="text-muted">The AI generates, publishes, and optimizes content autonomously.</p>
            </template>
          </div>
        </div>
      </div>
    </BaseCard>

    <!-- Metrics row -->
    <div class="grid-4 mb-lg">
      <MetricCard label="Active Campaigns" :value="campaignsStore.activeCampaigns.length" format="raw" />
      <MetricCard label="Posts This Month" :value="usage.postsThisMonth || 0" format="raw" />
      <MetricCard label="AI Calls Used" :value="usage.aiCallsThisMonth || 0" format="raw" />
      <MetricCard label="Images Generated" :value="usage.imagesThisMonth || 0" format="raw" />
    </div>

    <!-- Usage -->
    <BaseCard class="mb-lg">
      <div style="display: flex; justify-content: space-between; align-items: center" class="mb-md">
        <h3>Usage This Month</h3>
        <span class="text-muted" style="font-size: 0.75rem; text-transform: uppercase">{{ tier }} plan</span>
      </div>
      <UsageBar label="Posts" :current="usage.postsThisMonth || 0" :limit="limits.postsPerMonth" />
      <UsageBar label="AI Calls" :current="usage.aiCallsThisMonth || 0" :limit="limits.aiCallsPerMonth" />
      <UsageBar label="Images" :current="usage.imagesThisMonth || 0" :limit="limits.imagesPerMonth" />
    </BaseCard>

    <!-- Recent campaigns -->
    <div class="mb-lg" v-if="totalCampaigns > 0">
      <div style="display: flex; justify-content: space-between; align-items: center" class="mb-md">
        <h2>Recent Campaigns</h2>
        <NuxtLink to="/campaigns" class="text-secondary" style="font-size: 0.875rem; text-transform: uppercase; font-weight: 700">
          View All ({{ totalCampaigns }})
        </NuxtLink>
      </div>

      <CampaignCard
        v-for="campaign in recentCampaigns"
        :key="campaign.id"
        :campaign="campaign"
      />
    </div>

    <!-- Quick Actions -->
    <div>
      <h2 class="mb-md">Quick Actions</h2>
      <div class="grid-3">
        <BaseCard class="quick-action" @click="navigateTo('/campaigns/new')">
          <h4>New Campaign</h4>
          <p class="text-muted">Create a new AI content campaign</p>
        </BaseCard>
        <BaseCard class="quick-action" @click="navigateTo('/accounts')">
          <h4>Manage Accounts</h4>
          <p class="text-muted">Connect or review social accounts</p>
        </BaseCard>
        <BaseCard class="quick-action" @click="navigateTo('/analytics')">
          <h4>View Analytics</h4>
          <p class="text-muted">See performance across all campaigns</p>
        </BaseCard>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.onboarding-card {
  border: $border-style-heavy;
  border-left: 6px solid $color-primary;
}

.onboarding-steps {
  display: flex;
  flex-direction: column;
  gap: $space-lg;
}

.onboarding-step {
  display: flex;
  gap: $space-lg;
  align-items: flex-start;

  &.is-done {
    .onboarding-step__indicator {
      background: $color-primary;
      color: #000000;
    }
  }

  &__indicator {
    width: 40px;
    height: 40px;
    min-width: 40px;
    background: $color-surface-hover;
    color: $color-text;
    font-weight: 700;
    font-size: $font-size-lg;
    display: flex;
    align-items: center;
    justify-content: center;
    border: $border-style;
  }

  &__check {
    font-size: $font-size-xl;
    line-height: 1;
  }

  h4 { text-transform: uppercase; letter-spacing: 0.05em; }
  p { font-size: $font-size-sm; }

  .text-success {
    color: $color-primary;
    font-weight: 700;
  }
}

.quick-action {
  cursor: pointer;
  transition: all $transition-fast;
  &:hover { @include card-hover; }

  h4 { text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: $space-xs; }
  p { font-size: $font-size-sm; }
}
</style>
