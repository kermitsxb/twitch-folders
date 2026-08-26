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
