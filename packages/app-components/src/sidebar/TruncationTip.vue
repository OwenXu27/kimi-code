<script setup lang="ts">
import { computed } from 'vue';
import type { TruncationTipState } from './useTruncationTip';

const props = defineProps<{
  tip: TruncationTipState | null;
}>();

const MAX_WIDTH = 280;
const MARGIN = 8;

const style = computed(() => {
  const tip = props.tip;
  if (!tip) return {};
  const room = typeof window === 'undefined' ? MAX_WIDTH : window.innerWidth - tip.left - MARGIN;
  return {
    left: `${Math.round(tip.left)}px`,
    top: `${Math.round(tip.top)}px`,
    maxWidth: `${Math.max(120, Math.min(MAX_WIDTH, room))}px`,
  };
});
</script>

<template>
  <Teleport v-if="tip" to="body">
    <div class="ui-tip-surface sb-trunc-tip" role="tooltip" :style="style">{{ tip.text }}</div>
  </Teleport>
</template>

<style scoped>
.sb-trunc-tip {
  transform: translateY(-50%);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
  white-space: normal;
  overflow-wrap: anywhere;
  pointer-events: none;
}
</style>
