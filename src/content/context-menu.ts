import { t } from '../i18n';
import type { Folder, Language } from '../storage/types';

export interface ContextMenuOptions {
  folders: Folder[];
  currentFolderId: string | null;
  onSelectFolder: (folderId: string) => void;
  onCreateFolder: () => void;
  onRemoveFromFolder: () => void;
  language?: Language;
}

const MENU_ID = 'twitch-folders-context-menu';

export function showContextMenu(x: number, y: number, options: ContextMenuOptions): void {
  closeContextMenu();
  const language = options.language ?? 'fr';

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
  createItem.textContent = t('newFolderMenuItem', language);
  createItem.addEventListener('click', () => {
    options.onCreateFolder();
    closeContextMenu();
  });
  list.appendChild(createItem);

  if (options.currentFolderId !== null) {
    const removeItem = document.createElement('li');
    removeItem.textContent = t('removeFromFolder', language);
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
