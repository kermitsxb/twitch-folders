// tests/content/bootstrap.test.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootstrap } from '../../src/content/sync';

const fixtureHtml = readFileSync(path.resolve(__dirname, '../fixtures/sidebar.html'), 'utf-8');

describe('bootstrap', () => {
  let observerCallbackInvocations = 0;
  let RealMutationObserver: typeof MutationObserver;
  // Every observer bootstrap() creates observes the real, shared document.body
  // (by design — see the fix this guards). Since document.body itself isn't
  // recreated between tests, a still-connected observer from a previous test
  // would keep reacting to this test's DOM changes. Track every instance so
  // afterEach can disconnect them all and give each test a clean slate.
  let createdObservers: MutationObserver[] = [];

  beforeEach(() => {
    document.body.innerHTML = fixtureHtml;
    observerCallbackInvocations = 0;
    createdObservers = [];

    // Wrap the real (jsdom) MutationObserver so we can count how many times any
    // observer callback fires — this is the mechanism the original bug abused:
    // bootstrap()'s own DOM writes (hiding the native list, re-rendering the
    // folders container) were themselves observed, re-triggering the sync loop.
    RealMutationObserver = globalThis.MutationObserver;
    class CountingMutationObserver extends RealMutationObserver {
      constructor(callback: MutationCallback) {
        super((records, observer) => {
          observerCallbackInvocations += 1;
          callback(records, observer);
        });
        createdObservers.push(this);
      }
    }
    globalThis.MutationObserver = CountingMutationObserver as unknown as typeof MutationObserver;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    globalThis.MutationObserver = RealMutationObserver;
    createdObservers.forEach((observer) => observer.disconnect());
  });

  it('performs the initial sync and then settles without re-triggering itself', async () => {
    vi.useFakeTimers();
    const warnSpy = vi.spyOn(console, 'warn');
    const errorSpy = vi.spyOn(console, 'error');

    bootstrap();

    // The debounced sync fires within waitMs=150 / maxWaitMs=1000 of the initial call.
    await vi.advanceTimersByTimeAsync(200);

    const container = document.getElementById('twitch-folders-root');
    expect(container).not.toBeNull();

    const itemsWrapper = document.querySelector('.tw-transition-group') as HTMLElement;
    expect(itemsWrapper.style.display).toBe('none');

    const headerCountAfterInitialSync = document.querySelectorAll(
      '.twitch-folders-group-header'
    ).length;
    expect(headerCountAfterInitialSync).toBeGreaterThan(0);

    warnSpy.mockClear();
    errorSpy.mockClear();
    observerCallbackInvocations = 0;

    // Advance well past maxWaitMs with no further external DOM mutations. If the
    // observer were re-triggering itself on its own prior mutations (the bug this
    // was fixed to prevent — observing while a sync is applying its own DOM
    // changes), the observer callback would keep firing indefinitely and
    // debouncedSync would keep re-running syncSidebar.
    await vi.advanceTimersByTimeAsync(5000);

    // Core regression guard: once settled, the observer's own callback is not
    // being re-triggered by bootstrap's own prior writes.
    expect(observerCallbackInvocations).toBe(0);

    // The folders container node persists (it isn't being torn down and rebuilt in a loop).
    expect(document.getElementById('twitch-folders-root')).toBe(container);

    // The rendered groups are stable, not duplicated or mutated by a runaway loop.
    expect(document.querySelectorAll('.twitch-folders-group-header').length).toBe(
      headerCountAfterInitialSync
    );

    // No warnings/errors were logged during the settled period.
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('logs and stops retrying when the extension context is invalidated', async () => {
    vi.useFakeTimers();
    const errorSpy = vi.spyOn(console, 'error');
    const getSpy = vi
      .spyOn(chrome.storage.sync, 'get')
      .mockRejectedValue(new Error('Extension context invalidated.'));

    bootstrap();

    await vi.advanceTimersByTimeAsync(200);

    // The failed sync was logged instead of becoming an unhandled rejection.
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('[Twitch Folders]'),
      expect.any(Error)
    );

    errorSpy.mockClear();
    getSpy.mockClear();
    observerCallbackInvocations = 0;

    // Mutate the DOM the way a real Twitch page would (e.g. chat updating).
    document.body.appendChild(document.createElement('div'));
    await vi.advanceTimersByTimeAsync(2000);

    // Once the extension context is gone, further mutations must not keep
    // retrying (and re-logging) forever — the observer was never reconnected.
    expect(getSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('keeps re-syncing after Twitch wholesale-replaces the nav#side-nav node', async () => {
    vi.useFakeTimers();

    bootstrap();
    await vi.advanceTimersByTimeAsync(200);

    expect(document.getElementById('twitch-folders-root')).not.toBeNull();

    // Simulate a React remount: the old nav#side-nav node (and everything under
    // it, including our injected container) is thrown away, and a brand new
    // node with the same id and fresh native markup takes its place elsewhere
    // in the document — a different node instance, not just mutated children.
    const oldNav = document.getElementById('side-nav') as HTMLElement;
    oldNav.remove();

    const wrapper = document.createElement('div');
    wrapper.innerHTML = fixtureHtml;
    document.body.appendChild(wrapper.firstElementChild as HTMLElement);

    expect(document.getElementById('twitch-folders-root')).toBeNull();

    await vi.advanceTimersByTimeAsync(2000);

    // The extension must notice the new nav node and re-render into it — it
    // must not be silently stuck watching the old, now-detached node forever.
    const newNav = document.getElementById('side-nav') as HTMLElement;
    expect(newNav).not.toBe(oldNav);
    expect(newNav.querySelector('#twitch-folders-root')).not.toBeNull();
  });
});
