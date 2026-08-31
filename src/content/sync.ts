import { assignChannel, addFolder, getStorageData } from '../storage';
import { t } from '../i18n';
import {
  getCollapsedFolderIds,
  getFoldersEnabled,
  getLanguage,
  getSortOrder,
  setFolderCollapsed,
  setFoldersEnabled,
  setSortOrder,
} from '../storage/ui-state';
import { groupChannels } from './grouping';
import { debounce } from './debounce';
import {
  scanSidebar,
  findFollowedSectionContainer,
  findItemsWrapper,
  findShowLessButton,
  findShowMoreButton,
  findShowMoreWrapper,
} from './sidebar-scanner';
import {
  createFoldersContainer,
  hideNativeList,
  renderGroups,
  renderShowMoreControl,
  renderToggleBar,
  showNativeList,
} from './sidebar-renderer';
import { showContextMenu } from './context-menu';
import type { ChannelInfo } from './types';

export async function syncSidebar(root: ParentNode): Promise<boolean> {
  const channels = scanSidebar(root);
  if (!channels) {
    console.warn('[Twitch Folders] Sidebar native introuvable, aucune modification appliquée.');
    return false;
  }

  const listEl = findFollowedSectionContainer(root);
  if (!listEl) return false;

  const [data, collapsedFolderIds, enabled, sortOrder, language] = await Promise.all([
    getStorageData(),
    getCollapsedFolderIds(),
    getFoldersEnabled(),
    getSortOrder(),
    getLanguage(),
  ]);

  const itemsWrapper = findItemsWrapper(root) ?? listEl;
  const showMoreWrapper = findShowMoreWrapper(root);

  const container = createFoldersContainer();
  if (!container.isConnected) {
    // Insert inside the native "Chaînes suivies" section, right where its
    // flat item list used to be — keeps the native section header (title +
    // sort icon) visible and in place, rather than hiding the whole section
    // or floating above unrelated content (stories, "Pour vous").
    itemsWrapper.insertAdjacentElement('beforebegin', container);
  }
  const onToggleEnabled = () => {
    void setFoldersEnabled(!enabled)
      .then(() => syncSidebar(root))
      .catch((error) =>
        console.error('[Twitch Folders] Échec du basculement du layout', error)
      );
  };

  if (!enabled) {
    showNativeList(itemsWrapper);
    if (showMoreWrapper) showNativeList(showMoreWrapper);
    container.replaceChildren();
    renderToggleBar(container, false, onToggleEnabled, undefined, undefined, language);
    return true;
  }

  const groups = groupChannels(channels, data.folders, data.assignments, sortOrder);
  hideNativeList(itemsWrapper);
  if (showMoreWrapper) hideNativeList(showMoreWrapper);

  renderGroups(groups, container, {
    collapsedFolderIds,
    language,
    onToggleFolder: (folderId) => {
      void setFolderCollapsed(folderId, !collapsedFolderIds.has(folderId))
        .then(() => syncSidebar(root))
        .catch((error) =>
          console.error('[Twitch Folders] Échec du basculement du dossier', error)
        );
    },
    onChannelContextMenu: (channel: ChannelInfo, event: MouseEvent) => {
      const currentFolderId = data.assignments[channel.login] ?? null;
      showContextMenu(event.clientX, event.clientY, {
        folders: data.folders,
        currentFolderId,
        language,
        onSelectFolder: (folderId) => {
          void assignChannel(channel.login, folderId)
            .then(() => syncSidebar(root))
            .catch((error) =>
              console.error("[Twitch Folders] Échec de l'assignation du dossier", error)
            );
        },
        onRemoveFromFolder: () => {
          void assignChannel(channel.login, null)
            .then(() => syncSidebar(root))
            .catch((error) =>
              console.error('[Twitch Folders] Échec du retrait du dossier', error)
            );
        },
        onCreateFolder: () => {
          const name = window.prompt(t('newFolderPrompt', language));
          if (!name) return;
          void addFolder(name)
            .then((folder) => assignChannel(channel.login, folder.id).then(() => syncSidebar(root)))
            .catch((error) =>
              console.error('[Twitch Folders] Échec de la création du dossier', error)
            );
        },
      });
    },
  });

  renderToggleBar(
    container,
    true,
    onToggleEnabled,
    sortOrder,
    (newOrder) => {
      void setSortOrder(newOrder)
        .then(() => syncSidebar(root))
        .catch((error) => console.error('[Twitch Folders] Échec du changement de tri', error));
    },
    language
  );

  const showLessButton = findShowLessButton(root);
  const showMoreButton = showLessButton ? null : findShowMoreButton(root);
  const proxiedButton = showLessButton ?? showMoreButton;
  renderShowMoreControl(
    container,
    showLessButton ? 'less' : showMoreButton ? 'more' : null,
    () => proxiedButton?.click(),
    language
  );

  return true;
}

function isExtensionContextInvalidated(error: unknown): boolean {
  return error instanceof Error && error.message.includes('Extension context invalidated');
}

export function bootstrap(): void {
  // Deliberately observe document.body rather than a narrower node such as
  // nav#side-nav: Twitch's SPA can wholesale-replace that node on a re-render
  // (a full remount, not just mutated children). An observer bound to a
  // specific node reference goes silently stale the moment that node is
  // replaced — it keeps watching a detached subtree and never fires again.
  // document.body is never replaced by the page itself, so it can't go stale.
  const observedRoot = document.body;
  const observer = new MutationObserver(() => debouncedSync());

  const debouncedSync = debounce(
    () => {
      observer.disconnect();
      void syncSidebar(document)
        .then(() => {
          observer.observe(observedRoot, { childList: true, subtree: true });
        })
        .catch((error) => {
          console.error('[Twitch Folders] Échec de la synchronisation de la sidebar', error);
          // If the extension was reloaded/updated, this tab's connection to it is
          // permanently gone until the page itself reloads — reconnecting the
          // observer would just keep retrying (and re-logging) on every DOM
          // mutation forever. Any other error is likely transient, so keep going.
          if (!isExtensionContextInvalidated(error)) {
            observer.observe(observedRoot, { childList: true, subtree: true });
          }
        });
    },
    150,
    1000
  );

  debouncedSync();
  observer.observe(observedRoot, { childList: true, subtree: true });
}
