<script setup lang="ts">
import { useUiStore } from "~/stores/ui";

definePageMeta({ layout: "default", middleware: ["auth"] });

const route = useRoute();
const uiStore = useUiStore();

onMounted(() => {
  if (route.query.success === "true") {
    uiStore.showToast("Subscription activated!", "success");
  } else if (route.query.canceled === "true") {
    uiStore.showToast("Checkout canceled", "info");
  }
});
</script>

<template>
  <div>
    <h1 class="mb-lg">Billing</h1>

    <CurrentPlanCard class="mb-xl" />

    <h2 class="mb-md mt-md">Plans</h2>
    <PricingTable />
  </div>
</template>
