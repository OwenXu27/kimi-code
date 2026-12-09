// @vitest-environment jsdom
import { createApp, h, nextTick, reactive, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@moonshot-ai/app-core/client/types';
import { createKimiI18n } from '@moonshot-ai/app-i18n';
import SessionRow from '../src/SessionRow.vue';

let app: App | null = null;
let host: HTMLDivElement;

function session(over: Partial<Session> = {}): Session {
  return {
    id: 's1',
    title: 'a very long session title that will not fit in the sidebar',
    time: '1m',
    busy: false,
    pendingInteraction: 'none',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  } as Session;
}

function mountRow(state: { row: Session }): void {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp({
    setup() {
      return () => h(SessionRow, { session: state.row, active: false });
    },
  });
  app.use(createKimiI18n({ locale: 'en' }));
  app.mount(host);
}

function titleEls(): { row: HTMLElement; box: HTMLElement; inner: HTMLElement } {
  const row = host.querySelector<HTMLElement>('.se');
  const box = host.querySelector<HTMLElement>('.t');
  const inner = host.querySelector<HTMLElement>('.t-inner');
  if (row === null || box === null || inner === null) throw new Error('title not rendered');
  return { row, box, inner };
}

function mockWidths(clientWidth: number, scrollWidth: number): void {
  const { box, inner } = titleEls();
  Object.defineProperty(box, 'clientWidth', { value: clientWidth, configurable: true });
  Object.defineProperty(inner, 'scrollWidth', { value: scrollWidth, configurable: true });
}

function tip(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.sb-trunc-tip');
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  app?.unmount();
  app = null;
  host.remove();
  vi.useRealTimers();
});

describe('SessionRow truncation tooltip', () => {
  it('shows the full title to the right of the row after 500ms when the title is truncated', async () => {
    mountRow({ row: session() });
    await nextTick();
    mockWidths(100, 260);
    const { row } = titleEls();
    row.getBoundingClientRect = () => ({ top: 10, bottom: 42, left: 0, right: 200, width: 200, height: 32, x: 0, y: 10, toJSON: () => ({}) });

    row.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(499);
    await nextTick();
    expect(tip()).toBeNull();

    vi.advanceTimersByTime(1);
    await nextTick();
    const bubble = tip();
    expect(bubble?.textContent).toBe('a very long session title that will not fit in the sidebar');
    expect(bubble?.style.left).toBe('208px');
    expect(bubble?.style.top).toBe('26px');

    row.dispatchEvent(new MouseEvent('mouseleave'));
    await nextTick();
    expect(tip()).toBeNull();
  });

  it('stays hidden when the title fits the sidebar', async () => {
    mountRow({ row: session() });
    await nextTick();
    mockWidths(260, 120);
    const { row } = titleEls();

    row.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(500);
    await nextTick();

    expect(tip()).toBeNull();
  });

  it('re-measures on the next hover after the title shrinks', async () => {
    const state = reactive({ row: session() });
    mountRow(state);
    await nextTick();
    mockWidths(100, 260);
    const { row } = titleEls();

    row.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(500);
    await nextTick();
    expect(tip()).not.toBeNull();
    row.dispatchEvent(new MouseEvent('mouseleave'));

    state.row = session({ title: 'short' });
    await nextTick();
    mockWidths(200, 120);
    row.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(500);
    await nextTick();

    expect(tip()).toBeNull();
  });

  it('does not open a tooltip when the pointer leaves before the delay', async () => {
    mountRow({ row: session() });
    await nextTick();
    mockWidths(100, 260);
    const { row } = titleEls();

    row.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(300);
    row.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(500);
    await nextTick();

    expect(tip()).toBeNull();
  });
});
