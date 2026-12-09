<script setup lang="ts">
import { computed, ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon, IconButton, Spinner, Tooltip } from '@moonshot-ai/app-ui';
import { basename, nativePath, summarizeGitStatus } from '@moonshot-ai/app-core/lib';
import { configStore, type SessionFolderInfoRow } from '@moonshot-ai/app-client/stores';
import { track } from '@moonshot-ai/app-client/contracts';
import {
  SessionInfoPopover,
  SessionWorktreeIcon,
  pullRequestIcon,
  pullRequestStateKey,
  pullRequestStateLabel,
  type SessionWorktreeDisplay,
} from '@moonshot-ai/app-components/support';

const props = withDefaults(defineProps<{
  row: SessionFolderInfoRow;
  showPrimaryBadge?: boolean;
  worktree?: SessionWorktreeDisplay | null;
  label?: string | null;
  refreshing?: boolean;
  refreshable?: boolean;
}>(), {
  showPrimaryBadge: false,
  worktree: null,
  label: null,
  refreshing: false,
  refreshable: false,
});

const emit = defineEmits<{
  openPr: [url: string];
  openDiff: [root: string];
  retry: [];
}>();

const { t } = useI18n();
const name = computed(() => props.label ?? basename(props.row.path));
const displayPath = computed(() => {
  const path = nativePath(props.row.path);
  const home = configStore().homeDir;
  if (!home) return path;
  const nativeHome = nativePath(home).replace(/[\\/]+$/, '');
  if (path === nativeHome) return '~';
  const rest = path.slice(nativeHome.length);
  return path.startsWith(nativeHome) && (rest.startsWith('/') || rest.startsWith('\\')) ? `~${rest}` : path;
});
const expanded = ref(props.row.primary);
watch(() => props.row.path, () => {
  expanded.value = props.row.primary;
});

function toggleExpanded(): void {
  expanded.value = !expanded.value;
}

const ownWorktree = computed(() => (props.row.primary ? props.worktree : null));
const missing = computed(() => props.row.state.status === 'missing' || ownWorktree.value?.missing === true);
const loading = computed(() => props.row.state.status === 'loading');
const git = computed(() =>
  props.row.state.status === 'ready' && !missing.value ? summarizeGitStatus(props.row.state.value) : null,
);
const branchLabel = computed(() => {
  if (missing.value) return ownWorktree.value?.branch ?? '';
  if (git.value === null) return '';
  if (!git.value.detached) return git.value.branch || t('header.detached');
  return git.value.shortHead === null
    ? t('header.detached')
    : t('worktreeSession.detachedHead', { sha: git.value.shortHead });
});
const lineCounts = computed(() =>
  git.value !== null && git.value.statsError === null && (git.value.additions > 0 || git.value.deletions > 0),
);
const SLOW_STATUS_MS = 400;
const statusSlow = ref(false);
watch(
  () => props.row.statusLoading === true,
  (pending, _previous, onCleanup) => {
    statusSlow.value = false;
    if (!pending) return;
    const timer = setTimeout(() => {
      statusSlow.value = true;
    }, SLOW_STATUS_MS);
    onCleanup(() => clearTimeout(timer));
  },
  { immediate: true },
);
const changesLabel = computed(() => {
  if (git.value === null) return t('header.sessionInfoNoChanges');
  if (git.value.statsError !== null || git.value.hasChanges) return t('header.sessionInfoChanges');
  return t('header.sessionInfoNoChanges');
});
const pr = computed(() => git.value?.pullRequest ?? null);
const prFailed = computed(() => git.value?.pullRequestDisplay === 'failed');
const prPending = computed(
  () => git.value !== null && props.row.pullRequestLoading === true && pr.value === null && !prFailed.value,
);
const refreshFailed = computed(() => props.row.refreshError !== undefined && !props.refreshing);

function useTruncation(container: Ref<HTMLElement | undefined>, selector: string, content: () => unknown): Ref<boolean> {
  const truncated = ref(false);
  const measure = (element: HTMLElement | undefined): void => {
    const text = element?.querySelector(selector);
    truncated.value = text !== null && text !== undefined && text.scrollWidth > text.clientWidth;
  };
  watch(container, (element, _previous, onCleanup) => {
    measure(element);
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure(element));
    observer.observe(element);
    onCleanup(() => observer.disconnect());
  }, { flush: 'post' });
  watch(content, () => measure(container.value), { flush: 'post' });
  return truncated;
}

const heading = ref<HTMLElement>();
const nameTruncated = useTruncation(heading, '.sif-name', () => name.value);
const branchLine = ref<HTMLElement>();
const branchTruncated = useTruncation(branchLine, '.sif-branch', () => branchLabel.value);
const branchTooltip = computed(() => {
  if (git.value?.detached === true) return t('worktreeSession.detachedTooltip');
  return branchTruncated.value ? branchLabel.value : null;
});

function openDiff(): void {
  if (ownWorktree.value !== null && ownWorktree.value !== undefined) {
    track('worktree_artifact_opened', { target: 'changes', source: 'info_panel', outcome: 'ok' });
  }
  emit('openDiff', props.row.path);
}

function openPr(url: string): void {
  const outcome = url.length > 0 ? 'ok' : 'error';
  if (ownWorktree.value !== null && ownWorktree.value !== undefined) {
    track('worktree_artifact_opened', { target: 'pr', source: 'info_panel', outcome });
  } else {
    track('session_menu_action', { action: 'openPr' });
  }
  emit('openPr', url);
}
</script>

<template>
  <section class="sif" :class="{ 'is-missing': missing }" :data-folder="row.path">
    <div class="sif-head">
      <button ref="heading" class="sif-heading si-heading" type="button" :aria-expanded="expanded" @click="toggleExpanded">
        <Tooltip v-if="nameTruncated" :text="name" placement="top">
          <span class="sif-name">{{ name }}</span>
        </Tooltip>
        <span v-else class="sif-name">{{ name }}</span>
        <span v-if="row.primary && showPrimaryBadge" class="sif-primary">{{ t('header.sessionInfoPrimary') }}</span>
        <Icon class="sif-chevron" :class="{ collapsed: !expanded }" name="chevron-down" size="sm" />
      </button>
      <template v-if="refreshable">
        <span v-if="refreshing" class="sif-refresh-busy" role="status" :aria-label="t('header.sessionInfoLoading')">
          <Spinner size="xs" />
        </span>
        <SessionInfoPopover
          v-else-if="refreshFailed"
          class="sif-refresh-error"
          :title="t('worktreeSession.refreshErrorTitle')"
          :body="t('worktreeSession.refreshErrorBody')"
          :output="row.refreshError ?? ''"
          :busy="refreshing"
          @retry="emit('retry')"
        />
        <IconButton
          v-else
          class="sif-refresh"
          size="sm"
          :label="t('worktreeSession.refresh')"
          :tooltip="t('worktreeSession.refresh')"
          @click="emit('retry')"
        >
          <Icon name="refresh" />
        </IconButton>
      </template>
    </div>

    <div v-if="expanded" class="sif-body">
      <div class="sif-line sif-path-line">
        <span class="sif-ico"><Icon name="folder" size="md" /></span>
        <span class="sif-path">{{ displayPath }}</span>
      </div>

      <template v-if="missing">
        <div class="sif-line sif-missing" role="status">
          <span class="sif-ico">
            <SessionWorktreeIcon v-if="ownWorktree" size="md" />
            <Icon v-else name="alert-triangle" size="md" />
          </span>
          <span>{{ t(ownWorktree ? 'worktreeSession.worktreeMissing' : 'worktreeSession.directoryMissing') }}</span>
        </div>
        <div v-if="branchLabel" class="sif-line sif-branch-line">
          <span class="sif-ico"><Icon name="worktree-branch" size="md" /></span>
          <span class="sif-branch">{{ branchLabel }}</span>
        </div>
      </template>

      <template v-else-if="loading">
        <div class="sif-line sif-pending" role="status" :aria-label="t('header.sessionInfoLoading')">
          <span class="sif-ico"><Icon name="worktree-branch" size="md" /></span>
          <span class="sif-placeholder">-</span>
        </div>
        <div class="sif-line sif-pending" aria-hidden="true">
          <span class="sif-ico"><Icon name="file-diff" size="md" /></span>
          <span class="sif-placeholder">-</span>
        </div>
      </template>

      <div v-else-if="row.state.status === 'error'" class="sif-line sif-error" role="status">
        <span class="sif-ico"><Icon name="info" size="md" /></span>
        <span>{{ t('worktreeSession.loadFailed') }}</span>
      </div>

      <div v-else-if="row.state.status === 'non-git'" class="sif-line sif-state">
        <span class="sif-ico"><Icon name="info" size="md" /></span>
        <span>{{ t('header.sessionInfoNonGit') }}</span>
      </div>

      <template v-else-if="git">
        <div v-if="ownWorktree?.base" class="sif-line sif-created">
          <span class="sif-ico"><SessionWorktreeIcon size="md" :remote="ownWorktree.base.remote" /></span>
          <span class="sif-created-text">{{ t('worktreeSession.createdFrom', { ref: ownWorktree.base.ref }) }}</span>
        </div>

        <div ref="branchLine" class="sif-line sif-branch-line">
          <span class="sif-ico"><Icon name="worktree-branch" size="md" /></span>
          <Tooltip v-if="branchTooltip" :text="branchTooltip" placement="top">
            <span class="sif-branch" :class="{ detached: git.detached }">{{ branchLabel }}</span>
          </Tooltip>
          <span v-else class="sif-branch">{{ branchLabel }}</span>
          <span v-if="git.notPushed" class="sif-not-pushed">{{ t('worktreeSession.notPushed') }}</span>
          <span v-else-if="git.ahead > 0 || git.behind > 0" class="sif-sync">
            <span v-if="git.ahead > 0" class="sif-ahead"><span class="sif-arrow" aria-hidden="true">↑</span>{{ git.ahead }}</span>
            <span v-if="git.behind > 0" class="sif-behind"><span class="sif-arrow" aria-hidden="true">↓</span>{{ git.behind }}</span>
          </span>
        </div>

        <div class="sif-row">
          <button type="button" class="sif-line sif-action sif-diff-button" @click="openDiff">
            <span class="sif-ico"><Icon name="file-diff" size="md" /></span>
            <span class="sif-changes">{{ changesLabel }}</span>
            <span v-if="git.statsError != null" class="sif-placeholder sif-stats-failed">—</span>
            <span v-else-if="lineCounts" class="sif-diff">
              <span class="sif-add">+{{ git.additions }}</span>
              <span class="sif-del">-{{ git.deletions }}</span>
            </span>
            <Spinner v-if="statusSlow" class="sif-changes-loading" size="xs" :label="t('header.sessionInfoLoading')" />
          </button>
          <SessionInfoPopover
            v-if="git.statsError != null"
            class="sif-stats-error"
            :title="t('worktreeSession.statsErrorTitle')"
            :body="t('worktreeSession.statsErrorBody')"
            :output="git.statsError"
            :busy="refreshing"
            @retry="emit('retry')"
          />
        </div>

        <div v-if="prFailed" class="sif-row">
          <div class="sif-line sif-pr-failed">
            <span class="sif-ico"><Icon name="git-pull-request" size="md" /></span>
            <span class="sif-pr-number">PR</span>
            <span class="sif-placeholder">—</span>
          </div>
          <SessionInfoPopover
            class="sif-pr-error"
            :title="t('worktreeSession.prErrorTitle')"
            :body="t('worktreeSession.prErrorBody')"
            :output="git.pullRequestError ?? ''"
            :busy="refreshing"
            @retry="emit('retry')"
          />
        </div>
        <Tooltip v-else-if="pr" :text="t('header.openPr')">
          <button
            type="button"
            class="sif-line sif-action sif-pr"
            @click="openPr(pr.url)"
          >
            <span class="sif-ico"><Icon :name="pullRequestIcon(pr.state)" size="md" /></span>
            <span class="sif-pr-number">PR #{{ pr.number }}</span>
            <span class="sif-pr-state" :class="`pr-${pullRequestStateKey(pr.state)}`">{{ pullRequestStateLabel(pr.state) }}</span>
          </button>
        </Tooltip>
        <div v-else-if="prPending" class="sif-line sif-pr-pending">
          <span class="sif-ico"><Icon name="git-pull-request" size="md" /></span>
          <span class="sif-placeholder">-</span>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped src="./session-info-heading.css"></style>
<style scoped>
.sif { padding: 0 var(--space-4); }
.sif + .sif { margin-top: var(--space-3); }
.sif-head { min-width: 0; min-height: 32px; display: flex; align-items: center; gap: var(--space-2); }
.sif-heading { flex: 1; }
.sif-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-xs); font-weight: var(--weight-medium); }
.sif-heading > .ui-tip { flex: 1; min-width: 0; }
.sif-chevron { flex: none; color: var(--color-text-faint); transition: transform var(--duration-fast) var(--ease-out); }
.sif-chevron.collapsed { transform: rotate(-90deg); }
.sif-primary {
  flex: none;
  height: 20px;
  display: inline-flex;
  align-items: center;
  padding: 0 var(--space-1);
  border-radius: var(--radius-xs);
  background: var(--color-fill-1);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  line-height: var(--lh-c1);
  white-space: nowrap;
}
.sif-head > .sif-refresh,
.sif-head > .sif-refresh-busy,
.sif-head > .sif-refresh-error { flex: none; margin-right: calc(-1 * var(--space-1)); }
.sif-refresh { opacity: 0; transition: opacity var(--duration-fast) var(--ease-out); }
.sif-refresh:focus-visible { opacity: 1; }
.sif-refresh-busy {
  width: var(--icon-button-sm);
  height: var(--icon-button-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-faint);
}
.sif-body { display: grid; gap: 0; }
.sif-row { min-width: 0; display: flex; align-items: center; gap: var(--space-2); }
.sif-row > .sif-line { flex: 1; }
.sif-line { min-width: 0; min-height: 32px; display: flex; align-items: center; gap: var(--space-1-5); color: var(--color-text-muted); font-size: var(--text-xs); line-height: var(--lh-c1); }
.sif-ico { flex: none; display: inline-flex; color: var(--color-text-muted); }
.sif-line > .ui-tip { flex: 1; min-width: 0; }
.sif-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-mono); font-size: 12px; }
.sif.is-missing .sif-path { text-decoration: line-through; }
.sif-branch-line { width: calc(100% + var(--space-4)); min-height: 28px; margin: var(--space-05) calc(-1 * var(--space-2)); padding: 0 var(--space-2); border-radius: var(--radius-md); }
.sif-branch-line:hover { background: var(--color-hover); }
.sif-missing,
.sif-missing .sif-ico { color: var(--color-warning); }
.sif-state { color: var(--color-text-faint); }
.sif-error { color: var(--color-danger); }
.sif-error .sif-ico { color: inherit; }
.sif-created-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sif-placeholder { flex: none; color: var(--color-text-faint); font-family: var(--font-ui); }
.sif-action { min-height: 28px; margin: var(--space-05) calc(-1 * var(--space-2)); padding: 0 var(--space-2); border: 0; border-radius: var(--radius-md); background: transparent; text-align: left; cursor: pointer; }
.sif-body > .sif-action { width: calc(100% + var(--space-4)); }
.sif-row > .sif-action { margin-right: 0; }
.sif-row > .sif-action:last-child { margin-right: calc(-1 * var(--space-2)); }
.sif-action:hover { background: var(--color-hover); }
.sif-action:focus-visible { outline: none; box-shadow: var(--p-focus-ring); }
.sif-branch { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--font-ui); }
.sif-not-pushed { flex: none; color: var(--color-text-faint); }
.sif-sync { flex: none; display: inline-flex; gap: var(--space-2); font-family: var(--font-ui); }
.sif-ahead,
.sif-behind { display: inline-flex; align-items: center; color: var(--color-text-muted); }
.sif-arrow { font-size: 16px; line-height: 1; }
.sif-changes { flex: 1; }
.sif-diff { flex: none; display: inline-flex; gap: var(--space-2); font-family: var(--font-ui); font-variant-numeric: tabular-nums; }
.sif-changes-loading { flex: none; color: var(--color-text-faint); }
.sif-add { color: var(--color-diff-add-fg); }
.sif-del { color: var(--color-diff-del-fg); }
.sif-pr-number { flex: 1; font-family: var(--font-ui); }
.sif-pr-state { flex: none; font-size: var(--text-xs); font-weight: var(--weight-medium); line-height: var(--lh-c1); }
.sif-pr-state.pr-open { color: var(--color-success); }
.sif-pr-state.pr-merged { color: var(--color-done); }
.sif-pr-state.pr-closed,
.sif-pr-state.pr-draft,
.sif-pr-state.pr-unknown { color: var(--color-text-muted); }
</style>
