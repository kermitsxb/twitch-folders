import type { Language } from '../storage/types';

export type TranslationKey =
  | 'noFolder'
  | 'showNativeList'
  | 'showFolders'
  | 'sortByViewers'
  | 'sortByName'
  | 'showMore'
  | 'showLess'
  | 'offline'
  | 'newFolderMenuItem'
  | 'removeFromFolder'
  | 'newFolderPrompt'
  | 'popupTitle'
  | 'addFolderButton'
  | 'newFolderPlaceholder'
  | 'deleteFolderButton'
  | 'languageLabel';

export const translations: Record<Language, Record<TranslationKey, string>> = {
  fr: {
    noFolder: 'Sans dossier',
    showNativeList: 'Revenir à la liste native',
    showFolders: 'Activer les dossiers',
    sortByViewers: 'Trier par viewers',
    sortByName: 'Trier par nom',
    showMore: 'Afficher plus',
    showLess: 'Afficher moins',
    offline: 'Déconnecté(e)',
    newFolderMenuItem: 'Nouveau dossier…',
    removeFromFolder: 'Retirer du dossier',
    newFolderPrompt: 'Nom du nouveau dossier ?',
    popupTitle: 'Dossiers',
    addFolderButton: 'Ajouter',
    newFolderPlaceholder: 'Nouveau dossier',
    deleteFolderButton: 'Supprimer',
    languageLabel: 'Langue',
  },
  en: {
    noFolder: 'No folder',
    showNativeList: 'Back to native list',
    showFolders: 'Enable folders',
    sortByViewers: 'Sort by viewers',
    sortByName: 'Sort by name',
    showMore: 'Show more',
    showLess: 'Show less',
    offline: 'Offline',
    newFolderMenuItem: 'New folder…',
    removeFromFolder: 'Remove from folder',
    newFolderPrompt: 'New folder name?',
    popupTitle: 'Folders',
    addFolderButton: 'Add',
    newFolderPlaceholder: 'New folder',
    deleteFolderButton: 'Delete',
    languageLabel: 'Language',
  },
  de: {
    noFolder: 'Kein Ordner',
    showNativeList: 'Zur nativen Liste zurückkehren',
    showFolders: 'Ordner aktivieren',
    sortByViewers: 'Nach Zuschauern sortieren',
    sortByName: 'Nach Name sortieren',
    showMore: 'Mehr anzeigen',
    showLess: 'Weniger anzeigen',
    offline: 'Offline',
    newFolderMenuItem: 'Neuer Ordner…',
    removeFromFolder: 'Aus Ordner entfernen',
    newFolderPrompt: 'Name des neuen Ordners?',
    popupTitle: 'Ordner',
    addFolderButton: 'Hinzufügen',
    newFolderPlaceholder: 'Neuer Ordner',
    deleteFolderButton: 'Löschen',
    languageLabel: 'Sprache',
  },
  it: {
    noFolder: 'Nessuna cartella',
    showNativeList: 'Torna alla lista nativa',
    showFolders: 'Attiva cartelle',
    sortByViewers: 'Ordina per spettatori',
    sortByName: 'Ordina per nome',
    showMore: 'Mostra altro',
    showLess: 'Mostra meno',
    offline: 'Offline',
    newFolderMenuItem: 'Nuova cartella…',
    removeFromFolder: 'Rimuovi dalla cartella',
    newFolderPrompt: 'Nome della nuova cartella?',
    popupTitle: 'Cartelle',
    addFolderButton: 'Aggiungi',
    newFolderPlaceholder: 'Nuova cartella',
    deleteFolderButton: 'Elimina',
    languageLabel: 'Lingua',
  },
  es: {
    noFolder: 'Sin carpeta',
    showNativeList: 'Volver a la lista nativa',
    showFolders: 'Activar carpetas',
    sortByViewers: 'Ordenar por espectadores',
    sortByName: 'Ordenar por nombre',
    showMore: 'Mostrar más',
    showLess: 'Mostrar menos',
    offline: 'Desconectado(a)',
    newFolderMenuItem: 'Nueva carpeta…',
    removeFromFolder: 'Quitar de la carpeta',
    newFolderPrompt: '¿Nombre de la nueva carpeta?',
    popupTitle: 'Carpetas',
    addFolderButton: 'Añadir',
    newFolderPlaceholder: 'Nueva carpeta',
    deleteFolderButton: 'Eliminar',
    languageLabel: 'Idioma',
  },
};
