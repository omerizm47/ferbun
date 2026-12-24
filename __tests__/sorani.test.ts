// The Sorani track: that a lesson shows a word before it asks for it, that its
// words reach the review deck, that no question has a second right answer it
// refuses, and that the Arabic-script forms are the ones dictionaries print.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { arabicForm, toArabicScript } from '../src/data/ckb/arabic-script';
import { CKB_CHROME_SLOTS } from '../src/data/ckb/chrome';
import { CKB_COURSES } from '../src/data/ckb/courses';
import { DARK_L, TRILLED_R, letterNotes } from '../src/data/ckb/sounds';
import { getCkbLessonTeachCards, resolveTested } from '../src/data/ckb/teach';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { homeGreeting, resolveChrome } from '../src/data/chrome';
import { SORANI_LATIN, checkOrthography } from '../src/data/orthography';
import { resolveHeadword } from '../src/data/sources';
import { getTrack } from '../src/data/tracks';
import { checkOptionShapes } from '../src/data/validate';
import { exercisePrompt, resolveChoices, resolveTypedAnswer } from '../src/i18n/content';
import { selectDueVocabIds, useProgressStore } from '../src/stores/progressStore';
import { evaluateTypedAnswer, quotedText, wordsMeaning } from '../src/utils/answers';
import { makeRapidFireCard } from '../src/utils/rapidFire';
import type { SoraniExercise } from '../src/data/ckb/exercises';
import type { Lang } from '../src/i18n/types';

const LANGS: Lang[] = ['en', 'tr'];
const { content, chrome } = getTrack('ckb');
const lessons = CKB_COURSES.flatMap((c) => c.units.flatMap((u) => u.lessons));
const exercises = lessons.flatMap((l) => l.exercises);
const isTyped = (ex: Pick<SoraniExercise, 'type'>) => ex.type === 'writing' || ex.type === 'translation';
const list = (a: string | string[]) => (Array.isArray(a) ? a : [a]);
const wordOf = (ku: string) => CKB_VOCABULARY.find((w) => w.wordKu === ku);

describe('Sorani teach cards', () => {
  it('open all forty lessons', () => {
    expect(lessons).toHaveLength(40);
    for (const lesson of lessons) {
      // LessonScreen skips the teach phase below two cards.
      expect({ id: lesson.id, enough: content.getLessonTeachCards(lesson.id).length >= 2 }).toEqual({ id: lesson.id, enough: true });
    }
  });

  it('show every word a lesson asks for, before the first question', () => {
    for (const lesson of lessons) {
      for (const lang of LANGS) {
        const shown = content.getLessonTeachCards(lesson.id, lang).map((c) => c.ku);
        const asked = lesson.exercises.flatMap((ex) => [
          ...(ex.questionKu ? [ex.questionKu] : []),
          ...(ex.pairs ?? []).map((p) => p.ku),
          ...(ex.answerIn === 'ckb' ? list(resolveTypedAnswer(ex, lang)) : []),
        ]);
        expect({ id: lesson.id, lang, unseen: asked.filter((w) => !shown.includes(w)) }).toEqual({ id: lesson.id, lang, unseen: [] });
        expect(new Set(shown).size).toBe(shown.length);
      }
    }
  });

  it('leave no word of the vocabulary out of the course', () => {
    const taught = new Set(lessons.flatMap((l) => getCkbLessonTeachCards(l.id).map((c) => c.vocabId)));
    expect(CKB_VOCABULARY.filter((w) => !taught.has(w.id)).map((w) => w.wordKu)).toEqual([]);
  });

  it('give the meaning the vocabulary gives, in the language of the learner', () => {
    for (const lesson of lessons) {
      for (const lang of LANGS) {
        for (const card of getCkbLessonTeachCards(lesson.id, lang)) {
          const word = content.getVocabById(card.vocabId)!;
          expect([card.ku, card.en]).toEqual([word.wordKu, lang === 'tr' ? word.wordTr : word.wordEn]);
        }
      }
    }
  });

  it('are only made for a word that leads to one entry', () => {
    const [first] = CKB_VOCABULARY;
    const twin = { ...first, id: 'twin', wordEn: 'something else' };
    expect(resolveTested({ ku: first.wordKu }, [first, twin])).toBeUndefined();
    expect(resolveTested({ ku: first.wordKu, gloss: 'something else' }, [first, twin])?.id).toBe('twin');
    expect(resolveTested({ ku: first.wordKu, gloss: 'no such meaning' }, [first, twin])).toBeUndefined();
    expect(resolveTested({ ku: 'no-such-word' })).toBeUndefined();
  });
});

describe('Sorani lessons and the review deck', () => {
  const store = () => useProgressStore.getState();

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 10, 15));
    await store().resetProgress();
    store().setActiveTrack('ckb');
  });
  afterEach(async () => {
    await store().resetProgress();
    await AsyncStorage.clear();
    jest.useRealTimers();
  });

  it('every lesson finished without a mistake adds its words, and all of them come back for review', () => {
    for (const lesson of lessons) {
      const cards = getCkbLessonTeachCards(lesson.id);
      // The call LessonScreen makes at the end of a perfect run.
      store().completeLesson(lesson.id, 100, 15, 0, { taught: cards.map((c) => c.ku), missed: [] });
      const deck = store().vocabMastery;
      expect({ id: lesson.id, missing: cards.filter((c) => !deck[c.vocabId]).map((c) => c.ku) }).toEqual({ id: lesson.id, missing: [] });
    }
    expect(Object.keys(store().vocabMastery).sort()).toEqual(CKB_VOCABULARY.map((w) => w.id).sort());
    jest.setSystemTime(new Date(2027, 1, 10, 15));
    expect(selectDueVocabIds(store().vocabMastery)).toHaveLength(CKB_VOCABULARY.length);
  });
});

describe('Sorani questions', () => {
  const asksForSorani = exercises.filter((ex) => ex.answerIn === 'ckb');
  /** Every taught word that carries the meaning a prompt quotes. */
  const rightAnswers = (ex: SoraniExercise, lang: Lang) =>
    wordsMeaning(quotedText(exercisePrompt(ex, lang) ?? '') ?? '', CKB_VOCABULARY, lang).map((w) => w.wordKu);

  it('accept every taught word that answers a typed prompt, in both languages', () => {
    const refused = asksForSorani.filter(isTyped).flatMap((ex) =>
      LANGS.flatMap((lang) =>
        rightAnswers(ex, lang)
          .filter((w) => !evaluateTypedAnswer(w, resolveTypedAnswer(ex, lang), { vocabulary: CKB_VOCABULARY }).correct)
          .map((w) => `${ex.id} (${lang}): ${w}`)));
    expect(refused).toEqual([]);
  });

  it('offer one right answer among the options', () => {
    const doubled = asksForSorani.filter((ex) => ex.options).flatMap((ex) =>
      LANGS.flatMap((lang) => {
        const { options, correct } = resolveChoices(ex, lang);
        const right = rightAnswers(ex, lang);
        return (options ?? []).filter((o) => right.includes(o) && !list(correct).includes(o)).map((o) => `${ex.id} (${lang}): ${o}`);
      }));
    expect(doubled).toEqual([]);
  });

  it('ask for the word their prompt means', () => {
    // "pain (in the body)" narrows a meaning; the word still has to carry the meaning itself.
    const bare = (s: string) => s.replace(/\s*\([^)]*\)/g, '').replace(/\?/g, '').trim().toLowerCase();
    const senses = (s: string) => s.split(/[,;]/).map(bare);
    const off = asksForSorani.flatMap((ex) =>
      LANGS.flatMap((lang) =>
        list(resolveTypedAnswer(ex, lang)).filter((ku) => {
          const word = wordOf(ku);
          const has = senses((lang === 'tr' ? word?.wordTr : word?.wordEn) ?? '');
          return !senses(quotedText(exercisePrompt(ex, lang) ?? '') ?? '').every((s) => has.includes(s));
        }).map((ku) => `${ex.id} (${lang}): ${ku}`)));
    expect(off).toEqual([]);
  });

  it('never ask for a spelling the dictionaries do not bear out', () => {
    const doubtful = CKB_VOCABULARY.filter((w) => w.awaitingReview !== undefined).map((w) => w.wordKu);
    expect(doubtful).toEqual([]);
    expect(exercises.filter(isTyped).filter((ex) => list(ex.correctAnswer).some((a) => doubtful.includes(a))).map((ex) => ex.id)).toEqual([]);
    expect(CKB_VOCABULARY.filter((w) => content.isAwaitingReview(w.id))).toEqual([]);
  });

  it('do not give the answer away as the only option with two meanings', () => {
    expect(checkOptionShapes(exercises)).toEqual([]);
  });

  it('say which pain they mean, so that derd is not a second right answer', () => {
    const pain = exercises.find((ex) => ex.id === 'ckb-l8_2-e5')!;
    expect(exercisePrompt(pain, 'en')).toContain('pain (in the body)');
    for (const lang of LANGS) {
      const answer = resolveTypedAnswer(pain, lang);
      expect(evaluateTypedAnswer('êş', answer, { vocabulary: CKB_VOCABULARY })).toMatchObject({ correct: true, exact: true });
      expect(evaluateTypedAnswer('derd', answer, { vocabulary: CKB_VOCABULARY }).correct).toBe(false);
    }
  });

  it('take both words for a street where the prompt fits both', () => {
    const street = content.getExercisesForLesson('ckb-l9_4').find((ex) => ex.id === 'ckb-l9_4-e5')!;
    const accepts = (typed: string, lang: Lang) => evaluateTypedAnswer(typed, resolveTypedAnswer(street, lang), { vocabulary: CKB_VOCABULARY }).correct;
    expect([accepts('şeqam', 'en'), accepts('kollan', 'en')]).toEqual([true, true]);
    // "cadde" is the broad street only; "sokak" is what kollan is taught as.
    expect([accepts('şeqam', 'tr'), accepts('kollan', 'tr')]).toEqual([true, false]);
  });
});

describe('Sorani words in Word Marathon', () => {
  /** Three nouns that mean nothing like the words under test, enough for a round to deal from. */
  const others = ['aw', 'kitêb', 'mar'];
  const glossOf = (ku: string, lang: Lang) => (lang === 'tr' ? wordOf(ku)!.wordTr! : wordOf(ku)!.wordEn);
  /** Every wrong meaning a word can be dealt in a round of these words, by steering the dice. */
  const wrongMeanings = (ku: string, round: string[], lang: Lang) => {
    const words = round.map((w) => wordOf(w)!);
    return new Set(words.flatMap((_, i) => {
      const dice = [0.9, 0.9, i / words.length];
      const card = makeRapidFireCard(wordOf(ku)!, lang, words, words, () => dice.shift()!);
      return card.isCandidateCorrect ? [] : [card.candidateMeaning];
    }));
  };

  it('are never dealt a meaning as wrong that the dictionaries give for them', () => {
    // çêşt is cooked food, zewî is earth as well as ground, and roj is the sun as well as the day.
    for (const [a, b] of [['çêşt', 'xorak'], ['çêşt', 'nan'], ['zewî', 'xak'], ['roj', 'xor']]) {
      for (const lang of LANGS) {
        for (const word of [a, b]) {
          const wrong = wrongMeanings(word, [a, b, ...others], lang);
          expect([word, lang, wrong]).toEqual([word, lang, new Set(others.map((w) => glossOf(w, lang)))]);
        }
      }
    }
  });
});

describe('words the dictionaries and the grammar write differently', () => {
  const withForms = CKB_VOCABULARY.filter((w) => w.alsoKu !== undefined);
  const served = lessons.flatMap((l) => content.getExercisesForLesson(l.id));

  it('teach the dictionary form', () => {
    const taught = {
      'ckb-v094': 'kitêb', 'ckb-v107': 'defter', 'ckb-v102': 'kewçik', 'ckb-v093': 'kursî', 'ckb-v127': 'nerm',
      'ckb-v123': 'kon', 'ckb-v070': 'bakûr', 'ckb-v071': 'başûr', 'ckb-v236': 'çîrok', 'ckb-v148': 'penîr',
      'ckb-v010': 'xêzan', 'ckb-v008': 'mindall', 'ckb-v089': 'jûr', 'ckb-v142': 'pêllaw', 'ckb-v274': 'pantoll',
      'ckb-v153': 'mîwe', 'ckb-v130': 'supas', 'ckb-v194': 'emrro', 'ckb-v271': 'heynî', 'ckb-v181': 'danîştin',
      'ckb-v273': 'xwêndinewe', 'ckb-v204': 'bêdeng', 'ckb-v209': 'çermeserî', 'ckb-v225': 'wane', 'ckb-v231': 'zanko',
      'ckb-v246': 'boçî',
    };
    expect(Object.keys(taught).map((id) => content.getVocabById(id)?.wordKu)).toEqual(Object.values(taught));
  });

  it('accept every other form when it is typed, and still show the taught one', () => {
    let tried = 0;
    for (const ex of served.filter(isTyped)) {
      const tree = exercises.find((e) => e.id === ex.id)!;
      for (const lang of LANGS) {
        const [asked] = list(resolveTypedAnswer(tree, lang));
        const answer = resolveTypedAnswer(ex, lang);
        expect([ex.id, list(answer)[0]]).toEqual([ex.id, asked]);
        for (const form of wordOf(asked)?.alsoKu ?? []) {
          tried += 1;
          expect({ id: ex.id, form, ...evaluateTypedAnswer(form, answer, { vocabulary: CKB_VOCABULARY }) }).toMatchObject({ id: ex.id, form, correct: true });
        }
      }
    }
    expect(tried).toBeGreaterThan(0);
  });

  it('keep the other forms out of everything a lesson shows', () => {
    const headwords = new Set(CKB_VOCABULARY.map((w) => w.wordKu));
    const others = withForms.flatMap((w) => w.alsoKu!);
    expect(others.filter((form) => headwords.has(form) || checkOrthography(form, SORANI_LATIN).length > 0)).toEqual([]);
    const shown = served.flatMap((ex) => [ex.questionKu, ...(ex.options ?? []), ...(ex.pairs ?? []).map((p) => p.ku)]);
    expect(shown.filter((text) => text !== undefined && others.includes(text))).toEqual([]);
  });

  it('name dictionaries that can be opened, and match their Arabic-script headword', () => {
    // Wiktionary writes the h with ھ, the other dictionaries and this app with ه; both are the same letter of the alphabet.
    const plain = (s: string) => s.normalize('NFC').replace(/ھ/g, 'ه');
    for (const word of CKB_VOCABULARY.filter((w) => w.dict)) {
      for (const ref of word.dict!) {
        const found = resolveHeadword(ref);
        expect({ ref, ok: found.ok }).toEqual({ ref, ok: true });
        if (!found.ok || !/[\u0600-\u06FF]/.test(found.headword)) continue;
        const written = plain(arabicForm(word));
        expect([word.wordKu, [written, ...written.split(' ')].includes(plain(found.headword))]).toEqual([word.wordKu, true]);
      }
    }
  });
});

describe('ll and rr', () => {
  it('are explained on the first card of a lesson that has them', () => {
    const cards = getCkbLessonTeachCards('ckb-l1_1');
    expect(cards[0]).toMatchObject({ ku: 'sllaw', note: DARK_L.en });
    expect(cards.filter((c) => c.note)).toHaveLength(1);
    for (const lesson of lessons) {
      const tr = getCkbLessonTeachCards(lesson.id, 'tr');
      for (const note of [DARK_L, TRILLED_R]) {
        const first = tr.find((c) => c.ku.includes(note.letters));
        expect(tr.filter((c) => c.note?.includes(note.tr))).toEqual(first ? [first] : []);
      }
    }
    expect(letterNotes('hellperrkê')).toEqual([DARK_L, TRILLED_R]);
    expect(letterNotes('nan')).toEqual([]);
  });

  it('are explained under every answer that has to be typed with them', () => {
    const typed = exercises.filter(isTyped).filter((ex) => /ll|rr/.test(list(ex.correctAnswer)[0]));
    expect(typed.length).toBeGreaterThan(0);
    for (const ex of typed) {
      const [note] = letterNotes(list(ex.correctAnswer)[0]);
      expect([ex.id, ex.explanation, ex.explanationTr]).toEqual([ex.id, note.en, note.tr]);
    }
  });

  it('a single letter stays wrong, and is told apart from any other mistake', () => {
    for (const [typed, answer] of [['awel', 'awell'], ['xelk', 'xellk'], ['sal', 'sall'], ['qul', 'qûll'], ['geran', 'gerran']]) {
      expect(evaluateTypedAnswer(typed, answer, { vocabulary: CKB_VOCABULARY })).toMatchObject({ correct: false, note: 'digraph', expected: answer });
    }
  });
});

// Spellings found as headwords in Wiktionary (Central Kurdish in the English
// edition, Soranî in the Kurdish one), as article titles in the Sorani
// Wikipedia, or in the dictionaries a word names in `dict`. The rules have to
// give each of them without help.
const ATTESTED = `
  sllaw سڵاو; awell ئاوەڵ; dost دۆست; mîwan میوان; erê ئەرێ; ne نە; baş باش; naw ناو;
  bawk باوک; dayk دایک; bira برا; xwişk خوشک; kurr کوڕ; kiç کچ; jin ژن; kes کەس;
  xêzan خێزان; mindall منداڵ; mam مام; law لاو; netewe نەتەوە; xellk خەڵک; newe نەوە; ser سەر; dill دڵ;
  çaw چاو; dest دەست; pê پێ; dem دەم; gwê گوێ; lût لووت; leş لەش; rû ڕوو; mil مل; şan شان;
  nexoş نەخۆش; sax ساغ; birîn برین; derman دەرمان; êş ئێش; xwên خوێن; mall ماڵ; derga دەرگا;
  pencere پەنجەرە; mêz مێز; kitêb کتێب; çira چرا; dîwar دیوار; qellem قەڵەم; kaxez کاغەز;
  agir ئاگر; çeqo چەقۆ; çingall چنگاڵ; lîwan لیوان; defter دەفتەر; berg بەرگ; kiras کراس;
  pêllaw پێڵاو; nan نان; aw ئاو; goşt گۆشت; mast ماست; xorak خۆراک; şîr شیر; gull گوڵ; ron ڕۆن;
  xwê خوێ; hengwîn هەنگوین; çêşt چێشت; hêlke هێلکە; çiya چیا; çom چۆم; dar دار; befr بەفر;
  baran باران; ba با; xor خۆر; mang مانگ; estêre ئەستێرە; zewî زەوی; berd بەرد; xak خاک;
  behar بەهار; hawîn هاوین; payiz پایز; zistan زستان; asman ئاسمان; hewr هەور; gurg گورگ;
  seg سەگ; merr مەڕ; bizin بزن; esp ئەسپ; ballinde باڵندە; mar مار; pişîle پشیلە; rêwî ڕێوی;
  ker کەر; manga مانگا; mirîşk مریشک; wiştir وشتر; sûr سوور; reş ڕەش; sewz سەوز; zerd زەرد;
  spî سپی; şîn شین; gewre گەورە; biçûk بچووک; germ گەرم; sard سارد; berz بەرز; qûll قووڵ;
  dirêj درێژ; kurt کورت; nwê نوێ; kon کۆن; pak پاک; cwan جوان; giran گران; yek یەک; dû دوو;
  sê سێ; çwar چوار; pênc پێنج; şeş شەش; hewt حەوت; heşt هەشت; no نۆ; de دە; bîst بیست; sî سی;
  çil چل; sed سەد; hezar هەزار; roj ڕۆژ; şew شەو; hefte هەفتە; sall ساڵ; seat سەعات;
  beyanî بەیانی; êware ئێوارە; êsta ئێستا; dwênê دوێنێ; zû زوو; direng درەنگ; hemîşe هەمیشە;
  şemme شەممە; çûn چوون; hatin هاتن; dîtin دیتن; xwardin خواردن; xwardinewe خواردنەوە;
  zanîn زانین; wîstin ویستن; kirdin کردن; man مان; bûn بوون; dan دان; girtin گرتن;
  nûsîn نووسین; bîstin بیستن; twanîn توانین; kirdinewe کردنەوە; mirdin مردن; jiyan ژیان;
  kewtin کەوتن; danîştin دانیشتن; tirsan ترسان; gerran گەڕان; xwêndinewe خوێندنەوە; birsî برسی;
  mandû ماندوو; tûrre تووڕە; bêdeng بێدەنگ; ewîn ئەوین; hîwa هیوا; derd دەرد;
  çermeserî چەرمەسەری; şar شار; gund گوند; willat وڵات; qutabxane قوتابخانە;
  kurdistan کوردستان; şeqam شەقام; dûr دوور; nizîk نزیک; minare منارە; mamosta مامۆستا;
  qutabî قوتابی; ziman زمان; newroz نەورۆز; hellperrkê هەڵپەڕکێ; goranî گۆرانی; azadî ئازادی;
  kurd کورد; kurdî کوردی; mêjû مێژوو; edebiyat ئەدەبیات; ew ئەو; çi چی; kê کێ; çon چۆن; ke کە;
  bellam بەڵام; be بە; le لە; hemû هەموو; min من; to تۆ; ême ئێمە; êwe ئێوە; ewan ئەوان;
  penîr پەنیر; gwêreke گوێرەکە; mêrûle مێروولە; bakûr باکوور; başûr باشوور; çîrok چیرۆک; şorriş شۆڕش;
  nerm نەرم; kewçik کەوچک; kursî کورسی; gutin گوتن; şitin شتن; demerqopan دەمەرقۆپان; xoşhall خۆشحاڵ;
  pertûk پەرتووک; pantoll پانتۆڵ; kollan کۆڵان;
  heynî هەینی; jûr ژوور; zanko زانکۆ; wane وانە; supas سوپاس; mîwe میوە; emrro ئەمڕۆ; boçî بۆچی`;

// Found in the dictionaries at lex.vejin.net, in Wiktionary or, for qise-kirdin,
// in the school books, where the letter rules alone give something else.
const CORRECTED: Record<string, string> = {
  'roj baş': 'ڕۆژباش',
  hewşe: 'حەوشە',
  'xoş-wîstin': 'خۆشویستن',
  'fêr-bûn': 'فێربوون',
  'qise-kirdin': 'قسەکردن',
};

describe('the Arabic-script forms', () => {
  it('are the dictionary spellings, from the letter rules alone', () => {
    const rows = ATTESTED.trim().split(/;\s*/).map((row) => row.split(' ') as [string, string]);
    expect(rows.length).toBeGreaterThanOrEqual(200);
    expect(rows.map(([ku]) => `${ku} ${toArabicScript(wordOf(ku)!.from)}`)).toEqual(rows.map((row) => row.join(' ')));
  });

  it('follow the dictionary where the rules do not reach it', () => {
    for (const [ku, arab] of Object.entries(CORRECTED)) {
      const word = wordOf(ku)!;
      expect(arabicForm(word)).toBe(arab.normalize('NFC'));
      expect(toArabicScript(word.from)).not.toBe(arabicForm(word));
    }
  });

  it('stand on every card', () => {
    for (const lesson of lessons) {
      expect(getCkbLessonTeachCards(lesson.id).filter((c) => !c.arab).map((c) => c.ku)).toEqual([]);
    }
    const card = lessons.flatMap((l) => getCkbLessonTeachCards(l.id)).find((c) => c.ku === 'cwan');
    expect(card).toMatchObject({ arab: 'جوان' });
    expect(card!.awaitingReview).toBeFalsy();
  });

  it('reach the screens through the track, and only the Sorani one', () => {
    expect(content.getArabicForm(wordOf('nan')!.id)).toBe('نان');
    expect(content.getArabicForm('no-such-id')).toBeUndefined();
    const kurmanji = getTrack('kmr').content;
    expect(kurmanji.vocabulary.some((w) => kurmanji.getArabicForm(w.id) !== undefined || kurmanji.isAwaitingReview(w.id))).toBe(false);
  });

  it('use Sorani letters only, and an unknown character is refused', () => {
    const letters = /^[ئابپتجچحخدرڕزژسشعغفڤقکگلڵمنهەوۆیێ ]+$/;
    expect(CKB_VOCABULARY.map((w) => arabicForm(w)).filter((a) => !letters.test(a))).toEqual([]);
    expect(() => toArabicScript('x')).toThrow(/no rule/);
  });
});

describe('Sorani texts a learner reads', () => {
  it('hold no editing notes', () => {
    const texts = [
      ...CKB_COURSES.flatMap((c) => [c.title, c.description, c.titleTr, c.descriptionTr]),
      ...CKB_COURSES.flatMap((c) => c.units.flatMap((u) => [u.title, u.description, u.titleTr, u.descriptionTr])),
      ...lessons.flatMap((l) => [l.title, l.titleTr]),
      ...exercises.flatMap((ex) => [ex.questionEn, ex.questionTr, ex.explanation, ex.explanationTr]),
    ];
    expect(texts.filter((t) => t && /Thackston|THK06|glossary|headword|corpus|\bp\. ?\d/i.test(t))).toEqual([]);
  });

  it('do not promise sentences the course does not have', () => {
    const joined = CKB_COURSES.flatMap((c) => [c.title, c.description, c.titleTr, c.descriptionTr]).join(' ');
    expect(joined).not.toMatch(/sentence|cümle/i);
  });

  it('carry no hyphen from the book in an interface word', () => {
    expect(Object.entries(CKB_CHROME_SLOTS).filter(([, slot]) => slot.text?.includes('-')).map(([key]) => key)).toEqual([]);
  });

  it('greet at every part of the day', () => {
    const taught = resolveChrome(chrome);
    expect([8, 14, 20].map((hour) => homeGreeting(taught, hour))).toEqual([
      { taught: 'Beyanît baş', key: 'morning' },
      { taught: 'Roj baş', key: 'afternoon' },
      { taught: 'Êwaret baş', key: 'evening' },
    ]);
  });
});
