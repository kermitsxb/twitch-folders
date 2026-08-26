import type { Folder } from '../storage/types';

export interface ChannelInfo {
  login: string;
  displayName: string;
  avatarUrl: string;
  isLive: boolean;
  game?: string;
  viewers?: number;
  href: string;
}

export interface FolderGroup {
  folder: Folder | null;
  channels: ChannelInfo[];
  liveCount: number;
}
