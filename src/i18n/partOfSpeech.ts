import { Lang } from './types';

const LABELS: Record<string, { en: string; tr: string }> = {
  noun: { en: 'noun', tr: 'isim' },
  verb: { en: 'verb', tr: 'fiil' },
  adj: { en: 'adjective', tr: 'sıfat' },
  adv: { en: 'adverb', tr: 'zarf' },
  'adj/adv': { en: 'adjective / adverb', tr: 'sıfat / zarf' },
  'noun/verb': { en: 'noun / verb', tr: 'isim / fiil' },
  num: { en: 'numeral', tr: 'sayı' },
  pron: { en: 'pronoun', tr: 'zamir' },
  conj: { en: 'conjunction', tr: 'bağlaç' },
  prep: { en: 'preposition', tr: 'ön edat' },
  demon: { en: 'demonstrative', tr: 'işaret sözcüğü' },
  particle: { en: 'particle', tr: 'edat' },
  interj: { en: 'interjection', tr: 'ünlem' },
  phrase: { en: 'phrase', tr: 'kalıp ifade' },
};

/**
 * Localized part-of-speech label for a vocabulary entry. Nouns carry their
 * Kurmanji grammatical gender when known (it decides the ezafe: -a vs -ê).
 * Legacy entries that stored the gender in partOfSpeech ('m', 'f', 'm/f') are
 * understood too. Unknown codes fall back to the raw code.
 */
export function partOfSpeechLabel(pos: string | undefined, lang: Lang, gender?: string): string {
  const p = (pos || '').trim().toLowerCase();
  const g = p === 'm' || p === 'f' || p === 'm/f' ? p : gender;
  const isNoun = p === 'noun' || p === 'm' || p === 'f' || p === 'm/f';
  if (isNoun) {
    if (g === 'f') return lang === 'tr' ? 'dişil isim' : 'feminine noun';
    if (g === 'm') return lang === 'tr' ? 'eril isim' : 'masculine noun';
    if (g === 'm/f') return lang === 'tr' ? 'eril/dişil isim' : 'masculine/feminine noun';
    return lang === 'tr' ? 'isim' : 'noun';
  }
  const label = LABELS[p];
  return label ? label[lang] : (pos || '');
}
