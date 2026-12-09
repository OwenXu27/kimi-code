<script setup lang="ts">
import { ref } from 'vue';

withDefaults(defineProps<{
  modelValue?: string | number;
  size?: 'xs' | 'sm' | 'md';
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  error?: boolean;
  embedded?: boolean;
}>(), {
  size: 'md',
  type: 'text',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
}>();

const el = ref<HTMLInputElement>();

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}

function focus() {
  el.value?.focus();
}
function select() {
  el.value?.select();
}
defineExpose({ focus, select, el });
</script>

<template>
  <input
    ref="el"
    class="ui-input"
    :class="[`ui-input--${size}`, { 'has-error': error, 'is-embedded': embedded }]"
    :type="type"
    :value="modelValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    @input="onInput"
    @focus="$emit('focus', $event)"
    @blur="$emit('blur', $event)"
  />
</template>

<style scoped>
.ui-input {
  width: 100%;
  height: 32px;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-fill-1);
  box-shadow: none;
  color: var(--color-text);
  font-family: var(--font-ui);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  padding: 0 10px;
  transition: border-color var(--duration-base) var(--ease-out),
    background var(--duration-base) var(--ease-out);
}
.ui-input--xs { height: var(--space-6); padding-inline: var(--space-2); font-size: var(--text-sm); }
.ui-input--sm { font-size: var(--text-sm); }
.ui-input.is-embedded { border: none; background: transparent; box-shadow: none; padding-inline: 0; }
.ui-input::placeholder { color: var(--color-text-faint); }
.ui-input:focus { outline: none; border-color: var(--color-accent); }
.ui-input.is-embedded:focus { border-color: transparent; }
.ui-input:disabled { opacity: 0.5; cursor: not-allowed; }
.ui-input.has-error { border-color: var(--color-danger); }
</style>
