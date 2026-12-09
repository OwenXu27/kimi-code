<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Dialog, Textarea } from '@moonshot-ai/app-ui';
import { useConfirmDialog } from '@moonshot-ai/app-client/composables';
import { copyTextToClipboard } from '@moonshot-ai/app-core/lib';
import { pastedTextCharCount, pastedTextLineCount } from '@moonshot-ai/app-composer/model';
import { closePastedTextDialog, pastedTextDialogState, usePastedTextStats } from './pastedTextDialog';

const { t } = useI18n();
const { confirm } = useConfirmDialog();
const copied = ref(false);
let copiedTimer: number | undefined;
let confirming = false;

const draft = ref('');
watch(pastedTextDialogState, (state) => {
  draft.value = state?.text ?? '';
}, { immediate: true });

const editable = computed(() => pastedTextDialogState.value?.save !== undefined);
const dirty = computed(() => editable.value && draft.value !== pastedTextDialogState.value?.text);
const stats = usePastedTextStats();
const description = computed(() => stats(pastedTextLineCount(draft.value), pastedTextCharCount(draft.value), '｜'));

async function requestClose(): Promise<void> {
  if (!dirty.value) {
    closePastedTextDialog();
    return;
  }
  if (confirming) return;
  confirming = true;
  try {
    const discard = await confirm({
      title: t('composer.pastedTextDiscardTitle'),
      message: t('composer.pastedTextDiscardMessage'),
      confirmLabel: t('composer.pastedTextDiscard'),
      variant: 'danger',
    });
    if (discard) closePastedTextDialog();
  } finally {
    confirming = false;
  }
}

function onOpenChange(open: boolean): void {
  if (!open) void requestClose();
}

function onPrimary(): void {
  const state = pastedTextDialogState.value;
  if (dirty.value && state?.save !== undefined) state.save(draft.value);
  closePastedTextDialog();
}

async function onCopy(): Promise<void> {
  if (!(await copyTextToClipboard(draft.value))) return;
  copied.value = true;
  window.clearTimeout(copiedTimer);
  copiedTimer = window.setTimeout(() => {
    copied.value = false;
  }, 1500);
}
</script>

<template>
  <Dialog
    :open="pastedTextDialogState !== null"
    :title="t('composer.pastedTextTitle')"
    :description="description"
    size="lg"
    panel-class="pasted-text-dialog"
    initial-focus=".pasted-text-dialog__text"
    @update:open="onOpenChange"
  >
    <div class="pasted-text-dialog__frame">
      <Textarea
        v-model="draft"
        class="pasted-text-dialog__text"
        :rows="11"
        :resize="false"
        :readonly="!editable"
      />
    </div>
    <template #foot>
      <Button class="pasted-text-dialog__btn pasted-text-dialog__copy" variant="secondary" @click="onCopy">
        {{ copied ? t('composer.pastedTextCopied') : t('common.copy') }}
      </Button>
      <span class="pasted-text-dialog__spacer" />
      <Button class="pasted-text-dialog__btn pasted-text-dialog__close" variant="ghost" @click="requestClose">
        {{ t('common.close') }}
      </Button>
      <Button v-if="dirty" class="pasted-text-dialog__btn" variant="primary" @click="onPrimary">
        {{ t('composer.pastedTextSave') }}
      </Button>
    </template>
  </Dialog>
</template>

<style scoped>
:global(.pasted-text-dialog .ui-dialog__head) {
  align-items: center;
  gap: var(--space-2);
  padding: 14px var(--space-4) 10px var(--space-5);
}
:global(.pasted-text-dialog .ui-dialog__title) {
  font-size: var(--text-base);
  font-weight: var(--weight-medium);
  line-height: var(--lh-b2);
}
:global(.pasted-text-dialog .ui-dialog__desc) {
  margin-top: var(--space-05);
  color: var(--color-text-faint);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
}
:global(.pasted-text-dialog .ui-dialog__close) {
  margin-top: 0;
}
:global(.pasted-text-dialog .ui-dialog__body) {
  padding: 0 var(--space-5);
}
:global(.pasted-text-dialog .ui-dialog__foot) {
  gap: var(--space-2);
  padding: var(--space-4) var(--space-5);
}
.pasted-text-dialog__frame {
  border-radius: var(--radius-md);
  background: var(--color-fill-1);
}
.pasted-text-dialog__frame:focus-within {
  box-shadow: var(--p-focus-ring);
}
.pasted-text-dialog__frame .pasted-text-dialog__text {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 220px;
  padding: 10px var(--space-3);
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  font-family: var(--font-ui);
  font-size: var(--text-base);
  line-height: var(--lh-b2);
  white-space: pre;
  overflow: auto;
  box-shadow: none;
}
.pasted-text-dialog__spacer {
  flex: 1;
}
.pasted-text-dialog__btn {
  height: calc(var(--lh-b2) + var(--space-2));
  padding: 0 10px;
  border-radius: var(--radius-md);
  font-size: var(--text-base);
  box-shadow: none;
}
.pasted-text-dialog__copy {
  border-color: var(--color-composer-line);
  background: transparent;
}
.pasted-text-dialog__close {
  background: var(--color-fill-1);
  color: var(--color-text);
}
</style>
