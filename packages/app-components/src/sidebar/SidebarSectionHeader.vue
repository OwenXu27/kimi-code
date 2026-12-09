<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@moonshot-ai/app-ui';
import TruncationTip from './TruncationTip.vue';
import { isTextTruncated, useTruncationTip } from './useTruncationTip';

const props = defineProps<{
  title: string;
  collapsed: boolean;
  toggleLabel: string;
  labelClass?: string;
  headingClass?: string;
  titleClass?: string;
  toggleClass?: string;
  collapsedToggleClass?: string;
  actionsClass?: string;
}>();

const emit = defineEmits<{
  toggle: [];
}>();

const titleRef = ref<HTMLElement | null>(null);
const { tip, schedule, hide } = useTruncationTip();

function onHeadingEnter(event: MouseEvent): void {
  const heading = event.currentTarget as HTMLElement;
  schedule(heading.closest<HTMLElement>('.sb-sec-label') ?? heading, props.title, () => titleRef.value !== null && isTextTruncated(titleRef.value));
}

function onHeadingClick(): void {
  hide();
  emit('toggle');
}
</script>

<template>
  <div class="sb-sec-label" :class="labelClass">
    <div
      class="sb-sec-heading"
      :class="headingClass"
      @click.stop="onHeadingClick"
      @mouseenter="onHeadingEnter"
      @mouseleave="hide"
    >
      <span ref="titleRef" class="sb-sec-title" :class="titleClass">{{ title }}</span>
      <button
        type="button"
        class="sb-sec-fold"
        :class="[toggleClass, collapsed && ['sb-sec-fold--on', collapsedToggleClass]]"
        :aria-expanded="!collapsed"
        :aria-label="toggleLabel"
        @click.stop="onHeadingClick"
      >
        <Icon name="chevron-down" size="sm" />
      </button>
    </div>
    <div class="sb-sec-actions" :class="actionsClass">
      <slot name="actions" />
    </div>
    <TruncationTip :tip="tip" />
  </div>
</template>

<style scoped>
.sb-sec-label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--icon-button-sm);
  padding-inline: var(--space-2) var(--space-1);
  padding-block-end: var(--space-05);
  font-family: var(--font-ui);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: var(--lh-c1);
  text-transform: uppercase;
  color: var(--color-text-muted);
  user-select: none;
}

.sb-sec-heading {
  display: inline-flex;
  align-items: center;
  gap: var(--space-05);
  min-width: 0;
  cursor: pointer;
  transition: color var(--duration-base) var(--ease-out);
}

.sb-sec-heading:hover {
  color: var(--color-text);
}

.sb-sec-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sb-sec-fold {
  appearance: none;
  display: inline-grid;
  place-items: center;
  flex: none;
  inline-size: var(--p-ic-sm);
  block-size: var(--p-ic-sm);
  padding: 0;
  border: 0;
  border-radius: var(--radius-xs);
  background: none;
  color: var(--color-text-faint);
  cursor: pointer;
  opacity: 0;
  transition:
    opacity var(--duration-base) var(--ease-out),
    color var(--duration-base) var(--ease-out);
}

.sb-sec-label:hover .sb-sec-fold,
.sb-sec-heading:focus-within .sb-sec-fold,
.sb-sec-fold--on {
  opacity: 1;
}



.sb-sec-fold:focus-visible {
  outline: none;
  box-shadow: var(--p-focus-ring);
}

.sb-sec-fold svg {
  transition: transform var(--duration-base) var(--ease-out);
}

.sb-sec-fold--on svg {
  transform: rotate(-90deg);
}

.sb-sec-actions {
  margin-inline-start: auto;
  display: flex;
  align-items: center;
  gap: 0;
  flex: none;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--duration-fast) var(--ease-out);
}

.sb-sec-label:hover .sb-sec-actions,
.sb-sec-label:focus-within .sb-sec-actions,
.sb-sec-actions:has(.open, [aria-expanded='true']) {
  opacity: 1;
  pointer-events: auto;
}

@media (prefers-reduced-motion: reduce) {
  .sb-sec-fold svg {
    transition: none;
  }
}
</style>
