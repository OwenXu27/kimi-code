// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import { createKimiI18n } from '@moonshot-ai/app-i18n';
import type { PanelTab } from '@moonshot-ai/app-client/composables';

import SessionInfoTabs from '../../src/renderer/components/chat/SessionInfoTabs.vue';

let app: App | undefined;
let host: HTMLDivElement | undefined;

afterEach(() => {
  app?.unmount();
  host?.remove();
  app = undefined;
  host = undefined;
});

function tabs(count: number): PanelTab[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `tab-${index + 1}`,
    type: 'file',
    title: `File ${index + 1}.vue`,
  }));
}

function mount(props: Record<string, unknown>): HTMLDivElement {
  host = document.createElement('div');
  document.body.append(host);
  app = createApp(SessionInfoTabs, props);
  app.use(createKimiI18n({ locale: 'zh' }));
  app.mount(host);
  return host;
}

describe('SessionInfoTabs', () => {
  it('preserves tab order, limits the list to five and opens the right panel for overflow', async () => {
    const showTabs = vi.fn();
    const el = mount({ tabs: tabs(7), onShowTabs: showTabs });
    await nextTick();

    expect(el.textContent).toContain('已打开标签页');
    expect(el.querySelector('.sit-count')).toBeNull();
    expect(el.querySelector('.sit-more')?.textContent).toBe('查看更多（7+）');
    expect(el.querySelector('.sit-more .kw-icon')).toBeNull();
    expect([...el.querySelectorAll('.sit-opened')].map(button => button.textContent)).toEqual([
      'File 1.vue', 'File 2.vue', 'File 3.vue', 'File 4.vue', 'File 5.vue',
    ]);
    expect(el.textContent).not.toContain('File 6.vue');

    el.querySelector<HTMLButtonElement>('.sit-more')!.click();
    await nextTick();
    expect(showTabs).toHaveBeenCalledOnce();
    expect(el.querySelectorAll('.sit-opened')).toHaveLength(5);
    expect(el.textContent).not.toContain('File 6.vue');
  });

  it('omits overflow controls at five tabs and renders only the opened-tabs section', async () => {
    const el = mount({ tabs: tabs(5) });
    await nextTick();

    expect(el.querySelector('.sit-count')).toBeNull();
    expect(el.querySelector('.sit-more')).toBeNull();
    expect(el.textContent).not.toContain('可打开');
    expect(el.querySelectorAll('.sit-available')).toHaveLength(0);
    expect(el.querySelectorAll('.sit-section')).toHaveLength(1);
  });

  it('renders nothing when no tabs are open', async () => {
    const el = mount({ tabs: [] });
    await nextTick();
    expect(el.querySelector('.sit-section')).toBeNull();
  });
});
