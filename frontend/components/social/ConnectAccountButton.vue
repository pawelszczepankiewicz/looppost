<script setup lang="ts">
import type { Platform } from '~/types';
import { TIER_LIMITS } from '~/types';
import { useAuthStore } from '~/stores/auth';
import { useAccountsStore } from '~/stores/accounts';
import { useUiStore } from '~/stores/ui';

const props = defineProps<{ platform: Platform }>();
const authStore = useAuthStore();
const accountsStore = useAccountsStore();
const uiStore = useUiStore();
const config = useRuntimeConfig();

const limit = computed(() => TIER_LIMITS[authStore.tier].connectedAccounts);
const atLimit = computed(() => limit.value !== -1 && accountsStore.activeAccounts.length >= limit.value);
const allowedPlatforms = computed(() => TIER_LIMITS[authStore.tier].platforms);
const platformLocked = computed(() => !allowedPlatforms.value.includes(props.platform));

const loading = ref(false);

const labels: Record<Platform, string> = {
  facebook: 'Connect Facebook',
  twitter: 'Connect X (Twitter)',
  linkedin: 'Connect LinkedIn',
};

const platformFunctionNames: Record<Platform, string> = {
  facebook: 'facebookOAuthStart',
  twitter: 'twitterOAuthStart',
  linkedin: 'linkedinOAuthStart',
};

function connect() {
  if (!authStore.uid || !authStore.orgId) {
    uiStore.showToast('Please wait for account to load', 'error');
    return;
  }

  if (platformLocked.value) {
    uiStore.showToast(`${props.platform} is not available on your plan. Upgrade to connect this platform.`, 'error');
    return;
  }

  if (atLimit.value) {
    uiStore.showToast(`Account limit reached (${limit.value}). Upgrade your plan to connect more.`, 'error');
    return;
  }

  loading.value = true;
  const baseUrl = config.public.functionsBaseUrl;
  const fnName = platformFunctionNames[props.platform];
  const url = `${baseUrl}/${fnName}?uid=${authStore.uid}&orgId=${authStore.orgId}`;

  const popup = window.open(url, 'oauth', 'width=600,height=700');

  const handler = (event: MessageEvent) => {
    if (event.data?.type === 'oauth-success') {
      uiStore.showToast(`${props.platform} connected!`, 'success');
      cleanup();
    } else if (event.data?.type === 'oauth-error') {
      uiStore.showToast(event.data?.message || `Failed to connect ${props.platform}`, 'error');
      cleanup();
    }
  };

  // Detect popup closed without completing OAuth
  const pollTimer = setInterval(() => {
    if (popup && popup.closed) {
      cleanup();
    }
  }, 500);

  function cleanup() {
    loading.value = false;
    window.removeEventListener('message', handler);
    clearInterval(pollTimer);
  }

  window.addEventListener('message', handler);

  // Timeout cleanup
  setTimeout(cleanup, 120000);
}
</script>

<template>
  <BaseButton variant="secondary" :loading="loading" :disabled="platformLocked || atLimit" @click="connect">
    <PlatformIcon :platform="platform" :size="20" />
    {{ labels[platform] }}
    <span v-if="platformLocked" style="font-size: 0.65rem; margin-left: 0.25rem">(Upgrade)</span>
    <span v-else-if="atLimit" style="font-size: 0.65rem; margin-left: 0.25rem">(Limit)</span>
  </BaseButton>
</template>
