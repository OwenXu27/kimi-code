<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';

const props = withDefaults(defineProps<{
  modelValue?: string;
  rows?: number;
  autosize?: boolean;
  size?: 'sm' | 'md';
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  error?: boolean;
  resize?: boolean;
}>(), {
  rows: 3,
  size: 'md',
  resize: true,
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
}>();

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value);
  if (props.autosize) resizeToContent();
}

const textareaRef = ref<HTMLTextAreaElement | null>(null);
function resizeToContent(): void {
  const el = textareaRef.value;
  if (!props.autosize || !el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
}
let observer: ResizeObserver | undefined;
let previousWidth = 0;
watch(() => [props.modelValue, props.autosize], () => void nextTick(resizeToContent));
onMounted(() => {
  if (!textareaRef.value) return;
  observer = new ResizeObserver(entries => { const width = entries[0]?.contentRect.width ?? 0; if (width !== previousWidth) { previousWidth = width; resizeToContent(); } });
  observer.observe(textareaRef.value);
  void document.fonts?.ready.then(resizeToContent);
  resizeToContent();
});
onUnmounted(() => observer?.disconnect());
defineExpose({ el: textareaRef });
</script>

<template>
  <textarea
    ref="textareaRef"
    class="ui-textarea"
    :class="[{ 'has-error': error, 'no-resize': !resize || autosize, 'is-autosize': autosize }, `ui-textarea--${size}`]"
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :readonly="readonly"
    @input="onInput"
    @focus="$emit('focus', $event)"
    @blur="$emit('blur', $event)"
  />
</template>

<style scoped>
.ui-textarea {
  width: 100%;
  min-height: 84px;
  resize: vertical;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-fill-1);
  box-shadow: none;
  color: var(--color-text);
  font-family: var(--font-ui);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  padding: 6px 10px;
  transition: border-color var(--duration-base) var(--ease-out),
    background var(--duration-base) var(--ease-out);
}
.ui-textarea--sm { min-height: 4rem; font-size: var(--text-sm); }
.ui-textarea::placeholder { color: var(--color-text-faint); }
.ui-textarea.is-autosize { overflow: hidden; }
.ui-textarea.no-resize { resize: none; }
.ui-textarea:focus { outline: none; border-color: var(--color-accent); }
.ui-textarea:disabled { opacity: 0.5; cursor: not-allowed; }
.ui-textarea.has-error { border-color: var(--color-danger); }
</style>
