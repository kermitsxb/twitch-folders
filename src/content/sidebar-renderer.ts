import { t } from '../i18n';
import type { Language, SortOrder } from '../storage/types';
import type { ChannelInfo, FolderGroup } from './types';

export const ROOT_CONTAINER_ID = 'twitch-folders-root';

export interface RenderContext {
  collapsedFolderIds: Set<string>;
  onToggleFolder: (folderId: string) => void;
  onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => void;
  language?: Language;
}

export function createFoldersContainer(): HTMLElement {
  let container = document.getElementById(ROOT_CONTAINER_ID);
  if (!container) {
    container = document.createElement('div');
    container.id = ROOT_CONTAINER_ID;
  }
  return container;
}

export function hideNativeList(nativeListEl: HTMLElement): void {
  nativeListEl.style.display = 'none';
}

export function showNativeList(nativeListEl: HTMLElement): void {
  nativeListEl.style.display = '';
}

const TOGGLE_BAR_ID = 'twitch-folders-toggle-bar';
const SORT_SELECT_ID = 'twitch-folders-sort-select';

export function renderToggleBar(
  container: HTMLElement,
  enabled: boolean,
  onToggleEnabled: () => void,
  sortOrder?: SortOrder,
  onSortOrderChange?: (order: SortOrder) => void,
  language: Language = 'fr'
): void {
  let bar = document.getElementById(TOGGLE_BAR_ID);
  if (!bar) {
    bar = document.createElement('div');
    bar.id = TOGGLE_BAR_ID;
    const button = document.createElement('button');
    button.type = 'button';
    bar.appendChild(button);
  }

  const button = bar.querySelector('button') as HTMLButtonElement;
  // Always reassign via the single-slot `onclick` property (never
  // addEventListener) so a reused bar never accumulates stale listeners
  // closing over an earlier sync's callback.
  button.onclick = onToggleEnabled;
  button.textContent = enabled
    ? t('showNativeList', language)
    : t('showFolders', language);

  let select = bar.querySelector<HTMLSelectElement>(`#${SORT_SELECT_ID}`);
  if (enabled && onSortOrderChange) {
    if (!select) {
      select = document.createElement('select');
      select.id = SORT_SELECT_ID;
      const viewersOption = document.createElement('option');
      viewersOption.value = 'viewers';
      const nameOption = document.createElement('option');
      nameOption.value = 'name';
      select.append(viewersOption, nameOption);
      bar.appendChild(select);
    }
    const sortSelect = select;
    sortSelect.options[0].textContent = t('sortByViewers', language);
    sortSelect.options[1].textContent = t('sortByName', language);
    sortSelect.value = sortOrder ?? 'viewers';
    sortSelect.onchange = () => onSortOrderChange(sortSelect.value as SortOrder);
  } else if (select) {
    select.remove();
  }

  if (container.firstElementChild !== bar) {
    container.prepend(bar);
  }
}

export function renderGroups(groups: FolderGroup[], container: HTMLElement, ctx: RenderContext): void {
  container.replaceChildren();
  const language = ctx.language ?? 'fr';

  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'twitch-folders-group';

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'twitch-folders-group-header';
    const label = group.folder ? group.folder.name : t('noFolder', language);
    const folderId = group.folder ? group.folder.id : '__unassigned__';
    const collapsed = ctx.collapsedFolderIds.has(folderId);
    header.textContent = `${collapsed ? '▶' : '▼'} ${label} (${group.liveCount})`;
    header.addEventListener('click', () => ctx.onToggleFolder(folderId));
    section.appendChild(header);

    if (!collapsed) {
      const list = document.createElement('ul');
      list.className = 'twitch-folders-channel-list';
      for (const channel of group.channels) {
        list.appendChild(renderChannelCard(channel, ctx, language));
      }
      section.appendChild(list);
    }

    container.appendChild(section);
  }
}

function renderChannelCard(
  channel: ChannelInfo,
  ctx: RenderContext,
  language: Language
): HTMLElement {
  const item = document.createElement('li');
  item.className = channel.isLive
    ? 'twitch-folders-channel-card'
    : 'twitch-folders-channel-card twitch-folders-channel-card--offline';

  const link = document.createElement('a');
  link.href = channel.href;
  link.title = channel.game
    ? `${channel.displayName} — ${channel.game}`
    : channel.displayName;

  const avatar = document.createElement('img');
  avatar.src = channel.avatarUrl;
  avatar.alt = channel.displayName;
  link.appendChild(avatar);

  const info = document.createElement('span');
  info.className = 'twitch-folders-channel-info';
  link.appendChild(info);

  const name = document.createElement('span');
  name.className = 'twitch-folders-channel-name';
  name.textContent = channel.displayName;
  info.appendChild(name);

  if (channel.game) {
    const game = document.createElement('span');
    game.className = 'twitch-folders-channel-game';
    game.textContent = channel.game;
    info.appendChild(game);
  }

  if (channel.isLive) {
    const live = document.createElement('span');
    live.className = 'twitch-folders-channel-live';
    const dot = document.createElement('span');
    dot.className = 'twitch-folders-channel-live-dot';
    live.appendChild(dot);
    if (channel.viewers !== undefined) {
      live.appendChild(document.createTextNode(formatViewerCount(channel.viewers)));
    }
    link.appendChild(live);
  } else {
    // Matches Twitch's own wording for an offline followed channel's
    // side-nav-card__live-status element.
    const offlineLabel = document.createElement('span');
    offlineLabel.className = 'twitch-folders-channel-offline-label';
    offlineLabel.textContent = t('offline', language);
    link.appendChild(offlineLabel);
  }

  item.appendChild(link);
  item.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    ctx.onChannelContextMenu(channel, event);
  });

  return item;
}

export type ShowMoreMode = 'more' | 'less' | null;

const SHOW_MORE_ID = 'twitch-folders-show-more';

export function renderShowMoreControl(
  container: HTMLElement,
  mode: ShowMoreMode,
  onClick: () => void,
  language: Language = 'fr'
): void {
  const existing = document.getElementById(SHOW_MORE_ID);
  if (mode === null) {
    existing?.remove();
    return;
  }

  let button = existing as HTMLButtonElement | null;
  if (!button) {
    button = document.createElement('button');
    button.id = SHOW_MORE_ID;
    button.type = 'button';
  }
  button.textContent = mode === 'more' ? t('showMore', language) : t('showLess', language);
  // Single-slot onclick (never addEventListener) so a reused button never
  // accumulates stale listeners closing over an earlier sync's callback.
  button.onclick = onClick;

  if (button.parentElement !== container) {
    container.appendChild(button);
  }
}

export function formatViewerCount(viewers: number): string {
  if (viewers < 1000) return String(viewers);
  const thousands = viewers / 1000;
  const rounded = Math.round(thousands * 10) / 10;
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}k`;
}
