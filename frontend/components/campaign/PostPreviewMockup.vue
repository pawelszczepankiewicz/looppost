<script setup lang="ts">
defineProps<{
  platform: string;
  text: string;
  imageUrl?: string | null;
  accountName?: string;
}>();
</script>

<template>
  <div class="mockup" :class="`mockup--${platform}`">
    <!-- Facebook -->
    <template v-if="platform === 'facebook'">
      <div class="mockup__header">
        <div class="mockup__avatar" />
        <div>
          <strong class="mockup__name">{{ accountName || 'Your Page' }}</strong>
          <span class="mockup__meta">Just now &middot; &#127760;</span>
        </div>
      </div>
      <p class="mockup__text">{{ text }}</p>
      <img v-if="imageUrl" :src="imageUrl" class="mockup__image" />
      <div class="mockup__fb-actions">
        <span>&#128077; Like</span>
        <span>&#128172; Comment</span>
        <span>&#8618; Share</span>
      </div>
    </template>

    <!-- Twitter/X -->
    <template v-else-if="platform === 'twitter'">
      <div class="mockup__header">
        <div class="mockup__avatar" />
        <div>
          <strong class="mockup__name">{{ accountName || '@yourhandle' }}</strong>
          <span class="mockup__meta">&middot; now</span>
        </div>
      </div>
      <p class="mockup__text">{{ text }}</p>
      <img v-if="imageUrl" :src="imageUrl" class="mockup__image" />
      <div class="mockup__x-actions">
        <span>&#128172;</span>
        <span>&#128257;</span>
        <span>&#10084;</span>
        <span>&#128279;</span>
      </div>
    </template>

    <!-- LinkedIn -->
    <template v-else-if="platform === 'linkedin'">
      <div class="mockup__header">
        <div class="mockup__avatar mockup__avatar--square" />
        <div>
          <strong class="mockup__name">{{ accountName || 'Your Profile' }}</strong>
          <span class="mockup__meta">Just now &middot; &#127760;</span>
        </div>
      </div>
      <p class="mockup__text mockup__text--linkedin">{{ text }}</p>
      <img v-if="imageUrl" :src="imageUrl" class="mockup__image" />
      <div class="mockup__li-actions">
        <span>&#128077; Like</span>
        <span>&#128172; Comment</span>
        <span>&#8618; Repost</span>
        <span>&#9993; Send</span>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.mockup {
  border: $border-style;
  background: $color-surface;
  padding: $space-md;
  max-width: 500px;
  font-size: $font-size-sm;

  &__header {
    display: flex;
    align-items: center;
    gap: $space-sm;
    margin-bottom: $space-md;
  }

  &__avatar {
    width: 40px;
    height: 40px;
    background: $color-border-light;
    border: 1px solid $color-border;
    border-radius: 50%;
    flex-shrink: 0;

    &--square { border-radius: 0; }
  }

  &__name {
    display: block;
    font-size: $font-size-sm;
  }

  &__meta {
    font-size: $font-size-xs;
    color: $color-text-muted;
  }

  &__text {
    line-height: 1.5;
    margin-bottom: $space-md;
    white-space: pre-wrap;
    word-break: break-word;

    &--linkedin { font-size: $font-size-base; }
  }

  &__image {
    width: 100%;
    border: 1px solid $color-border-light;
    margin-bottom: $space-md;
    max-height: 300px;
    object-fit: cover;
  }

  &__fb-actions,
  &__x-actions,
  &__li-actions {
    display: flex;
    gap: $space-lg;
    padding-top: $space-sm;
    border-top: 1px solid $color-border-light;
    font-size: $font-size-xs;
    color: $color-text-muted;
    font-weight: 700;
  }

  &--twitter {
    border-radius: 0;
  }

  &--facebook {
    border-width: 1px;
    box-shadow: $shadow-sm;
  }

  &--linkedin {
    border-width: 1px;
  }
}
</style>
