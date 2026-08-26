# Twitch Folders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chrome extension (Manifest V3) that lets users organize their followed Twitch channels into collapsible folders directly in Twitch's left sidebar.

**Architecture:** A content script scans the native followed-channels sidebar DOM, groups the extracted channels by folder using data stored in `chrome.storage.sync`, hides the native list, and renders a replacement UI of collapsible folder sections. A popup lets users manage folders (create/rename/delete). Folder assignment happens via a custom right-click context menu on each channel card.

**Tech Stack:** TypeScript, Vite + `@crxjs/vite-plugin` (MV3 packaging), Vitest + jsdom (unit tests), vanilla DOM (no UI framework).

**Spec:** `docs/superpowers/specs/2026-08-26-twitch-folders-design.md`

## Global Constraints

- Manifest V3, no background/service worker for V1.
- Folder/assignment data lives in `chrome.storage.sync` under two top-level keys: `folders` and `assignments` (see spec's data model).
- Folder collapse/expand UI state lives in `chrome.storage.local`, separate from synced data.
- Channel identity is the Twitch `login` (from the channel's `href`, e.g. `/shroud` → `shroud`), never the display name.
- Sidebar DOM selectors must degrade gracefully: if the expected native structure isn't found, the extension must log a warning and leave the native sidebar untouched — never partially render or throw.
- No UI framework; vanilla DOM APIs only.
- All source modules that produce side effects (DOM mutation, storage writes) must expose their core logic as plain, unit-testable functions — thin entry-point files (`content/index.ts`, `popup/index.ts`) only wire those functions to the real page and are not unit tested.

---

### Task 1: Project scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `manifest.json`
- Create: `.gitignore`
- Create: `tests/setup/chrome-mock.ts`
- Test: `tests/setup/chrome-mock.test.ts`

**Interfaces:**
- Produces: a global `chrome.storage.sync` / `chrome.storage.local` in-memory mock, auto-installed and reset before every test via Vitest's `setupFiles`. Every later task that touches `chrome.storage` relies on this being active — no per-test setup needed.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "twitch-folders",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  },
  "devDependencies": {
    "@crxjs/vite-plugin": "^2.0.0",
    "@types/chrome": "^0.0.270",
    "jsdom": "^24.1.0",
    "typescript": "^5.5.4",
    "vite": "^5.4.0",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["chrome"]
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Create `manifest.json`**

```json
{
  "manifest_version": 3,
  "name": "Twitch Folders",
  "version": "0.1.0",
  "description": "Organise tes chaînes Twitch suivies en dossiers dans la barre latérale.",
  "permissions": ["storage"],
  "action": {
    "default_popup": "src/popup/index.html"
  },
  "content_scripts": [
    {
      "matches": ["https://www.twitch.tv/*"],
      "js": ["src/content/index.ts"],
      "css": ["src/styles/sidebar.css"],
      "run_at": "document_idle"
    }
  ]
}
```

- [ ] **Step 4: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.json';

export default defineConfig({
  plugins: [crx({ manifest })],
});
```

- [ ] **Step 5: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup/chrome-mock.ts'],
  },
});
```

- [ ] **Step 6: Create `.gitignore`**

```
node_modules
dist
.vite
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`
Expected: completes without errors, creates `node_modules/` and `package-lock.json`.

- [ ] **Step 8: Write the chrome storage mock**

```ts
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
```

- [ ] **Step 9: Write a smoke test for the mock (fails first)**

```ts
// tests/setup/chrome-mock.test.ts
import { describe, expect, it } from 'vitest';

describe('chrome storage mock', () => {
  it('stores and retrieves values via chrome.storage.sync', async () => {
    await chrome.storage.sync.set({ folders: [{ id: 'f1', name: 'Test', order: 0 }] });
    const result = await chrome.storage.sync.get('folders');
    expect(result.folders).toEqual([{ id: 'f1', name: 'Test', order: 0 }]);
  });

  it('stores and retrieves values via chrome.storage.local independently from sync', async () => {
    await chrome.storage.local.set({ collapsedFolderIds: ['f1'] });
    const syncResult = await chrome.storage.sync.get('collapsedFolderIds');
    const localResult = await chrome.storage.local.get('collapsedFolderIds');
    expect(syncResult.collapsedFolderIds).toBeUndefined();
    expect(localResult.collapsedFolderIds).toEqual(['f1']);
  });
});
```

Run: `npx vitest run --passWithNoTests`
Expected: at this point the mock file already exists from Step 8, so this should PASS (2 tests). If it fails, check that `tests/setup/chrome-mock.ts` was saved before running.

- [ ] **Step 10: Run the full test command**

Run: `npm test`
Expected: PASS — 1 test file, 2 tests passed.

- [ ] **Step 11: Commit**

```bash
git add package.json tsconfig.json vite.config.ts vitest.config.ts manifest.json .gitignore tests/setup
git commit -m "chore: scaffold Vite/TypeScript extension project with test infra"
```

---

### Task 2: Storage module (folders and assignments)

**Files:**
- Create: `src/storage/types.ts`
- Create: `src/storage/index.ts`
- Test: `tests/storage/index.test.ts`

**Interfaces:**
- Consumes: the global `chrome.storage.sync` mock (Task 1).
- Produces (from `src/storage/index.ts`, re-exporting `src/storage/types.ts`):
  - `interface Folder { id: string; name: string; order: number }`
  - `interface StorageData { folders: Folder[]; assignments: Record<string, string> }`
  - `getStorageData(): Promise<StorageData>`
  - `saveStorageData(data: StorageData): Promise<void>`
  - `createFolderId(): string`
  - `addFolder(name: string): Promise<Folder>`
  - `renameFolder(id: string, name: string): Promise<void>`
  - `deleteFolder(id: string): Promise<void>`
  - `assignChannel(channelLogin: string, folderId: string | null): Promise<void>`
  - Used by: Task 4 (`grouping.ts` consumes `Folder`), Task 9 (`content/sync.ts`), Task 10 (`popup/render.ts`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/storage/index.test.ts
import { describe, expect, it } from 'vitest';
import {
  addFolder,
  assignChannel,
  deleteFolder,
  getStorageData,
  renameFolder,
} from '../../src/storage';

describe('storage', () => {
  it('returns empty folders and assignments by default', async () => {
    const data = await getStorageData();
    expect(data).toEqual({ folders: [], assignments: {} });
  });

  it('adds a folder with an incremented order', async () => {
    const first = await addFolder('Speedrun');
    const second = await addFolder('Musique');
    expect(first.order).toBe(0);
    expect(second.order).toBe(1);
    expect(first.name).toBe('Speedrun');

    const data = await getStorageData();
    expect(data.folders).toHaveLength(2);
  });

  it('renames an existing folder', async () => {
    const folder = await addFolder('Speedrun');
    await renameFolder(folder.id, 'Speedrun IRL');

    const data = await getStorageData();
    expect(data.folders[0].name).toBe('Speedrun IRL');
  });

  it('deletes a folder and clears its channel assignments', async () => {
    const folder = await addFolder('Speedrun');
    await assignChannel('shroud', folder.id);

    await deleteFolder(folder.id);

    const data = await getStorageData();
    expect(data.folders).toHaveLength(0);
    expect(data.assignments.shroud).toBeUndefined();
  });

  it('assigns and unassigns a channel', async () => {
    const folder = await addFolder('Speedrun');
    await assignChannel('shroud', folder.id);

    let data = await getStorageData();
    expect(data.assignments.shroud).toBe(folder.id);

    await assignChannel('shroud', null);
    data = await getStorageData();
    expect(data.assignments.shroud).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/storage/index.test.ts`
Expected: FAIL — `Cannot find module '../../src/storage'` (module doesn't exist yet).

- [ ] **Step 3: Write `src/storage/types.ts`**

```ts
export interface Folder {
  id: string;
  name: string;
  order: number;
}

export interface StorageData {
  folders: Folder[];
  assignments: Record<string, string>;
}
```

- [ ] **Step 4: Write `src/storage/index.ts`**

```ts
import type { Folder, StorageData } from './types';

export * from './types';

export async function getStorageData(): Promise<StorageData> {
  const result = await chrome.storage.sync.get(['folders', 'assignments']);
  return {
    folders: (result.folders as Folder[] | undefined) ?? [],
    assignments: (result.assignments as Record<string, string> | undefined) ?? {},
  };
}

export async function saveStorageData(data: StorageData): Promise<void> {
  await chrome.storage.sync.set({ folders: data.folders, assignments: data.assignments });
}

export function createFolderId(): string {
  return `f_${crypto.randomUUID()}`;
}

export async function addFolder(name: string): Promise<Folder> {
  const data = await getStorageData();
  const folder: Folder = { id: createFolderId(), name, order: data.folders.length };
  data.folders.push(folder);
  await saveStorageData(data);
  return folder;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const data = await getStorageData();
  const folder = data.folders.find((f) => f.id === id);
  if (!folder) return;
  folder.name = name;
  await saveStorageData(data);
}

export async function deleteFolder(id: string): Promise<void> {
  const data = await getStorageData();
  data.folders = data.folders.filter((f) => f.id !== id);
  for (const login of Object.keys(data.assignments)) {
    if (data.assignments[login] === id) delete data.assignments[login];
  }
  await saveStorageData(data);
}

export async function assignChannel(channelLogin: string, folderId: string | null): Promise<void> {
  const data = await getStorageData();
  if (folderId === null) {
    delete data.assignments[channelLogin];
  } else {
    data.assignments[channelLogin] = folderId;
  }
  await saveStorageData(data);
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/storage/index.test.ts`
Expected: PASS — 5 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/storage tests/storage
git commit -m "feat: add folders/assignments storage module"
```

---

### Task 3: Folder collapse UI state (local storage)

**Files:**
- Create: `src/storage/ui-state.ts`
- Test: `tests/storage/ui-state.test.ts`

**Interfaces:**
- Consumes: the global `chrome.storage.local` mock (Task 1).
- Produces (from `src/storage/ui-state.ts`):
  - `getCollapsedFolderIds(): Promise<Set<string>>`
  - `setFolderCollapsed(folderId: string, collapsed: boolean): Promise<void>`
  - Used by: Task 9 (`content/sync.ts`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/storage/ui-state.test.ts
import { describe, expect, it } from 'vitest';
import { getCollapsedFolderIds, setFolderCollapsed } from '../../src/storage/ui-state';

describe('ui-state', () => {
  it('returns an empty set by default', async () => {
    const ids = await getCollapsedFolderIds();
    expect(ids.size).toBe(0);
  });

  it('marks a folder collapsed and persists it', async () => {
    await setFolderCollapsed('f1', true);
    const ids = await getCollapsedFolderIds();
    expect(ids.has('f1')).toBe(true);
  });

  it('unmarks a folder as collapsed', async () => {
    await setFolderCollapsed('f1', true);
    await setFolderCollapsed('f1', false);
    const ids = await getCollapsedFolderIds();
    expect(ids.has('f1')).toBe(false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/storage/ui-state.test.ts`
Expected: FAIL — `Cannot find module '../../src/storage/ui-state'`.

- [ ] **Step 3: Write `src/storage/ui-state.ts`**

```ts
const COLLAPSED_KEY = 'collapsedFolderIds';

export async function getCollapsedFolderIds(): Promise<Set<string>> {
  const result = await chrome.storage.local.get(COLLAPSED_KEY);
  const ids = (result[COLLAPSED_KEY] as string[] | undefined) ?? [];
  return new Set(ids);
}

export async function setFolderCollapsed(folderId: string, collapsed: boolean): Promise<void> {
  const current = await getCollapsedFolderIds();
  if (collapsed) current.add(folderId);
  else current.delete(folderId);
  await chrome.storage.local.set({ [COLLAPSED_KEY]: Array.from(current) });
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/storage/ui-state.test.ts`
Expected: PASS — 3 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/storage/ui-state.ts tests/storage/ui-state.test.ts
git commit -m "feat: add folder collapse UI state storage"
```

---

### Task 4: Channel/folder grouping logic

**Files:**
- Create: `src/content/types.ts`
- Create: `src/content/grouping.ts`
- Test: `tests/content/grouping.test.ts`

**Interfaces:**
- Consumes: `Folder` from `src/storage/types.ts` (Task 2).
- Produces:
  - `src/content/types.ts`: `interface ChannelInfo { login: string; displayName: string; avatarUrl: string; isLive: boolean; game?: string; viewers?: number; href: string }`, `interface FolderGroup { folder: Folder | null; channels: ChannelInfo[]; liveCount: number }`
  - `src/content/grouping.ts`: `groupChannels(channels: ChannelInfo[], folders: Folder[], assignments: Record<string, string>): FolderGroup[]`
  - Used by: Task 7 (`sidebar-renderer.ts`), Task 9 (`content/sync.ts`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/content/grouping.test.ts
import { describe, expect, it } from 'vitest';
import { groupChannels } from '../../src/content/grouping';
import type { ChannelInfo } from '../../src/content/types';
import type { Folder } from '../../src/storage/types';

function channel(overrides: Partial<ChannelInfo>): ChannelInfo {
  return {
    login: 'login',
    displayName: 'Login',
    avatarUrl: '',
    isLive: false,
    href: '/login',
    ...overrides,
  };
}

describe('groupChannels', () => {
  const folders: Folder[] = [
    { id: 'f2', name: 'Musique', order: 1 },
    { id: 'f1', name: 'Speedrun', order: 0 },
  ];

  it('orders folder groups by folder.order and appends "Sans dossier" last', () => {
    const groups = groupChannels([], folders, {});
    expect(groups.map((g) => g.folder?.name ?? 'Sans dossier')).toEqual([
      'Speedrun',
      'Musique',
      'Sans dossier',
    ]);
  });

  it('puts unassigned and unknown-folder channels in the "Sans dossier" group', () => {
    const channels = [
      channel({ login: 'a', displayName: 'A' }),
      channel({ login: 'b', displayName: 'B' }),
    ];
    const assignments = { a: 'does-not-exist' };

    const groups = groupChannels(channels, folders, assignments);
    const unassignedGroup = groups[groups.length - 1];
    expect(unassignedGroup.folder).toBeNull();
    expect(unassignedGroup.channels.map((c) => c.login)).toEqual(['a', 'b']);
  });

  it('sorts channels live-first then alphabetically within a group', () => {
    const channels = [
      channel({ login: 'zebra', displayName: 'Zebra', isLive: true }),
      channel({ login: 'alpha', displayName: 'Alpha', isLive: false }),
      channel({ login: 'beta', displayName: 'Beta', isLive: true }),
    ];
    const assignments = { zebra: 'f1', alpha: 'f1', beta: 'f1' };

    const groups = groupChannels(channels, folders, assignments);
    const speedrun = groups.find((g) => g.folder?.id === 'f1');
    expect(speedrun?.channels.map((c) => c.login)).toEqual(['beta', 'zebra', 'alpha']);
    expect(speedrun?.liveCount).toBe(2);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content/grouping.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/grouping'`.

- [ ] **Step 3: Write `src/content/types.ts`**

```ts
import type { Folder } from '../storage/types';

export interface ChannelInfo {
  login: string;
  displayName: string;
  avatarUrl: string;
  isLive: boolean;
  game?: string;
  viewers?: number;
  href: string;
}

export interface FolderGroup {
  folder: Folder | null;
  channels: ChannelInfo[];
  liveCount: number;
}
```

- [ ] **Step 4: Write `src/content/grouping.ts`**

```ts
import type { Folder } from '../storage/types';
import type { ChannelInfo, FolderGroup } from './types';

export function groupChannels(
  channels: ChannelInfo[],
  folders: Folder[],
  assignments: Record<string, string>
): FolderGroup[] {
  const sortedFolders = [...folders].sort((a, b) => a.order - b.order);
  const byFolderId = new Map<string, ChannelInfo[]>();
  const unassigned: ChannelInfo[] = [];

  for (const channel of channels) {
    const folderId = assignments[channel.login];
    const folderExists = folderId && sortedFolders.some((f) => f.id === folderId);
    if (folderExists) {
      const list = byFolderId.get(folderId) ?? [];
      list.push(channel);
      byFolderId.set(folderId, list);
    } else {
      unassigned.push(channel);
    }
  }

  const groups: FolderGroup[] = sortedFolders.map((folder) => {
    const list = sortChannels(byFolderId.get(folder.id) ?? []);
    return { folder, channels: list, liveCount: list.filter((c) => c.isLive).length };
  });

  const sortedUnassigned = sortChannels(unassigned);
  groups.push({
    folder: null,
    channels: sortedUnassigned,
    liveCount: sortedUnassigned.filter((c) => c.isLive).length,
  });

  return groups;
}

function sortChannels(channels: ChannelInfo[]): ChannelInfo[] {
  return [...channels].sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/content/grouping.test.ts`
Expected: PASS — 3 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/content/types.ts src/content/grouping.ts tests/content/grouping.test.ts
git commit -m "feat: add channel/folder grouping logic"
```

---

### Task 5: Debounce utility

**Files:**
- Create: `src/content/debounce.ts`
- Test: `tests/content/debounce.test.ts`

**Interfaces:**
- Produces: `debounce<Args extends unknown[]>(fn: (...args: Args) => void, waitMs: number): (...args: Args) => void` from `src/content/debounce.ts`.
- Used by: Task 9 (`content/sync.ts`, to debounce `MutationObserver` callbacks).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/content/debounce.test.ts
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
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content/debounce.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/debounce'`.

- [ ] **Step 3: Write `src/content/debounce.ts`**

```ts
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  waitMs: number
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/content/debounce.test.ts`
Expected: PASS — 2 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/content/debounce.ts tests/content/debounce.test.ts
git commit -m "feat: add debounce utility"
```

---

### Task 6: Sidebar scanner (native DOM extraction)

**Files:**
- Create: `src/content/sidebar-scanner.ts`
- Create: `tests/fixtures/sidebar.html`
- Test: `tests/content/sidebar-scanner.test.ts`

**Interfaces:**
- Consumes: `ChannelInfo` from `src/content/types.ts` (Task 4).
- Produces (from `src/content/sidebar-scanner.ts`):
  - `SELECTORS` (object of CSS selector strings — see note below on why these must be verified against live Twitch in Task 11)
  - `scanSidebar(root: ParentNode): ChannelInfo[] | null` — returns `null` when the native followed-channels container isn't found.
  - Used by: Task 9 (`content/sync.ts`).

**Note on selectors:** these are built from Twitch's commonly-documented `data-a-target` / `data-test-selector` attributes, which tend to be more stable than generated CSS class names, but they have not been verified against the live twitch.tv DOM (no network access during planning). Task 11 includes a manual verification/adjustment pass against the real site.

- [ ] **Step 1: Write the sidebar HTML fixture**

```html
<!-- tests/fixtures/sidebar.html -->
<div data-test-selector="followed-channels">
  <div data-test-selector="followed-channel">
    <a href="/shroud" data-a-target="side-nav-card-link">
      <img src="https://example.com/shroud.jpg" alt="shroud" />
      <p data-a-target="side-nav-title">shroud</p>
      <p data-a-target="side-nav-game-title">Just Chatting</p>
      <p data-a-target="side-nav-viewer-count">12.3K</p>
    </a>
  </div>
  <div data-test-selector="followed-channel">
    <a href="/gamesdonequick" data-a-target="side-nav-card-link">
      <img src="https://example.com/gdq.jpg" alt="gamesdonequick" />
      <p data-a-target="side-nav-title">GamesDoneQuick</p>
      <p data-a-target="side-nav-game-title">Celeste</p>
      <p data-a-target="side-nav-viewer-count">1.2K</p>
    </a>
  </div>
  <div data-test-selector="followed-channel">
    <a href="/offlineuser" data-a-target="side-nav-card-link">
      <img src="https://example.com/offline.jpg" alt="offlineuser" />
      <p data-a-target="side-nav-title">OfflineUser</p>
    </a>
  </div>
</div>
```

- [ ] **Step 2: Write the failing tests**

```ts
// tests/content/sidebar-scanner.test.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { scanSidebar } from '../../src/content/sidebar-scanner';

const fixtureHtml = readFileSync(
  path.resolve(__dirname, '../fixtures/sidebar.html'),
  'utf-8'
);

describe('scanSidebar', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('returns null when the followed channels container is not found', () => {
    document.body.innerHTML = '<div>nothing here</div>';
    expect(scanSidebar(document)).toBeNull();
  });

  it('extracts channel data from the native sidebar markup', () => {
    document.body.innerHTML = fixtureHtml;
    const channels = scanSidebar(document);

    expect(channels).not.toBeNull();
    expect(channels).toHaveLength(3);

    expect(channels?.[0]).toEqual({
      login: 'shroud',
      displayName: 'shroud',
      avatarUrl: 'https://example.com/shroud.jpg',
      isLive: true,
      game: 'Just Chatting',
      viewers: 12300,
      href: '/shroud',
    });

    const offline = channels?.find((c) => c.login === 'offlineuser');
    expect(offline?.isLive).toBe(false);
    expect(offline?.game).toBeUndefined();
    expect(offline?.viewers).toBeUndefined();
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run tests/content/sidebar-scanner.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/sidebar-scanner'`.

- [ ] **Step 4: Write `src/content/sidebar-scanner.ts`**

```ts
import type { ChannelInfo } from './types';

export const SELECTORS = {
  followedList: '[data-test-selector="followed-channels"]',
  channelItem: '[data-test-selector="followed-channel"]',
  channelLink: 'a[data-a-target="side-nav-card-link"]',
  avatar: 'img',
  displayName: '[data-a-target="side-nav-title"]',
  game: '[data-a-target="side-nav-game-title"]',
  viewerCount: '[data-a-target="side-nav-viewer-count"]',
} as const;

export function scanSidebar(root: ParentNode): ChannelInfo[] | null {
  const listEl = root.querySelector(SELECTORS.followedList);
  if (!listEl) return null;

  const items = Array.from(listEl.querySelectorAll(SELECTORS.channelItem));
  if (items.length === 0) return null;

  const channels: ChannelInfo[] = [];
  for (const item of items) {
    const link = item.querySelector<HTMLAnchorElement>(SELECTORS.channelLink);
    const nameEl = item.querySelector(SELECTORS.displayName);
    if (!link || !nameEl) continue;

    const href = link.getAttribute('href') ?? '';
    const login = href.replace(/^\//, '').trim();
    if (!login) continue;

    const avatarEl = item.querySelector<HTMLImageElement>(SELECTORS.avatar);
    const gameEl = item.querySelector(SELECTORS.game);
    const viewerEl = item.querySelector(SELECTORS.viewerCount);

    channels.push({
      login,
      displayName: nameEl.textContent?.trim() ?? login,
      avatarUrl: avatarEl?.getAttribute('src') ?? '',
      isLive: viewerEl !== null,
      game: gameEl?.textContent?.trim() || undefined,
      viewers: viewerEl ? parseViewerCount(viewerEl.textContent ?? '') : undefined,
      href,
    });
  }

  return channels;
}

function parseViewerCount(text: string): number | undefined {
  const cleaned = text.trim().toUpperCase().replace(',', '.');
  const match = cleaned.match(/^([\d.]+)(K)?$/);
  if (!match) return undefined;
  const value = parseFloat(match[1]);
  return match[2] === 'K' ? Math.round(value * 1000) : Math.round(value);
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/content/sidebar-scanner.test.ts`
Expected: PASS — 2 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/content/sidebar-scanner.ts tests/fixtures/sidebar.html tests/content/sidebar-scanner.test.ts
git commit -m "feat: add sidebar scanner for native channel extraction"
```

---

### Task 7: Sidebar renderer (replacement folder UI)

**Files:**
- Create: `src/content/sidebar-renderer.ts`
- Test: `tests/content/sidebar-renderer.test.ts`

**Interfaces:**
- Consumes: `FolderGroup`, `ChannelInfo` from `src/content/types.ts` (Task 4).
- Produces (from `src/content/sidebar-renderer.ts`):
  - `ROOT_CONTAINER_ID: string`
  - `createFoldersContainer(): HTMLElement`
  - `hideNativeList(nativeListEl: HTMLElement): void`
  - `interface RenderContext { collapsedFolderIds: Set<string>; onToggleFolder: (folderId: string) => void; onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => void }`
  - `renderGroups(groups: FolderGroup[], container: HTMLElement, ctx: RenderContext): void`
  - Rendered DOM uses CSS classes `.twitch-folders-group-header` and `.twitch-folders-channel-card` — used by Task 9's tests and by `src/styles/sidebar.css`.
  - Used by: Task 9 (`content/sync.ts`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/content/sidebar-renderer.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createFoldersContainer,
  hideNativeList,
  renderGroups,
} from '../../src/content/sidebar-renderer';
import type { ChannelInfo, FolderGroup } from '../../src/content/types';

function channel(overrides: Partial<ChannelInfo>): ChannelInfo {
  return {
    login: 'login',
    displayName: 'Login',
    avatarUrl: '',
    isLive: false,
    href: '/login',
    ...overrides,
  };
}

describe('sidebar-renderer', () => {
  let container: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('hides the native list element', () => {
    const nativeList = document.createElement('div');
    hideNativeList(nativeList);
    expect(nativeList.style.display).toBe('none');
  });

  it('creates a container with a stable id, reusing an existing one if present', () => {
    const first = createFoldersContainer();
    document.body.appendChild(first);
    const second = createFoldersContainer();
    expect(second).toBe(first);
  });

  it('renders one section per group with header text including name and live count', () => {
    const groups: FolderGroup[] = [
      {
        folder: { id: 'f1', name: 'Speedrun', order: 0 },
        channels: [channel({ login: 'a', isLive: true })],
        liveCount: 1,
      },
      { folder: null, channels: [], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const headers = container.querySelectorAll('.twitch-folders-group-header');
    expect(headers).toHaveLength(2);
    expect(headers[0].textContent).toContain('Speedrun (1)');
    expect(headers[1].textContent).toContain('Sans dossier (0)');
    expect(container.querySelectorAll('.twitch-folders-channel-card')).toHaveLength(1);
  });

  it('hides the channel list for a collapsed folder', () => {
    const groups: FolderGroup[] = [
      {
        folder: { id: 'f1', name: 'Speedrun', order: 0 },
        channels: [channel({ login: 'a' })],
        liveCount: 0,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(['f1']),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    expect(container.querySelectorAll('.twitch-folders-channel-card')).toHaveLength(0);
  });

  it('calls onToggleFolder with the folder id when the header is clicked', () => {
    const onToggleFolder = vi.fn();
    const groups: FolderGroup[] = [
      { folder: { id: 'f1', name: 'Speedrun', order: 0 }, channels: [], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder,
      onChannelContextMenu: vi.fn(),
    });

    (container.querySelector('.twitch-folders-group-header') as HTMLElement).click();
    expect(onToggleFolder).toHaveBeenCalledWith('f1');
  });

  it('calls onChannelContextMenu and prevents the native menu on right-click', () => {
    const onChannelContextMenu = vi.fn();
    const testChannel = channel({ login: 'a' });
    const groups: FolderGroup[] = [{ folder: null, channels: [testChannel], liveCount: 0 }];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu,
    });

    const card = container.querySelector('.twitch-folders-channel-card') as HTMLElement;
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    card.dispatchEvent(event);

    expect(onChannelContextMenu).toHaveBeenCalledWith(testChannel, event);
    expect(event.defaultPrevented).toBe(true);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content/sidebar-renderer.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/sidebar-renderer'`.

- [ ] **Step 3: Write `src/content/sidebar-renderer.ts`**

```ts
import type { ChannelInfo, FolderGroup } from './types';

export const ROOT_CONTAINER_ID = 'twitch-folders-root';

export interface RenderContext {
  collapsedFolderIds: Set<string>;
  onToggleFolder: (folderId: string) => void;
  onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => void;
}

export function createFoldersContainer(): HTMLElement {
  let container = document.getElementById(ROOT_CONTAINER_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = ROOT_CONTAINER_ID;
  }
  return container;
}

export function hideNativeList(nativeListEl: HTMLElement): void {
  nativeListEl.style.display = 'none';
}

export function renderGroups(groups: FolderGroup[], container: HTMLElement, ctx: RenderContext): void {
  container.replaceChildren();

  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'twitch-folders-group';

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'twitch-folders-group-header';
    const label = group.folder ? group.folder.name : 'Sans dossier';
    const folderId = group.folder ? group.folder.id : '__unassigned__';
    const collapsed = ctx.collapsedFolderIds.has(folderId);
    header.textContent = `${collapsed ? '▶' : '▼'} ${label} (${group.liveCount})`;
    header.addEventListener('click', () => ctx.onToggleFolder(folderId));
    section.appendChild(header);

    if (!collapsed) {
      const list = document.createElement('ul');
      list.className = 'twitch-folders-channel-list';
      for (const channel of group.channels) {
        list.appendChild(renderChannelCard(channel, ctx));
      }
      section.appendChild(list);
    }

    container.appendChild(section);
  }
}

function renderChannelCard(channel: ChannelInfo, ctx: RenderContext): HTMLElement {
  const item = document.createElement('li');
  item.className = 'twitch-folders-channel-card';

  const link = document.createElement('a');
  link.href = channel.href;

  const avatar = document.createElement('img');
  avatar.src = channel.avatarUrl;
  avatar.alt = channel.displayName;
  link.appendChild(avatar);

  const name = document.createElement('span');
  name.textContent = channel.displayName;
  link.appendChild(name);

  if (channel.game) {
    const game = document.createElement('span');
    game.className = 'twitch-folders-channel-game';
    game.textContent = channel.game;
    link.appendChild(game);
  }

  item.appendChild(link);
  item.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    ctx.onChannelContextMenu(channel, event);
  });

  return item;
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/content/sidebar-renderer.test.ts`
Expected: PASS — 5 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/content/sidebar-renderer.ts tests/content/sidebar-renderer.test.ts
git commit -m "feat: add sidebar renderer for collapsible folder groups"
```

---

### Task 8: Context menu (folder assignment UI)

**Files:**
- Create: `src/content/context-menu.ts`
- Test: `tests/content/context-menu.test.ts`

**Interfaces:**
- Consumes: `Folder` from `src/storage/types.ts` (Task 2).
- Produces (from `src/content/context-menu.ts`):
  - `interface ContextMenuOptions { folders: Folder[]; currentFolderId: string | null; onSelectFolder: (folderId: string) => void; onCreateFolder: () => void; onRemoveFromFolder: () => void }`
  - `showContextMenu(x: number, y: number, options: ContextMenuOptions): void`
  - `closeContextMenu(): void`
  - Rendered menu root has `id="twitch-folders-context-menu"` — used by `src/styles/sidebar.css` and by Task 9's tests.
  - Used by: Task 9 (`content/sync.ts`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/content/context-menu.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { closeContextMenu, showContextMenu } from '../../src/content/context-menu';
import type { Folder } from '../../src/storage/types';

const folders: Folder[] = [
  { id: 'f1', name: 'Speedrun', order: 0 },
  { id: 'f2', name: 'Musique', order: 1 },
];

describe('context-menu', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    closeContextMenu();
  });

  it('renders one item per folder plus "Nouveau dossier…"', () => {
    showContextMenu(10, 20, {
      folders,
      currentFolderId: null,
      onSelectFolder: vi.fn(),
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
    });

    const items = document.querySelectorAll('#twitch-folders-context-menu li');
    expect(items).toHaveLength(3);
    expect(items[items.length - 1].textContent).toBe('Nouveau dossier…');
  });

  it('shows "Retirer du dossier" only when a folder is currently assigned', () => {
    showContextMenu(0, 0, {
      folders,
      currentFolderId: 'f1',
      onSelectFolder: vi.fn(),
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
    });

    const items = document.querySelectorAll('#twitch-folders-context-menu li');
    expect(items[items.length - 1].textContent).toBe('Retirer du dossier');
  });

  it('calls onSelectFolder and closes the menu when a folder is clicked', () => {
    const onSelectFolder = vi.fn();
    showContextMenu(0, 0, {
      folders,
      currentFolderId: null,
      onSelectFolder,
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
    });

    const firstItem = document.querySelector('#twitch-folders-context-menu li') as HTMLElement;
    firstItem.click();

    expect(onSelectFolder).toHaveBeenCalledWith('f1');
    expect(document.getElementById('twitch-folders-context-menu')).toBeNull();
  });

  it('replaces an already-open menu instead of stacking two', () => {
    showContextMenu(0, 0, {
      folders,
      currentFolderId: null,
      onSelectFolder: vi.fn(),
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
    });
    showContextMenu(5, 5, {
      folders,
      currentFolderId: null,
      onSelectFolder: vi.fn(),
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
    });

    expect(document.querySelectorAll('#twitch-folders-context-menu')).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content/context-menu.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/context-menu'`.

- [ ] **Step 3: Write `src/content/context-menu.ts`**

```ts
import type { Folder } from '../storage/types';

export interface ContextMenuOptions {
  folders: Folder[];
  currentFolderId: string | null;
  onSelectFolder: (folderId: string) => void;
  onCreateFolder: () => void;
  onRemoveFromFolder: () => void;
}

const MENU_ID = 'twitch-folders-context-menu';

export function showContextMenu(x: number, y: number, options: ContextMenuOptions): void {
  closeContextMenu();

  const menu = document.createElement('div');
  menu.id = MENU_ID;
  menu.style.position = 'fixed';
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;

  const list = document.createElement('ul');
  menu.appendChild(list);

  for (const folder of options.folders) {
    const item = document.createElement('li');
    item.textContent = folder.id === options.currentFolderId ? `✓ ${folder.name}` : folder.name;
    item.addEventListener('click', () => {
      options.onSelectFolder(folder.id);
      closeContextMenu();
    });
    list.appendChild(item);
  }

  const createItem = document.createElement('li');
  createItem.textContent = 'Nouveau dossier…';
  createItem.addEventListener('click', () => {
    options.onCreateFolder();
    closeContextMenu();
  });
  list.appendChild(createItem);

  if (options.currentFolderId !== null) {
    const removeItem = document.createElement('li');
    removeItem.textContent = 'Retirer du dossier';
    removeItem.addEventListener('click', () => {
      options.onRemoveFromFolder();
      closeContextMenu();
    });
    list.appendChild(removeItem);
  }

  document.body.appendChild(menu);

  setTimeout(() => {
    document.addEventListener('click', closeContextMenu, { once: true });
  }, 0);
}

export function closeContextMenu(): void {
  document.getElementById(MENU_ID)?.remove();
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run tests/content/context-menu.test.ts`
Expected: PASS — 4 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/content/context-menu.ts tests/content/context-menu.test.ts
git commit -m "feat: add custom folder assignment context menu"
```

---

### Task 9: Content script orchestration and styles

**Files:**
- Create: `src/content/sync.ts`
- Create: `src/content/index.ts`
- Create: `src/styles/sidebar.css`
- Test: `tests/content/sync.test.ts`

**Interfaces:**
- Consumes: `getStorageData`, `assignChannel`, `addFolder` from `src/storage` (Task 2); `getCollapsedFolderIds`, `setFolderCollapsed` from `src/storage/ui-state` (Task 3); `groupChannels` from `src/content/grouping` (Task 4); `debounce` from `src/content/debounce` (Task 5); `scanSidebar`, `SELECTORS` from `src/content/sidebar-scanner` (Task 6); `renderGroups`, `createFoldersContainer`, `hideNativeList` from `src/content/sidebar-renderer` (Task 7); `showContextMenu` from `src/content/context-menu` (Task 8).
- Produces (from `src/content/sync.ts`): `syncSidebar(root: ParentNode): Promise<boolean>` (returns `false` and does nothing if the native sidebar isn't found), `bootstrap(): void`.
- `src/content/index.ts` is the MV3 content-script entry point (calls `bootstrap()` on load) — not unit tested, per Global Constraints.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/content/sync.test.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFolder, assignChannel, getStorageData } from '../../src/storage';
import * as contextMenu from '../../src/content/context-menu';
import { syncSidebar } from '../../src/content/sync';

const fixtureHtml = readFileSync(path.resolve(__dirname, '../fixtures/sidebar.html'), 'utf-8');

describe('syncSidebar', () => {
  beforeEach(() => {
    document.body.innerHTML = fixtureHtml;
  });

  it('returns false and does nothing when the sidebar is not found', async () => {
    document.body.innerHTML = '<div>nothing</div>';
    const result = await syncSidebar(document);
    expect(result).toBe(false);
  });

  it('hides the native list and renders grouped channels', async () => {
    const folder = await addFolder('Speedrun');
    await assignChannel('shroud', folder.id);

    const result = await syncSidebar(document);
    expect(result).toBe(true);

    const nativeList = document.querySelector(
      '[data-test-selector="followed-channels"]'
    ) as HTMLElement;
    expect(nativeList.style.display).toBe('none');

    const headers = document.querySelectorAll('.twitch-folders-group-header');
    expect(headers[0].textContent).toContain('Speedrun (1)');
  });

  it('opens the context menu with the folder list when a channel card is right-clicked', async () => {
    const showContextMenuSpy = vi.spyOn(contextMenu, 'showContextMenu');
    await addFolder('Speedrun');

    await syncSidebar(document);

    const card = document.querySelector('.twitch-folders-channel-card') as HTMLElement;
    card.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 42, clientY: 24 })
    );

    expect(showContextMenuSpy).toHaveBeenCalled();
    const [x, y, options] = showContextMenuSpy.mock.calls[0];
    expect(x).toBe(42);
    expect(y).toBe(24);
    expect(options.folders.map((f) => f.name)).toEqual(['Speedrun']);
  });

  it('assigns the channel to a folder when it is selected from the context menu', async () => {
    const showContextMenuSpy = vi.spyOn(contextMenu, 'showContextMenu');
    const folder = await addFolder('Speedrun');
    await syncSidebar(document);

    const card = document.querySelector('.twitch-folders-channel-card') as HTMLElement;
    card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    const options = showContextMenuSpy.mock.calls[0][2];
    const login = card.querySelector('a')!.getAttribute('href')!.slice(1);
    await options.onSelectFolder(folder.id);

    const data = await getStorageData();
    expect(data.assignments[login]).toBe(folder.id);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/content/sync.test.ts`
Expected: FAIL — `Cannot find module '../../src/content/sync'`.

- [ ] **Step 3: Write `src/content/sync.ts`**

```ts
import { assignChannel, addFolder, getStorageData } from '../storage';
import { getCollapsedFolderIds, setFolderCollapsed } from '../storage/ui-state';
import { groupChannels } from './grouping';
import { debounce } from './debounce';
import { scanSidebar, SELECTORS } from './sidebar-scanner';
import { createFoldersContainer, hideNativeList, renderGroups } from './sidebar-renderer';
import { showContextMenu } from './context-menu';
import type { ChannelInfo } from './types';

export async function syncSidebar(root: ParentNode): Promise<boolean> {
  const channels = scanSidebar(root);
  if (!channels) {
    console.warn('[Twitch Folders] Sidebar native introuvable, aucune modification appliquée.');
    return false;
  }

  const listEl = root.querySelector<HTMLElement>(SELECTORS.followedList);
  if (!listEl) return false;

  const [data, collapsedFolderIds] = await Promise.all([getStorageData(), getCollapsedFolderIds()]);
  const groups = groupChannels(channels, data.folders, data.assignments);

  hideNativeList(listEl);
  const container = createFoldersContainer();
  if (!container.isConnected) {
    listEl.insertAdjacentElement('afterend', container);
  }

  renderGroups(groups, container, {
    collapsedFolderIds,
    onToggleFolder: (folderId) => {
      void setFolderCollapsed(folderId, !collapsedFolderIds.has(folderId)).then(() =>
        syncSidebar(root)
      );
    },
    onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => {
      const currentFolderId = data.assignments[channel.login] ?? null;
      showContextMenu(event.clientX, event.clientY, {
        folders: data.folders,
        currentFolderId,
        onSelectFolder: (folderId) => {
          void assignChannel(channel.login, folderId).then(() => syncSidebar(root));
        },
        onRemoveFromFolder: () => {
          void assignChannel(channel.login, null).then(() => syncSidebar(root));
        },
        onCreateFolder: () => {
          const name = window.prompt('Nom du nouveau dossier ?');
          if (!name) return;
          void addFolder(name).then((folder) =>
            assignChannel(channel.login, folder.id).then(() => syncSidebar(root))
          );
        },
      });
    },
  });

  return true;
}

export function bootstrap(): void {
  const debouncedSync = debounce(() => void syncSidebar(document), 150);
  debouncedSync();

  const observer = new MutationObserver(() => debouncedSync());
  observer.observe(document.body, { childList: true, subtree: true });
}
```

- [ ] **Step 4: Write `src/content/index.ts`**

```ts
import { bootstrap } from './sync';

bootstrap();
```

- [ ] **Step 5: Write `src/styles/sidebar.css`**

```css
#twitch-folders-root {
  padding: 8px 0;
}

.twitch-folders-group-header {
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  padding: 6px 12px;
  cursor: pointer;
  color: inherit;
  font-weight: 600;
}

.twitch-folders-channel-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.twitch-folders-channel-card a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  text-decoration: none;
  color: inherit;
}

.twitch-folders-channel-card img {
  width: 24px;
  height: 24px;
  border-radius: 50%;
}

.twitch-folders-channel-game {
  opacity: 0.7;
  font-size: 0.85em;
}

#twitch-folders-context-menu {
  z-index: 9999;
  background: #18181b;
  color: #efeff1;
  border: 1px solid #464649;
  border-radius: 4px;
  min-width: 160px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

#twitch-folders-context-menu ul {
  list-style: none;
  margin: 0;
  padding: 4px 0;
}

#twitch-folders-context-menu li {
  padding: 6px 12px;
  cursor: pointer;
}

#twitch-folders-context-menu li:hover {
  background: #2f2f35;
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run tests/content/sync.test.ts`
Expected: PASS — 4 tests passed.

- [ ] **Step 7: Commit**

```bash
git add src/content/sync.ts src/content/index.ts src/styles/sidebar.css tests/content/sync.test.ts
git commit -m "feat: wire content script orchestration and sidebar styles"
```

---

### Task 10: Popup (folder management)

**Files:**
- Create: `src/popup/render.ts`
- Create: `src/popup/index.ts`
- Create: `src/popup/index.html`
- Create: `src/popup/popup.css`
- Test: `tests/popup/render.test.ts`

**Interfaces:**
- Consumes: `getStorageData`, `addFolder`, `renameFolder`, `deleteFolder` from `src/storage` (Task 2).
- Produces (from `src/popup/render.ts`): `render(): Promise<void>`, `setupAddFolderForm(): void`.
- `src/popup/index.ts` is the popup entry point (calls `setupAddFolderForm()` and `render()` on load) — not unit tested, per Global Constraints. It expects `index.html` to provide `#folder-list`, `#add-folder-form`, `#new-folder-name`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/popup/render.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFolder } from '../../src/storage';
import { render, setupAddFolderForm } from '../../src/popup/render';

describe('popup render', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <ul id="folder-list"></ul>
      <form id="add-folder-form">
        <input id="new-folder-name" type="text" />
        <button type="submit">Ajouter</button>
      </form>
    `;
  });

  it('renders one row per folder, ordered by folder.order', async () => {
    await addFolder('Musique');
    await addFolder('Speedrun');

    await render();

    const rows = document.querySelectorAll('#folder-list li input');
    expect(Array.from(rows).map((input) => (input as HTMLInputElement).value)).toEqual([
      'Musique',
      'Speedrun',
    ]);
  });

  it('adds a folder through the form and re-renders the list', async () => {
    setupAddFolderForm();
    const input = document.getElementById('new-folder-name') as HTMLInputElement;
    const form = document.getElementById('add-folder-form') as HTMLFormElement;

    input.value = 'Podcasts';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => {
      expect(document.querySelectorAll('#folder-list li')).toHaveLength(1);
    });
  });

  it('deletes a folder when its delete button is clicked', async () => {
    await addFolder('Speedrun');
    await render();

    const deleteButton = document.querySelector('#folder-list li button') as HTMLElement;
    deleteButton.click();

    await vi.waitFor(() => {
      expect(document.querySelectorAll('#folder-list li')).toHaveLength(0);
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/popup/render.test.ts`
Expected: FAIL — `Cannot find module '../../src/popup/render'`.

- [ ] **Step 3: Write `src/popup/render.ts`**

```ts
import { addFolder, deleteFolder, getStorageData, renameFolder } from '../storage';
import type { Folder } from '../storage/types';

export async function render(): Promise<void> {
  const list = document.getElementById('folder-list');
  if (!list) return;
  const { folders } = await getStorageData();
  list.replaceChildren();
  for (const folder of [...folders].sort((a, b) => a.order - b.order)) {
    list.appendChild(renderFolderRow(folder));
  }
}

function renderFolderRow(folder: Folder): HTMLElement {
  const row = document.createElement('li');

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.value = folder.name;
  nameInput.addEventListener('change', async () => {
    await renameFolder(folder.id, nameInput.value);
    await render();
  });
  row.appendChild(nameInput);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.textContent = 'Supprimer';
  deleteButton.addEventListener('click', async () => {
    await deleteFolder(folder.id);
    await render();
  });
  row.appendChild(deleteButton);

  return row;
}

export function setupAddFolderForm(): void {
  const form = document.getElementById('add-folder-form');
  const input = document.getElementById('new-folder-name') as HTMLInputElement | null;
  if (!form || !input) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    await addFolder(name);
    input.value = '';
    await render();
  });
}
```

- [ ] **Step 4: Write `src/popup/index.ts`**

```ts
import { render, setupAddFolderForm } from './render';

setupAddFolderForm();
void render();
```

- [ ] **Step 5: Write `src/popup/index.html`**

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>Twitch Folders</title>
    <link rel="stylesheet" href="./popup.css" />
  </head>
  <body>
    <h1>Dossiers</h1>
    <ul id="folder-list"></ul>
    <form id="add-folder-form">
      <input id="new-folder-name" type="text" placeholder="Nouveau dossier" />
      <button type="submit">Ajouter</button>
    </form>
    <script type="module" src="./index.ts"></script>
  </body>
</html>
```

- [ ] **Step 6: Write `src/popup/popup.css`**

```css
body {
  font-family: system-ui, sans-serif;
  min-width: 240px;
  padding: 12px;
  background: #18181b;
  color: #efeff1;
}

h1 {
  font-size: 14px;
  margin: 0 0 8px;
}

#folder-list {
  list-style: none;
  margin: 0 0 12px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

#folder-list li {
  display: flex;
  gap: 6px;
}

#add-folder-form {
  display: flex;
  gap: 6px;
}
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `npx vitest run tests/popup/render.test.ts`
Expected: PASS — 3 tests passed.

- [ ] **Step 8: Commit**

```bash
git add src/popup
git commit -m "feat: add popup for folder management"
```

---

### Task 11: Build verification and manual QA against live Twitch

**Files:**
- Modify (if needed): `src/content/sidebar-scanner.ts:SELECTORS`

**Interfaces:**
- Consumes: the full extension built by Tasks 1–10.
- Produces: a working `dist/` build loadable as an unpacked Chrome extension, and (if selectors needed adjustment) an updated `SELECTORS` map.

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: PASS — all test files across `tests/storage`, `tests/content`, `tests/popup`, `tests/setup` pass.

- [ ] **Step 2: Build the extension**

Run: `npm run build`
Expected: completes without errors; a `dist/` directory is created containing `manifest.json` and the compiled content script, popup, and assets.

- [ ] **Step 3: Load the unpacked extension in Chrome**

1. Open `chrome://extensions`.
2. Enable "Developer mode" (top-right toggle).
3. Click "Load unpacked" and select the `dist/` directory.
4. Confirm the extension loads without errors on the extensions page.

- [ ] **Step 4: Manually verify against twitch.tv**

1. Navigate to `https://www.twitch.tv/` while logged in with followed channels.
2. Open DevTools console: confirm no errors from the extension. If you see `[Twitch Folders] Sidebar native introuvable`, the selectors in `src/content/sidebar-scanner.ts` (`SELECTORS`) need updating to match the current Twitch DOM — inspect the sidebar elements and adjust the `data-a-target`/`data-test-selector` values accordingly, then re-run Step 1 and Step 2.
3. Confirm the sidebar now shows a "Sans dossier" group containing your followed channels, with live channels listed first.
4. Right-click a channel card, create a new folder from the menu, and confirm the channel moves into that folder and the header's live count updates.
5. Right-click the same channel again and choose "Retirer du dossier"; confirm it returns to "Sans dossier".
6. Click a folder header and confirm it collapses/expands, and that the collapsed state survives a page reload (backed by `chrome.storage.local`).
7. Open the extension popup, rename and delete a folder, then reload the Twitch tab and confirm the sidebar reflects the change.

- [ ] **Step 5: Commit any selector fixes**

If Step 4 required changes to `SELECTORS`:

```bash
git add src/content/sidebar-scanner.ts
git commit -m "fix: adjust sidebar selectors to match live Twitch DOM"
```

If no changes were needed, no commit is required for this task.
