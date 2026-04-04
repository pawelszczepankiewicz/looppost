<script setup lang="ts">
import { useAuthStore } from '~/stores/auth';
import { useAuth } from '~/composables/useAuth';
import { useTierGate } from '~/composables/useTierGate';
import { getFirestore, doc, updateDoc } from 'firebase/firestore';
import { getAuth, updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useUiStore } from '~/stores/ui';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const authStore = useAuthStore();
const { logout } = useAuth();
const uiStore = useUiStore();
const { isBusinessPlus } = useTierGate();

// Organization settings
const saving = ref(false);
const orgName = ref('');
const defaultTone = ref('professional');
const autoPublish = ref(false);
const timezone = ref('UTC');

watchEffect(() => {
  if (authStore.organization) {
    orgName.value = authStore.organization.name;
    defaultTone.value = authStore.organization.settings?.defaultTone || 'professional';
    autoPublish.value = authStore.organization.settings?.autoPublish || false;
  }
});

const toneOptions = [
  { label: 'Professional', value: 'professional' },
  { label: 'Casual', value: 'casual' },
  { label: 'Witty', value: 'witty' },
  { label: 'Authoritative', value: 'authoritative' },
  { label: 'Friendly', value: 'friendly' },
];

const timezoneOptions = [
  { label: 'UTC', value: 'UTC' },
  { label: 'US/Eastern', value: 'America/New_York' },
  { label: 'US/Central', value: 'America/Chicago' },
  { label: 'US/Pacific', value: 'America/Los_Angeles' },
  { label: 'Europe/London', value: 'Europe/London' },
  { label: 'Europe/Berlin', value: 'Europe/Berlin' },
  { label: 'Europe/Warsaw', value: 'Europe/Warsaw' },
  { label: 'Asia/Tokyo', value: 'Asia/Tokyo' },
  { label: 'Asia/Singapore', value: 'Asia/Singapore' },
  { label: 'Australia/Sydney', value: 'Australia/Sydney' },
];

async function saveOrgSettings() {
  saving.value = true;
  try {
    const db = getFirestore();
    await updateDoc(doc(db, 'organizations', authStore.orgId), {
      name: orgName.value,
      'settings.defaultTone': defaultTone.value,
      'settings.autoPublish': autoPublish.value,
    });
    uiStore.showToast('Settings saved', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to save', 'error');
  } finally {
    saving.value = false;
  }
}

// Profile settings
const savingProfile = ref(false);
const displayName = ref('');

watchEffect(() => {
  if (authStore.userProfile) {
    displayName.value = authStore.userProfile.displayName || '';
  }
});

async function saveProfile() {
  savingProfile.value = true;
  try {
    const auth = getAuth();
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: displayName.value });
    }
    const db = getFirestore();
    await updateDoc(doc(db, 'users', authStore.uid), {
      displayName: displayName.value,
    });
    uiStore.showToast('Profile updated', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to update profile', 'error');
  } finally {
    savingProfile.value = false;
  }
}

// Password change
const changingPassword = ref(false);
const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');

async function changePassword() {
  if (newPassword.value !== confirmPassword.value) {
    uiStore.showToast('Passwords do not match', 'error');
    return;
  }
  if (newPassword.value.length < 6) {
    uiStore.showToast('Password must be at least 6 characters', 'error');
    return;
  }

  changingPassword.value = true;
  try {
    const auth = getAuth();
    const user = auth.currentUser;
    if (!user || !user.email) throw new Error('Not authenticated');

    const credential = EmailAuthProvider.credential(user.email, currentPassword.value);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword.value);

    currentPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    uiStore.showToast('Password changed', 'success');
  } catch (err: any) {
    const msg = err.code === 'auth/wrong-password'
      ? 'Current password is incorrect'
      : err.message || 'Failed to change password';
    uiStore.showToast(msg, 'error');
  } finally {
    changingPassword.value = false;
  }
}

// Brand Voice
const savingBrandVoice = ref(false);
const brandVoice = reactive({
  brandName: '',
  voiceDescription: '',
  keyPhrases: '',
  wordsToAvoid: '',
});

watchEffect(() => {
  if (authStore.organization?.settings?.brandVoice) {
    const bv = authStore.organization.settings.brandVoice;
    brandVoice.brandName = bv.brandName || '';
    brandVoice.voiceDescription = bv.voiceDescription || '';
    brandVoice.keyPhrases = (bv.keyPhrases || []).join(', ');
    brandVoice.wordsToAvoid = (bv.wordsToAvoid || []).join(', ');
  }
});

async function saveBrandVoice() {
  savingBrandVoice.value = true;
  try {
    const db = getFirestore();
    await updateDoc(doc(db, 'organizations', authStore.orgId), {
      'settings.brandVoice': {
        brandName: brandVoice.brandName,
        voiceDescription: brandVoice.voiceDescription,
        keyPhrases: brandVoice.keyPhrases.split(',').map((s: string) => s.trim()).filter(Boolean),
        wordsToAvoid: brandVoice.wordsToAvoid.split(',').map((s: string) => s.trim()).filter(Boolean),
      },
    });
    uiStore.showToast('Brand voice saved', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to save', 'error');
  } finally {
    savingBrandVoice.value = false;
  }
}

// Danger zone — Purge Account
const showPurgeModal = ref(false);
const purgeConfirmName = ref('');
const purging = ref(false);

async function handlePurge() {
  if (!authStore.organization) return;
  if (purgeConfirmName.value.trim().toLowerCase() !== authStore.organization.name.trim().toLowerCase()) {
    uiStore.showToast('Organization name does not match', 'error');
    return;
  }

  purging.value = true;
  try {
    const functions = getFunctions();
    const fn = httpsCallable(functions, 'purgeAccount');
    const result = await fn({ confirmName: purgeConfirmName.value });
    const data = result.data as { deletedCampaigns: number };
    uiStore.showToast(`Account purged. ${data.deletedCampaigns} campaign(s) deleted.`, 'success');
    showPurgeModal.value = false;
    purgeConfirmName.value = '';
    navigateTo('/dashboard');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to purge account', 'error');
  } finally {
    purging.value = false;
  }
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Settings</h1>

    <!-- Profile -->
    <BaseCard class="mb-lg">
      <h3 class="mb-md">Profile</h3>
      <BaseInput v-model="displayName" label="Display Name" />
      <p class="text-muted mb-md" style="font-size: 0.75rem">Email: {{ authStore.firebaseUser?.email }}</p>
      <BaseButton :loading="savingProfile" @click="saveProfile">Update Profile</BaseButton>
    </BaseCard>

    <!-- Organization -->
    <BaseCard class="mb-lg">
      <h3 class="mb-md">Organization</h3>
      <BaseInput v-model="orgName" label="Organization Name" />
      <BaseSelect v-model="defaultTone" label="Default Tone" :options="toneOptions" />
      <BaseSelect v-model="timezone" label="Timezone" :options="timezoneOptions" />

      <div class="mb-md">
        <label class="checkbox-label">
          <input type="checkbox" v-model="autoPublish" />
          <span>Auto-publish generated content (skip review)</span>
        </label>
        <p class="text-muted" style="font-size: 0.75rem; margin-left: 1.5rem">
          When disabled, variants require manual approval before publishing.
        </p>
      </div>

      <BaseButton :loading="saving" @click="saveOrgSettings">Save Settings</BaseButton>
    </BaseCard>

    <!-- Brand Voice -->
    <ProFeatureInline feature-name="Brand Voice" class="mb-lg">
      <BaseCard class="mb-lg">
        <h3 class="mb-md">Brand Voice</h3>
        <p class="text-muted mb-md" style="font-size: 0.75rem">Define your brand's voice to automatically inject into all AI-generated content.</p>
        <BaseInput v-model="brandVoice.brandName" label="Brand Name" placeholder="e.g., LoopPost" />
        <BaseInput v-model="brandVoice.voiceDescription" label="Voice Description" type="textarea" placeholder="e.g., Confident, approachable, and slightly irreverent. We speak like a knowledgeable friend, not a corporation." />
        <BaseInput v-model="brandVoice.keyPhrases" label="Key Phrases (comma-separated)" placeholder="e.g., automate your growth, AI-powered, close the loop" />
        <BaseInput v-model="brandVoice.wordsToAvoid" label="Words to Avoid (comma-separated)" placeholder="e.g., synergy, leverage, disrupt, guru" />
        <BaseButton :loading="savingBrandVoice" @click="saveBrandVoice">Save Brand Voice</BaseButton>
      </BaseCard>
    </ProFeatureInline>

    <!-- Change Password -->
    <BaseCard class="mb-lg">
      <h3 class="mb-md">Change Password</h3>
      <BaseInput v-model="currentPassword" label="Current Password" type="password" />
      <BaseInput v-model="newPassword" label="New Password" type="password" />
      <BaseInput v-model="confirmPassword" label="Confirm New Password" type="password" />
      <BaseButton :loading="changingPassword" @click="changePassword">Change Password</BaseButton>
    </BaseCard>

    <!-- Danger Zone -->
    <BaseCard class="danger-zone">
      <h3 class="mb-md">Danger Zone</h3>

      <div class="danger-zone__item">
        <div>
          <p style="font-weight: 700">Purge Account</p>
          <p class="text-muted" style="font-size: 0.75rem">Delete all campaigns, variants, posts, analytics, insights, and templates. Connected accounts and settings are preserved.</p>
        </div>
        <BaseButton variant="danger" @click="showPurgeModal = true">Purge</BaseButton>
      </div>

      <div class="danger-zone__item">
        <div>
          <p style="font-weight: 700">Sign Out</p>
          <p class="text-muted" style="font-size: 0.75rem">Sign out of your account on this device.</p>
        </div>
        <BaseButton variant="danger" @click="logout">Sign Out</BaseButton>
      </div>
    </BaseCard>

    <!-- Purge Confirmation Modal -->
    <BaseModal :open="showPurgeModal" title="Purge Account" @close="showPurgeModal = false">
      <p class="mb-md" style="font-weight: 700; color: var(--color-danger, #ff3333)">
        This will permanently delete all your campaigns, posts, analytics, insights, and templates.
      </p>
      <p class="mb-md text-muted" style="font-size: 0.8125rem">
        Your connected social accounts and organization settings will be preserved. This action cannot be undone.
      </p>
      <BaseInput
        v-model="purgeConfirmName"
        :label="`Type your organization name to confirm: ${authStore.organization?.name || ''}`"
        :placeholder="authStore.organization?.name || ''"
      />
      <div class="modal-actions mt-lg">
        <BaseButton variant="secondary" @click="showPurgeModal = false; purgeConfirmName = ''">Cancel</BaseButton>
        <BaseButton
          variant="danger"
          :loading="purging"
          :disabled="purgeConfirmName.trim().toLowerCase() !== (authStore.organization?.name || '').trim().toLowerCase()"
          @click="handlePurge"
        >
          Purge Everything
        </BaseButton>
      </div>
    </BaseModal>
  </div>
</template>

<style lang="scss" scoped>
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: $font-size-sm;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;

  input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: $color-primary;
  }
}

.danger-zone {
  border-color: $color-danger;
  border-width: 2px;

  &__item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;

    & + & {
      margin-top: $space-lg;
      padding-top: $space-lg;
      border-top: 1px solid $color-border;
    }
  }
}

.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

@media (max-width: 640px) {
  .danger-zone__item {
    flex-direction: column;
    align-items: stretch;
  }

  .modal-actions {
    flex-direction: column;

    :deep(.btn) {
      width: 100%;
    }
  }
}
</style>
