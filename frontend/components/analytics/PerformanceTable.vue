<script setup lang="ts">
import type { Post } from '~/types';
import { formatDateTime, formatNumber } from '~/utils/formatters';

defineProps<{
  posts: Post[];
  campaignId: string;
}>();

const emit = defineEmits<{
  (e: 'markDeleted', postId: string): void;
}>();
</script>

<template>
  <div class="perf-table">
    <table>
      <thead>
        <tr>
          <th>Platform</th>
          <th>Content</th>
          <th>Status</th>
          <th>Published</th>
          <th>Link</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="post in posts" :key="post.id">
          <td class="perf-table__platform">{{ post.platform }}</td>
          <td class="perf-table__content">{{ post.textContent?.slice(0, 80) }}...</td>
          <td><CampaignStatus :status="post.status as any" /></td>
          <td class="text-muted">{{ formatDateTime(post.publishedAt) }}</td>
          <td>
            <a v-if="post.publishedUrl" :href="post.publishedUrl" target="_blank" rel="noopener">View</a>
          </td>
          <td>
            <button
              v-if="post.status === 'published'"
              class="btn btn--sm btn--danger"
              @click="emit('markDeleted', post.id)"
            >
              Mark deleted
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.perf-table {
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th, td {
    padding: $space-sm $space-md;
    text-align: left;
    border-bottom: $border-style;
    font-size: $font-size-sm;
  }

  th {
    font-weight: 700;
    color: #000000;
    font-size: $font-size-xs;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: $color-bg;
    border-bottom: $border-style-heavy;
  }

  &__content {
    max-width: 300px;
    @include truncate;
  }

  &__platform { text-transform: capitalize; }
}
</style>
