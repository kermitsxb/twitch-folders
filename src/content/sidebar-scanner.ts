import type { ChannelInfo } from './types';

export const SELECTORS = {
  followedList: '[data-test-selector="followed-channels"]',
  channelItem: '[data-test-selector="followed-channel"]',
  channelLink: 'a[data-a-target="side-nav-card-link"]',
  avatar: 'img',
  displayName: '[data-a-target="side-nav-title"]',
  game: '[data-a-target="side-nav-game-title"]',
  viewerCount: '[data-a-target="side-nav-viewer-count"]',
} as const;

export function scanSidebar(root: ParentNode): ChannelInfo[] | null {
  const listEl = root.querySelector(SELECTORS.followedList);
  if (!listEl) return null;

  const items = Array.from(listEl.querySelectorAll(SELECTORS.channelItem));
  if (items.length === 0) return null;

  const channels: ChannelInfo[] = [];
  for (const item of items) {
    const link = item.querySelector<HTMLAnchorElement>(SELECTORS.channelLink);
    const nameEl = item.querySelector(SELECTORS.displayName);
    if (!link || !nameEl) continue;

    const href = link.getAttribute('href') ?? '';
    const login = href.replace(/^\//, '').trim();
    if (!login) continue;

    const avatarEl = item.querySelector<HTMLImageElement>(SELECTORS.avatar);
    const gameEl = item.querySelector(SELECTORS.game);
    const viewerEl = item.querySelector(SELECTORS.viewerCount);

    channels.push({
      login,
      displayName: nameEl.textContent?.trim() ?? login,
      avatarUrl: avatarEl?.getAttribute('src') ?? '',
      isLive: viewerEl !== null,
      game: gameEl?.textContent?.trim() || undefined,
      viewers: viewerEl ? parseViewerCount(viewerEl.textContent ?? '') : undefined,
      href,
    });
  }

  return channels;
}

function parseViewerCount(text: string): number | undefined {
  const cleaned = text.trim().toUpperCase().replace(',', '.');
  const match = cleaned.match(/^([\d.]+)(K)?$/);
  if (!match) return undefined;
  const value = parseFloat(match[1]);
  return match[2] === 'K' ? Math.round(value * 1000) : Math.round(value);
}
