// Fêrbûn: who to write to, and whose work the content stands on. Shown at the
// end of Profile. Plain data without React Native imports, like the rest of
// this folder: opening the links is up to the screen.

import type { Lang } from '../i18n/types';
import { DICTIONARIES, SOURCES } from './sources';

export const PRIVACY_POLICY_URL = 'https://omerizm47.github.io/ferbun/privacy-policy.html';
/** The address printed in the privacy policy. */
export const CONTACT_EMAIL = 'omer.guzzel@outlook.com';

/** A link that opens a new mail to us. Mail apps expect CRLF line breaks in the body. */
export function mailtoUrl(subject: string, body: string): string {
  const crlf = body.replace(/\r?\n/g, '\r\n');
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(crlf)}`;
}

export interface Credit {
  /** Title as printed, the same in every interface language. */
  title: string;
  author?: string;
  /** What the app took from it. */
  use: Record<Lang, string>;
}

/** 'Wahby, Taufiq, and Edmonds, C. J.' as a reader writes it, with a comma that needs no translation for the "and". */
const inReadingOrder = (author: string): string =>
  author.split(/,? and /).map((name) => name.split(', ').reverse().join(' ')).join(', ');

/**
 * The works the content names as its sources: the Kurmanji glossary in
 * data/vocabulary.ts, the Sorani citations and dictionaries declared in
 * data/sources.ts, the works the notes under data/ckb name, and the sites used in
 * data/ckb/arabic-script.ts. A dictionary declared there is credited by itself.
 * The Kurmanji reference works below settled forms the glossary left open. Add
 * any other work here when content starts to cite it.
 */
export const CREDITS: Credit[] = [
  {
    title: 'Kurmanji Kurdish: A Reference Grammar with Selected Readings',
    author: 'W. M. Thackston',
    use: { en: 'Kurmanji words and grammar', tr: 'Kurmancca kelimeler ve dil bilgisi' },
  },
  { title: 'Kurdish-English Dictionary', author: 'Michael L. Chyet', use: { en: 'Kurmanji words and spelling', tr: 'Kurmancca kelimeler ve yazımları' } },
  { title: 'Ferhenga Kurdî-Tirkî', author: 'Zana Farqînî', use: { en: 'Kurmanji words and spelling', tr: 'Kurmancca kelimeler ve yazımları' } },
  {
    title: 'Learn Kurdish: A Multi-level Course in Kurmanji',
    author: 'Baran Rizgar',
    use: { en: 'Kurmanji words and grammar', tr: 'Kurmancca kelimeler ve dil bilgisi' },
  },
  {
    title: 'Kürtçe Dilbilgisi',
    author: 'C. Bedir Khan, R. Lescot',
    use: { en: 'Kurmanji grammar', tr: 'Kurmancca dil bilgisi' },
  },
  {
    title: SOURCES.THK06.title,
    author: 'W. M. Thackston',
    use: { en: 'Sorani words and grammar', tr: 'Soranca kelimeler ve dil bilgisi' },
  },
  // Wiktionary has its own entry below, since the Kurmanji words use it too.
  ...Object.values(DICTIONARIES).filter((d) => d.id !== 'WIKT').map((d) => ({
    title: d.title,
    author: inReadingOrder(d.author),
    use: { en: 'Sorani words and spelling', tr: 'Soranca kelimeler ve yazımları' },
  })),
  {
    title: 'A Kurdish Grammar: Descriptive Analysis of the Kurdish of Sulaimaniya',
    author: 'E. N. McCarus',
    use: { en: 'Sorani words and spelling', tr: 'Soranca kelimeler ve yazımları' },
  },
  { title: 'A Kurdish-English Dictionary: Dialect of Sulaimania, Iraq', author: 'E. N. McCarus', use: { en: 'Sorani words and spelling', tr: 'Soranca kelimeler ve yazımları' } },
  { title: 'Kurdistanica', author: 'Ali Jawshani', use: { en: 'Sorani words', tr: 'Soranca kelimeler' } },
  { title: 'Zhyan', author: 'Abdollah AbdollahZadeh', use: { en: 'Sorani words', tr: 'Soranca kelimeler' } },
  { title: 'Kurdish Basic Course', author: 'J. J. Abdulla, E. N. McCarus', use: { en: 'Sorani grammar', tr: 'Soranca dil bilgisi' } },
  { title: 'Kurdish Dialect Studies', author: 'D. N. MacKenzie', use: { en: 'Sorani grammar', tr: 'Soranca dil bilgisi' } },
  { title: 'Zanko Dictionary English-Kurdish', author: 'Khalid Muhammad Omar', use: { en: 'Sorani words and spelling', tr: 'Soranca kelimeler ve yazımları' } },
  {
    title: 'Kurdish Textbooks Corpus',
    author: 'School books of the Ministry of Education, Kurdistan Region',
    use: { en: 'Sorani words and spelling', tr: 'Soranca kelimeler ve yazımları' },
  },
  {
    title: 'Wiktionary',
    use: {
      en: 'Meanings, noun genders, and Sorani words and spelling (English and Kurdish editions)',
      tr: 'Anlamlar, isimlerin cinsiyeti, Soranca kelimeler ve yazımları (İngilizce ve Kürtçe sürümler)',
    },
  },
  {
    title: 'Wikipedia',
    use: { en: 'Sorani spelling (Sorani edition)', tr: 'Soranca yazım (Soranca sürüm)' },
  },
  {
    title: 'VejînLex (lex.vejin.net)',
    use: { en: 'The site where the Sorani dictionaries were read', tr: 'Soranca sözlüklerin okunduğu site' },
  },
];
