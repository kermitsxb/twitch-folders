// tests/setup/chrome-mock.ts
import { beforeEach } from 'vitest';

function createStorageArea() {
  let store: Record<string, unknown> = {};
  return {
    get: async (keys?: string | string[] | null) => {
      if (!keys) return { ...store };
      const keyList = Array.isArray(keys) ? keys : [keys];
      const result: Record<string, unknown> = {};
      for (const key of keyList) {
        if (key in store) result[key] = store[key];
      }
      return result;
    },
    set: async (items: Record<string, unknown>) => {
      store = { ...store, ...items };
    },
    __reset: () => {
      store = {};
    },
  };
}

const syncArea = createStorageArea();
const localArea = createStorageArea();

(globalThis as unknown as { chrome: unknown }).chrome = {
  storage: {
    sync: syncArea,
    local: localArea,
  },
};

beforeEach(() => {
  syncArea.__reset();
  localArea.__reset();
});
