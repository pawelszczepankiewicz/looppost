<script setup lang="ts">
const props = defineProps<{ status: string }>();

const colors: Record<string, string> = {
  draft: 'muted',
  active: 'success',
  paused: 'warning',
  completed: 'info',
  failed: 'danger',
  generated: 'warning',
  approved: 'success',
  rejected: 'danger',
  scheduled: 'info',
  published: 'success',
  publishing: 'warning',
  pending_approval: 'muted',
  rate_limited: 'warning',
  canceled: 'muted',
  deleted_from_platform: 'danger',
};
</script>

<template>
  <span class="status-badge" :class="`status-badge--${colors[status]}`">
    {{ status }}
  </span>
</template>

<style lang="scss" scoped>
.status-badge {
  @include brutalist-badge(transparent);

  &--success { background: $color-success; color: #000000; }
  &--warning { background: $color-warning; color: #000000; }
  &--danger { background: $color-danger; color: #FFFFFF; }
  &--info { background: $color-secondary; color: #FFFFFF; }
  &--muted { background: #CCCCCC; color: #000000; }
}
</style>
