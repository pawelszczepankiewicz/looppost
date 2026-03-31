<script setup lang="ts">
import type { Campaign } from '~/types';
import { formatDateTime } from '~/utils/formatters';

defineProps<{ campaign: Campaign }>();
</script>

<template>
  <NuxtLink :to="`/campaigns/${campaign.id}`" class="campaign-card">
    <div class="campaign-card__header">
      <h3 class="campaign-card__name">{{ campaign.name }}</h3>
      <CampaignStatus :status="campaign.status" />
    </div>
    <p class="campaign-card__goal text-secondary">{{ campaign.goal }}</p>
    <div class="campaign-card__meta">
      <span>Iteration {{ campaign.iteration }}</span>
      <span>{{ campaign.platforms.join(', ') }}</span>
      <span>{{ campaign.postsPerDay }}/day</span>
    </div>
    <div class="campaign-card__footer text-muted">
      Updated {{ formatDateTime(campaign.updatedAt) }}
    </div>
  </NuxtLink>
</template>

<style lang="scss" scoped>
.campaign-card {
  @include card;
  display: block;
  padding: $space-lg;
  text-decoration: none;
  color: inherit;
  transition: box-shadow $transition-fast;
  margin-bottom: $space-md;

  &:hover { @include card-hover; }

  &__header { @include flex-between; margin-bottom: $space-sm; }
  &__name { font-size: $font-size-lg; }
  &__goal { font-size: $font-size-sm; margin-bottom: $space-md; }

  &__meta {
    display: flex;
    gap: $space-lg;
    font-size: $font-size-sm;
    color: $color-text-secondary;
    margin-bottom: $space-sm;
  }

  &__footer { font-size: $font-size-xs; }
}
</style>
