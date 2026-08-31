import { describe, expect, it } from 'vitest';
import { t } from '../../src/i18n';
import { translations } from '../../src/i18n/translations';
import type { Language } from '../../src/storage/types';

const LANGUAGES: Language[] = ['fr', 'en', 'de', 'it', 'es'];

describe('t', () => {
  it('returns the French string for a known key', () => {
    expect(t('noFolder', 'fr')).toBe('Sans dossier');
  });

  it('returns the English string for the same key', () => {
    expect(t('noFolder', 'en')).toBe('No folder');
  });

  it('returns a different string per language for the same key', () => {
    const values = new Set(LANGUAGES.map((lang) => t('showMore', lang)));
    expect(values.size).toBe(LANGUAGES.length);
  });
});

describe('translations completeness', () => {
  it('defines the exact same set of keys for every language', () => {
    const referenceKeys = Object.keys(translations.fr).sort();
    for (const lang of LANGUAGES) {
      expect(Object.keys(translations[lang]).sort()).toEqual(referenceKeys);
    }
  });

  it('has no empty translation values', () => {
    for (const lang of LANGUAGES) {
      for (const [key, value] of Object.entries(translations[lang])) {
        expect(value.trim(), `${lang}.${key} should not be empty`).not.toBe('');
      }
    }
  });
});
