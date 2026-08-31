export interface Folder {
  id: string;
  name: string;
  order: number;
}

export interface StorageData {
  folders: Folder[];
  assignments: Record<string, string>;
}

export type SortOrder = 'viewers' | 'name';

export type Language = 'fr' | 'en' | 'de' | 'it' | 'es';
