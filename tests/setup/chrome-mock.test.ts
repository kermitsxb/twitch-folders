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
