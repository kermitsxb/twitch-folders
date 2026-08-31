import type { Language } from '../storage/types';
import { translations, type TranslationKey } from './translations';

export type { TranslationKey } from './translations';

export function t(key: TranslationKey, language: Language): string {
  return translations[language][key];
}
