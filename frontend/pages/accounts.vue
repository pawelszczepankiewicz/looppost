<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useAccountsStore } from '~/stores/accounts';
import type { Platform } from '~/types';
import { TIER_LIMITS } from '~/types';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const accountsStore = useAccountsStore();

onMounted(() => {
  accountsStore.listen();
});

const allPlatforms: Platform[] = ['twitter', 'facebook', 'linkedin'];

const tier = computed(() => authStore.tier);
const accountLimit = computed(() => TIER_LIMITS[tier.value].connectedAccounts);
const allowedPlatforms = computed(() => TIER_LIMITS[tier.value].platforms as string[]);
</script>

<template>
  <div>
    <div style="display: flex; justify-content: space-between; align-items: center" class="mb-lg">
      <div>
        <h1>Connected Accounts</h1>
        <p class="text-muted mt-xs" style="font-size: 0.75rem">
          {{ accountsStore.activeAccounts.length }} / {{ accountLimit === -1 ? 'Unlimited' : accountLimit }} accounts connected
        </p>
      </div>
    </div>

    <div class="mb-lg" style="display: flex; gap: 0.5rem">
      <ConnectAccountButton v-for="p in allPlatforms" :key="p" :platform="p" />
    </div>

    <p v-if="allowedPlatforms.length < 3" class="text-muted mb-md" style="font-size: 0.75rem">
      Your {{ tier }} plan supports {{ allowedPlatforms.join(', ') }} only.
      <NuxtLink to="/billing" style="color: inherit; text-decoration: underline">Upgrade</NuxtLink> for all platforms.
    </p>

    <div v-if="accountsStore.loading" style="text-align: center; padding: 3rem">
      <LoadingSpinner />
    </div>

    <!-- Empty state -->
    <BaseCard v-else-if="accountsStore.accounts.length === 0" class="empty-state">
      <h2 class="mb-sm">No Accounts Connected</h2>
      <p class="text-muted mb-md">Connect your social media accounts to start publishing AI-generated content. Click one of the buttons above to begin the OAuth flow.</p>
      <div class="empty-state__platforms">
        <div class="empty-state__platform">
          <PlatformIcon platform="twitter" :size="24" />
          <span>Twitter / X</span>
        </div>
        <div class="empty-state__platform">
          <PlatformIcon platform="facebook" :size="24" />
          <span>Facebook</span>
        </div>
        <div class="empty-state__platform">
          <PlatformIcon platform="linkedin" :size="24" />
          <span>LinkedIn</span>
        </div>
      </div>
    </BaseCard>

    <AccountCard v-for="account in accountsStore.accounts" :key="account.id" :account="account" />
  </div>
</template>

<style lang="scss" scoped>
.empty-state {
  text-align: center;
  padding: $space-xl;

  &__platforms {
    display: flex;
    justify-content: center;
    gap: $space-xl;
    margin-top: $space-lg;
  }

  &__platform {
    display: flex;
    align-items: center;
    gap: $space-sm;
    font-weight: 700;
    text-transform: uppercase;
    font-size: $font-size-sm;
    letter-spacing: 0.05em;
    padding: $space-sm $space-md;
    border: $border-style;
  }
}
</style>
