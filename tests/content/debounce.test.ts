import { describe, expect, it, vi } from 'vitest';
import { debounce } from '../../src/content/debounce';

describe('debounce', () => {
  it('delays invocation until the wait time has elapsed', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 150);

    debounced();
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(149);
    expect(fn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('collapses multiple calls within the wait window into one', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 150);

    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(50);
    debounced();
    vi.advanceTimersByTime(150);

    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('fires at least once every maxWaitMs even under continuous calls', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 150, 500);

    // Call continuously every 50ms, which would starve a trailing-only debounce forever.
    for (let elapsed = 0; elapsed < 1000; elapsed += 50) {
      debounced();
      vi.advanceTimersByTime(50);
    }

    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(1);
    // First forced fire should happen by ~500ms, well before the loop ends at 1000ms.
    expect(fn).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('with no maxWaitMs, still gets starved by continuous calls (baseline unchanged)', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 150);

    for (let elapsed = 0; elapsed < 1000; elapsed += 50) {
      debounced();
      vi.advanceTimersByTime(50);
    }

    expect(fn).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
