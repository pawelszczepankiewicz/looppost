<script setup lang="ts">
import { useCampaignActions } from '~/composables/useCampaign';
import { useUiStore } from '~/stores/ui';
import type { PostVariant } from '~/types';

const props = defineProps<{
  campaignId: string;
  variants: PostVariant[];
}>();

const emit = defineEmits<{
  (e: 'done'): void;
}>();

const uiStore = useUiStore();
const { updateVariant } = useCampaignActions();

const selected = defineModel<string[]>('selected', { default: () => [] });
const processing = ref(false);

const allSelected = computed({
  get: () => selected.value.length === props.variants.length && props.variants.length > 0,
  set: (val: boolean) => {
    selected.value = val ? props.variants.map(v => v.id) : [];
  },
});

async function bulkAction(status: 'approved' | 'rejected') {
  if (selected.value.length === 0) return;
  processing.value = true;
  try {
    await Promise.all(
      selected.value.map(id =>
        updateVariant(props.campaignId, id, { status })
      )
    );
    uiStore.showToast(`${selected.value.length} variants ${status}`, 'success');
    selected.value = [];
    emit('done');
  } catch (err: any) {
    uiStore.showToast(err.message || `Failed to ${status}`, 'error');
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <div v-if="variants.length > 0" class="bulk-actions">
    <label class="bulk-actions__select-all">
      <input type="checkbox" v-model="allSelected" />
      <span>Select All</span>
    </label>
    <span class="bulk-actions__count">{{ selected.length }} selected</span>
    <BaseButton
      size="sm"
      :disabled="selected.length === 0"
      :loading="processing"
      @click="bulkAction('approved')"
    >
      Approve Selected
    </BaseButton>
    <BaseButton
      size="sm"
      variant="danger"
      :disabled="selected.length === 0"
      :loading="processing"
      @click="bulkAction('rejected')"
    >
      Reject Selected
    </BaseButton>
  </div>
</template>

<style lang="scss" scoped>
.bulk-actions {
  display: flex;
  align-items: center;
  gap: $space-md;
  padding: $space-md;
  border: $border-style;
  background: $color-surface;
  margin-bottom: $space-md;

  &__select-all {
    display: flex;
    align-items: center;
    gap: $space-sm;
    cursor: pointer;
    font-size: $font-size-sm;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;

    input { width: 18px; height: 18px; accent-color: $color-primary; }
  }

  &__count {
    font-size: $font-size-xs;
    color: $color-text-muted;
  }
}
</style>
