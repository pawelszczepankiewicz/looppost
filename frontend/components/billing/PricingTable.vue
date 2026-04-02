<script setup lang="ts">
import { useStripe } from "~/composables/useStripe";
import { useAuthStore } from "~/stores/auth";
import { TIER_LIMITS } from "~/types";

const authStore = useAuthStore();
const { startCheckout, loading } = useStripe();

const plans = [
  {
    name: "Free",
    tier: "free" as const,
    price: "$0",
    priceId: null,
    features: [
      `${TIER_LIMITS.free.postsPerMonth} posts/month`,
      `${TIER_LIMITS.free.connectedAccounts} connected account`,
      `${TIER_LIMITS.free.campaignsActive} active campaign`,
      "X (Twitter) only",
      "2 variants per generation",
    ],
  },
  {
    name: "Business",
    tier: "business" as const,
    price: "$49/mo",
    priceId: "price_1TGjzGD9xHjsHM0qscSwE1dq",
    features: [
      `${TIER_LIMITS.business.postsPerMonth} posts/month`,
      `${TIER_LIMITS.business.connectedAccounts} connected accounts`,
      `${TIER_LIMITS.business.campaignsActive} active campaigns`,
      "All platforms (Facebook, X, LinkedIn)",
      "5 variants per generation",
      "Content Calendar",
      "Campaign Templates",
      "Best Time Analytics",
      "Performance Benchmarks",
      "CSV Export",
      "Brand Voice Profiles",
      "Bulk Approve/Reject",
      "Post Preview Mockups",
      "Content Recycling",
      "Hashtag Optimization",
    ],
  },
  {
    name: "Enterprise",
    tier: "enterprise" as const,
    price: "Custom",
    priceId: null,
    contactUs: true,
    features: [
      "Custom post limits",
      "All platforms",
      "Priority support",
      "Dedicated account manager",
    ],
  },
];
</script>

<template>
  <div class="pricing">
    <BaseCard
      v-for="plan in plans"
      :key="plan.tier"
      class="pricing__plan"
      :class="{ 'is-current': authStore.tier === plan.tier }"
    >
      <h3>{{ plan.name }}</h3>
      <div class="pricing__price">{{ plan.price }}</div>
      <ul class="pricing__features">
        <li v-for="f in plan.features" :key="f">{{ f }}</li>
      </ul>
      <BaseButton
        v-if="plan.priceId && authStore.tier !== plan.tier"
        :loading="loading"
        @click="startCheckout(plan.priceId)"
      >
        Upgrade
      </BaseButton>
      <a
        v-else-if="plan.contactUs && authStore.tier !== plan.tier"
        href="mailto:contact@looppost.cloud?subject=Enterprise%20Plan%20Inquiry"
        class="pricing__contact"
      >
        Contact Us
      </a>
      <span v-else-if="authStore.tier === plan.tier" class="pricing__current"
        >Current Plan</span
      >
    </BaseCard>
  </div>
</template>

<style lang="scss" scoped>
.pricing {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: $space-lg;

  &__plan {
    text-align: center;
    padding: $space-xl;

    &.is-current {
      border-width: 3px;
      box-shadow: 6px 6px 0 $color-primary;
    }

    h3 {
      margin-bottom: $space-sm;
    }
  }

  &__price {
    font-size: $font-size-3xl;
    font-weight: 700;
    color: #000000;
    margin-bottom: $space-lg;
  }

  &__features {
    list-style: none;
    margin-bottom: $space-xl;

    li {
      padding: $space-xs 0;
      font-size: $font-size-sm;
      color: $color-text;
      border-bottom: 1px solid $color-border-light;
    }
  }

  &__current {
    @include brutalist-badge($color-primary);
    color: #000000;
  }

  &__contact {
    display: inline-block;
    padding: $space-sm $space-lg;
    border: $border-style;
    background: $color-surface;
    color: $color-text;
    font-weight: 700;
    font-family: $font-family;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    text-decoration: none;
    cursor: pointer;
    transition: all $transition-fast;
    box-shadow: $shadow-sm;

    &:hover {
      background: #000000;
      color: #ffffff;
      transform: translate(-2px, -2px);
      box-shadow: $shadow-md;
    }
  }
}
</style>
