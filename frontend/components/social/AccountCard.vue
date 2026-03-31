<script setup lang="ts">
import type { SocialAccount } from '~/types';
import { formatDateTime } from '~/utils/formatters';

defineProps<{ account: SocialAccount }>();
</script>

<template>
  <BaseCard class="account-card">
    <div class="account-card__header">
      <PlatformIcon :platform="account.platform" />
      <div>
        <strong>{{ account.platformUserName }}</strong>
        <span class="text-muted"> &middot; {{ account.accountType }}</span>
      </div>
      <span
        class="account-card__status"
        :class="account.isActive ? 'text-success' : 'text-danger'"
      >
        {{ account.isActive ? 'Connected' : 'Disconnected' }}
      </span>
    </div>

    <div v-if="account.lastError" class="account-card__error text-danger">
      {{ account.lastError }}
    </div>

    <div class="account-card__meta text-muted">
      Connected {{ formatDateTime(account.connectedAt) }}
      <template v-if="account.lastPublishedAt">
        &middot; Last post {{ formatDateTime(account.lastPublishedAt) }}
      </template>
    </div>
  </BaseCard>
</template>

<style lang="scss" scoped>
.account-card {
  margin-bottom: $space-md;

  &__header {
    display: flex;
    align-items: center;
    gap: $space-md;
    margin-bottom: $space-sm;
  }

  &__status { margin-left: auto; font-size: $font-size-sm; font-weight: 500; }
  &__error { font-size: $font-size-sm; margin-bottom: $space-sm; }
  &__meta { font-size: $font-size-xs; }
}
</style>
