<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string | number;
  label?: string;
  options: Array<{ label: string; value: string | number } | string | number>;
}>(), {});

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
}>();

const normalizedOptions = computed(() =>
  props.options.map(o =>
    typeof o === 'object' ? o : { label: String(o), value: o }
  )
);
</script>

<template>
  <div class="select-group">
    <label v-if="label" class="select-group__label">{{ label }}</label>
    <select
      class="select-group__field"
      :value="modelValue"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option
        v-for="opt in normalizedOptions"
        :key="opt.value"
        :value="opt.value"
      >
        {{ opt.label }}
      </option>
    </select>
  </div>
</template>

<style lang="scss" scoped>
.select-group {
  margin-bottom: $space-md;

  &__label {
    display: block;
    font-size: $font-size-sm;
    font-weight: 700;
    margin-bottom: $space-xs;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  &__field {
    width: 100%;
    padding: $space-sm $space-md;
    border: $border-style;
    border-radius: 0;
    font-size: $font-size-base;
    font-family: $font-family;
    background: $color-surface;
    cursor: pointer;

    &:focus {
      outline: none;
      border-color: $color-primary;
      box-shadow: 0 0 0 3px $color-primary;
    }
  }
}
</style>
