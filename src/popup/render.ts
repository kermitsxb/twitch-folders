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
  nameInput.addEventListener('change', () => {
    void renameFolder(folder.id, nameInput.value)
      .then(() => render())
      .catch((error) => console.error('[Twitch Folders] Échec du renommage du dossier', error));
  });
  row.appendChild(nameInput);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.textContent = 'Supprimer';
  deleteButton.addEventListener('click', () => {
    void deleteFolder(folder.id)
      .then(() => render())
      .catch((error) => console.error('[Twitch Folders] Échec de la suppression du dossier', error));
  });
  row.appendChild(deleteButton);

  return row;
}

export function setupAddFolderForm(): void {
  const form = document.getElementById('add-folder-form');
  const input = document.getElementById('new-folder-name') as HTMLInputElement | null;
  if (!form || !input) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    void addFolder(name)
      .then(() => {
        input.value = '';
        return render();
      })
      .catch((error) => console.error('[Twitch Folders] Échec de la création du dossier', error));
  });
}
