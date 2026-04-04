<script setup lang="ts">
import { useCampaignsStore } from '~/stores/campaigns';
import { useAuthStore } from '~/stores/auth';
import { TIER_LIMITS } from '~/types';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const campaignsStore = useCampaignsStore();
const authStore = useAuthStore();
const filter = ref<'all' | 'active' | 'draft' | 'paused'>('all');

const campaignLimit = computed(() => TIER_LIMITS[authStore.tier].campaignsActive);
const atLimit = computed(() => campaignLimit.value !== -1 && campaignsStore.activeCampaigns.length >= campaignLimit.value);

onMounted(() => {
  campaignsStore.listen();
});

const filteredCampaigns = computed(() => {
  if (filter.value === 'all') return campaignsStore.campaigns;
  if (filter.value === 'active') return campaignsStore.activeCampaigns;
  if (filter.value === 'draft') return campaignsStore.draftCampaigns;
  if (filter.value === 'paused') return campaignsStore.pausedCampaigns;
  return campaignsStore.campaigns;
});
</script>

<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center" class="mb-lg">
      <h1>Campaigns</h1>
      <BaseButton :disabled="atLimit" @click="navigateTo('/campaigns/new')">
        New Campaign
        <span v-if="atLimit" style="font-size: 0.65rem; margin-left: 0.25rem">(Limit)</span>
      </BaseButton>
    </div>

    <!-- Filter tabs -->
    <div class="filter-tabs mb-lg" v-if="campaignsStore.campaigns.length > 0">
      <button
        v-for="f in (['all', 'active', 'draft', 'paused'] as const)"
        :key="f"
        class="filter-tabs__tab"
        :class="{ 'is-active': filter === f }"
        @click="filter = f"
      >
        {{ f }}
        <span class="filter-tabs__count" v-if="f === 'all'">{{ campaignsStore.campaigns.length }}</span>
        <span class="filter-tabs__count" v-if="f === 'active'">{{ campaignsStore.activeCampaigns.length }}</span>
        <span class="filter-tabs__count" v-if="f === 'draft'">{{ campaignsStore.draftCampaigns.length }}</span>
        <span class="filter-tabs__count" v-if="f === 'paused'">{{ campaignsStore.pausedCampaigns.length }}</span>
      </button>
    </div>

    <div v-if="campaignsStore.loading" style="text-align: center; padding: 3rem">
      <LoadingSpinner />
    </div>

    <!-- Empty state -->
    <BaseCard v-else-if="campaignsStore.campaigns.length === 0" class="empty-state">
      <div class="empty-state__icon">+</div>
      <h2 class="mb-sm">No Campaigns Yet</h2>
      <p class="text-muted mb-lg">Create your first campaign to start the AI-powered marketing loop. Define your goal, choose platforms, and let the AI generate, publish, and optimize content for you.</p>
      <BaseButton @click="navigateTo('/campaigns/new')">Create First Campaign</BaseButton>
    </BaseCard>

    <!-- Filtered empty -->
    <p v-else-if="filteredCampaigns.length === 0" class="text-muted" style="text-align: center; padding: 2rem">
      No {{ filter }} campaigns.
    </p>

    <CampaignCard
      v-for="campaign in filteredCampaigns"
      :key="campaign.id"
      :campaign="campaign"
    />
  </div>
</template>

<style lang="scss" scoped>
.filter-tabs {
  display: flex;
  gap: 0;

  &__tab {
    padding: $space-xs $space-md;
    background: none;
    border: $border-style;
    color: $color-text-secondary;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    cursor: pointer;
    font-family: $font-family;
    font-size: $font-size-xs;

    & + & { margin-left: -2px; }

    &.is-active {
      background: #000000;
      color: #FFFFFF;
    }

    &:hover:not(.is-active) { background: $color-surface-hover; }
  }

  &__count {
    font-size: $font-size-xs;
    margin-left: $space-xs;
    opacity: 0.7;
  }
}

.empty-state {
  text-align: center;
  padding: $space-xl;

  &__icon {
    width: 64px;
    height: 64px;
    border: $border-style-heavy;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2rem;
    font-weight: 700;
    margin: 0 auto $space-lg;
  }
}
</style>
