<script setup lang="ts">
import { useTierGate } from '~/composables/useTierGate';

defineProps<{
  featureName: string;
  featureDescription: string;
}>();

const { isBusinessPlus } = useTierGate();
</script>

<template>
  <div v-if="isBusinessPlus">
    <slot />
  </div>
  <div v-else class="pro-gate">
    <div class="pro-gate__card">
      <span class="pro-gate__badge">PRO</span>
      <h2 class="pro-gate__title">{{ featureName }}</h2>
      <p class="pro-gate__desc">{{ featureDescription }}</p>
      <NuxtLink to="/billing" class="pro-gate__cta">
        <BaseButton>Upgrade to Business — $49/mo</BaseButton>
      </NuxtLink>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.pro-gate {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
  padding: $space-xl;

  &__card {
    text-align: center;
    background: $color-surface;
    border: $border-style-heavy;
    box-shadow: $shadow-lg;
    padding: $space-2xl;
    max-width: 500px;
    width: 100%;
  }

  &__badge {
    @include brutalist-badge($color-accent-yellow);
    color: #000000;
    font-size: $font-size-sm;
    margin-bottom: $space-lg;
    display: inline-block;
  }

  &__title {
    @include heading-style;
    font-size: $font-size-xl;
    margin-bottom: $space-md;
  }

  &__desc {
    color: $color-text-secondary;
    font-size: $font-size-sm;
    line-height: 1.6;
    margin-bottom: $space-xl;
  }

  &__cta {
    text-decoration: none;
  }
}
</style>
