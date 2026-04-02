<script setup lang="ts">
import type { PostVariant } from '~/types';

const props = defineProps<{
  open: boolean;
  variant: PostVariant;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const platforms = computed(() => {
  const tc = props.variant.textContent || {};
  return Object.entries(tc)
    .filter(([, val]) => val)
    .map(([platform, text]) => ({ platform, text: text as string }));
});

const activeTab = ref(platforms.value[0]?.platform || 'twitter');

watch(() => props.open, (val) => {
  if (val && platforms.value.length > 0) {
    activeTab.value = platforms.value[0].platform;
  }
});

const activeText = computed(() =>
  platforms.value.find(p => p.platform === activeTab.value)?.text || ''
);
</script>

<template>
  <BaseModal :open="open" title="Post Preview" @close="emit('close')">
    <div v-if="platforms.length > 1" class="preview-tabs mb-md">
      <button
        v-for="p in platforms"
        :key="p.platform"
        class="preview-tabs__tab"
        :class="{ 'is-active': activeTab === p.platform }"
        @click="activeTab = p.platform"
      >
        {{ p.platform }}
      </button>
    </div>

    <PostPreviewMockup
      :platform="activeTab"
      :text="activeText"
      :image-url="variant.imageUrl"
    />
  </BaseModal>
</template>

<style lang="scss" scoped>
.preview-tabs {
  display: flex;
  gap: 0;
  border-bottom: $border-style;

  &__tab {
    padding: $space-xs $space-md;
    background: none;
    border: $border-style;
    border-bottom: none;
    margin-bottom: -2px;
    font-family: $font-family;
    font-size: $font-size-xs;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    cursor: pointer;
    color: $color-text-muted;

    & + & { margin-left: -2px; }

    &.is-active {
      background: $color-primary;
      color: #000000;
      z-index: 1;
      position: relative;
    }

    &:hover:not(.is-active) {
      background: #000000;
      color: #FFFFFF;
    }
  }
}
</style>
