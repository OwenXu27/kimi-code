<script setup lang="ts">
import { computed, inject, nextTick } from 'vue';
import { useI18n } from 'vue-i18n';
import { track } from '@moonshot-ai/app-client/contracts';
import { useKimiWebClient } from '@moonshot-ai/app-client/client';
import { panelApiKey } from '@moonshot-ai/app-client/panel';
import { workspacesStore } from '@moonshot-ai/app-client/stores';
import { BrowserLiveViewKey } from '@moonshot-ai/app-components';
import { Icon, IconButton, StatusDot } from '@moonshot-ai/app-ui';
import { useNativeTerminal } from '../../composables/useNativeTerminal';
import { shortcutTooltip } from '../../composables/useShortcuts';

const { t } = useI18n();

const terminalStore = useNativeTerminal();

const terminalToggleLabel = computed(() =>
  terminalStore.open.value ? t('terminal.close') : t('terminal.open'),
);

const terminalTooltip = computed(() => shortcutTooltip(terminalToggleLabel.value, 'toggleTerminal'));

function toggleTerminalPanel(): void {
  terminalStore.toggle(workspacesStore().activePanelRoot);
}

const panelApi = inject(panelApiKey, undefined);
const panelOpen = computed(() => panelApi?.isVisible() ?? false);
const liveView = inject(BrowserLiveViewKey, undefined);
const client = useKimiWebClient();

const browserOutOfView = computed(() => {
  if (liveView === undefined) return false;
  const sessionId = client.activeSessionId.value;
  if (!sessionId) return false;
  const state = liveView.state(sessionId);
  return state !== null && !state.visible;
});

const panelToggleTooltip = computed(() => shortcutTooltip(
  browserOutOfView.value ? `${t('browser.controlOutOfView')} · ${t('panel.openPanel')}` : t('panel.openPanel'),
  'toggleRightPanel',
));

function toggleRightPanel(): void {
  track('session_menu_action', { action: 'togglePanel' });
  panelApi?.togglePanel();
  void nextTick(() => {
    document.querySelector<HTMLElement>('.ptb-hide')?.focus();
  });
}
</script>

<template>
  <div class="ch-toggles">
    <IconButton
      v-if="terminalStore.available"
      class="ch-terminal"
      :class="{ open: terminalStore.open.value }"
      size="sm"
      :label="terminalToggleLabel"
      :tooltip="terminalTooltip.text"
      :keys="terminalTooltip.keys"
      @click="toggleTerminalPanel"
    >
      <Icon name="terminal" />
    </IconButton>
    <IconButton
      v-if="panelApi && !panelOpen"
      class="ch-panel-toggle"
      size="sm"
      :label="t('panel.openPanel')"
      :tooltip="panelToggleTooltip.text"
      :keys="panelToggleTooltip.keys"
      :aria-expanded="false"
      @click="toggleRightPanel"
    >
      <Icon name="panel-expand-right" />
      <span v-if="browserOutOfView" class="ch-panel-live" aria-hidden="true"><StatusDot status="running" size="sm" /></span>
    </IconButton>
  </div>
</template>

<style scoped>
.ch-toggles {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.ch-toggles:empty { display: none; }
.ch-toggles button { -webkit-app-region: no-drag; }
.ch-terminal.open { background: var(--color-fill-2); color: var(--color-text); }
.ch-panel-toggle { position: relative; }
.ch-panel-live {
  position: absolute;
  top: var(--space-1);
  right: var(--space-1);
  display: flex;
  border-radius: var(--radius-full);
  box-shadow: 0 0 0 var(--browser-live-dot-halo) var(--color-bg);
  pointer-events: none;
}
</style>
