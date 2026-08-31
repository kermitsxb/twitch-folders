import type { ChannelInfo } from './types';

export const SELECTORS = {
  channelItem: 'a[data-test-selector="followed-channel"]',
  followedSection: '.side-nav-section',
  displayName: '[data-a-target="side-nav-title"]',
  game: '.side-nav-card__metadata p',
  viewerCount: '[data-a-target="side-nav-live-status"] [aria-hidden="true"]',
  avatar: 'img',
  itemsWrapper: '.tw-transition-group',
  showMoreButton: '[data-test-selector="ShowMore"]',
  showLessButton: '[data-test-selector="ShowLess"]',
  showMoreWrapper: '.side-nav-show-more-toggle__button',
} as const;

export function scanSidebar(root: ParentNode): ChannelInfo[] | null {
  const container = findFollowedSectionContainer(root);
  if (!container) return null;

  const items = Array.from(
    container.querySelectorAll<HTMLAnchorElement>(SELECTORS.channelItem)
  );
  if (items.length === 0) return null;

  const channels: ChannelInfo[] = [];
  for (const item of items) {
    const nameEl = item.querySelector(SELECTORS.displayName);
    if (!nameEl) continue;

    const href = item.getAttribute('href') ?? '';
    const login = href.replace(/^\//, '').trim();
    if (!login) continue;

    const avatarEl = item.querySelector<HTMLImageElement>(SELECTORS.avatar);
    const gameEl = item.querySelector(SELECTORS.game);
    const viewerEl = item.querySelector(SELECTORS.viewerCount);

    channels.push({
      login,
      displayName: nameEl.textContent?.trim() ?? login,
      avatarUrl: avatarEl?.getAttribute('src') ?? '',
      // Offline followed channels DO carry a [data-a-target="side-nav-live-status"]
      // element too — it just contains a plain "Déconnecté(e)" text instead of the
      // live indicator dot + viewer count. So liveness must be derived from the
      // viewer-count element specifically, not merely the wrapper's presence.
      isLive: viewerEl !== null,
      game: gameEl?.textContent?.trim() || undefined,
      viewers: viewerEl ? parseViewerCount(viewerEl.textContent ?? '') : undefined,
      href,
    });
  }

  return channels;
}

export function findFollowedSectionContainer(root: ParentNode): HTMLElement | null {
  const firstItem = root.querySelector(SELECTORS.channelItem);
  if (!firstItem) return null;
  return firstItem.closest<HTMLElement>(SELECTORS.followedSection);
}

export function findSideNavRoot(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>('nav#side-nav');
}

export function findItemsWrapper(root: ParentNode): HTMLElement | null {
  const firstItem = root.querySelector(SELECTORS.channelItem);
  if (!firstItem) return null;
  return firstItem.closest<HTMLElement>(SELECTORS.itemsWrapper);
}

export function findShowMoreWrapper(root: ParentNode): HTMLElement | null {
  const container = findFollowedSectionContainer(root);
  if (!container) return null;
  return container.querySelector<HTMLElement>(SELECTORS.showMoreWrapper);
}

export function findShowMoreButton(root: ParentNode): HTMLElement | null {
  return findShowMoreWrapper(root)?.querySelector<HTMLElement>(SELECTORS.showMoreButton) ?? null;
}

export function findShowLessButton(root: ParentNode): HTMLElement | null {
  return findShowMoreWrapper(root)?.querySelector<HTMLElement>(SELECTORS.showLessButton) ?? null;
}

function parseViewerCount(text: string): number | undefined {
  const cleaned = text
    .replace(new RegExp(`[${String.fromCharCode(160)}${String.fromCharCode(8239)}]`, 'g'), ' ')
    .trim()
    .toLowerCase();
  const match = cleaned.match(/^([\d.,]+)\s*(k|m)?$/);
  if (!match) return undefined;
  const numeric = parseFloat(match[1].replace(',', '.'));
  if (Number.isNaN(numeric)) return undefined;
  if (match[2] === 'k') return Math.round(numeric * 1000);
  if (match[2] === 'm') return Math.round(numeric * 1_000_000);
  return Math.round(numeric);
}
