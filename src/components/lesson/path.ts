import { REVIEW_TITLE_KU } from '../../data/ckb/units/review';
import type { Course, Lesson, Unit } from '../../data/types';
import type { TrackContent, TrackTeachCard } from '../../data/tracks';
import type { LessonRecord } from '../../stores/progressMigration';
import { vocabIdsForKurdish } from '../../stores/progressStore';
import { normalizeAnswer } from '../../utils/answers';
import { withCapital } from '../../data/chrome';
import { isLessonUnlocked, isPassed as isRecordPassed, nextLesson } from '../../utils/unlock';

type IsPassed = (lessonId: string) => boolean;

// The lesson that closes a unit carries the word for "again" as its taught title in both tracks.
const REVIEW_TITLES = ['Dubare', withCapital(REVIEW_TITLE_KU)];

/** A lesson that goes over the words of its unit instead of teaching new ones. */
export const isReviewLesson = (lesson: Lesson): boolean => REVIEW_TITLES.includes(lesson.titleKu);

const unitsOf = (courses: Course[]): Unit[] => courses.flatMap((course) => course.units);
const lessonsOf = (courses: Course[]): Lesson[] => unitsOf(courses).flatMap((unit) => unit.lessons);

/**
 * The lesson that keeps this one closed: the last one before it that is not
 * behind the learner and that it waits for. Undefined for an open lesson.
 */
export function openerOf(lessonId: string, isPassed: IsPassed, courses: Course[]): Lesson | undefined {
  if (isLessonUnlocked(lessonId, isPassed, courses)) return undefined;
  const lessons = lessonsOf(courses);
  const at = lessons.findIndex((l) => l.id === lessonId);
  return lessons
    .slice(0, Math.max(0, at))
    .reverse()
    .find((l) => !isPassed(l.id) && !isLessonUnlocked(lessonId, (id) => id !== l.id, courses));
}

export type WhatNext =
  | { kind: 'lesson'; lesson: Lesson; unit: Unit }
  /** This was the last lesson of its unit; `unit` holds the next one to do. */
  | { kind: 'unit'; unit: Unit }
  /** Every lesson of the track is behind the learner. */
  | { kind: 'courseDone' };

/** Where the learner goes from a lesson that is behind them. */
export function whatNext(lessonId: string, isPassed: IsPassed, courses: Course[]): WhatNext {
  const units = unitsOf(courses);
  const here = units.find((u) => u.lessons.some((l) => l.id === lessonId));
  const following = here?.lessons[here.lessons.findIndex((l) => l.id === lessonId) + 1];
  if (here && following) return { kind: 'lesson', lesson: following, unit: here };

  const target = nextLesson(isPassed, courses);
  const unit = units.find((u) => u.id === target?.unitId);
  const lesson = unit?.lessons.find((l) => l.id === target?.lessonId);
  if (!unit || !lesson) return { kind: 'courseDone' };
  return unit === here ? { kind: 'lesson', lesson, unit } : { kind: 'unit', unit };
}

/** Under this score more was missed than known, so the lesson itself is the best next step. */
export const RETRY_BELOW = 50;

export type Ending = 'unit' | 'courseDone';

/**
 * What came to its end with this run, for the finish screen to say: the unit, the
 * whole course, or neither. That belongs to the first run of the last lesson that
 * reaches RETRY_BELOW. A run below it is stored as completed too, but it leads
 * back into the lesson, so the moment waits for the one after it. `before` is the
 * record of the lesson from before the run.
 */
export function endingOf(
  lessonId: string,
  score: number,
  before: LessonRecord | undefined,
  next: WhatNext,
  courses: Course[],
): Ending | null {
  if (next.kind === 'lesson' || score < RETRY_BELOW) return null;
  if (before?.completed && before.score >= RETRY_BELOW) return null;
  // Whoever makes up for a lesson they failed or skipped on the way was through the course already.
  const madeUp = isRecordPassed(before) && lessonsOf(courses).at(-1)?.id !== lessonId;
  return madeUp ? 'unit' : next.kind;
}

/** A teach card as this learner meets it. */
export interface LessonCard extends TrackTeachCard {
  /** Taught before: the word is in the review deck, or was on a card of a lesson behind the learner. */
  seen: boolean;
  /** A word of the vocabulary, not a phrase or sentence built from words. */
  headword: boolean;
  /** The vocabulary entry of a headword. Entries spelled alike are read alike, so any of them will do for its recording. */
  vocabId?: string;
}

/**
 * The cards of a lesson, each marked with whether the learner has met it. The
 * lesson's own cards count as met once it has been completed, so a replay finds
 * nothing new.
 */
export function lessonCards(
  lessonId: string,
  cards: TrackTeachCard[],
  content: Pick<TrackContent, 'courses' | 'vocabulary' | 'getLessonTeachCards'>,
  learner: { completed: boolean; isPassed: IsPassed; deck: Record<string, unknown> },
): LessonCard[] {
  const idsOf = (card: TrackTeachCard) => vocabIdsForKurdish(card.ku, content.vocabulary, card.en);
  // A sentence has no id, so it is known by its own text.
  const keysOf = (card: TrackTeachCard) => {
    const ids = idsOf(card);
    return ids.length > 0 ? ids : [normalizeAnswer(card.ku)];
  };
  const met = new Set(Object.keys(learner.deck));
  for (const lesson of lessonsOf(content.courses)) {
    if (lesson.id === lessonId ? !learner.completed : !learner.isPassed(lesson.id)) continue;
    for (const card of content.getLessonTeachCards(lesson.id)) keysOf(card).forEach((key) => met.add(key));
  }
  return cards.map((card) => {
    const [vocabId] = idsOf(card);
    return {
      ...card,
      seen: keysOf(card).some((key) => met.has(key)),
      headword: vocabId !== undefined,
      vocabId,
    };
  });
}
