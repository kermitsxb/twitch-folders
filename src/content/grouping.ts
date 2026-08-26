import type { Folder } from '../storage/types';
import type { ChannelInfo, FolderGroup } from './types';

export function groupChannels(
  channels: ChannelInfo[],
  folders: Folder[],
  assignments: Record<string, string>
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
    const list = sortChannels(byFolderId.get(folder.id) ?? []);
    return { folder, channels: list, liveCount: list.filter((c) => c.isLive).length };
  });

  const sortedUnassigned = sortChannels(unassigned);
  groups.push({
    folder: null,
    channels: sortedUnassigned,
    liveCount: sortedUnassigned.filter((c) => c.isLive).length,
  });

  return groups;
}

function sortChannels(channels: ChannelInfo[]): ChannelInfo[] {
  return [...channels].sort((a, b) => {
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });
}
