import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { homeGreeting, partOfDay, resolveChrome } from '../src/data/chrome';
import { getTrack } from '../src/data/tracks';
import { formatPercent } from '../src/i18n/content';
import { STRINGS } from '../src/i18n/strings';
import type { Lang } from '../src/i18n/types';

const { en, tr } = STRINGS;
const LANGS: Lang[] = ['en', 'tr'];
const TRACKS = [getTrack('kmr'), getTrack('ckb')];

type Entry = { path: string; value: unknown };

/** Every leaf of a catalogue as "section.key", deeper levels included. */
function leaves(node: unknown, path = ''): Entry[] {
  if (typeof node !== 'object' || node === null) return [{ path, value: node }];
  return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

/** What a leaf puts on screen. Templates are filled with one number in every slot. */
const rendered = (lang: Lang, n: number) =>
  leaves(STRINGS[lang]).map(({ path, value }) => ({ path, text: typeof value === 'function' ? String(value(n, n, n)) : String(value) }));
const matching = (lang: Lang, n: number, pattern: RegExp) =>
  rendered(lang, n).filter((e) => pattern.test(e.text)).map((e) => `${e.path}: ${e.text}`);

describe('the two catalogues', () => {
  it('hold the same keys, all of them filled in', () => {
    const shape = (lang: Lang) => leaves(STRINGS[lang]).map((e) => `${e.path}:${typeof e.value}`).sort();
    expect(shape('tr')).toEqual(shape('en'));
    LANGS.forEach((lang) => expect(rendered(lang, 3).filter((e) => !e.text.trim())).toEqual([]));
  });

  it('leave no English in the Turkish one', () => {
    // Names that are the same in both languages, and the line on the first page meant for the other reader.
    const shared = ['setup.englishName', 'setup.englishSub', 'setup.turkishName', 'setup.turkishSub', 'settings.nisibisTitle'];
    const english = new Map(rendered('en', 3).map((e) => [e.path, e.text]));
    expect(rendered('tr', 3).filter((e) => e.text === english.get(e.path)).map((e) => e.path).filter((p) => !shared.includes(p))).toEqual([]);
    // \b would find "day" in "Buğday": it does not count ğ as a letter.
    const words = /(?<!\p{L})(the|you|your|and|words?|lessons?|learn|level|days?|score|stor(y|ies)|Kurdish|Kurmanji|Sorani)(?!\p{L})/iu;
    expect(matching('tr', 3, words).filter((line) => !line.startsWith('setup.englishSub'))).toEqual([]);
  });

  it('agree with the number: 1 word, 2 words, and a Turkish singular after any number', () => {
    // "1/50 points" counts the fifty, and the reset of one variety is filled with its name.
    expect(matching('en', 1, /(?<!\/)\b1 (words|days|lessons|questions|stories|seconds|points)\b/).filter((line) => !line.startsWith('settings.resetTrack'))).toEqual([]);
    expect(matching('en', 2, /\b2 (word|day|lesson|question|story|second|point)\b/)).toEqual([]);
    expect(matching('tr', 2, /\b2 [^\s.,]+(lar|ler)\b/)).toEqual([]);
    expect(en.home.review(1)).toBe('Review 1 word');
    expect(en.profile.tierLeft(1, 'Spark')).toBe('1 more day to Spark');
  });

  it('put the percent sign where the language does', () => {
    expect(formatPercent(80, 'en')).toBe('80%');
    expect(formatPercent(80, 'tr')).toBe('%80');
    expect(matching('en', 80, /%\d/)).toEqual([]);
    expect(matching('tr', 80, /\d%/)).toEqual([]);
  });

  it('are calm to read: sentence case with no words in capitals (so no XP), no em dashes, no emoji', () => {
    LANGS.forEach((lang) => expect(matching(lang, 3, /\p{Lu}{2,}|—|\p{Emoji_Presentation}/u)).toEqual([]));
  });

  it('keep to one spelling and one name for a thing', () => {
    expect(matching('en', 3, /practis|colour|favourite|centre|rapid fire/i)).toEqual([]);
    expect(matching('tr', 3, /hikaye/i)).toEqual([]);
  });

  it('name everything a full reset erases', () => {
    ['Kurmanji', 'Sorani', 'points', 'streak', 'badges', 'stories', 'best scores'].forEach((w) => expect(en.settings.resetMessage).toContain(w));
    ['Kurmancca', 'Soranca', 'puanların', 'serin', 'rozetlerin', 'hikâyelerin', 'skorların'].forEach((w) => expect(tr.settings.resetMessage).toContain(w));
  });

  it('hold nothing that is no longer shown', () => {
    const src = join(__dirname, '..', 'src');
    const code = (readdirSync(src, { recursive: true }) as string[])
      .filter((f) => /\.tsx?$/.test(f) && !/i18n[\\/](strings|types)\.ts$/.test(f))
      .map((f) => readFileSync(join(src, f), 'utf8'))
      .join('\n');
    // Read off its section, by name or by index, or off a variable the whole section was handed to.
    const isUsed = (section: string, key: string) => new RegExp(`\\.${section}(\\.${key}\\b|\\[)`).test(code)
      || (new RegExp(`\\.${section}\\b(?!\\.)`).test(code) && new RegExp(`\\.${key}\\b`).test(code));
    const unused = Object.entries(en).flatMap(([section, keys]) => Object.keys(keys).filter((key) => !isUsed(section, key)).map((key) => `${section}.${key}`));
    expect(unused).toEqual([]);
  });
});

describe('the greeting on the first page', () => {
  it('starts the morning at five and the evening at five, and stays evening past midnight', () => {
    expect([0, 4, 5, 11, 12, 16, 17, 21, 23].map(partOfDay)).toEqual([
      'evening', 'evening', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'evening',
    ]);
  });

  it('always has a taught line and a gloss, in both tracks and at every hour', () => {
    TRACKS.forEach((track) => {
      const chrome = resolveChrome(track.chrome);
      for (let hour = 0; hour < 24; hour++) {
        const { taught, key } = homeGreeting(chrome, hour);
        expect(taught).toBeTruthy();
        LANGS.forEach((lang) => expect(STRINGS[lang].home.greeting[key]).toBeTruthy());
      }
    });
  });

  it('glosses the all-day greeting as a hello, never as a time of day', () => {
    const sorani = resolveChrome(getTrack('ckb').chrome);
    expect(homeGreeting({ ...sorani, homeGreetMorning: '' }, 8)).toEqual({ taught: sorani.welcome, key: 'hello' });
  });
});

describe('taught interface texts', () => {
  const kurmanji = resolveChrome(getTrack('kmr').chrome);

  it('start with a capital in Sorani wherever they do in Kurmanji', () => {
    const sorani = resolveChrome(getTrack('ckb').chrome);
    const isCapital = (text: string) => text.charAt(0) === text.charAt(0).toUpperCase();
    for (const [key, text] of Object.entries(sorani)) {
      const sample = kurmanji[key as keyof typeof kurmanji];
      if (text && sample && isCapital(sample)) expect([key, isCapital(text)]).toEqual([key, true]);
    }
    for (const course of getTrack('ckb').content.courses) {
      for (const node of [course, ...course.units, ...course.units.flatMap((unit) => unit.lessons)]) {
        expect([node.id, isCapital(node.titleKu)]).toEqual([node.id, true]);
      }
    }
  });

  it('keep the reviewed Kurmanji wording', () => {
    expect(kurmanji).toMatchObject({
      homeGreetMorning: 'Beyanî baş',
      homeGreetAfternoon: 'Rojbaş',
      comboKicker: 'PIRS LI PEY HEV',
      badge_all_lessons: 'Mamoste',
      badge_vocab_50_mastered: 'Parêzvanê Peyvan',
      badge_perfect_lesson: 'Dersa Bêkêmasî',
      badge_combo_master: 'Şêrê Komboyan',
    });
  });
});
