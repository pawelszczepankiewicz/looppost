<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string;
  label?: string;
  type?: 'text' | 'email' | 'password' | 'url' | 'textarea';
  placeholder?: string;
  error?: string | null;
  required?: boolean;
}>(), {
  type: 'text',
  required: false,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();
</script>

<template>
  <div class="input-group" :class="{ 'has-error': error }">
    <label v-if="label" class="input-group__label">
      {{ label }}
      <span v-if="required" class="input-group__required">*</span>
    </label>
    <textarea
      v-if="type === 'textarea'"
      class="input-group__field input-group__field--textarea"
      :value="modelValue"
      :placeholder="placeholder"
      rows="3"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <input
      v-else
      class="input-group__field"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <span v-if="error" class="input-group__error">{{ error }}</span>
  </div>
</template>

<style lang="scss" scoped>
.input-group {
  margin-bottom: $space-md;

  &__label {
    display: block;
    font-size: $font-size-sm;
    font-weight: 700;
    color: $color-text;
    margin-bottom: $space-xs;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  &__required { color: $color-danger; }

  &__field {
    width: 100%;
    padding: $space-sm $space-md;
    border: $border-style;
    border-radius: 0;
    font-size: $font-size-base;
    font-family: $font-family;
    color: $color-text;
    background: $color-surface;
    transition: border-color $transition-fast;

    &:focus {
      outline: none;
      border-color: $color-primary;
      box-shadow: 0 0 0 3px $color-primary;
    }

    &--textarea {
      resize: vertical;
      min-height: 80px;
    }
  }

  &__error {
    display: block;
    font-size: $font-size-xs;
    color: $color-danger;
    margin-top: $space-xs;
    font-weight: 700;
    text-transform: uppercase;
  }

  &.has-error .input-group__field {
    border-color: $color-danger;
  }
}
</style>
