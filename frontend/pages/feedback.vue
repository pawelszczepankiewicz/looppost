<script setup lang="ts">
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useUiStore } from '~/stores/ui';

definePageMeta({ layout: 'default', middleware: ['auth'] });

const uiStore = useUiStore();
const loading = ref(false);

const form = ref({
  whatIsGood: '',
  whatToImprove: '',
  rating: 0,
});

const submitted = ref(false);

function setRating(n: number) {
  form.value.rating = form.value.rating === n ? 0 : n;
}

async function submit() {
  if (!form.value.whatIsGood && !form.value.whatToImprove) {
    uiStore.showToast('Please fill in at least one field', 'error');
    return;
  }
  loading.value = true;
  try {
    const fn = httpsCallable(getFunctions(), 'submitFeedback');
    await fn(form.value);
    submitted.value = true;
    uiStore.showToast('Thank you for your feedback!', 'success');
  } catch (err: any) {
    uiStore.showToast(err.message || 'Failed to submit', 'error');
  } finally {
    loading.value = false;
  }
}

function reset() {
  form.value = { whatIsGood: '', whatToImprove: '', rating: 0 };
  submitted.value = false;
}
</script>

<template>
  <div>
    <h1 class="mb-lg">Feedback</h1>

    <div v-if="submitted" class="feedback-thanks">
      <h2>Thank you!</h2>
      <p class="mt-sm text-secondary">Your feedback helps us improve LoopPost.</p>
      <BaseButton class="mt-lg" @click="reset">Submit Another</BaseButton>
    </div>

    <form v-else class="feedback-form" @submit.prevent="submit">
      <div class="feedback-form__field">
        <label class="feedback-form__label">How would you rate LoopPost?</label>
        <div class="feedback-form__stars">
          <button
            v-for="n in 5"
            :key="n"
            type="button"
            class="feedback-form__star"
            :class="{ 'is-active': n <= form.rating }"
            @click="setRating(n)"
          >
            {{ n <= form.rating ? '★' : '☆' }}
          </button>
        </div>
      </div>

      <div class="feedback-form__field">
        <label class="feedback-form__label" for="fb-good">What's working well?</label>
        <textarea
          id="fb-good"
          v-model="form.whatIsGood"
          class="feedback-form__textarea"
          rows="4"
          placeholder="What features do you like? What's been helpful?"
        />
      </div>

      <div class="feedback-form__field">
        <label class="feedback-form__label" for="fb-improve">What could be improved?</label>
        <textarea
          id="fb-improve"
          v-model="form.whatToImprove"
          class="feedback-form__textarea"
          rows="4"
          placeholder="What's frustrating? What features are missing?"
        />
      </div>

      <BaseButton type="submit" :loading="loading">Submit Feedback</BaseButton>
    </form>
  </div>
</template>

<style lang="scss" scoped>
.feedback-form {
  max-width: 600px;
  display: flex;
  flex-direction: column;
  gap: $space-lg;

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

  &__textarea {
    font-family: $font-family;
    font-size: $font-size-base;
    background: $color-surface;
    border: 2px solid $color-border;
    padding: $space-sm;
    color: $color-text;
    width: 100%;
    resize: vertical;
    min-height: 80px;

    &:focus {
      outline: none;
      border-color: $color-primary;
    }
  }

  &__stars {
    display: flex;
    gap: $space-xs;
  }

  &__star {
    font-size: 2rem;
    background: none;
    border: none;
    cursor: pointer;
    color: $color-text-muted;
    padding: 0;
    line-height: 1;
    font-family: $font-family;

    &.is-active {
      color: $color-primary;
    }

    &:hover {
      color: $color-primary;
    }
  }
}

.feedback-thanks {
  max-width: 600px;
  padding: $space-xl;
  border: 3px solid $color-primary;
  background: $color-surface;
  text-align: center;
}
</style>
