const COLLAPSED_KEY = 'collapsedFolderIds';

export async function getCollapsedFolderIds(): Promise<Set<string>> {
  const result = await chrome.storage.local.get(COLLAPSED_KEY);
  const ids = (result[COLLAPSED_KEY] as string[] | undefined) ?? [];
  return new Set(ids);
}

export async function setFolderCollapsed(folderId: string, collapsed: boolean): Promise<void> {
  const current = await getCollapsedFolderIds();
  if (collapsed) current.add(folderId);
  else current.delete(folderId);
  await chrome.storage.local.set({ [COLLAPSED_KEY]: Array.from(current) });
}

const ENABLED_KEY = 'foldersEnabled';

export async function getFoldersEnabled(): Promise<boolean> {
  const result = await chrome.storage.local.get(ENABLED_KEY);
  const enabled = result[ENABLED_KEY] as boolean | undefined;
  return enabled ?? true;
}

export async function setFoldersEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [ENABLED_KEY]: enabled });
}
