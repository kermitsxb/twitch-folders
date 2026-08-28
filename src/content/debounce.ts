export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  waitMs: number,
  maxWaitMs?: number
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let burstStart: number | undefined;

  return (...args: Args) => {
    const now = Date.now();

    if (maxWaitMs !== undefined) {
      if (burstStart === undefined) burstStart = now;

      if (now - burstStart >= maxWaitMs) {
        if (timer) clearTimeout(timer);
        timer = undefined;
        burstStart = undefined;
        fn(...args);
        return;
      }
    }

    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      burstStart = undefined;
      fn(...args);
    }, waitMs);
  };
}
