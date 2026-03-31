<script setup lang="ts">
import type { Platform } from '~/types';
import { TIER_LIMITS } from '~/types';
import { useAuthStore } from '~/stores/auth';

const props = defineProps<{ modelValue: Platform[] }>();
const emit = defineEmits<{ 'update:modelValue': [value: Platform[]] }>();

const authStore = useAuthStore();
const allowedPlatforms = computed(() => TIER_LIMITS[authStore.tier].platforms);

const platforms: { value: Platform; label: string }[] = [
  { value: 'twitter', label: 'X (Twitter)' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'linkedin', label: 'LinkedIn' },
];

function toggle(platform: Platform) {
  if (!allowedPlatforms.value.includes(platform)) return;
  const current = [...props.modelValue];
  const idx = current.indexOf(platform);
  if (idx >= 0) {
    current.splice(idx, 1);
  } else {
    current.push(platform);
  }
  emit('update:modelValue', current);
}
</script>

<template>
  <div class="platform-selector">
    <label class="platform-selector__label">Select Platforms</label>
    <div class="platform-selector__options">
      <button
        v-for="p in platforms"
        :key="p.value"
        type="button"
        class="platform-selector__option"
        :class="{
          'is-selected': modelValue.includes(p.value),
          'is-locked': !allowedPlatforms.includes(p.value),
        }"
        :disabled="!allowedPlatforms.includes(p.value)"
        @click="toggle(p.value)"
      >
        {{ p.label }}
        <span v-if="!allowedPlatforms.includes(p.value)" class="platform-selector__lock">Upgrade</span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.platform-selector {
  margin-bottom: $space-md;

  &__label {
    display: block;
    font-size: $font-size-sm;
    font-weight: 700;
    margin-bottom: $space-sm;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  &__options {
    display: flex;
    gap: $space-sm;
  }

  &__option {
    padding: $space-sm $space-lg;
    border: $border-style;
    border-radius: 0;
    background: $color-surface;
    cursor: pointer;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    transition: all $transition-fast;

    &:hover:not(:disabled) { background: $color-surface-hover; }

    &.is-selected {
      background: $color-primary;
      color: #000000;
      box-shadow: $shadow-sm;
    }

    &.is-locked {
      opacity: 0.4;
      cursor: not-allowed;
      position: relative;
    }
  }

  &__lock {
    font-size: $font-size-xs;
    background: $color-text-muted;
    color: #FFFFFF;
    padding: 1px 4px;
    margin-left: $space-xs;
  }
}
</style>
