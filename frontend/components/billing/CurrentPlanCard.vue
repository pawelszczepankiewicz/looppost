<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useStripe } from '~/composables/useStripe';
import { formatDate } from '~/utils/formatters';

const authStore = useAuthStore();
const { openPortal, loading } = useStripe();
</script>

<template>
  <BaseCard class="plan-card">
    <h3>Current Plan: {{ authStore.tier.toUpperCase() }}</h3>

    <template v-if="authStore.subscription">
      <p class="text-secondary">
        Status: <strong>{{ authStore.subscription.status }}</strong>
      </p>
      <p v-if="authStore.subscription.currentPeriodEnd" class="text-muted">
        Renews {{ formatDate(authStore.subscription.currentPeriodEnd) }}
      </p>
      <p v-if="authStore.subscription.cancelAtPeriodEnd" class="text-warning">
        Cancels at end of period
      </p>
    </template>

    <BaseButton
      v-if="authStore.tier !== 'free'"
      variant="secondary"
      :loading="loading"
      class="mt-md"
      @click="openPortal()"
    >
      Manage Subscription
    </BaseButton>
  </BaseCard>
</template>

<style lang="scss" scoped>
.plan-card {
  h3 { margin-bottom: $space-sm; }
  p { margin-bottom: $space-xs; }
}
</style>
