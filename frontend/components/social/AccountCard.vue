<script setup lang="ts">
import type { SocialAccount, Platform } from '~/types';
import { formatDateTime } from '~/utils/formatters';
import { useAuthStore } from '~/stores/auth';
import { useUiStore } from '~/stores/ui';

const props = defineProps<{ account: SocialAccount }>();
const authStore = useAuthStore();
const uiStore = useUiStore();
const config = useRuntimeConfig();

const reconnecting = ref(false);

const platformFunctionNames: Record<Platform, string> = {
  facebook: 'facebookOAuthStart',
  twitter: 'twitterOAuthStart',
  linkedin: 'linkedinOAuthStart',
};

function reconnect() {
  if (!authStore.uid || !authStore.orgId) return;

  reconnecting.value = true;
  const baseUrl = config.public.functionsBaseUrl;
  const fnName = platformFunctionNames[props.account.platform];
  const url = `${baseUrl}/${fnName}?uid=${authStore.uid}&orgId=${authStore.orgId}`;

  const popup = window.open(url, 'oauth', 'width=600,height=700');

  const handler = (event: MessageEvent) => {
    if (event.data?.type === 'oauth-success') {
      uiStore.showToast(`${props.account.platform} reconnected!`, 'success');
      cleanup();
    } else if (event.data?.type === 'oauth-error') {
      uiStore.showToast(event.data?.message || `Failed to reconnect ${props.account.platform}`, 'error');
      cleanup();
    }
  };

  const pollTimer = setInterval(() => {
    if (popup && popup.closed) cleanup();
  }, 500);

  function cleanup() {
    reconnecting.value = false;
    window.removeEventListener('message', handler);
    clearInterval(pollTimer);
  }

  window.addEventListener('message', handler);
  setTimeout(cleanup, 120000);
}
</script>

<template>
  <BaseCard class="account-card">
    <div class="account-card__header">
      <PlatformIcon :platform="account.platform" />
      <div>
        <strong>{{ account.platformUserName }}</strong>
        <span class="text-muted"> &middot; {{ account.accountType }}</span>
      </div>
      <div class="account-card__actions">
        <BaseButton variant="secondary" size="sm" :loading="reconnecting" @click="reconnect">
          Reconnect
        </BaseButton>
        <span
          class="account-card__status"
          :class="account.isActive ? 'text-success' : 'text-danger'"
        >
          {{ account.isActive ? 'Connected' : 'Disconnected' }}
        </span>
      </div>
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

  &__actions { margin-left: auto; display: flex; align-items: center; gap: $space-md; }
  &__status { font-size: $font-size-sm; font-weight: 500; }
  &__error { font-size: $font-size-sm; margin-bottom: $space-sm; }
  &__meta { font-size: $font-size-xs; }
}
</style>
