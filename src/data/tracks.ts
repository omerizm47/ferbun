// Fêrbûn track registry. One entry per taught variety: the content modules it
// draws on, the validation policy it answers to, and the script it is written
// in. Adding a variety means adding an entry here, not teaching a screen a new
// id.
// This file holds no taught content of its own. Kurmanji binds the shipped data
// modules straight through, unchanged. Sorani binds its own vocabulary, course
// tree, exercises, teach cards and first story; its orthography contract is
// Thackston's conversion table (THK06:88), carried in SORANI_LATIN. Endonyms are
// written in the Hawar alphabet with accented letters escaped, so a lookalike
// cannot be pasted in unnoticed; they are display labels, not speaker-reviewed
// learner content.
// Script is a stored field and is never inferred from the id, so an
// Arabic-script Sorani is a second script on the same track id.

import { KMR_CHROME, TaughtChrome, withCapital } from './chrome';
import { arabicForm } from './ckb/arabic-script';
import { CKB_CHROME } from './ckb/chrome';
import { CKB_COURSES, getCkbTotalLessons } from './ckb/courses';
import { getCkbExercisesForLesson, getCkbOrderedExercisesForLesson } from './ckb/exercises';
import { CKB_STORIES, getCkbStoryById } from './ckb/stories';
import { getCkbLessonTeachCards } from './ckb/teach';
import {
  CKB_VOCABULARY,
  CKB_VOCAB_THEMES,
  getCkbVocabById,
  getCkbVocabByTheme,
} from './ckb/vocabulary';
import { courses, getCourseById, getLessonById, getTotalLessons, getUnitById } from './courses';
import {
  TeachCard,
  getExercisesForLesson,
  getLessonTeachCards,
  getOrderedExercisesForLesson,
} from './exercises';
import { KMR_RECORDINGS, Recording } from './recordings';
import { Story, getStoryById, stories } from './stories';
import type { Course, Exercise, Lesson, Unit, VocabWord } from './types';
import { CKB_POLICY, KMR_POLICY, TrackPolicy } from './validate';
import { VOCAB_THEMES, VocabTheme, getVocabById, getVocabByTheme, vocabulary } from './vocabulary';
import type { Lang } from '../i18n/types';

export type TrackId = 'kmr' | 'ckb';

export type ScriptId = 'latn' | 'arab';

/** A teach card, with what a track may add to the word and its meaning. */
export interface TrackTeachCard extends TeachCard {
  /** The word in the script its readers use every day, where the app teaches it in another. */
  arab?: string;
  /** A sentence about the letters of the word, in the learner's bridge language. */
  note?: string;
  /** The entry still has to be confirmed; see isAwaitingReview. */
  awaitingReview?: boolean;
}

/** Everything the screens read from a track's corpus, and nothing more. */
export interface TrackContent {
  courses: Course[];
  stories: Story[];
  vocabulary: VocabWord[];
  vocabThemes: VocabTheme[];
  getCourseById: (id: string) => Course | undefined;
  getUnitById: (unitId: string) => Unit | undefined;
  getLessonById: (lessonId: string) => Lesson | undefined;
  getTotalLessons: () => number;
  getStoryById: (id: string) => Story | undefined;
  getVocabByTheme: (theme: string) => VocabWord[];
  getVocabById: (id: string) => VocabWord | undefined;
  getExercisesForLesson: (lessonId: string) => Exercise[];
  getOrderedExercisesForLesson: (lessonId: string) => Exercise[];
  getLessonTeachCards: (lessonId: string, lang?: Lang) => TrackTeachCard[];
  /** A vocabulary word in the Arabic-based script, or undefined where the track has no such form. */
  getArabicForm: (vocabId: string) => string | undefined;
  /** The recording of a vocabulary word by a native speaker, or undefined where there is none. */
  getRecording: (vocabId: string) => Recording | undefined;
  /** True for a word the dictionaries do not bear out. It is shown with that said, not hidden. */
  isAwaitingReview: (vocabId: string) => boolean;
}

export interface TrackDef {
  id: TrackId;
  /** English name, for the picker. */
  label: string;
  endonym: string;
  /** Carries status and orthography; they are not duplicated on the track. */
  policy: TrackPolicy;
  script: ScriptId;
  content: TrackContent;
  /** Required, so a new track cannot be registered without answering for every taught string. */
  chrome: TaughtChrome;
}

export const KMR_CONTENT: TrackContent = {
  courses,
  stories,
  vocabulary,
  vocabThemes: VOCAB_THEMES,
  getCourseById,
  getUnitById,
  getLessonById,
  getTotalLessons,
  getStoryById,
  getVocabByTheme,
  getVocabById,
  getExercisesForLesson,
  getOrderedExercisesForLesson,
  getLessonTeachCards,
  getArabicForm: () => undefined,
  getRecording: (vocabId) => KMR_RECORDINGS[vocabId],
  isAwaitingReview: () => false,
};

// The Sorani titles are filed in lower case, as the dictionary prints the words
// they are made of, and the citation checks compare them that way. The screens
// get them with a capital, like every other title in the app.
const CKB_SHOWN_COURSES: Course[] = CKB_COURSES.map((course) => ({
  ...course,
  titleKu: withCapital(course.titleKu),
  units: course.units.map((unit) => ({
    ...unit,
    titleKu: withCapital(unit.titleKu),
    lessons: unit.lessons.map((lesson) => ({ ...lesson, titleKu: withCapital(lesson.titleKu) })),
  })),
}));
const CKB_SHOWN_UNITS = CKB_SHOWN_COURSES.flatMap((course) => course.units);
const CKB_SHOWN_LESSONS = CKB_SHOWN_UNITS.flatMap((unit) => unit.lessons);

// The Sorani teach cards are built from the vocabulary entries a lesson's
// exercises name, not from the quoted gloss in a prompt as the Kurmanji ones
// are; ./ckb/teach.ts says why that is safe here.
export const CKB_CONTENT: TrackContent = {
  courses: CKB_SHOWN_COURSES,
  stories: CKB_STORIES,
  vocabulary: CKB_VOCABULARY,
  vocabThemes: CKB_VOCAB_THEMES,
  getCourseById: (id) => CKB_SHOWN_COURSES.find((course) => course.id === id),
  getUnitById: (id) => CKB_SHOWN_UNITS.find((unit) => unit.id === id),
  getLessonById: (id) => CKB_SHOWN_LESSONS.find((lesson) => lesson.id === id),
  getTotalLessons: getCkbTotalLessons,
  getStoryById: getCkbStoryById,
  getVocabByTheme: getCkbVocabByTheme,
  getVocabById: getCkbVocabById,
  getExercisesForLesson: getCkbExercisesForLesson,
  getOrderedExercisesForLesson: getCkbOrderedExercisesForLesson,
  getLessonTeachCards: getCkbLessonTeachCards,
  getArabicForm: (vocabId) => {
    const word = getCkbVocabById(vocabId);
    return word && arabicForm(word);
  },
  // Lingua Libre has no Sorani word read by a native speaker of Sorani.
  getRecording: () => undefined,
  isAwaitingReview: (vocabId) => getCkbVocabById(vocabId)?.awaitingReview !== undefined,
};

const KMR_TRACK: TrackDef = {
  id: 'kmr',
  label: 'Kurmanji',
  endonym: 'Kurmanc\u00EE',
  policy: KMR_POLICY,
  script: 'latn',
  content: KMR_CONTENT,
  chrome: KMR_CHROME,
};

const CKB_TRACK: TrackDef = {
  id: 'ckb',
  label: 'Sorani',
  endonym: 'Soran\u00EE',
  policy: CKB_POLICY,
  script: 'latn',
  content: CKB_CONTENT,
  chrome: CKB_CHROME,
};

// A Map, not an object literal: a literal would resolve 'toString' and every
// other Object.prototype member as if it were a registered track.
const TRACKS = new Map<TrackId, TrackDef>([
  ['kmr', KMR_TRACK],
  ['ckb', CKB_TRACK],
]);

/** Unknown ids fall back to Kurmanji, so a corrupted persisted value cannot blank the app. */
export function getTrack(id: string): TrackDef {
  return TRACKS.get(id as TrackId) ?? KMR_TRACK;
}

export function isTrackId(v: unknown): v is TrackId {
  return typeof v === 'string' && TRACKS.has(v as TrackId);
}
