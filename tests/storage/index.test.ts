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
