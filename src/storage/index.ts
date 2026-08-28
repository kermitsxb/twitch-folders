import type { Folder, StorageData } from './types';

export * from './types';

export async function getStorageData(): Promise<StorageData> {
  const result = await chrome.storage.sync.get(['folders', 'assignments']);
  return {
    folders: (result.folders as Folder[] | undefined) ?? [],
    assignments: (result.assignments as Record<string, string> | undefined) ?? {},
  };
}

export async function saveFolders(folders: Folder[]): Promise<void> {
  await chrome.storage.sync.set({ folders });
}

export async function saveAssignments(assignments: Record<string, string>): Promise<void> {
  await chrome.storage.sync.set({ assignments });
}

export function createFolderId(): string {
  return `f_${crypto.randomUUID()}`;
}

export async function addFolder(name: string): Promise<Folder> {
  const data = await getStorageData();
  const order =
    data.folders.length === 0 ? 0 : Math.max(...data.folders.map((f) => f.order)) + 1;
  const folder: Folder = { id: createFolderId(), name, order };
  data.folders.push(folder);
  await saveFolders(data.folders);
  return folder;
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const data = await getStorageData();
  const folder = data.folders.find((f) => f.id === id);
  if (!folder) return;
  folder.name = name;
  await saveFolders(data.folders);
}

export async function deleteFolder(id: string): Promise<void> {
  const data = await getStorageData();
  data.folders = data.folders.filter((f) => f.id !== id);
  for (const login of Object.keys(data.assignments)) {
    if (data.assignments[login] === id) delete data.assignments[login];
  }
  await Promise.all([saveFolders(data.folders), saveAssignments(data.assignments)]);
}

export async function assignChannel(channelLogin: string, folderId: string | null): Promise<void> {
  const data = await getStorageData();
  if (folderId === null) {
    delete data.assignments[channelLogin];
  } else {
    data.assignments[channelLogin] = folderId;
  }
  await saveAssignments(data.assignments);
}
