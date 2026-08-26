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
});
