<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Kbd } from '@moonshot-ai/app-ui';

defineProps<{ escOnly?: boolean }>();

const { t } = useI18n();
</script>

<template>
  <div class="composer-menu-hints" aria-hidden="true">
    <template v-if="!escOnly">
      <span class="cmh-hint"><Kbd :keys="['arrowup', 'arrowdown']" />{{ t('composer.menuHintNavigate') }}</span>
      <span class="cmh-hint"><Kbd :keys="['enter']" />{{ t('composer.menuHintSelect') }}</span>
      <span class="cmh-hint"><Kbd :keys="['tab']" />{{ t('composer.menuHintComplete') }}</span>
    </template>
    <span class="cmh-hint"><Kbd :keys="['escape']" />{{ t('composer.menuHintClose') }}</span>
  </div>
</template>

<style scoped>
.composer-menu-hints {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  position: relative;
  gap: var(--space-1) var(--space-3);
  min-height: calc(var(--lh-c1) + 10px);
  margin-top: calc(var(--space-1) * 2 + var(--p-hairline));
  padding: 0 var(--space-2);
  box-sizing: border-box;
  color: var(--color-text-faint);
  font-family: var(--font-ui);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
}
.composer-menu-hints::before {
  content: '';
  position: absolute;
  top: calc(-1 * (var(--space-1) + var(--p-hairline)));
  left: var(--space-2);
  right: var(--space-2);
  height: var(--p-hairline);
  background: var(--color-composer-line);
}
.composer-menu-hints :deep(.ui-kbd__key) {
  color: var(--color-text-muted);
}
.cmh-hint {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
</style>
