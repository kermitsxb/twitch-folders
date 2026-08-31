import type { Folder, SortOrder } from '../storage/types';
import type { ChannelInfo, FolderGroup } from './types';

export function groupChannels(
  channels: ChannelInfo[],
  folders: Folder[],
  assignments: Record<string, string>,
  sortOrder: SortOrder = 'viewers'
): FolderGroup[] {
  const sortedFolders = [...folders].sort((a, b) => a.order - b.order);
  const byFolderId = new Map<string, ChannelInfo[]>();
  const unassigned: ChannelInfo[] = [];

  for (const channel of channels) {
    const folderId = assignments[channel.login];
    const folderExists = folderId && sortedFolders.some((f) => f.id === folderId);
    if (folderExists) {
      const list = byFolderId.get(folderId) ?? [];
      list.push(channel);
      byFolderId.set(folderId, list);
    } else {
      unassigned.push(channel);
    }
  }

  const groups: FolderGroup[] = sortedFolders.map((folder) => {
    const list = sortChannels(byFolderId.get(folder.id) ?? [], sortOrder);
    return { folder, channels: list, liveCount: list.filter((c) => c.isLive).length };
  });

  const sortedUnassigned = sortChannels(unassigned, sortOrder);
  groups.push({
    folder: null,
    channels: sortedUnassigned,
    liveCount: sortedUnassigned.filter((c) => c.isLive).length,
  });

  return groups;
}

function sortChannels(channels: ChannelInfo[], sortOrder: SortOrder): ChannelInfo[] {
  return [...channels].sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    if (sortOrder === 'viewers') {
      const diff = (b.viewers ?? 0) - (a.viewers ?? 0);
      if (diff !== 0) return diff;
    }
    return a.displayName.localeCompare(b.displayName);
  });
}
