<script setup lang="ts">
import { useTemplates } from '~/composables/useTemplates';
import { useUiStore } from '~/stores/ui';
import { useTierGate } from '~/composables/useTierGate';

const props = defineProps<{
  campaignId: string;
  campaignName: string;
}>();

const { isBusinessPlus } = useTierGate();
const { saveAsTemplate } = useTemplates();
const uiStore = useUiStore();

const showModal = ref(false);
const templateName = ref('');
const saving = ref(false);

function open() {
  templateName.value = `${props.campaignName} Template`;
  showModal.value = true;
}

async function save() {
  if (!templateName.value.trim()) return;
  saving.value = true;
  try {
    await saveAsTemplate(props.campaignId, templateName.value.trim());
    uiStore.showToast('Template saved!', 'success');
    showModal.value = false;
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to save template', 'error');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <template v-if="isBusinessPlus">
    <BaseButton size="sm" variant="secondary" @click="open">Save as Template</BaseButton>

    <BaseModal :open="showModal" title="Save as Template" @close="showModal = false">
      <BaseInput v-model="templateName" label="Template Name" placeholder="e.g., Product Launch Template" />
      <div style="display: flex; gap: 0.5rem; justify-content: flex-end" class="mt-lg">
        <BaseButton variant="secondary" @click="showModal = false">Cancel</BaseButton>
        <BaseButton :loading="saving" @click="save">Save Template</BaseButton>
      </div>
    </BaseModal>
  </template>
</template>
