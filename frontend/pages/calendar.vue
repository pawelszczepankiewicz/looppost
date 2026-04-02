<script setup lang="ts">
import { useCalendarPosts } from '~/composables/useCalendarPosts';
import { useAuthStore } from '~/stores/auth';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const { postsByDate, loading, listen } = useCalendarPosts();

// Wait for orgId to be available before subscribing
const stopWatch = watch(
  () => authStore.orgId,
  (orgId) => {
    if (orgId) {
      listen();
      stopWatch();
    }
  },
  { immediate: true }
);
</script>

<template>
  <div>
    <h1 class="mb-lg">Content Calendar</h1>

    <ProFeatureGate
      feature-name="Content Calendar"
      feature-description="See all your scheduled and published posts in a visual calendar view. Plan your content strategy at a glance across all campaigns and platforms."
    >
      <div v-if="loading" style="text-align: center; padding: 3rem">
        <LoadingSpinner />
      </div>
      <CalendarGrid v-else :posts-by-date="postsByDate" />
    </ProFeatureGate>
  </div>
</template>
