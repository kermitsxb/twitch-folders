// tests/popup/render.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFolder } from '../../src/storage';
import { render, setupAddFolderForm } from '../../src/popup/render';

describe('popup render', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <ul id="folder-list"></ul>
      <form id="add-folder-form">
        <input id="new-folder-name" type="text" />
        <button type="submit">Ajouter</button>
      </form>
    `;
  });

  it('renders one row per folder, ordered by folder.order', async () => {
    await addFolder('Musique');
    await addFolder('Speedrun');

    await render();

    const rows = document.querySelectorAll('#folder-list li input');
    expect(Array.from(rows).map((input) => (input as HTMLInputElement).value)).toEqual([
      'Musique',
      'Speedrun',
    ]);
  });

  it('adds a folder through the form and re-renders the list', async () => {
    setupAddFolderForm();
    const input = document.getElementById('new-folder-name') as HTMLInputElement;
    const form = document.getElementById('add-folder-form') as HTMLFormElement;

    input.value = 'Podcasts';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    await vi.waitFor(() => {
      expect(document.querySelectorAll('#folder-list li')).toHaveLength(1);
    });
  });

  it('deletes a folder when its delete button is clicked', async () => {
    await addFolder('Speedrun');
    await render();

    const deleteButton = document.querySelector('#folder-list li button') as HTMLElement;
    deleteButton.click();

    await vi.waitFor(() => {
      expect(document.querySelectorAll('#folder-list li')).toHaveLength(0);
    });
  });
});
