<script setup lang="ts">
import { useTierGate } from '~/composables/useTierGate';

defineProps<{
  featureName: string;
}>();

const { isBusinessPlus } = useTierGate();
</script>

<template>
  <div v-if="isBusinessPlus">
    <slot />
  </div>
  <BaseCard v-else class="pro-inline">
    <div class="pro-inline__content">
      <span class="pro-inline__lock">&#128274;</span>
      <div>
        <strong class="pro-inline__name">{{ featureName }}</strong>
        <span class="pro-inline__badge">PRO</span>
      </div>
      <NuxtLink to="/billing" class="pro-inline__link">
        <BaseButton size="sm" variant="secondary">Upgrade</BaseButton>
      </NuxtLink>
    </div>
  </BaseCard>
</template>

<style lang="scss" scoped>
.pro-inline {
  border-style: dashed;
  border-color: $color-border-light;
  opacity: 0.85;

  &__content {
    display: flex;
    align-items: center;
    gap: $space-md;
  }

  &__lock {
    font-size: $font-size-lg;
  }

  &__name {
    font-size: $font-size-sm;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-weight: 700;
  }

  &__badge {
    @include brutalist-badge($color-accent-yellow);
    color: #000000;
    margin-left: $space-sm;
    font-size: $font-size-xs;
  }

  &__link {
    margin-left: auto;
    text-decoration: none;
  }
}
</style>
