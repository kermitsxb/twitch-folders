import { useEffect, useState } from 'react';
import { addFolder, deleteFolder, getStorageData, renameFolder } from '../storage';
import { getLanguage, setLanguage as persistLanguage } from '../storage/ui-state';
import { t } from '../i18n';
import type { Folder, Language } from '../storage/types';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const LANGUAGES: Language[] = ['fr', 'en', 'de', 'it', 'es'];

const LANGUAGE_NAMES: Record<Language, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
  it: 'Italiano',
  es: 'Español',
};

export function App(): JSX.Element {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [language, setLanguageState] = useState<Language>('fr');
  const [newFolderName, setNewFolderName] = useState('');

  const reload = async (): Promise<void> => {
    const [data, lang] = await Promise.all([getStorageData(), getLanguage()]);
    setFolders([...data.folders].sort((a, b) => a.order - b.order));
    setLanguageState(lang);
  };

  useEffect(() => {
    void reload();
  }, []);

  const handleLanguageChange = (value: string): void => {
    const lang = value as Language;
    setLanguageState(lang);
    void persistLanguage(lang);
  };

  const handleRename = (id: string, name: string): void => {
    void renameFolder(id, name).then(() => reload());
  };

  const handleDelete = (id: string): void => {
    void deleteFolder(id).then(() => reload());
  };

  const handleAdd = (event: React.FormEvent): void => {
    event.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    setNewFolderName('');
    void addFolder(name).then(() => reload());
  };

  return (
    <div className="flex flex-col gap-3 p-3">
      <h1 className="text-sm font-semibold">{t('popupTitle', language)}</h1>

      <div className="flex flex-col gap-1">
        <label className="text-xs text-muted-foreground" htmlFor="language-select">
          {t('languageLabel', language)}
        </label>
        <Select value={language} onValueChange={handleLanguageChange}>
          <SelectTrigger id="language-select" aria-label={t('languageLabel', language)}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang} value={lang}>
                {LANGUAGE_NAMES[lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ul className="flex flex-col gap-2">
        {folders.map((folder) => (
          <li key={folder.id} className="flex gap-2">
            <Input
              defaultValue={folder.name}
              aria-label={folder.name}
              onBlur={(event) => {
                const value = event.target.value.trim();
                if (value && value !== folder.name) handleRename(folder.id, value);
              }}
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => handleDelete(folder.id)}
            >
              {t('deleteFolderButton', language)}
            </Button>
          </li>
        ))}
      </ul>

      <form className="flex gap-2" onSubmit={handleAdd}>
        <Input
          value={newFolderName}
          placeholder={t('newFolderPlaceholder', language)}
          onChange={(event) => setNewFolderName(event.target.value)}
        />
        <Button type="submit" size="sm">
          {t('addFolderButton', language)}
        </Button>
      </form>
    </div>
  );
}
