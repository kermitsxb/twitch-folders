import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFolder, assignChannel, getStorageData } from '../../src/storage';
import {
  getFoldersEnabled,
  getSortOrder,
  setFoldersEnabled,
  setLanguage,
} from '../../src/storage/ui-state';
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

    const nativeShowMoreWrapper = document.querySelector(
      '.side-nav-show-more-toggle__button'
    ) as HTMLElement;
    expect(nativeShowMoreWrapper.style.display).toBe('none');

    const headers = document.querySelectorAll('.twitch-folders-group-header');
    expect(headers[0].textContent).toContain('Speedrun (1)');
  });

  it('renders its own "Afficher plus" control that proxies a click to the native button', async () => {
    const nativeShowMoreButton = document.querySelector(
      '[data-test-selector="ShowMore"]'
    ) as HTMLElement;
    const nativeClickSpy = vi.fn();
    nativeShowMoreButton.addEventListener('click', nativeClickSpy);

    await syncSidebar(document);

    const ownControl = document.getElementById('twitch-folders-show-more') as HTMLElement;
    expect(ownControl).not.toBeNull();
    expect(ownControl.textContent).toContain('Afficher plus');

    ownControl.click();
    expect(nativeClickSpy).toHaveBeenCalledTimes(1);
  });

  it('shows "Afficher moins" instead once the native list is expanded', async () => {
    const wrapper = document.querySelector('.side-nav-show-more-toggle__button') as HTMLElement;
    const nativeShowLessButton = document.createElement('button');
    nativeShowLessButton.setAttribute('data-test-selector', 'ShowLess');
    nativeShowLessButton.textContent = 'Afficher moins';
    const nativeClickSpy = vi.fn();
    nativeShowLessButton.addEventListener('click', nativeClickSpy);
    wrapper.appendChild(nativeShowLessButton);

    await syncSidebar(document);

    const ownControl = document.getElementById('twitch-folders-show-more') as HTMLElement;
    expect(ownControl.textContent).toContain('Afficher moins');

    ownControl.click();
    expect(nativeClickSpy).toHaveBeenCalledTimes(1);
  });

  it('inserts the folders container inside the native "Chaînes suivies" section, right under its header', async () => {
    await syncSidebar(document);

    const nav = document.getElementById('side-nav') as HTMLElement;
    const nativeSection = document.querySelector('.side-nav-section') as HTMLElement;
    const nativeHeader = nativeSection.querySelector('.followed-side-nav-header') as HTMLElement;
    const itemsWrapper = nativeSection.querySelector('.tw-transition-group') as HTMLElement;

    // The native section (and its header, e.g. "Chaînes suivies" + sort icon)
    // stays exactly where it was — right after "Pour vous"/stories.
    expect(nav.children[0]?.id).toBe('pour-vous-placeholder');
    expect(nav.children[1]).toBe(nativeSection);

    // Our container replaces only the flat item list, inside the section,
    // directly below the native header (which stays visible).
    const container = document.getElementById('twitch-folders-root') as HTMLElement;
    expect(container.previousElementSibling).toBe(nativeHeader);
    expect(container.nextElementSibling).toBe(itemsWrapper);
    expect(nativeHeader.style.display).not.toBe('none');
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

  it('shows the native list and only the toggle bar when folders are disabled', async () => {
    await setFoldersEnabled(false);

    const result = await syncSidebar(document);
    expect(result).toBe(true);

    const itemsWrapper = document.querySelector('.tw-transition-group') as HTMLElement;
    expect(itemsWrapper.style.display).toBe('');
    expect(document.querySelectorAll('.twitch-folders-group-header')).toHaveLength(0);

    const toggleBar = document.getElementById('twitch-folders-toggle-bar');
    expect(toggleBar).not.toBeNull();
    expect(toggleBar?.textContent).toContain('dossiers');

    const nativeShowMoreWrapper = document.querySelector(
      '.side-nav-show-more-toggle__button'
    ) as HTMLElement;
    expect(nativeShowMoreWrapper.style.display).toBe('');
    expect(document.getElementById('twitch-folders-show-more')).toBeNull();
  });

  it('re-enables the folders layout when the toggle bar button is clicked', async () => {
    await setFoldersEnabled(false);
    await syncSidebar(document);

    const button = document.querySelector('#twitch-folders-toggle-bar button') as HTMLElement;
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await getFoldersEnabled()).toBe(true);
    const itemsWrapper = document.querySelector('.tw-transition-group') as HTMLElement;
    expect(itemsWrapper.style.display).toBe('none');
  });

  it('changes the sort order and persists it when the sort selector changes', async () => {
    await syncSidebar(document);

    const select = document.querySelector(
      '#twitch-folders-sort-select'
    ) as HTMLSelectElement;
    select.value = 'name';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await getSortOrder()).toBe('name');
  });

  it('renders in the currently selected language', async () => {
    await setLanguage('en');

    await syncSidebar(document);

    const toggleButton = document.querySelector(
      '#twitch-folders-toggle-bar button'
    ) as HTMLElement;
    expect(toggleButton.textContent).toBe('Back to native list');

    const header = document.querySelector('.twitch-folders-group-header') as HTMLElement;
    expect(header.textContent).toContain('No folder');
  });
});
