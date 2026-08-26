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
