import type { ChannelInfo, FolderGroup } from './types';

export const ROOT_CONTAINER_ID = 'twitch-folders-root';

export interface RenderContext {
  collapsedFolderIds: Set<string>;
  onToggleFolder: (folderId: string) => void;
  onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => void;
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

export function renderGroups(groups: FolderGroup[], container: HTMLElement, ctx: RenderContext): void {
  container.replaceChildren();

  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'twitch-folders-group';

    const header = document.createElement('button');
    header.type = 'button';
    header.className = 'twitch-folders-group-header';
    const label = group.folder ? group.folder.name : 'Sans dossier';
    const folderId = group.folder ? group.folder.id : '__unassigned__';
    const collapsed = ctx.collapsedFolderIds.has(folderId);
    header.textContent = `${collapsed ? '▶' : '▼'} ${label} (${group.liveCount})`;
    header.addEventListener('click', () => ctx.onToggleFolder(folderId));
    section.appendChild(header);

    if (!collapsed) {
      const list = document.createElement('ul');
      list.className = 'twitch-folders-channel-list';
      for (const channel of group.channels) {
        list.appendChild(renderChannelCard(channel, ctx));
      }
      section.appendChild(list);
    }

    container.appendChild(section);
  }
}

function renderChannelCard(channel: ChannelInfo, ctx: RenderContext): HTMLElement {
  const item = document.createElement('li');
  item.className = 'twitch-folders-channel-card';

  const link = document.createElement('a');
  link.href = channel.href;

  const avatar = document.createElement('img');
  avatar.src = channel.avatarUrl;
  avatar.alt = channel.displayName;
  link.appendChild(avatar);

  const name = document.createElement('span');
  name.textContent = channel.displayName;
  link.appendChild(name);

  if (channel.game) {
    const game = document.createElement('span');
    game.className = 'twitch-folders-channel-game';
    game.textContent = channel.game;
    link.appendChild(game);
  }

  item.appendChild(link);
  item.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    ctx.onChannelContextMenu(channel, event);
  });

  return item;
}
