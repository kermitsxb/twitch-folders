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

  it('translates its items per the given language', () => {
    showContextMenu(0, 0, {
      folders,
      currentFolderId: 'f1',
      onSelectFolder: vi.fn(),
      onCreateFolder: vi.fn(),
      onRemoveFromFolder: vi.fn(),
      language: 'en',
    });

    const items = document.querySelectorAll('#twitch-folders-context-menu li');
    expect(items[items.length - 2].textContent).toBe('New folder…');
    expect(items[items.length - 1].textContent).toBe('Remove from folder');
  });
});
