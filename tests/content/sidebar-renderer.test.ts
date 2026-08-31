import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createFoldersContainer,
  formatViewerCount,
  hideNativeList,
  renderGroups,
  renderShowMoreControl,
  renderToggleBar,
  showNativeList,
} from '../../src/content/sidebar-renderer';
import type { ChannelInfo, FolderGroup } from '../../src/content/types';

function channel(overrides: Partial<ChannelInfo>): ChannelInfo {
  return {
    login: 'login',
    displayName: 'Login',
    avatarUrl: '',
    isLive: false,
    href: '/login',
    ...overrides,
  };
}

describe('sidebar-renderer', () => {
  let container: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('hides the native list element', () => {
    const nativeList = document.createElement('div');
    hideNativeList(nativeList);
    expect(nativeList.style.display).toBe('none');
  });

  it('shows a previously hidden native list element', () => {
    const nativeList = document.createElement('div');
    hideNativeList(nativeList);
    showNativeList(nativeList);
    expect(nativeList.style.display).toBe('');
  });

  it('creates a container with a stable id, reusing an existing one if present', () => {
    const first = createFoldersContainer();
    document.body.appendChild(first);
    const second = createFoldersContainer();
    expect(second).toBe(first);
  });

  it('renders one section per group with header text including name and live count', () => {
    const groups: FolderGroup[] = [
      {
        folder: { id: 'f1', name: 'Speedrun', order: 0 },
        channels: [channel({ login: 'a', isLive: true })],
        liveCount: 1,
      },
      { folder: null, channels: [], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const headers = container.querySelectorAll('.twitch-folders-group-header');
    expect(headers).toHaveLength(2);
    expect(headers[0].textContent).toContain('Speedrun (1)');
    expect(headers[1].textContent).toContain('Sans dossier (0)');
    expect(container.querySelectorAll('.twitch-folders-channel-card')).toHaveLength(1);
  });

  it('hides the channel list for a collapsed folder', () => {
    const groups: FolderGroup[] = [
      {
        folder: { id: 'f1', name: 'Speedrun', order: 0 },
        channels: [channel({ login: 'a' })],
        liveCount: 0,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(['f1']),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    expect(container.querySelectorAll('.twitch-folders-channel-card')).toHaveLength(0);
  });

  it('calls onToggleFolder with the folder id when the header is clicked', () => {
    const onToggleFolder = vi.fn();
    const groups: FolderGroup[] = [
      { folder: { id: 'f1', name: 'Speedrun', order: 0 }, channels: [], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder,
      onChannelContextMenu: vi.fn(),
    });

    (container.querySelector('.twitch-folders-group-header') as HTMLElement).click();
    expect(onToggleFolder).toHaveBeenCalledWith('f1');
  });

  it('calls onChannelContextMenu and prevents the native menu on right-click', () => {
    const onChannelContextMenu = vi.fn();
    const testChannel = channel({ login: 'a' });
    const groups: FolderGroup[] = [{ folder: null, channels: [testChannel], liveCount: 0 }];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu,
    });

    const card = container.querySelector('.twitch-folders-channel-card') as HTMLElement;
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    card.dispatchEvent(event);

    expect(onChannelContextMenu).toHaveBeenCalledWith(testChannel, event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('shows a live badge with the viewer count for a live channel', () => {
    const groups: FolderGroup[] = [
      {
        folder: null,
        channels: [channel({ login: 'a', isLive: true, viewers: 219 })],
        liveCount: 1,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const badge = container.querySelector('.twitch-folders-channel-live');
    expect(badge).not.toBeNull();
    expect(badge?.textContent).toContain('219');
  });

  it('does not show a live badge for an offline channel', () => {
    const groups: FolderGroup[] = [
      { folder: null, channels: [channel({ login: 'a', isLive: false })], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    expect(container.querySelector('.twitch-folders-channel-live')).toBeNull();
  });

  it('sets a hover tooltip with the channel name and game', () => {
    const groups: FolderGroup[] = [
      {
        folder: null,
        channels: [channel({ login: 'a', displayName: 'A', game: 'Just Chatting' })],
        liveCount: 0,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const link = container.querySelector('.twitch-folders-channel-card a') as HTMLElement;
    expect(link.title).toBe('A — Just Chatting');
  });

  it('sets a hover tooltip with just the channel name when there is no game', () => {
    const groups: FolderGroup[] = [
      {
        folder: null,
        channels: [channel({ login: 'a', displayName: 'A', game: undefined })],
        liveCount: 0,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const link = container.querySelector('.twitch-folders-channel-card a') as HTMLElement;
    expect(link.title).toBe('A');
  });

  it('shows a "Déconnecté(e)" label for an offline channel, matching Twitch\'s own wording', () => {
    const groups: FolderGroup[] = [
      { folder: null, channels: [channel({ login: 'a', isLive: false })], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const label = container.querySelector('.twitch-folders-channel-offline-label');
    expect(label).not.toBeNull();
    expect(label?.textContent).toBe('Déconnecté(e)');
  });

  it('translates the "Sans dossier" label and offline label per the given language', () => {
    const groups: FolderGroup[] = [
      { folder: null, channels: [channel({ login: 'a', isLive: false })], liveCount: 0 },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
      language: 'en',
    });

    const header = container.querySelector('.twitch-folders-group-header') as HTMLElement;
    expect(header.textContent).toContain('No folder');
    const label = container.querySelector('.twitch-folders-channel-offline-label');
    expect(label?.textContent).toBe('Offline');
  });

  it('marks an offline channel card with a modifier class, and a live one without it', () => {
    const groups: FolderGroup[] = [
      {
        folder: null,
        channels: [
          channel({ login: 'live', isLive: true }),
          channel({ login: 'offline', isLive: false }),
        ],
        liveCount: 1,
      },
    ];

    renderGroups(groups, container, {
      collapsedFolderIds: new Set(),
      onToggleFolder: vi.fn(),
      onChannelContextMenu: vi.fn(),
    });

    const cards = container.querySelectorAll('.twitch-folders-channel-card');
    expect(cards[0].classList.contains('twitch-folders-channel-card--offline')).toBe(false);
    expect(cards[1].classList.contains('twitch-folders-channel-card--offline')).toBe(true);
  });
});

describe('renderToggleBar', () => {
  let container: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('inserts a toggle bar as the first child of the container', () => {
    const other = document.createElement('div');
    container.appendChild(other);

    renderToggleBar(container, true, vi.fn());

    expect(container.firstElementChild?.id).toBe('twitch-folders-toggle-bar');
    expect(container.children[1]).toBe(other);
  });

  it('labels the button to switch to the native list when enabled', () => {
    renderToggleBar(container, true, vi.fn());
    const button = container.querySelector('#twitch-folders-toggle-bar button') as HTMLElement;
    expect(button.textContent).toContain('liste native');
  });

  it('labels the button to switch to folders when disabled', () => {
    renderToggleBar(container, false, vi.fn());
    const button = container.querySelector('#twitch-folders-toggle-bar button') as HTMLElement;
    expect(button.textContent).toContain('dossiers');
  });

  it('calls onToggleEnabled when the button is clicked', () => {
    const onToggleEnabled = vi.fn();
    renderToggleBar(container, true, onToggleEnabled);

    (container.querySelector('#twitch-folders-toggle-bar button') as HTMLElement).click();

    expect(onToggleEnabled).toHaveBeenCalled();
  });

  it('reuses the existing bar instead of duplicating it when called again', () => {
    const firstCallback = vi.fn();
    const secondCallback = vi.fn();
    renderToggleBar(container, true, firstCallback);
    renderToggleBar(container, false, secondCallback);

    expect(container.querySelectorAll('#twitch-folders-toggle-bar')).toHaveLength(1);
    const button = container.querySelector('#twitch-folders-toggle-bar button') as HTMLElement;
    expect(button.textContent).toContain('dossiers');

    button.click();
    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).toHaveBeenCalledTimes(1);
  });

  it('shows a sort selector reflecting the current sort order when enabled', () => {
    renderToggleBar(container, true, vi.fn(), 'name', vi.fn());

    const select = container.querySelector(
      '#twitch-folders-sort-select'
    ) as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.value).toBe('name');
  });

  it('hides the sort selector when disabled', () => {
    renderToggleBar(container, false, vi.fn(), 'viewers', vi.fn());

    expect(container.querySelector('#twitch-folders-sort-select')).toBeNull();
  });

  it('calls onSortOrderChange with the selected value when changed', () => {
    const onSortOrderChange = vi.fn();
    renderToggleBar(container, true, vi.fn(), 'viewers', onSortOrderChange);

    const select = container.querySelector(
      '#twitch-folders-sort-select'
    ) as HTMLSelectElement;
    select.value = 'name';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onSortOrderChange).toHaveBeenCalledWith('name');
  });

  it('translates the toggle button label and sort options per the given language', () => {
    renderToggleBar(container, true, vi.fn(), 'viewers', vi.fn(), 'de');

    const button = container.querySelector('#twitch-folders-toggle-bar button') as HTMLElement;
    expect(button.textContent).toBe('Zur nativen Liste zurückkehren');

    const options = container.querySelectorAll('#twitch-folders-sort-select option');
    expect(options[0].textContent).toBe('Nach Zuschauern sortieren');
    expect(options[1].textContent).toBe('Nach Name sortieren');
  });
});

describe('renderShowMoreControl', () => {
  let container: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '';
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('renders an "Afficher plus" button appended to the container when mode is "more"', () => {
    const other = document.createElement('div');
    container.appendChild(other);

    renderShowMoreControl(container, 'more', vi.fn());

    const el = document.getElementById('twitch-folders-show-more');
    expect(el).not.toBeNull();
    expect(el?.textContent).toContain('Afficher plus');
    expect(container.lastElementChild).toBe(el);
  });

  it('renders an "Afficher moins" button when mode is "less"', () => {
    renderShowMoreControl(container, 'less', vi.fn());

    const el = document.getElementById('twitch-folders-show-more');
    expect(el?.textContent).toContain('Afficher moins');
  });

  it('renders nothing when mode is null', () => {
    renderShowMoreControl(container, null, vi.fn());
    expect(document.getElementById('twitch-folders-show-more')).toBeNull();
  });

  it('removes a previously rendered button when mode becomes null', () => {
    renderShowMoreControl(container, 'more', vi.fn());
    renderShowMoreControl(container, null, vi.fn());
    expect(document.getElementById('twitch-folders-show-more')).toBeNull();
  });

  it('calls onClick when clicked, without accumulating stale listeners on reuse', () => {
    const firstCallback = vi.fn();
    const secondCallback = vi.fn();
    renderShowMoreControl(container, 'more', firstCallback);
    renderShowMoreControl(container, 'less', secondCallback);

    (document.getElementById('twitch-folders-show-more') as HTMLElement).click();

    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).toHaveBeenCalledTimes(1);
  });

  it('translates the button label per the given language', () => {
    renderShowMoreControl(container, 'more', vi.fn(), 'es');
    const el = document.getElementById('twitch-folders-show-more');
    expect(el?.textContent).toBe('Mostrar más');
  });
});

describe('formatViewerCount', () => {
  it('returns the raw number as a string under 1000', () => {
    expect(formatViewerCount(219)).toBe('219');
  });

  it('formats thousands with one decimal and a k suffix', () => {
    expect(formatViewerCount(2300)).toBe('2.3k');
  });

  it('drops a trailing .0', () => {
    expect(formatViewerCount(5000)).toBe('5k');
  });
});
