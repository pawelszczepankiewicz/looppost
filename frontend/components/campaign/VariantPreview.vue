<script setup lang="ts">
import type { PostVariant } from '~/types';
import { useCampaignActions } from '~/composables/useCampaign';
import { useUiStore } from '~/stores/ui';

const props = defineProps<{
  variant: PostVariant;
  campaignId: string;
  editable?: boolean;
  selectable?: boolean;
}>();

const selected = defineModel<boolean>('selected', { default: false });
const showPreview = ref(false);

const uiStore = useUiStore();
const { updateVariant, loading } = useCampaignActions();

const editing = ref(false);
const editedContent = ref<Record<string, string | null>>({});

const platformText = (v: PostVariant) => {
  const tc = v.textContent || {};
  return Object.entries(tc)
    .filter(([, val]) => val)
    .map(([platform, text]) => ({ platform, text }));
};

function startEdit() {
  editedContent.value = { ...props.variant.textContent };
  editing.value = true;
}

function cancelEdit() {
  editing.value = false;
  editedContent.value = {};
}

async function saveEdit() {
  try {
    await updateVariant(props.campaignId, props.variant.id, {
      textContent: editedContent.value,
    });
    uiStore.showToast('Variant updated', 'success');
    editing.value = false;
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to update', 'error');
  }
}

async function approve() {
  try {
    await updateVariant(props.campaignId, props.variant.id, { status: 'approved' });
    uiStore.showToast('Variant approved', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to approve', 'error');
  }
}

async function reject() {
  try {
    await updateVariant(props.campaignId, props.variant.id, { status: 'rejected' });
    uiStore.showToast('Variant rejected', 'info');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to reject', 'error');
  }
}
</script>

<template>
  <BaseCard padding="sm" class="variant-preview">
    <div class="variant-preview__header">
      <label v-if="selectable" class="variant-preview__checkbox">
        <input type="checkbox" v-model="selected" />
      </label>
      <span class="variant-preview__iteration">Iter. {{ variant.iteration }}</span>
      <CampaignStatus :status="variant.status as any" />
    </div>

    <!-- View mode -->
    <template v-if="!editing">
      <div v-for="entry in platformText(variant)" :key="entry.platform" class="variant-preview__content">
        <span class="variant-preview__platform">{{ entry.platform }}</span>
        <p>{{ entry.text }}</p>
      </div>
    </template>

    <!-- Edit mode -->
    <template v-else>
      <div v-for="(text, platform) in editedContent" :key="platform" class="variant-preview__content">
        <template v-if="text">
          <span class="variant-preview__platform">{{ platform }}</span>
          <textarea
            v-model="editedContent[platform]"
            class="variant-preview__textarea"
            rows="4"
          />
        </template>
      </div>
    </template>

    <img
      v-if="variant.imageUrl"
      :src="variant.imageUrl"
      alt="Generated image"
      class="variant-preview__image"
    />

    <div v-if="variant.tags?.length" class="variant-preview__tags">
      <span v-for="tag in variant.tags" :key="tag" class="variant-preview__tag">{{ tag }}</span>
    </div>

    <!-- Action buttons -->
    <div v-if="editable || editing" class="variant-preview__actions">
      <template v-if="editing">
        <BaseButton size="sm" :loading="loading" @click="saveEdit">Save</BaseButton>
        <BaseButton size="sm" variant="secondary" @click="cancelEdit">Cancel</BaseButton>
      </template>
      <template v-else>
        <BaseButton size="sm" @click="approve" :loading="loading">Approve</BaseButton>
        <BaseButton size="sm" variant="secondary" @click="startEdit">Edit</BaseButton>
        <BaseButton size="sm" variant="danger" @click="reject" :loading="loading">Reject</BaseButton>
        <BaseButton size="sm" variant="secondary" @click="showPreview = true">Preview</BaseButton>
      </template>
    </div>

    <PostPreviewModal :open="showPreview" :variant="variant" @close="showPreview = false" />
  </BaseCard>
</template>

<style lang="scss" scoped>
.variant-preview {
  margin-bottom: $space-md;

  &__header { @include flex-between; margin-bottom: $space-sm; }
  &__iteration { font-size: $font-size-xs; color: $color-text-muted; }
  &__checkbox {
    cursor: pointer;
    input { width: 18px; height: 18px; accent-color: $color-primary; }
  }

  &__content {
    margin-bottom: $space-sm;
    p { font-size: $font-size-sm; line-height: 1.5; }
  }

  &__platform {
    font-size: $font-size-xs;
    font-weight: 600;
    text-transform: uppercase;
    color: $color-primary;
    margin-bottom: $space-xs;
    display: block;
  }

  &__image {
    border-radius: 0;
    border: $border-style;
    margin-top: $space-sm;
    max-height: 200px;
    object-fit: cover;
    width: 100%;
  }

  &__tags { display: flex; gap: $space-xs; flex-wrap: wrap; margin-top: $space-sm; }
  &__tag {
    @include brutalist-badge($color-surface-hover);
    color: $color-text-secondary;
  }

  &__textarea {
    width: 100%;
    font-family: $font-family;
    font-size: $font-size-sm;
    padding: $space-sm;
    border: $border-style;
    border-radius: 0;
    background: $color-surface;
    color: $color-text;
    resize: vertical;
    &:focus {
      outline: none;
      box-shadow: 0 0 0 3px $color-primary;
    }
  }

  &__actions {
    display: flex;
    gap: $space-xs;
    margin-top: $space-md;
    padding-top: $space-md;
    border-top: 1px solid $color-border;
  }
}
</style>
