import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFolder, assignChannel, getStorageData } from '../../src/storage';
import * as contextMenu from '../../src/content/context-menu';
import { syncSidebar } from '../../src/content/sync';

const fixtureHtml = readFileSync(path.resolve(__dirname, '../fixtures/sidebar.html'), 'utf-8');

describe('syncSidebar', () => {
  beforeEach(() => {
    document.body.innerHTML = fixtureHtml;
  });

  it('returns false and does nothing when the sidebar is not found', async () => {
    document.body.innerHTML = '<div>nothing</div>';
    const result = await syncSidebar(document);
    expect(result).toBe(false);
  });

  it('hides the native list and renders grouped channels', async () => {
    const folder = await addFolder('Speedrun');
    await assignChannel('falkalive', folder.id);

    const result = await syncSidebar(document);
    expect(result).toBe(true);

    const itemsWrapper = document.querySelector('.tw-transition-group') as HTMLElement;
    expect(itemsWrapper.style.display).toBe('none');

    const showMoreButton = document.querySelector(
      '[data-test-selector="ShowMore"]'
    ) as HTMLElement;
    expect(showMoreButton.style.display).not.toBe('none');

    const headers = document.querySelectorAll('.twitch-folders-group-header');
    expect(headers[0].textContent).toContain('Speedrun (1)');
  });

  it('inserts the folders container as the first child of nav#side-nav, above existing content', async () => {
    await syncSidebar(document);

    const nav = document.getElementById('side-nav') as HTMLElement;
    expect(nav.firstElementChild?.id).toBe('twitch-folders-root');
    expect(nav.children[1]?.id).toBe('pour-vous-placeholder');
  });

  it('opens the context menu with the folder list when a channel card is right-clicked', async () => {
    const showContextMenuSpy = vi.spyOn(contextMenu, 'showContextMenu');
    await addFolder('Speedrun');

    await syncSidebar(document);

    const card = document.querySelector('.twitch-folders-channel-card') as HTMLElement;
    card.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 42, clientY: 24 })
    );

    expect(showContextMenuSpy).toHaveBeenCalled();
    const [x, y, options] = showContextMenuSpy.mock.calls[0];
    expect(x).toBe(42);
    expect(y).toBe(24);
    expect(options.folders.map((f) => f.name)).toEqual(['Speedrun']);
  });

  it('assigns the channel to a folder when it is selected from the context menu', async () => {
    const showContextMenuSpy = vi.spyOn(contextMenu, 'showContextMenu');
    const folder = await addFolder('Speedrun');
    await syncSidebar(document);

    const card = document.querySelector('.twitch-folders-channel-card') as HTMLElement;
    card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    const options = showContextMenuSpy.mock.calls[0][2];
    const login = card.querySelector('a')!.getAttribute('href')!.slice(1);
    options.onSelectFolder(folder.id);
    // onSelectFolder fires a `void assignChannel(...).then(...)` chain rather than
    // returning a promise (it's wired for a real DOM click handler); flush pending
    // microtasks via a macrotask so the storage write has definitely landed.
    await new Promise((resolve) => setTimeout(resolve, 0));

    const data = await getStorageData();
    expect(data.assignments[login]).toBe(folder.id);
  });
});
