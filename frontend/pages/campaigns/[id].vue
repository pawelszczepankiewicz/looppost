<script setup lang="ts">
import { useCampaign, useCampaignActions } from '~/composables/useCampaign';
import { useUiStore } from '~/stores/ui';
import { useTierGate } from '~/composables/useTierGate';
import { formatDateTime } from '~/utils/formatters';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const { isBusinessPlus } = useTierGate();

const route = useRoute();
const campaignId = route.params.id as string;
const uiStore = useUiStore();
const { launch, pause, remove, clone, rename, update, markPostDeleted, isLoading, anyLoading } = useCampaignActions();

const { campaign, variants, posts, insights, loading, listen } = useCampaign(campaignId);

onMounted(() => {
  listen();
});

const tab = ref<'overview' | 'variants' | 'posts' | 'insights'>('overview');
const showDeleteModal = ref(false);
const showEditModal = ref(false);
const isEditingName = ref(false);
const editName = ref('');

const toneOptions = ['professional', 'casual', 'witty', 'authoritative', 'friendly', 'edgy'] as const;
const languageOptions = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
  'Dutch', 'Polish', 'Swedish', 'Norwegian', 'Danish', 'Finnish',
  'Czech', 'Romanian', 'Hungarian', 'Japanese', 'Korean', 'Chinese',
  'Arabic', 'Hindi', 'Turkish', 'Ukrainian', 'Russian',
];
const postsPerDayOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const editForm = ref({
  goal: '',
  targetAudience: '',
  tone: '' as string,
  topics: '',
  callToAction: '',
  linkUrl: '',
  postsPerDay: 1,
  variantsPerIteration: 5,
  language: 'English',
  imageDirection: '',
  knowledgeBaseUrls: '',
  autoApprove: false,
  includeHashtags: false,
  allowTextInImage: false,
  imagePlatforms: [] as string[],
  recycleTopPosts: false,
  recycleCooldownDays: 30,
});

function openEditModal() {
  if (!campaign.value) return;
  editForm.value = {
    goal: campaign.value.goal,
    targetAudience: campaign.value.targetAudience,
    tone: campaign.value.tone,
    topics: campaign.value.topics.join(', '),
    callToAction: campaign.value.callToAction,
    linkUrl: campaign.value.linkUrl || '',
    postsPerDay: campaign.value.postsPerDay,
    variantsPerIteration: campaign.value.variantsPerIteration || 5,
    language: campaign.value.language || 'English',
    imageDirection: campaign.value.imageDirection || '',
    knowledgeBaseUrls: (campaign.value.knowledgeBaseUrls || []).join('\n'),
    autoApprove: campaign.value.autoApprove,
    includeHashtags: campaign.value.includeHashtags || false,
    allowTextInImage: campaign.value.allowTextInImage || false,
    imagePlatforms: campaign.value.imagePlatforms || campaign.value.platforms || [],
    recycleTopPosts: campaign.value.recycleTopPosts || false,
    recycleCooldownDays: campaign.value.recycleCooldownDays || 30,
  };
  showEditModal.value = true;
}

async function handleUpdate() {
  if (!campaign.value) return;
  const c = campaign.value;
  const form = editForm.value;

  const parsedTopics = form.topics.split(',').map(t => t.trim()).filter(Boolean);

  const changes: Record<string, unknown> = {};
  if (form.goal !== c.goal) changes.goal = form.goal;
  if (form.targetAudience !== c.targetAudience) changes.targetAudience = form.targetAudience;
  if (form.tone !== c.tone) changes.tone = form.tone;
  if (JSON.stringify(parsedTopics) !== JSON.stringify(c.topics)) changes.topics = parsedTopics;
  if (form.callToAction !== c.callToAction) changes.callToAction = form.callToAction;
  if (form.linkUrl !== (c.linkUrl || '')) changes.linkUrl = form.linkUrl;
  if (form.postsPerDay !== c.postsPerDay) changes.postsPerDay = form.postsPerDay;
  if (form.variantsPerIteration !== (c.variantsPerIteration || 5)) changes.variantsPerIteration = form.variantsPerIteration;
  if (form.language !== (c.language || 'English')) changes.language = form.language;
  if (form.imageDirection !== (c.imageDirection || '')) changes.imageDirection = form.imageDirection;
  const parsedUrls = form.knowledgeBaseUrls.split('\n').map((u: string) => u.trim()).filter(Boolean);
  if (JSON.stringify(parsedUrls) !== JSON.stringify(c.knowledgeBaseUrls || [])) changes.knowledgeBaseUrls = parsedUrls;
  if (form.autoApprove !== c.autoApprove) changes.autoApprove = form.autoApprove;
  if (form.includeHashtags !== (c.includeHashtags || false)) changes.includeHashtags = form.includeHashtags;
  if (form.allowTextInImage !== (c.allowTextInImage || false)) changes.allowTextInImage = form.allowTextInImage;
  if (JSON.stringify(form.imagePlatforms.sort()) !== JSON.stringify((c.imagePlatforms || c.platforms || []).sort())) changes.imagePlatforms = form.imagePlatforms;
  if (form.recycleTopPosts !== (c.recycleTopPosts || false)) changes.recycleTopPosts = form.recycleTopPosts;
  if (form.recycleCooldownDays !== (c.recycleCooldownDays || 30)) changes.recycleCooldownDays = form.recycleCooldownDays;

  if (Object.keys(changes).length === 0) {
    showEditModal.value = false;
    return;
  }

  try {
    await update(campaignId, changes);
    uiStore.showToast('Campaign updated', 'success');
    showEditModal.value = false;
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to update', 'error');
  }
}

function startRename() {
  editName.value = campaign.value?.name || '';
  isEditingName.value = true;
  nextTick(() => {
    const input = document.querySelector('.rename-input') as HTMLInputElement;
    input?.focus();
    input?.select();
  });
}

async function handleRename() {
  const trimmed = editName.value.trim();
  if (!trimmed || trimmed === campaign.value?.name) {
    isEditingName.value = false;
    return;
  }
  try {
    await rename(campaignId, trimmed);
    uiStore.showToast('Campaign renamed', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to rename', 'error');
  }
  isEditingName.value = false;
}

async function handleLaunch() {
  try {
    await launch(campaignId);
    uiStore.showToast('Campaign launched!', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to launch', 'error');
  }
}

async function handlePause() {
  try {
    await pause(campaignId);
    uiStore.showToast('Campaign paused', 'info');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to pause', 'error');
  }
}

async function handleDelete() {
  try {
    await remove(campaignId);
    uiStore.showToast('Campaign deleted', 'success');
    navigateTo('/campaigns');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to delete', 'error');
  }
  showDeleteModal.value = false;
}

async function handleClone() {
  try {
    const result = await clone(campaignId);
    uiStore.showToast('Campaign cloned!', 'success');
    navigateTo(`/campaigns/${result.campaignId}`);
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to clone', 'error');
  }
}

async function handleMarkPostDeleted(postId: string) {
  try {
    await markPostDeleted(campaignId, postId);
    uiStore.showToast('Post marked as deleted from platform', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to mark post', 'error');
  }
}

// Derive effective variant status from posts (handles stale variant docs)
function effectiveStatus(v: { id: string; status: string }) {
  const vPosts = posts.value.filter(p => p.variantId === v.id);
  if (vPosts.length === 0) return v.status;
  if (vPosts.every(p => ['deleted_from_platform', 'canceled', 'failed'].includes(p.status))) return 'deleted_from_platform';
  if (vPosts.some(p => p.status === 'published')) return 'published';
  return v.status;
}

// Enrich variants with effective status so VariantPreview badges are correct
const enrichedVariants = computed(() => variants.value.map(v => ({ ...v, status: effectiveStatus(v) })));
const activeVariants = computed(() => enrichedVariants.value.filter(v => v.status !== 'deleted_from_platform'));
const pendingVariants = computed(() => activeVariants.value.filter(v => v.status === 'generated'));
const approvedVariants = computed(() => activeVariants.value.filter(v => v.status === 'approved'));
const rejectedVariants = computed(() => activeVariants.value.filter(v => v.status === 'rejected'));
const publishedVariants = computed(() => activeVariants.value.filter(v => v.status === 'published'));

const activePosts = computed(() => posts.value.filter(p => p.status !== 'deleted_from_platform'));
const scheduledPosts = computed(() => posts.value.filter(p => p.status === 'scheduled' || p.status === 'pending_approval'));
const publishedPosts = computed(() => posts.value.filter(p => p.status === 'published'));
const failedPosts = computed(() => posts.value.filter(p => p.status === 'failed' || p.status === 'rate_limited'));

// Pipeline activity indicator — shows when campaign is active but no content yet
const isGenerating = ref(false);

async function handleLaunchWithProgress() {
  isGenerating.value = true;
  await handleLaunch();
}

// Stop generating indicator when variants arrive
watch(variants, (v) => {
  if (v.length > 0) isGenerating.value = false;
});

// Also show generating state when campaign just became active with no variants
watch(campaign, (c) => {
  if (c?.status === 'active' && c.iteration === 0 && variants.value.length === 0) {
    isGenerating.value = true;
  }
}, { immediate: true });

// Bulk variant selection (business+ only)
const selectedVariants = ref<string[]>([]);
</script>

<template>
  <div v-if="loading" style="text-align: center; padding: 3rem">
    <LoadingSpinner />
  </div>

  <div v-else-if="!campaign" class="text-muted" style="padding: 3rem; text-align: center">
    Campaign not found.
  </div>

  <div v-else>
    <div class="campaign-header mb-lg">
      <div>
        <div v-if="isEditingName" class="rename-row">
          <input
            v-model="editName"
            class="rename-input"
            @keyup.enter="handleRename"
            @keyup.escape="isEditingName = false"
          />
          <BaseButton @click="handleRename" :loading="isLoading('rename').value">Save</BaseButton>
          <BaseButton variant="secondary" @click="isEditingName = false">Cancel</BaseButton>
        </div>
        <h1 v-else class="campaign-title" @click="startRename" title="Click to rename">{{ campaign.name }}</h1>
        <div class="campaign-meta mt-sm">
          <CampaignStatus :status="campaign.status" />
          <span v-if="campaign.autoApprove" class="auto-pilot-badge">Auto-Pilot</span>
          <span class="text-muted">Iteration {{ campaign.iteration }}</span>
          <span class="text-muted">{{ campaign.platforms.join(', ') }}</span>
        </div>
      </div>
      <div class="campaign-header__actions">
        <BaseButton
          v-if="campaign.status === 'draft' || campaign.status === 'paused'"
          :loading="isLoading('launch').value"
          :disabled="anyLoading"
          @click="handleLaunchWithProgress"
        >
          Launch
        </BaseButton>
        <BaseButton
          v-if="campaign.status === 'active'"
          variant="secondary"
          :loading="isLoading('pause').value"
          :disabled="anyLoading"
          @click="handlePause"
        >
          Pause
        </BaseButton>
        <SaveAsTemplateButton v-if="isBusinessPlus" :campaign-id="campaignId" :campaign-name="campaign.name" />
        <BaseButton variant="secondary" :loading="isLoading('clone').value" :disabled="anyLoading" @click="handleClone">
          Clone
        </BaseButton>
        <BaseButton
          v-if="campaign.status !== 'active'"
          variant="danger"
          :disabled="anyLoading"
          @click="showDeleteModal = true"
        >
          Delete
        </BaseButton>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs mb-lg">
      <button
        v-for="t in ['overview', 'variants', 'posts', 'insights'] as const"
        :key="t"
        class="tabs__tab"
        :class="{ 'is-active': tab === t }"
        @click="tab = t"
      >
        {{ t }}
        <span v-if="t === 'variants'" class="tabs__count">{{ activeVariants.length }}</span>
        <span v-if="t === 'posts'" class="tabs__count">{{ activePosts.length }}</span>
        <span v-if="t === 'insights'" class="tabs__count">{{ insights.length }}</span>
      </button>
    </div>

    <!-- Pipeline Activity -->
    <div v-if="isGenerating" class="pipeline-activity mb-lg">
      <div class="pipeline-activity__header">
        <LoadingSpinner />
        <span>AI Pipeline Running</span>
      </div>
      <div class="pipeline-steps">
        <div class="pipeline-step is-done">
          <span class="pipeline-step__icon">&#10003;</span>
          <span>Campaign launched</span>
        </div>
        <div class="pipeline-step" :class="{ 'is-active': variants.length === 0 }">
          <span class="pipeline-step__icon" v-if="variants.length > 0">&#10003;</span>
          <span class="pipeline-step__dot" v-else />
          <span>Generating content with AI</span>
        </div>
        <div class="pipeline-step" :class="{ 'is-active': variants.length > 0 && posts.length === 0 }">
          <span class="pipeline-step__dot" />
          <span>Creating post variants</span>
        </div>
        <div class="pipeline-step">
          <span class="pipeline-step__dot" />
          <span>Scheduling posts for publishing</span>
        </div>
      </div>
      <p class="pipeline-activity__note">This usually takes 15–30 seconds. The page will update automatically.</p>
    </div>

    <!-- Overview Tab -->
    <div v-if="tab === 'overview'">
      <div class="overview-actions mb-md">
        <BaseButton variant="secondary" @click="openEditModal">Edit</BaseButton>
      </div>
      <div class="grid-2">
        <BaseCard>
          <h3 class="mb-sm">Goal</h3>
          <p class="text-secondary">{{ campaign.goal }}</p>
        </BaseCard>
        <BaseCard>
          <h3 class="mb-sm">Target Audience</h3>
          <p class="text-secondary">{{ campaign.targetAudience }}</p>
        </BaseCard>
        <BaseCard>
          <h3 class="mb-sm">Tone & Language</h3>
          <p class="text-secondary">{{ campaign.tone }} / {{ campaign.language || 'English' }}</p>
        </BaseCard>
        <BaseCard>
          <h3 class="mb-sm">Schedule</h3>
          <p class="text-secondary">{{ campaign.postsPerDay }} posts/day, {{ campaign.variantsPerIteration || '—' }} variants/iteration</p>
        </BaseCard>
      </div>

      <!-- Next Batch -->
      <div v-if="campaign.status === 'active' && campaign.nextGenerationAt" class="next-batch mt-lg">
        <strong>Next batch:</strong> {{ formatDateTime(campaign.nextGenerationAt) }}
      </div>

      <!-- Quick Stats -->
      <div class="grid-4 mt-lg">
        <MetricCard label="Total Variants" :value="variants.length" format="raw" />
        <MetricCard label="Published" :value="publishedPosts.length" format="raw" />
        <MetricCard label="Scheduled" :value="scheduledPosts.length" format="raw" />
        <MetricCard label="Failed" :value="failedPosts.length" format="raw" />
      </div>
    </div>

    <!-- Variants Tab -->
    <div v-if="tab === 'variants'">
      <BulkVariantActions
        v-if="isBusinessPlus && pendingVariants.length > 0"
        v-model:selected="selectedVariants"
        :campaign-id="campaignId"
        :variants="pendingVariants"
      />

      <div v-if="pendingVariants.length > 0" class="mb-lg">
        <h3 class="mb-md">Pending Review ({{ pendingVariants.length }})</h3>
        <VariantPreview
          v-for="v in pendingVariants"
          :key="v.id"
          :variant="v"
          :campaign-id="campaignId"
          editable
          :selectable="isBusinessPlus"
          :selected="selectedVariants.includes(v.id)"
          @update:selected="(val: boolean) => { if (val) { selectedVariants.push(v.id) } else { selectedVariants = selectedVariants.filter(id => id !== v.id) } }"
        />
      </div>

      <div v-if="approvedVariants.length > 0" class="mb-lg">
        <h3 class="mb-md">Approved ({{ approvedVariants.length }})</h3>
        <VariantPreview v-for="v in approvedVariants" :key="v.id" :variant="v" :campaign-id="campaignId" />
      </div>

      <div v-if="rejectedVariants.length > 0" class="mb-lg">
        <h3 class="mb-md">Rejected ({{ rejectedVariants.length }})</h3>
        <VariantPreview v-for="v in rejectedVariants" :key="v.id" :variant="v" :campaign-id="campaignId" />
      </div>

      <div v-if="publishedVariants.length > 0" class="mb-lg">
        <h3 class="mb-md">Published ({{ publishedVariants.length }})</h3>
        <VariantPreview v-for="v in publishedVariants" :key="v.id" :variant="v" :campaign-id="campaignId" />
      </div>

      <div v-if="activeVariants.length > 0 && pendingVariants.length === 0 && approvedVariants.length === 0 && rejectedVariants.length === 0 && publishedVariants.length === 0">
        <VariantPreview v-for="v in activeVariants" :key="v.id" :variant="v" :campaign-id="campaignId" />
      </div>

      <p v-if="activeVariants.length === 0" class="text-muted">No variants generated yet.</p>
    </div>

    <!-- Posts Tab -->
    <div v-if="tab === 'posts'">
      <PerformanceTable :posts="activePosts" :campaign-id="campaignId" :deleting="isLoading('markPostDeleted')" @mark-deleted="handleMarkPostDeleted" />
      <p v-if="activePosts.length === 0" class="text-muted">No posts yet.</p>
    </div>

    <!-- Insights Tab -->
    <div v-if="tab === 'insights'">
      <InsightCard v-for="i in insights" :key="i.id" :insight="i" />
      <p v-if="insights.length === 0" class="text-muted">No insights yet. The learning engine generates insights after the first iteration.</p>
    </div>

    <!-- Delete Confirmation Modal -->
    <BaseModal :open="showDeleteModal" title="Delete Campaign" @close="showDeleteModal = false">
      <p class="mb-lg">Are you sure you want to delete <strong>{{ campaign.name }}</strong>? This will permanently remove all variants, posts, and insights. This action cannot be undone.</p>
      <div class="modal-actions">
        <BaseButton variant="secondary" @click="showDeleteModal = false">Cancel</BaseButton>
        <BaseButton variant="danger" :loading="isLoading('delete').value" @click="handleDelete">Delete Forever</BaseButton>
      </div>
    </BaseModal>

    <!-- Edit Campaign Modal -->
    <BaseModal :open="showEditModal" title="Edit Campaign" @close="showEditModal = false">
      <form class="edit-form" @submit.prevent="handleUpdate">
        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-goal">Goal</label>
          <textarea id="edit-goal" v-model="editForm.goal" class="edit-form__textarea" rows="3" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-audience">Target Audience</label>
          <input id="edit-audience" v-model="editForm.targetAudience" class="edit-form__input" type="text" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-tone">Tone</label>
          <select id="edit-tone" v-model="editForm.tone" class="edit-form__input">
            <option v-for="t in toneOptions" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-language">Language</label>
          <select id="edit-language" v-model="editForm.language" class="edit-form__input">
            <option v-for="l in languageOptions" :key="l" :value="l">{{ l }}</option>
          </select>
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-topics">Topics <span class="text-muted">(comma-separated)</span></label>
          <input id="edit-topics" v-model="editForm.topics" class="edit-form__input" type="text" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-cta">Call to Action</label>
          <input id="edit-cta" v-model="editForm.callToAction" class="edit-form__input" type="text" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-link">Link URL</label>
          <input id="edit-link" v-model="editForm.linkUrl" class="edit-form__input" type="text" placeholder="https://" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-imgdir">Image Direction <span class="text-muted">(optional)</span></label>
          <textarea id="edit-imgdir" v-model="editForm.imageDirection" class="edit-form__textarea" rows="2" placeholder="e.g., Use flat illustrations with blue/purple palette, include abstract tech elements" />
        </div>

        <div class="edit-form__field">
          <label class="edit-form__checkbox">
            <input type="checkbox" v-model="editForm.allowTextInImage" />
            <span>Allow Text in Images</span>
          </label>
          <span class="text-muted" style="font-size: 0.75rem; margin-top: 0.25rem; display: block">
            AI image generators often produce garbled or misspelled text. Keep this off unless you specifically need text overlays.
          </span>
        </div>

        <div v-if="campaign!.platforms.length > 0" class="edit-form__field">
          <label class="edit-form__label">Generate Images For</label>
          <span class="text-muted" style="font-size: 0.75rem; margin-bottom: 0.25rem; display: block">
            Select which platforms should get AI-generated images.
          </span>
          <div v-for="p in campaign!.platforms" :key="p" style="margin-bottom: 0.25rem">
            <label class="edit-form__checkbox" style="padding-bottom: 0">
              <input type="checkbox" :value="p" v-model="editForm.imagePlatforms" />
              <span>{{ p.charAt(0).toUpperCase() + p.slice(1) }}</span>
            </label>
          </div>
        </div>

        <div class="edit-form__field">
          <label class="edit-form__label" for="edit-kb">Knowledge Base URLs <span class="text-muted">(one per line, max 5)</span></label>
          <textarea id="edit-kb" v-model="editForm.knowledgeBaseUrls" class="edit-form__textarea" rows="3" placeholder="https://yoursite.com/about&#10;https://yoursite.com/product" />
        </div>

        <div class="edit-form__row">
          <div class="edit-form__field edit-form__row-item">
            <label class="edit-form__label" for="edit-ppd">Posts per Day</label>
            <select id="edit-ppd" v-model.number="editForm.postsPerDay" class="edit-form__input">
              <option v-for="n in postsPerDayOptions" :key="n" :value="n">{{ n }}</option>
            </select>
          </div>
          <div class="edit-form__field edit-form__row-item">
            <label class="edit-form__label" for="edit-vpi">Variants per Iteration</label>
            <select id="edit-vpi" v-model.number="editForm.variantsPerIteration" class="edit-form__input">
              <option v-for="n in 10" :key="n" :value="n">{{ n }}</option>
            </select>
          </div>
        </div>

        <div class="edit-form__field">
          <label class="edit-form__checkbox">
            <input type="checkbox" v-model="editForm.autoApprove" />
            <span>Auto-Pilot</span>
          </label>
        </div>

        <template v-if="isBusinessPlus">
          <div class="edit-form__field">
            <label class="edit-form__checkbox">
              <input type="checkbox" v-model="editForm.includeHashtags" />
              <span>Include Hashtags</span>
            </label>
          </div>

          <div class="edit-form__field">
            <label class="edit-form__checkbox">
              <input type="checkbox" v-model="editForm.recycleTopPosts" />
              <span>Content Recycling</span>
            </label>
          </div>

          <div v-if="editForm.recycleTopPosts" class="edit-form__field">
            <label class="edit-form__label" for="edit-cooldown">Recycle Cooldown (days)</label>
            <select id="edit-cooldown" v-model.number="editForm.recycleCooldownDays" class="edit-form__input">
              <option :value="14">14</option>
              <option :value="30">30</option>
              <option :value="60">60</option>
              <option :value="90">90</option>
            </select>
          </div>
        </template>

        <div class="modal-actions mt-lg">
          <BaseButton variant="secondary" type="button" @click="showEditModal = false">Cancel</BaseButton>
          <BaseButton type="submit" :loading="isLoading('update').value">Save Changes</BaseButton>
        </div>
      </form>
    </BaseModal>
  </div>
</template>

<style lang="scss" scoped>
.tabs {
  display: flex;
  gap: 0;
  border-bottom: $border-style-heavy;

  &__tab {
    padding: $space-sm $space-lg;
    background: none;
    border: $border-style;
    border-bottom: none;
    margin-bottom: -3px;
    color: $color-text-secondary;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    cursor: pointer;
    font-family: $font-family;

    & + & { margin-left: -2px; }

    &.is-active {
      background: $color-primary;
      color: #000000;
      border-bottom-color: $color-primary;
      position: relative;
      z-index: 1;
    }

    &:hover:not(.is-active) { background: #000000; color: #FFFFFF; }
  }

  &__count {
    font-size: $font-size-xs;
    background: #000000;
    color: #FFFFFF;
    padding: 1px 6px;
    border-radius: 0;
    margin-left: $space-xs;
    font-weight: 700;
  }
}

.pipeline-activity {
  border: 3px solid $color-primary;
  padding: $space-lg;
  background: $color-surface;

  &__header {
    display: flex;
    align-items: center;
    gap: $space-md;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    font-size: $font-size-lg;
    margin-bottom: $space-lg;
    color: $color-primary;
  }

  &__note {
    margin-top: $space-md;
    font-size: $font-size-sm;
    color: $color-text-muted;
  }
}

.pipeline-steps {
  display: flex;
  flex-direction: column;
  gap: $space-sm;
  padding-left: $space-sm;
}

.pipeline-step {
  display: flex;
  align-items: center;
  gap: $space-md;
  font-size: $font-size-sm;
  color: $color-text-muted;

  &__icon {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: $font-size-base;
    color: $color-primary;
  }

  &__dot {
    width: 10px;
    height: 10px;
    min-width: 10px;
    border: 2px solid $color-text-muted;
    margin: 0 7px;
  }

  &.is-done {
    color: $color-primary;
    font-weight: 700;
  }

  &.is-active {
    color: $color-text;
    font-weight: 700;

    .pipeline-step__dot {
      border-color: $color-primary;
      background: $color-primary;
      animation: pulse 1.5s infinite;
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.auto-pilot-badge {
  font-size: $font-size-xs;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: $color-primary;
  color: #000000;
  padding: 2px 8px;
  border: 2px solid #000000;
}

.campaign-title {
  cursor: pointer;
  border-bottom: 2px dashed transparent;
  transition: border-color 0.15s;

  &:hover {
    border-bottom-color: $color-text-muted;
  }
}

.rename-input {
  font-family: $font-family;
  font-size: $font-size-xl;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: $color-surface;
  border: 3px solid $color-primary;
  padding: $space-xs $space-sm;
  color: $color-text;
  width: 100%;
  max-width: 500px;

  &:focus {
    outline: none;
    box-shadow: 4px 4px 0 $color-primary;
  }
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: $space-md;

  &__field {
    display: flex;
    flex-direction: column;
    gap: $space-xs;
  }

  &__label {
    font-weight: 700;
    font-size: $font-size-sm;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  &__input,
  &__textarea {
    font-family: $font-family;
    font-size: $font-size-base;
    background: $color-surface;
    border: 2px solid $color-border;
    padding: $space-sm;
    color: $color-text;
    width: 100%;

    &:focus {
      outline: none;
      border-color: $color-primary;
    }
  }

  &__textarea {
    resize: vertical;
    min-height: 60px;
  }

  &__row {
    display: flex;
    gap: $space-lg;
    align-items: flex-end;
  }

  &__checkbox {
    display: flex;
    align-items: center;
    gap: $space-sm;
    cursor: pointer;
    font-weight: 700;
    font-size: $font-size-sm;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding-bottom: $space-sm;

    input[type="checkbox"] {
      width: 18px;
      height: 18px;
      accent-color: $color-primary;
      cursor: pointer;
    }
  }
}

.next-batch {
  padding: $space-md $space-lg;
  border: 3px solid $color-primary;
  background: $color-surface;
  font-size: $font-size-sm;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

// --- Layout classes (replacing inline styles) ---

.campaign-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: $space-md;
}

.campaign-header__actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}

.campaign-meta {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.rename-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.overview-actions {
  display: flex;
  justify-content: flex-end;
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

// --- Responsive ---

@media (max-width: $bp-md) {
  .campaign-header {
    flex-direction: column;
    align-items: stretch;
  }

  .campaign-header__actions {
    flex-wrap: wrap;

    :deep(.btn) {
      flex: 1 1 auto;
      min-width: 0;
    }
  }

  .rename-row {
    flex-wrap: wrap;
  }

  .rename-input {
    max-width: 100%;
    font-size: $font-size-lg;
  }

  .tabs {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .tabs__tab {
    padding: $space-xs $space-sm;
    font-size: $font-size-xs;
    white-space: nowrap;
  }

  .pipeline-activity {
    padding: $space-md;
  }

  .edit-form__row {
    flex-direction: column;
    gap: $space-md;
  }

  .edit-form__row-item {
    flex: none !important;
  }

  .modal-actions {
    flex-direction: column;

    :deep(.btn) {
      width: 100%;
    }
  }
}
</style>
