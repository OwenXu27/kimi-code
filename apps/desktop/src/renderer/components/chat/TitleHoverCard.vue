<script setup lang="ts">
import { Icon, Menu } from '@moonshot-ai/app-ui';

defineProps<{
  title: string;
  path?: string;
  location: string;
}>();
</script>

<template>
  <Menu class="title-hover-card" data-title-hover-card role="dialog" :register="false" :aria-label="title">
    <div class="thc-title">{{ title }}</div>
    <div v-if="path" class="thc-path-row">
      <Icon name="folder" size="sm" />
      <span class="thc-path">{{ path }}</span>
    </div>
    <div class="thc-location">{{ location }}</div>
  </Menu>
</template>

<style scoped>
.title-hover-card {
  position: fixed;
  z-index: var(--z-dropdown);
  width: max-content;
  min-width: 200px;
  max-width: min(400px, calc(100vw - var(--space-4)));
  color: var(--color-text);
  font-family: var(--font-ui);
  user-select: text;
}
.thc-title {
  padding: var(--space-1) var(--space-2);
  color: var(--color-text);
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  line-height: var(--lh-b2);
  white-space: normal;
  overflow-wrap: anywhere;
}
.thc-path-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1-5);
  padding: 0 var(--space-2);
  color: var(--color-text-muted);
}
.thc-path-row > .kw-icon {
  flex: none;
  margin-top: calc((var(--lh-c1) - var(--p-ic-sm)) / 2);
  color: var(--color-text-faint);
}
.thc-path {
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
  white-space: normal;
  overflow-wrap: anywhere;
}
.thc-location {
  padding: 0 var(--space-2) var(--space-1) calc(var(--space-2) + var(--p-ic-sm) + var(--space-1-5));
  color: var(--color-text-faint);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
}
</style>
