<script setup lang="ts">
defineProps<{
  post: {
    platform: string;
    textContent: string;
    status: string;
    campaignName: string;
    isProjected?: boolean;
  };
}>();

function truncate(text: string, max: number) {
  return text.length > max ? text.slice(0, max) + '...' : text;
}
</script>

<template>
  <div class="cal-post" :class="{ 'is-projected': post.isProjected }">
    <div class="cal-post__top">
      <PlatformIcon :platform="post.platform as any" :size="14" />
      <span class="cal-post__status" :class="`is-${post.status}`">{{ post.isProjected ? 'planned' : post.status }}</span>
    </div>
    <p class="cal-post__text">{{ post.isProjected ? post.campaignName : truncate(post.textContent || '', 40) }}</p>
  </div>
</template>

<style lang="scss" scoped>
.cal-post {
  padding: $space-xs;
  border: 1px solid $color-border-light;
  background: $color-surface;
  font-size: 0.6875rem;
  line-height: 1.3;
  cursor: default;

  &.is-projected {
    border-style: dashed;
    border-color: $color-border-light;
    background: $color-bg;
    opacity: 0.7;
  }

  &__top {
    display: flex;
    align-items: center;
    gap: $space-xs;
    margin-bottom: 2px;
  }

  &__status {
    font-size: 0.5625rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    &.is-published { color: $color-success; }
    &.is-scheduled { color: $color-secondary; }
    &.is-failed { color: $color-danger; }
    &.is-pending_approval { color: $color-warning; }
    &.is-planned { color: $color-text-muted; }
  }

  &__text {
    color: $color-text-secondary;
    word-break: break-word;
  }
}
</style>
