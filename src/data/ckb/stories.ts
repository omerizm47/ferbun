// Fêrbûn: the Sorani stories corpus. One story so far, and it is the first
// Sorani prose this app ships: every Sorani string before it was a single word,
// a label or an exercise built out of single words.
// Source: Thackston, W. M., "Sorani Kurdish: A Reference Grammar with Selected
// Readings", declared as THK06 in src/data/sources.ts.
//
// WHY THIS FILE NEEDED A NEW RULE. An exercise answers to LEX-01: every taught
// token in one is a headword ../vocabulary.ts already cites. A story cannot,
// and the reason is grammatical rather than editorial. The headwords are the
// lexical form of each word, "the form in which a noun is given in a
// vocabulary list or dictionary" (§ 1, THK06:8). Every construction that turns
// words into a sentence attaches something to that form: the copula is a set of
// enclitics (§ 15, THK06:25), the present tense is a prefix and a suffix on a
// stem (§ 17, THK06:26), "the" is a suffix on the noun (§ 3, THK06:9), and the
// attributive adjective needs a linking vowel (§ 7, THK06:11). None of those
// affixed forms is a headword, and no glossary could list them. Under LEX-01
// read literally, no list of headwords can produce one sentence.
//
// SO A STORY TOKEN IS ONE OF TWO THINGS, AND NEVER A THIRD.
//   (a) a headword of ./vocabulary.ts, exactly as an exercise token is; or
//   (b) a declared derivation: an inflected form recorded in DERIVATIONS below
//       with the headword it is built on, the section that forms it, and
//       Thackston's transcription it converts from.
// An inflected form that appears in the prose without a declaration fails
// LEX-02 exactly as an untaught word fails LEX-01. That is the whole point of
// the list: it is a declaration, not an escape hatch. A declaration naming a
// base that is no headword fails (DRV-01), naming a section this story does not
// declare fails (DRV-02), and one that no sentence actually uses fails (DRV-03),
// so the list cannot quietly pre-authorise forms.
//
// The mechanism is the one ./chrome.ts already set for hellbijêre and
// wergêrre: an authored arm carrying a note that names the section for the rule
// and the page for the stem. This extends it rather than opening a second way
// past the citation rule.
//
// WHAT NO CHECK HERE ESTABLISHES. The prose is composed for this app. No page
// of Thackston prints it, no other source prints it, and no native speaker has
// read it. What is checked is that every word is either cited or derived by a
// stated rule, that the derivation converts to the spelling shipped, and that
// each section quoted says on its page what this file claims it says. Whether
// the result is what a Sorani speaker would write is a question only a speaker
// can answer, and the answer is not known.

import type { ComprehensionQuestion, Story, StoryWord } from '../stories';

/**
 * A numbered section of Thackston's grammar that this story leans on, with the
 * sentences licensing that use quoted verbatim. Each quote carries its own
 * page, because a section can run over a page break: § 17 states the rule on
 * p. 26 and names the modal prefix on p. 27.
 */
export interface GrammarSection {
  /** Thackston's section number, as he prints it. */
  id: string;
  /** His section title, verbatim. */
  title: string;
  /** The sentences relied on, each verbatim and each with the page printing it. */
  quotes: { src: string; text: string }[];
}

/**
 * One inflected form the prose uses, declared with everything needed to check
 * it: the base it is built on, the section that forms it, and the transcription
 * the shipped spelling is derived from rather than typed.
 */
export interface StoryDerivation {
  /** The taught form exactly as the prose spells it, in the THK06:88 alphabet. */
  form: string;
  /** The headword it is built on. Must be one of ./vocabulary.ts. */
  base: string;
  /** The section forming it. Must be one of this story's declared sections. */
  section: string;
  /**
   * Thackston's transcription of `form`. The self-check runs
   * toHawar(stripStress(from)) and requires it to equal `form`, so no derived
   * spelling in this file is typed by hand.
   */
  from: string;
  /** What the affix adds, in English. */
  gloss: string;
  /** How the form is built, and what about it is not proven. */
  note: string;
  /**
   * A form Thackston prints that shows this same rule applied. Optional: most
   * of these forms are not printed anywhere, which is why they are derived.
   * `npm run verify-citations` looks for `from` on `src`.
   */
  witness?: { src: string; from: string; note: string };
}

/** A Story plus the three things an authored Sorani story has to answer for. */
export interface SoraniStory extends Story {
  sections: GrammarSection[];
  derivations: StoryDerivation[];
  /** The provenance claim, carried with the data rather than left in a comment. */
  note: string;
}

// These sections, and no more. Every extra construction is another claim about a
// language no one here speaks, so the prose uses the fewest that produce
// readable sentences.
export const CKB_STORY_SECTIONS: GrammarSection[] = [
  {
    id: '\u00A7 1',
    title: 'The Absolute State of the Noun',
    quotes: [
      {
        src: 'THK06:8',
        text:
          'A Kurdish noun in the absolute state, i.e. without any ending of any kind, gives a generic ' +
          'sense of the noun.',
      },
    ],
  },
  {
    id: '\u00A7 3',
    title: 'The Definite State',
    quotes: [
      {
        src: 'THK06:9',
        text:
          'Singular nouns are made definite (\u2018the\u2019) by adding the suffix -(a)k\u00E1 (i.e. -ak\u00E1 after ' +
          'consonants, u, e, and \u00EE, and -k\u00E1 after the vowels a, \u00E2, and o).',
      },
    ],
  },
  {
    id: '\u00A7 7',
    title: 'Attributive Adjectives with Demonstratives and Definites: The Close Iz\u00E2fa Construction',
    quotes: [
      {
        src: 'THK06:11',
        text: 'the linking vowel changes to a',
      },
    ],
  },
  {
    id: '\u00A7 12',
    title: 'Cardinal Numbers',
    quotes: [
      {
        src: 'THK06:17',
        text:
          'All words having to do with time and instance follow the cardinal number immediately in the ' +
          'absolute state:',
      },
    ],
  },
  {
    id: '\u00A7 14',
    title: 'Prepositions, Postpositions, Circumpositions',
    quotes: [
      {
        src: 'THK06:20',
        text:
          'The postpositional element does not usually, in and of itself, add anything substantial to ' +
          'the meaning of the prepositional phrase',
      },
      {
        src: 'THK06:20',
        text:
          'with the important exception of la\u2026d\u00E2 \u2018in, at\u2019 and la\u2026awa \u2018from,\u2019 where the ' +
          'postpositions define the meaning of la',
      },
    ],
  },
  {
    id: '\u00A7 15',
    title: 'Present Copulas',
    quotes: [
      {
        src: 'THK06:25',
        text: 'The present-tense copulas (\u2018am, is, are\u2019) consist of the following enclitics:',
      },
    ],
  },
  {
    id: '\u00A7 17',
    title: 'The Present Habitual/Progressive',
    quotes: [
      {
        src: 'THK06:26',
        text:
          'It is formed from the present stem of the verb with a prefixed modal marker, which receives ' +
          'the stress, and the following suffixed personal endings.',
      },
      {
        src: 'THK06:27',
        text:
          'The modal prefix in Sulaymani Kurdish is \u00E1-; in most other dialects the modal prefix is ' +
          'd\u00E1-.',
      },
    ],
  },
];

// Written once, because it is true of every copula row below and repeating it
// twelve times would bury it. Thackston prints the copula forms with an acute on
// the stem, kúrda, because the enclitic is unstressed and the stress stays where
// the bare word had it. The `from` fields here carry no acute: stripStress()
// removes it before conversion anyway, and for a stem of more than one syllable
// this file does not know which syllable it would fall on, so writing one would
// be an invention rather than a transcription.
const UNSTRESSED = 'No acute is written: the mark is stress (THK06:3, THK06:4), it is stripped before conversion, and guessing where it falls on a longer stem would be an invention.';

const COPULA = (base: string, gloss: string, shape: 'postconsonantal' | 'postvocalic'): string =>
  `The 3rd-person singular present copula, the ${shape} -${shape === 'postvocalic' ? 'ya' : 'a'} of the ` +
  `\u00A7 15 table (THK06:25), attached to ${base} "${gloss}" in the absolute state (\u00A7 1, THK06:8). ` +
  `${UNSTRESSED}`;

// p. 9 prints the suffix with its own stress, py\u00E2wak\u00E1, so these rows can carry it.
const DEFINITE = (base: string, gloss: string, after: 'consonant' | 'vowel'): string =>
  `The definite singular of \u00A7 3 (THK06:9): -${after === 'vowel' ? 'k\u00E1' : 'ak\u00E1'} after a ${after}, on ` +
  `${base} "${gloss}".`;

const DEFINITE_COPULA = (base: string, gloss: string, after: 'consonant' | 'vowel'): string =>
  `The 3rd-person singular present copula, the postvocalic -ya of the \u00A7 15 table (THK06:25), on the definite ` +
  `form of ${base} "${gloss}", which \u00A7 3 (THK06:9) ends in -${after === 'vowel' ? 'k\u00E1' : 'ak\u00E1'}. ${UNSTRESSED}`;

// The present stem is the one fact about a Sorani verb that the infinitive does
// not give and the glossary does not print beside every entry. Both verbs used
// here are the two \u00A7 17 conjugates in full at THK06:27, "examples are -ch- 'go'
// and -n\u00FBs- 'write'", so the stem is read off the page rather than guessed, and
// no third verb appears in the prose for exactly that reason.
const PRESENT = (infinitive: string, stem: string, gloss: string): string =>
  `Present habitual, 3rd person singular: the modal prefix d\u00E1- and the ending -e on the present stem ` +
  `-${stem}- (\u00A7 17, THK06:26 and THK06:27). THK06:27 names that stem for ${infinitive} "${gloss}" in its own ` +
  `worked paradigm, so it is not inferred from the infinitive. The inherent (t) THK06:26 calls ` +
  `"characteristic of literary Kurdish and seldom appears in the more informal spoken language" is not written. ` +
  `${UNSTRESSED}`;

const LINKED = (base: string, gloss: string): string =>
  `${base} "${gloss}" with the linking vowel a of \u00A7 7 (THK06:11), which joins a noun to its adjective when the two ` +
  'together are definite; the definite suffix then stands on the adjective. THK06:14 prints both this order and the ' +
  'one with the suffix on the noun. This is the usual one: MacKenzie calls it essential in a definite phrase ' +
  '(Kurdish Dialect Studies I, \u00A7 185), Abdulla and McCarus teach it (Kurdish Basic Course, p. 121), and the school ' +
  'books of the Kurdistan Region write it. Thackston sets the vowel off with a space; the Arabic script writes it ' +
  'onto the noun, and so does this file.';

export const CKB_STORY_DERIVATIONS: StoryDerivation[] = [
  {
    form: 'gundeke', base: 'gund', section: '\u00A7 3', from: 'gundak\u00E1',
    gloss: 'the village', note: DEFINITE('gund', 'village', 'consonant'),
    witness: {
      src: 'THK06:9', from: 'py\u00E2wak\u00E1',
      note: 'THK06:9 prints the suffix after a consonant in py\u00E2wak\u00E1 "the man".',
    },
  },
  {
    form: 'ki\u00E7eke', base: 'ki\u00E7', section: '\u00A7 3', from: 'kichak\u00E1',
    gloss: 'the girl', note: DEFINITE('kich', 'girl, daughter', 'consonant'),
  },
  {
    form: 'qutabxaneke', base: 'qutabxane', section: '\u00A7 3', from: 'qut\u00E2bkh\u00E2nak\u00E1',
    gloss: 'the school', note: DEFINITE('qut\u00E2bkh\u00E2na', 'school', 'vowel'),
    witness: {
      src: 'THK06:9', from: 'n\u00E2mak\u00E1',
      note: 'THK06:9 prints the suffix after a final -a in n\u00E2mak\u00E1 "the letter".',
    },
  },
  {
    form: 'mamostake', base: 'mamosta', section: '\u00A7 3', from: 'm\u00E2most\u00E2k\u00E1',
    gloss: 'the teacher', note: DEFINITE('m\u00E2most\u00E2', 'teacher', 'vowel'),
    witness: {
      src: 'THK06:9', from: 'darg\u00E2k\u00E1',
      note: 'THK06:9 prints the suffix after a final -\u00E2 in darg\u00E2k\u00E1 "the door".',
    },
  },
  {
    form: 'malle', base: 'mall', section: '\u00A7 7', from: 'm\u00E2\u0142a',
    gloss: 'the house (linked to its adjective)', note: LINKED('m\u00E2\u0142', 'house, home'),
    witness: {
      src: 'THK06:14', from: 'kt\u00E2w a gawrak\u00E1',
      note: 'THK06:14 prints the same construction with the same adjective, kt\u00E2w a gawrak\u00E1 "the big book".',
    },
  },
  {
    form: 'gewreke', base: 'gewre', section: '\u00A7 3', from: 'gawrak\u00E1',
    gloss: 'big, with the definite suffix', note: DEFINITE('gawra', 'large, big, great', 'vowel') + ' It stands on the adjective and makes the whole phrase definite (\u00A7 7, THK06:11).',
    witness: {
      src: 'THK06:14', from: 'gawrak\u00E1',
      note: 'THK06:14 prints this form itself, in kt\u00E2w a gawrak\u00E1 "the big book".',
    },
  },
  {
    form: 'kit\u00EAbe', base: 'kit\u00EAb', section: '\u00A7 7', from: 'kiteba',
    gloss: 'the book (linked to its adjective)', note: LINKED('kiteb', 'book'),
    witness: {
      src: 'THK06:14', from: 'kt\u00E2w a gawrak\u00E1',
      note: 'THK06:14 prints the same construction on its own form of the word, kt\u00E2w a gawrak\u00E1 "the big book".',
    },
  },
  {
    form: 'nw\u00EAyeke', base: 'nw\u00EA', section: '\u00A7 3', from: 'nweyak\u00E1',
    gloss: 'new, with the definite suffix',
    note:
      'The definite singular of \u00A7 3 (THK06:9), -ak\u00E1 after e, on nwe "new", standing on the adjective as in ' +
      'gewreke above. The y between the two vowels is not in \u00A7 3: it is how the school books of the Kurdistan Region ' +
      'write the word, \u0646\u0648\u06CE\u06CC\u06D5\u06A9\u06D5, and the usual form in print. The form without it also occurs.',
  },
  {
    form: 'bi\u00E7\u00FBke', base: 'bi\u00E7\u00FBk', section: '\u00A7 15', from: 'bich\u00FBka',
    gloss: 'is small', note: COPULA('bich\u00FBk', 'small, little', 'postconsonantal'),
  },
  {
    form: 'gundekeye', base: 'gund', section: '\u00A7 15', from: 'gundakaya',
    gloss: 'is the village', note: DEFINITE_COPULA('gund', 'village', 'consonant'),
  },
  {
    form: 'mallekeye', base: 'mall', section: '\u00A7 15', from: 'm\u00E2\u0142akaya',
    gloss: 'is the house', note: DEFINITE_COPULA('m\u00E2\u0142', 'house, home', 'consonant'),
  },
  {
    form: 'qutabxanekeye', base: 'qutabxane', section: '\u00A7 15', from: 'qut\u00E2bkh\u00E2nakaya',
    gloss: 'is the school',
    note:
      DEFINITE_COPULA('qut\u00E2bkh\u00E2na', 'school', 'vowel') +
      ' Thackston\'s own postvocalic example is l\u2019er\u00E1ya "s/he is here" (THK06:25).',
  },
  {
    form: 'kurde', base: 'kurd', section: '\u00A7 15', from: 'kurda',
    gloss: 'is Kurdish', note: COPULA('kurd', 'Kurd', 'postconsonantal'),
    witness: {
      src: 'THK06:25', from: 'k\u00FArda',
      note: 'THK06:25 prints this form itself, glossed "s/he is Kurdish", as the worked example of \u00A7 15.',
    },
  },
  {
    form: 'roje', base: 'roj', section: '\u00A7 15', from: 'rozha',
    gloss: 'is (a) day', note: COPULA('rozh', 'day', 'postconsonantal'),
  },
  {
    form: 'ba\u015Fe', base: 'ba\u015F', section: '\u00A7 15', from: 'b\u00E2sha',
    gloss: 'is good', note: COPULA('b\u00E2sh', 'good', 'postconsonantal'),
  },
  {
    form: 'xo\u015Fhalle', base: 'xo\u015Fhall', section: '\u00A7 15', from: 'khosh\u1E25\u00E2\u0142a',
    gloss: 'is happy', note: COPULA('khosh\u1E25\u00E2\u0142', 'happy, pleased', 'postconsonantal'),
  },
  {
    form: 'de\u00E7\u00EA', base: '\u00E7\u00FBn', section: '\u00A7 17', from: 'dache',
    gloss: 'goes', note: PRESENT('ch\u00FBn', 'ch', 'to go'),
    witness: {
      src: 'THK06:27', from: 'd\u00E1che',
      note: 'THK06:27 prints this form itself in the ch\u00FBn paradigm, in the third-person singular row.',
    },
  },
  {
    form: 'den\u00FBs\u00EA', base: 'n\u00FBs\u00EEn', section: '\u00A7 17', from: 'dan\u00FBse',
    gloss: 'writes', note: PRESENT('n\u00FBs\u00EEn', 'n\u00FBs', 'to write'),
    witness: {
      src: 'THK06:27', from: 'd\u00E1n\u00FBset',
      note:
        'THK06:27 prints the literary third-person singular with the inherent t. The taught form drops it, ' +
        'which THK06:26 licenses in as many words, and the bare d\u00E1n\u00FBse is on the page too but only ' +
        'against a glyph the extractor reads as a letter, so the form with the t is what this check can look for.',
    },
  },
];

const STORY_NOTE =
  'The prose is composed for this app. No page of Thackston prints it, no other source prints it, and no ' +
  'native speaker has read it. What is checked is that every taught token is a headword of the vocabulary ' +
  'or a form declared in `derivations` with its base, its section and the transcription it converts from; ' +
  'that each section quoted says on its page what this file claims it says; and that every shipped spelling ' +
  'is the THK06:88 conversion table\u2019s output on that transcription rather than typed by hand. ' +
  'FOUR THINGS A READER SHOULD WEIGH THAT NO CHECK HERE SETTLES. ' +
  '(1) "The" is the suffix -(a)k\u00E1 of \u00A7 3 (THK06:9), put on each noun by rule. Beside an adjective it stands on ' +
  'the adjective, and the noun takes the linking vowel of \u00A7 7 (THK06:11): the usual order, though the table at ' +
  'THK06:14 prints the other one too. ' +
  '(2) A bare le is left open by \u00A7 14 (THK06:20): it is the postposition that fixes the sense between ' +
  '"in" and "from", and there is none here, so each le is read from context. ' +
  '(3) The word order, subject then prepositional phrase then verb, is copied from a printed example ' +
  '(pirsy\u00E2r\u00E8k la min d\u00E1k\u00E2, THK06:22) rather than from any rule Thackston states. ' +
  '(4) zor before an adjective is his "zor khosh" at THK06:180; the glossary gives zor as "very" ' +
  '(THK06:239), but the ordering is copied from that example, not stated anywhere.';

// One story, deliberately the shape of the easiest Kurmanji one: ten sentences,
// none longer than four words, all third person. One constraint on the content
// came out of the corpus rather than out of taste. The indefinite enclitic -(y)èk
// (§ 2, THK06:8) carries a vowel with no row in the THK06:88 conversion table, so
// it cannot be spelled in this alphabet at all: there is no "a house" in this
// file, only the definite and the absolute state.
const CKB_STORY_1: SoraniStory = {
  id: 'ckb-s1',
  title: 'Ki\u00E7eke u Qutabxaneke',
  titleEn: 'The Girl and the School',
  titleTr: 'K\u0131z ve Okul',
  level: 'beginner',
  description: 'A village, a house, a school and a girl who goes and writes. Ten sentences, none longer than four words.',
  descriptionTr: 'Bir k\u00F6y, bir ev, bir okul ve giden, yazan bir k\u0131z. On c\u00FCmle, hi\u00E7biri d\u00F6rt kelimeden uzun de\u011Fil.',
  icon: 'school',
  accent: '#3F6F5B',
  paragraphs: [
    [
      { ku: 'Gundeke', en: 'the village', tr: 'k\u00F6y' },
      {
        ku: 'bi\u00E7\u00FBke.', en: 'small + is.', tr: 'k\u00FC\u00E7\u00FCk + \u2026t\u00FCr.',
        sentence: { en: 'The village is small.', tr: 'K\u00F6y k\u00FC\u00E7\u00FCk.' },
      },
      { ku: 'Malle', en: 'house (linked to the adjective)', tr: 'ev (s\u0131fata ba\u011Fl\u0131)' },
      { ku: 'gewreke', en: 'big + the', tr: 'b\u00FCy\u00FCk + belirli eki' },
      { ku: 'le', en: 'in', tr: '\u2026de' },
      {
        ku: 'gundekeye.', en: 'the village + is.', tr: 'k\u00F6y + \u2026d\u00FCr.',
        sentence: { en: 'The big house is in the village.', tr: 'B\u00FCy\u00FCk ev k\u00F6yde.' },
      },
    ],
    [
      { ku: 'Ki\u00E7eke', en: 'the girl', tr: 'k\u0131z' },
      { ku: 'le', en: 'in', tr: '\u2026de' },
      {
        ku: 'mallekeye.', en: 'the house + is.', tr: 'ev + \u2026dir.',
        sentence: { en: 'The girl is in the house.', tr: 'K\u0131z evde.' },
      },
      { ku: 'Ew', en: 'she', tr: 'o' },
      {
        ku: 'kurde.', en: 'Kurdish + is.', tr: 'K\u00FCrt + \u2026t\u00FCr.',
        sentence: { en: 'She is Kurdish.', tr: 'O K\u00FCrt.' },
      },
    ],
    [
      { ku: 'Qutabxaneke', en: 'the school', tr: 'okul' },
      { ku: 'le', en: 'in', tr: '\u2026de' },
      {
        ku: 'gundekeye.', en: 'the village + is.', tr: 'k\u00F6y + \u2026d\u00FCr.',
        sentence: { en: 'The school is in the village.', tr: 'Okul k\u00F6yde.' },
      },
      { ku: 'Mamostake', en: 'the teacher', tr: '\u00F6\u011Fretmen' },
      { ku: 'le', en: 'at', tr: '\u2026de' },
      {
        ku: 'qutabxanekeye.', en: 'the school + is.', tr: 'okul + \u2026dur.',
        sentence: { en: 'The teacher is at the school.', tr: '\u00D6\u011Fretmen okulda.' },
      },
    ],
    [
      { ku: 'Hefte', en: 'week', tr: 'hafta' },
      { ku: 'hewt', en: 'seven', tr: 'yedi' },
      {
        ku: 'roje.', en: 'day + is.', tr: 'g\u00FCn + \u2026d\u00FCr.',
        sentence: { en: 'A week is seven days.', tr: 'Bir hafta yedi g\u00FCnd\u00FCr.' },
      },
      { ku: 'Ki\u00E7eke', en: 'the girl', tr: 'k\u0131z' },
      { ku: 'de\u00E7\u00EA', en: 'goes', tr: 'gider' },
      { ku: 'u', en: 'and', tr: 've' },
      {
        ku: 'den\u00FBs\u00EA.', en: 'writes.', tr: 'yazar.',
        sentence: { en: 'The girl goes and writes.', tr: 'K\u0131z gider ve yazar.' },
      },
    ],
    [
      { ku: 'Kit\u00EAbe', en: 'book (linked to the adjective)', tr: 'kitap (s\u0131fata ba\u011Fl\u0131)' },
      { ku: 'nw\u00EAyeke', en: 'new + the', tr: 'yeni + belirli eki' },
      { ku: 'zor', en: 'very', tr: '\u00E7ok' },
      {
        ku: 'ba\u015Fe.', en: 'good + is.', tr: 'iyi + \u2026dir.',
        sentence: { en: 'The new book is very good.', tr: 'Yeni kitap \u00E7ok iyi.' },
      },
      { ku: 'Ki\u00E7eke', en: 'the girl', tr: 'k\u0131z' },
      {
        ku: 'xo\u015Fhalle.', en: 'happy + is.', tr: 'mutlu + \u2026dur.',
        sentence: { en: 'The girl is happy.', tr: 'K\u0131z mutlu.' },
      },
    ],
  ] as StoryWord[][],
  comprehensionQuestions: [
    {
      question: 'Where is the big house?',
      options: ['In the village', 'In the city', 'On the mountain', 'By the river'],
      correctAnswer: 'In the village',
      questionTr: 'B\u00FCy\u00FCk ev nerede?',
      optionsTr: ['K\u00F6yde', '\u015Eehirde', 'Da\u011Fda', 'Nehir kenar\u0131nda'],
      correctAnswerTr: 'K\u00F6yde',
    },
    {
      question: 'Who is at the school?',
      options: ['The teacher', 'The mother', 'The father', 'The doctor'],
      correctAnswer: 'The teacher',
      questionTr: 'Okulda kim var?',
      optionsTr: ['\u00D6\u011Fretmen', 'Anne', 'Baba', 'Doktor'],
      correctAnswerTr: '\u00D6\u011Fretmen',
    },
    {
      question: 'How many days does the story say a week has?',
      options: ['Seven', 'Two', 'Ten', 'Twenty'],
      correctAnswer: 'Seven',
      questionTr: 'Hik\u00E2yeye g\u00F6re bir haftada ka\u00E7 g\u00FCn var?',
      optionsTr: ['Yedi', '\u0130ki', 'On', 'Yirmi'],
      correctAnswerTr: 'Yedi',
    },
  ] as ComprehensionQuestion[],
  sections: CKB_STORY_SECTIONS,
  derivations: CKB_STORY_DERIVATIONS,
  note: STORY_NOTE,
};

export const CKB_STORIES: SoraniStory[] = [CKB_STORY_1];

export const getCkbStoryById = (id: string): SoraniStory | undefined =>
  CKB_STORIES.find((story) => story.id === id);
