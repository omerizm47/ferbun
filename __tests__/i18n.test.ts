import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { homeGreeting, partOfDay, resolveChrome, spokenPair } from '../src/data/chrome';
import { getTrack } from '../src/data/tracks';
import { formatPercent, introSample, trackSize, trackSwitchMessage, upper, wordStatus } from '../src/i18n/content';
import { LanguageProvider, bridgeLangFor, useLang } from '../src/i18n/LanguageProvider';
import { STRINGS } from '../src/i18n/strings';
import type { Lang } from '../src/i18n/types';

// Comes with jest-expo, without type declarations.
const { act, create } = jest.requireActual('react-test-renderer');

jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageCode: 'en' }]) }));
jest.mock('../src/theme/ThemeProvider', () => ({ useColors: () => ({}) }));
jest.mock('../src/components/ui/BrandSplash', () => () => null);

const { en, tr } = STRINGS;
const LANGS: Lang[] = ['en', 'tr'];
const TRACKS = [getTrack('kmr'), getTrack('ckb')];

type Entry = { path: string; value: unknown };

/** Every leaf of a catalogue as "section.key" (deeper levels and list items included). */
function leaves(node: unknown, path = ''): Entry[] {
  if (typeof node !== 'object' || node === null) return [{ path, value: node }];
  return Object.entries(node).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

/** What a leaf puts on screen. Templates are filled with one number in every slot. */
function render({ path, value }: Entry, n: number): string {
  if (typeof value !== 'function') return String(value);
  if (path === 'onboarding.slides') return JSON.stringify(value({ id: 'kmr' }));
  if (path === 'track.switchMessage') return value({ id: 'ckb', lessons: n, words: n, stories: n });
  return value(n, n, n);
}

const rendered = (lang: Lang, n: number) =>
  leaves(STRINGS[lang]).map((e) => ({ path: e.path, text: render(e, n) }));

const matching = (lang: Lang, n: number, pattern: RegExp) =>
  rendered(lang, n).filter((e) => pattern.test(e.text)).map((e) => `${e.path}: ${e.text}`);

describe('the two catalogues', () => {
  it('hold the same keys, all of them filled in', () => {
    const shape = (lang: Lang) => leaves(STRINGS[lang]).map((e) => `${e.path}:${typeof e.value}`).sort();
    expect(shape('tr')).toEqual(shape('en'));
    LANGS.forEach((lang) => expect(rendered(lang, 3).filter((e) => !e.text.trim())).toEqual([]));
  });

  it('leave no English in the Turkish one', () => {
    // Names that are the same in both languages, and the English speaker's own
    // line on the language picker.
    const shared = [
      'language.englishName', 'language.englishSub', 'language.turkishName', 'language.turkishSub',
      'track.inProgress', 'profile.statXp', 'lesson.xpLabel',
    ];
    const english = new Map(rendered('en', 3).map((e) => [e.path, e.text]));
    const same = rendered('tr', 3).filter((e) => e.text === english.get(e.path)).map((e) => e.path);
    expect(same.filter((p) => !shared.includes(p))).toEqual([]);

    // \b would find "day" in "Buğday": it does not count ğ as a letter.
    const words = /(?<!\p{L})(the|you|your|and|words?|lessons?|learn|level|days?|score|stor(y|ies)|Kurdish|Kurmanji|Sorani)(?!\p{L})/iu;
    expect(matching('tr', 3, words).filter((line) => !line.startsWith('language.englishSub'))).toEqual([]);
  });

  it('agree with the number: 1 word, 2 words, and a Turkish singular after any number', () => {
    expect(matching('en', 1, /\b1 (words|days|lessons|questions|stories|seconds)\b/)).toEqual([]);
    expect(matching('en', 2, /\b2 (word|day|lesson|question|story|second)\b/)).toEqual([]);
    expect(matching('tr', 2, /\b2 [^\s.,]+(lar|ler)\b/)).toEqual([]);
    expect(en.flashcard.reviewed(1)).toBe('You reviewed 1 word');
    expect(en.home.streakDays(1)).toBe('1 day');
    expect(en.vocab.wordCount(2)).toBe('2 words');
    expect(tr.vocab.wordCount(2)).toBe('2 kelime');
  });

  it('put the percent sign where the language does', () => {
    expect(formatPercent(80, 'en')).toBe('80%');
    expect(formatPercent(80, 'tr')).toBe('%80');
    expect(en.story.scoreResult(4, 5, 80)).toContain('80%');
    expect(tr.story.scoreResult(4, 5, 80)).toContain('%80');
    expect(matching('en', 80, /%\d/)).toEqual([]);
    expect(matching('tr', 80, /\d%/)).toEqual([]);
  });

  it('keep to American spelling and plain words', () => {
    expect(matching('en', 3, /practis|colour|favourite|centre/i)).toEqual([]);
    LANGS.forEach((lang) => expect(matching(lang, 3, /\bSRS\b|haptic|haptik/i)).toEqual([]));
    expect(matching('tr', 3, /hikaye|XP’/i)).toEqual([]);
  });

  it('call the quick game by one name', () => {
    expect(matching('en', 3, /rapid fire/i)).toEqual([]);
    expect(en.marathon.startA11y).toContain(en.marathon.title);
    expect(tr.marathon.startA11y).toContain(tr.marathon.title);
  });

  it('store labels that render small already uppercased, with the Turkish İ', () => {
    LANGS.forEach((lang) => {
      const t = STRINGS[lang];
      [
        t.vocab.meaningLabel, t.vocab.exampleLabel, t.vocab.statusLabel, t.profile.tipTitle, t.badges.title,
        t.marathon.start, t.marathon.score, t.marathon.time, t.marathon.tryAgain, t.marathon.quit,
        t.marathon.correct, t.marathon.wrong, t.lesson.comboKicker(5), t.story.comprehensionComplete,
      ].forEach((label) => expect(label).toBe(upper(label, lang)));
    });
  });

  it('name everything a full reset erases', () => {
    ['Kurmanji', 'Sorani', 'XP', 'streak', 'badges', 'stories', 'best scores'].forEach((w) =>
      expect(en.profile.resetMessage).toContain(w));
    ['Kurmancca', 'Soranca', 'XP', 'seri', 'rozetler', 'hikâyeler', 'skorlar'].forEach((w) =>
      expect(tr.profile.resetMessage).toContain(w));
  });
});

describe('unused strings', () => {
  const SRC = join(__dirname, '..', 'src');
  const code = (readdirSync(SRC, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && !/i18n[\\/](strings|types)\.ts$/.test(f))
    .map((f) => readFileSync(join(SRC, f), 'utf8'))
    .join('\n');

  // A key counts as used when it is read off its section, by name or by index,
  // or off a variable the whole section was handed to.
  const isUsed = (section: string, key: string) =>
    new RegExp(`\\.${section}(\\.${key}\\b|\\[)`).test(code) ||
    (new RegExp(`\\.${section}\\b(?!\\.)`).test(code) && new RegExp(`\\.${key}\\b`).test(code));

  it('are not left behind in the catalogues', () => {
    const unused = Object.entries(en).flatMap(([section, keys]) =>
      Object.keys(keys).filter((key) => !isUsed(section, key)).map((key) => `${section}.${key}`));
    expect(unused).toEqual([]);
  });
});

describe('the first language', () => {
  const locales = (...codes: (string | null)[]) => codes.map((languageCode) => ({ languageCode }));

  it('is the first one on the phone that the app speaks, else English', () => {
    expect(bridgeLangFor(locales('tr'))).toBe('tr');
    expect(bridgeLangFor(locales('ku', 'tr', 'en'))).toBe('tr');
    expect(bridgeLangFor(locales('en', 'tr'))).toBe('en');
    expect(bridgeLangFor(locales('de'))).toBe('en');
    expect(bridgeLangFor(locales(null))).toBe('en');
    expect(bridgeLangFor([])).toBe('en');
  });

  async function start(phone: string, saved?: Lang) {
    await AsyncStorage.clear();
    if (saved) await AsyncStorage.setItem('@ferbun_lang', saved);
    (getLocales as jest.Mock).mockReturnValue(locales(phone));
    const seen: { now?: ReturnType<typeof useLang> } = {};
    const Probe = () => {
      seen.now = useLang();
      return null;
    };
    await act(async () => {
      create(React.createElement(LanguageProvider, null, React.createElement(Probe)));
    });
    return () => seen.now!;
  }

  it('follows the phone until a choice is saved, and the choice wins from then on', async () => {
    const fresh = await start('tr');
    expect(fresh()).toMatchObject({ lang: 'tr', chosen: false });

    const returning = await start('tr', 'en');
    expect(returning()).toMatchObject({ lang: 'en', chosen: true });
  });

  it('can still be corrected during the intro', async () => {
    const ctx = await start('tr');
    await act(async () => ctx().confirmLanguage());
    expect(ctx().chosen).toBe(true);
    expect(await AsyncStorage.getItem('@ferbun_lang')).toBe('tr');

    await act(async () => ctx().reopenPicker());
    expect(ctx()).toMatchObject({ lang: 'tr', chosen: false });
    await act(async () => ctx().setLang('en'));
    await act(async () => ctx().confirmLanguage());
    expect(ctx()).toMatchObject({ lang: 'en', chosen: true });
    expect(await AsyncStorage.getItem('@ferbun_lang')).toBe('en');
  });
});

describe('the Home greeting', () => {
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
    expect(homeGreeting(sorani, 8)).toEqual({ taught: 'Beyanît baş', key: 'morning' });
    expect(homeGreeting(sorani, 14)).toEqual({ taught: sorani.homeGreetAfternoon, key: 'afternoon' });
    const kurmanji = resolveChrome(getTrack('kmr').chrome);
    for (let hour = 0; hour < 24; hour++) expect(homeGreeting(kurmanji, hour).key).toBe(partOfDay(hour));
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
    expect(sorani.taughtName).toBe('Kurdî');
    // A word that runs on inside a line stays as it is.
    expect(kurmanji.streakDayNoun).toBe('roj');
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

  it('carry no English: the meaning is joined on in the learner’s language', () => {
    TRACKS.forEach((track) => {
      const chrome = resolveChrome(track.chrome);
      [chrome.avatarSun, chrome.avatarMountain, chrome.avatarTulip, chrome.avatarBook].forEach((name) =>
        expect(name).not.toMatch(/[()]/));
    });
    expect(spokenPair(kurmanji.avatarSun, tr.profile.symbolNames.sun)).toBe('Roj, Güneş');
    expect(spokenPair('', tr.profile.symbolNames.sun)).toBe('Güneş');
  });
});

describe('facts about a track', () => {
  it('count what is really there', () => {
    TRACKS.forEach((track) => {
      expect(trackSize(track.content)).toEqual({
        lessons: track.content.getTotalLessons(),
        words: track.content.vocabulary.length,
        stories: track.content.stories.length,
      });
    });
  });

  it('reach the switch dialog, with the script caveat for Sorani only', () => {
    const [kmr, ckb] = TRACKS;
    LANGS.forEach((lang) => {
      const t = STRINGS[lang];
      const { lessons, words } = trackSize(ckb.content);
      const message = trackSwitchMessage(ckb, t);
      [String(lessons), String(words), t.track.names.ckb].forEach((part) => expect(message).toContain(part));
      expect(message).toMatch(/Latin/);
      expect(trackSwitchMessage(kmr, t)).not.toMatch(/Latin/);
    });
  });

  it('give the intro a word the track teaches, whose meaning is not one of the wrong options', () => {
    TRACKS.forEach((track) =>
      LANGS.forEach((lang) => {
        const sample = introSample(track, lang);
        expect(track.content.vocabulary.some((w) => w.wordKu === sample?.word)).toBe(true);
        const { opt2, opt3 } = STRINGS[lang].onboarding.preview;
        expect([opt2, opt3]).not.toContain(sample?.gloss);
      }));
  });
});

describe('word status', () => {
  const now = new Date(2026, 11, 10, 12, 0);
  const word = (masteryLevel: number, at?: Date) => ({ vocabId: 'v001', masteryLevel, nextReviewAt: at?.toISOString() });

  it('says the stage and when the word comes back', () => {
    expect(wordStatus(undefined, en, now)).toBe('Not studied yet');
    expect(wordStatus(word(0, now), en, now)).toBe('Learning · ready to review');
    expect(wordStatus(word(1, new Date(2026, 11, 10, 20, 0)), en, now)).toBe('Learning · next review later today');
    expect(wordStatus(word(2, new Date(2026, 11, 11, 9, 0)), en, now)).toBe('Familiar · next review tomorrow');
    expect(wordStatus(word(4, new Date(2026, 11, 20, 9, 0)), tr, now)).toBe('Öğrenildi · sıradaki tekrar 10 gün sonra');
    expect(wordStatus(word(5), en, now)).toBe('Mastered');
  });
});
