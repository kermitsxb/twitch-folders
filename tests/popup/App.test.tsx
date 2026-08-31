import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../src/popup/App';
import { addFolder, getStorageData } from '../../src/storage';
import { getLanguage } from '../../src/storage/ui-state';

describe('App', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('renders the folders already in storage, ordered by folder.order', async () => {
    await addFolder('Musique');
    await addFolder('Speedrun');

    render(<App />);

    await screen.findByDisplayValue('Musique');
    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
    const folderInputValues = inputs.map((input) => input.value).filter((value) => value !== '');
    expect(folderInputValues).toEqual(['Musique', 'Speedrun']);
  });

  it('adds a folder through the form', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nameField = await screen.findByPlaceholderText('Nouveau dossier');
    await user.type(nameField, 'Podcasts');
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));

    await waitFor(async () => {
      const data = await getStorageData();
      expect(data.folders.map((f) => f.name)).toEqual(['Podcasts']);
    });
  });

  it('renames a folder when its input loses focus with a new value', async () => {
    const user = userEvent.setup();
    const folder = await addFolder('Speedrun');

    render(<App />);

    const input = await screen.findByDisplayValue('Speedrun');
    await user.clear(input);
    await user.type(input, 'Speedrun IRL');
    await user.tab();

    await waitFor(async () => {
      const data = await getStorageData();
      expect(data.folders.find((f) => f.id === folder.id)?.name).toBe('Speedrun IRL');
    });
  });

  it('deletes a folder when its delete button is clicked', async () => {
    const user = userEvent.setup();
    await addFolder('Speedrun');

    render(<App />);

    await screen.findByDisplayValue('Speedrun');
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(async () => {
      const data = await getStorageData();
      expect(data.folders).toHaveLength(0);
    });
    expect(screen.queryByDisplayValue('Speedrun')).toBeNull();
  });

  it('switches the whole UI to the selected language and persists the choice', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Dossiers');
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'English' }));

    await screen.findByText('Folders');
    await waitFor(async () => {
      expect(await getLanguage()).toBe('en');
    });
  });
});
