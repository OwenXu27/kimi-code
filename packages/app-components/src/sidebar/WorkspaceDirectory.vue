<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { WorkspaceView } from '@moonshot-ai/app-core/client/types';
import { nativePath } from '@moonshot-ai/app-core/lib';
import { hostsStore, sessionViewsStore, workspacesStore } from '@moonshot-ai/app-client/stores';
import WorkspaceIcon from '../WorkspaceIcon.vue';
import { useWorkspaceRename } from './useWorkspaceRename';
import TruncationTip from './TruncationTip.vue';
import { isTextTruncated, useTruncationTip } from './useTruncationTip';
import { Icon, IconButton, useImeComposition } from '@moonshot-ai/app-ui';
import { computed } from 'vue';

const { t } = useI18n();

defineProps<{
  wsMenuOpenId: string | null;
}>();

const emit = defineEmits<{
  createInWorkspace: [workspaceId: string];
  openMenu: [workspace: WorkspaceView, event: MouseEvent];
  toggleMenu: [workspace: WorkspaceView, event: MouseEvent];
}>();

const sessionViews = sessionViewsStore();
const workspaces = workspacesStore();

const groups = computed(() => sessionViews.workspaceGroups);
const activeWorkspaceId = computed(() => workspaces.activeWorkspaceId);

const {
  renamingId,
  renameValue,
  renameInputRef,
  confirmRenameWorkspace,
  cancelRenameWorkspace,
} = useWorkspaceRename();

const { handleCompositionStart, handleCompositionEnd, isComposingKeyEvent } = useImeComposition();

function onDirRenameEnter(e: KeyboardEvent): void {
  if (isComposingKeyEvent(e)) return;
  confirmRenameWorkspace();
}

function setRenameInputRef(el: unknown): void {
  renameInputRef.value = el instanceof HTMLInputElement ? el : null;
}

const { tip: nameTip, schedule: scheduleNameTip, hide: hideNameTip } = useTruncationTip();

function onWorkspaceMouseEnter(workspace: WorkspaceView, event: MouseEvent): void {
  if (renamingId.value === workspace.id) return;
  const row = event.currentTarget as HTMLElement;
  scheduleNameTip(row, workspace.name, () => {
    const name = row.querySelector<HTMLElement>('.ws-dir-name');
    return name !== null && isTextTruncated(name);
  });
}
</script>

<template>
  <div
    v-for="g in groups"
    :key="g.workspace.id"
    class="ws-dir"
    :class="{ on: g.workspace.id === activeWorkspaceId, 'host-unavailable': hostsStore().unavailable(g.workspace.hostId) }"
    @click="hideNameTip(); emit('createInWorkspace', g.workspace.id)"
    @mouseenter="onWorkspaceMouseEnter(g.workspace, $event)"
    @mouseleave="hideNameTip"
    @contextmenu="hideNameTip(); emit('openMenu', g.workspace, $event)"
  >
    <div class="ws-dir-row">
      <WorkspaceIcon class="ws-dir-icon" :host-id="g.workspace.hostId" status="all" />
      <input
        v-if="renamingId === g.workspace.id"
        :ref="setRenameInputRef"
        v-model="renameValue"
        class="ws-dir-rename"
        type="text"
        @keydown.enter.stop="onDirRenameEnter"
        @keydown.esc.stop="cancelRenameWorkspace()"
        @compositionstart="handleCompositionStart"
        @compositionend="handleCompositionEnd"
        @blur="confirmRenameWorkspace()"
        @click.stop
      />
      <span v-else class="ws-dir-name">{{ g.workspace.name }}</span>
      <span class="ws-dir-act">
        <IconButton
          v-if="renamingId !== g.workspace.id"
          class="gh-more"
          :class="{ open: wsMenuOpenId === g.workspace.id }"
          size="sm"
          :label="t('sidebar.options')"
          :tooltip="t('sidebar.options')"
          aria-haspopup="menu"
          :aria-expanded="wsMenuOpenId === g.workspace.id"
          @click.stop="emit('toggleMenu', g.workspace, $event)"
        >
          <Icon name="dots-horizontal" />
        </IconButton>
      </span>
    </div>
    <div class="ws-dir-sub">{{ nativePath(g.workspace.root) }}</div>
  </div>
  <TruncationTip :tip="nameTip" />
  <div v-if="groups.length === 0" class="empty">
    {{ t('workspace.noWorkspace') }}
  </div>
</template>

<style scoped>
.ws-dir {
  display: block;
  padding: var(--sb-row-pad-y, var(--space-1-5)) calc(var(--sb-pad-x) - var(--sb-inset));
  border-radius: var(--radius-md);
  cursor: pointer;
  position: relative;
  user-select: none;
}
.ws-dir:hover {
  background: var(--sb-hover, var(--color-fill-1));
}
.ws-dir.on {
  background: var(--sb-selected, var(--color-fill-2));
}
.ws-dir + .ws-dir {
  margin-top: var(--space-05);
}
.ws-dir-row {
  display: flex;
  align-items: center;
  gap: var(--sb-gap);
  min-width: 0;
}
.ws-dir-icon {
  flex: none;
  width: var(--p-ic-lead);
  height: var(--p-ic-lead);
  color: var(--color-text);
}
.ws-dir.host-unavailable .ws-dir-name { color: var(--color-text-faint); }
.ws-dir-name {
  flex: 1;
  min-width: 0;
  font-size: var(--text-base);
  font-weight: var(--weight-regular);
  line-height: var(--lh-b2);
  color: var(--color-text);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: clip;
  -webkit-mask-image: linear-gradient(to right, var(--color-text-strong) calc(100% - 16px), transparent);
  mask-image: linear-gradient(to right, var(--color-text-strong) calc(100% - 16px), transparent);
}
.ws-dir-act {
  position: absolute;
  top: 0;
  bottom: 0;
  right: var(--sb-action-inset);
  display: inline-flex;
  align-items: center;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity var(--duration-fast) var(--ease-out),
    visibility 0s linear var(--duration-fast);
}
.ws-dir-rename {
  flex: 1;
  min-width: 0;
  font-family: var(--font-ui);
  box-sizing: border-box;
  height: calc(var(--lh-b2) + 2 * var(--sb-row-pad-y, var(--space-1-5)));
  margin-block: calc(-1 * var(--sb-row-pad-y, var(--space-1-5)));
  margin-inline-start: calc(-1 * var(--space-1));
  font-size: var(--text-base);
  font-weight: var(--weight-regular);
  line-height: var(--lh-b2);
  color: var(--color-text);
  background: var(--color-bg);
  border: var(--p-hairline) solid var(--color-accent);
  border-radius: var(--radius-md);
  padding: 0 var(--space-1);
  outline: none;
}
.ws-dir:hover .ws-dir-act,
.ws-dir:focus-within .ws-dir-act {
  opacity: 1;
  visibility: visible;
  transition: opacity var(--duration-fast) var(--ease-out);
}
.ws-dir-sub {
  margin: 0;
  color: var(--color-text-faint);
  font-size: var(--text-xs);
  line-height: var(--lh-c1);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: clip;
  -webkit-mask-image: linear-gradient(to right, var(--color-text-strong) calc(100% - 16px), transparent);
  mask-image: linear-gradient(to right, var(--color-text-strong) calc(100% - 16px), transparent);
}
.ws-dir:hover .ws-dir-name,
.ws-dir:focus-within .ws-dir-name,
.ws-dir:hover .ws-dir-sub,
.ws-dir:focus-within .ws-dir-sub {
  margin-right: calc(var(--icon-button-sm) + var(--space-2));
}
</style>

<style scoped src="./sidebar-empty.css"></style>
