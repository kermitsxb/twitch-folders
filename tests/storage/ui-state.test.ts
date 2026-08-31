import { describe, expect, it } from 'vitest';
import {
  getCollapsedFolderIds,
  getFoldersEnabled,
  getLanguage,
  getSortOrder,
  setFolderCollapsed,
  setFoldersEnabled,
  setLanguage,
  setSortOrder,
} from '../../src/storage/ui-state';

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

  it('is enabled by default', async () => {
    expect(await getFoldersEnabled()).toBe(true);
  });

  it('persists disabling the folders layout', async () => {
    await setFoldersEnabled(false);
    expect(await getFoldersEnabled()).toBe(false);
  });

  it('persists re-enabling the folders layout', async () => {
    await setFoldersEnabled(false);
    await setFoldersEnabled(true);
    expect(await getFoldersEnabled()).toBe(true);
  });

  it('defaults to sorting by viewers', async () => {
    expect(await getSortOrder()).toBe('viewers');
  });

  it('persists switching the sort order to name', async () => {
    await setSortOrder('name');
    expect(await getSortOrder()).toBe('name');
  });

  it('persists switching the sort order back to viewers', async () => {
    await setSortOrder('name');
    await setSortOrder('viewers');
    expect(await getSortOrder()).toBe('viewers');
  });

  it('defaults to French', async () => {
    expect(await getLanguage()).toBe('fr');
  });

  it('persists switching the language', async () => {
    await setLanguage('de');
    expect(await getLanguage()).toBe('de');
  });
});
