<script setup lang="ts">
import type { Platform } from '~/types';

const props = defineProps<{ platform: Platform; size?: number }>();

const labels: Record<Platform, string> = {
  facebook: 'FB',
  twitter: 'X',
  linkedin: 'LI',
};

const colors: Record<Platform, string> = {
  facebook: '#1877F2',
  twitter: '#000000',
  linkedin: '#0A66C2',
};
</script>

<template>
  <span
    class="platform-icon"
    :style="{ background: colors[platform], width: `${size || 32}px`, height: `${size || 32}px` }"
  >
    {{ labels[platform] }}
  </span>
</template>

<style lang="scss" scoped>
.platform-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: $radius-md;
  color: white;
  font-size: $font-size-xs;
  font-weight: 700;
  flex-shrink: 0;
}
</style>
