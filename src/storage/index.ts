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
