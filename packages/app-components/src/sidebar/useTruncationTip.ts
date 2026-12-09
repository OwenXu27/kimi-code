import { onScopeDispose, shallowRef } from 'vue';
import { anyMenuOpen } from '@moonshot-ai/app-ui';

export interface TruncationTipState {
  text: string;
  left: number;
  top: number;
}

export const TRUNCATION_TIP_DELAY_MS = 500;
export const TRUNCATION_TIP_GAP = 8;

export function isTextTruncated(box: HTMLElement, content: HTMLElement = box): boolean {
  const fade = Number.parseFloat(getComputedStyle(box).getPropertyValue('--sb-fade'));
  const visible = box.clientWidth - (Number.isFinite(fade) ? fade : 0);
  return content.scrollWidth > visible + 1;
}

export function useTruncationTip() {
  const tip = shallowRef<TruncationTipState | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let listening = false;

  function stopListening(): void {
    if (!listening || typeof window === 'undefined') return;
    listening = false;
    window.removeEventListener('resize', hide);
    window.removeEventListener('scroll', hide, true);
  }

  function hide(): void {
    clearTimeout(timer);
    timer = undefined;
    tip.value = null;
    stopListening();
  }

  function schedule(row: HTMLElement, text: string, truncated: () => boolean): void {
    hide();
    if (!text) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (!row.isConnected || anyMenuOpen.value || !truncated()) return;
      const r = row.getBoundingClientRect();
      tip.value = { text, left: r.right + TRUNCATION_TIP_GAP, top: r.top + r.height / 2 };
      if (!listening) {
        listening = true;
        window.addEventListener('resize', hide);
        window.addEventListener('scroll', hide, true);
      }
    }, TRUNCATION_TIP_DELAY_MS);
  }

  onScopeDispose(hide);

  return { tip, schedule, hide };
}
