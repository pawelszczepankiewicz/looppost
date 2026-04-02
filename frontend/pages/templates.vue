<script setup lang="ts">
import { useTemplates } from '~/composables/useTemplates';
import { useUiStore } from '~/stores/ui';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const { templates, loading, fetchTemplates, removeTemplate } = useTemplates();
const uiStore = useUiStore();
const deleting = ref<string | null>(null);

onMounted(() => {
  fetchTemplates();
});

async function handleDelete(id: string) {
  deleting.value = id;
  try {
    await removeTemplate(id);
    uiStore.showToast('Template deleted', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to delete', 'error');
  } finally {
    deleting.value = null;
  }
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Campaign Templates</h1>

    <ProFeatureGate
      feature-name="Campaign Templates"
      feature-description="Save your best campaign configurations as reusable templates. Start new campaigns in seconds with proven settings for audience, tone, platforms, and more."
    >
      <div v-if="loading" style="text-align: center; padding: 3rem">
        <LoadingSpinner />
      </div>

      <div v-else-if="templates.length === 0" class="empty-state">
        <BaseCard style="text-align: center; padding: 2rem">
          <h3 class="mb-sm">No Templates Yet</h3>
          <p class="text-muted mb-md">Open any campaign and click "Save as Template" to create your first template.</p>
          <BaseButton variant="secondary" @click="navigateTo('/campaigns')">Go to Campaigns</BaseButton>
        </BaseCard>
      </div>

      <div v-else class="grid-3">
        <BaseCard v-for="t in templates" :key="t.id" class="template-card">
          <h3 class="template-card__name">{{ t.name }}</h3>
          <div class="template-card__meta">
            <span>{{ t.tone }}</span>
            <span>&middot;</span>
            <span>{{ t.platforms.join(', ') }}</span>
          </div>
          <p class="template-card__goal text-muted">{{ t.goal }}</p>
          <div class="template-card__tags">
            <span v-for="topic in t.topics.slice(0, 3)" :key="topic" class="template-card__tag">{{ topic }}</span>
          </div>
          <div class="template-card__actions">
            <BaseButton size="sm" @click="navigateTo(`/campaigns/new?templateId=${t.id}`)">Use Template</BaseButton>
            <BaseButton size="sm" variant="danger" :loading="deleting === t.id" @click="handleDelete(t.id)">Delete</BaseButton>
          </div>
        </BaseCard>
      </div>
    </ProFeatureGate>
  </div>
</template>

<style lang="scss" scoped>
.template-card {
  display: flex;
  flex-direction: column;

  &__name {
    font-size: $font-size-base;
    margin-bottom: $space-sm;
  }

  &__meta {
    font-size: $font-size-xs;
    color: $color-text-muted;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    display: flex;
    gap: $space-xs;
    margin-bottom: $space-sm;
  }

  &__goal {
    font-size: $font-size-sm;
    line-height: 1.4;
    margin-bottom: $space-md;
    flex: 1;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__tags {
    display: flex;
    gap: $space-xs;
    flex-wrap: wrap;
    margin-bottom: $space-md;
  }

  &__tag {
    @include brutalist-badge($color-surface-hover);
    color: $color-text-secondary;
  }

  &__actions {
    display: flex;
    gap: $space-xs;
    padding-top: $space-md;
    border-top: 1px solid $color-border;
  }
}
</style>
