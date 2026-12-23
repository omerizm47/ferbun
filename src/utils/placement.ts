// Fêrbûn: the placement test. Pure selection and scoring; PlacementScreen draws
// it. It asks what the lessons themselves ask, so it needs no content of its own
// and follows the course wherever units are added or moved.

import type { Course, Exercise, ExerciseType, Unit } from '../data/types';
import { normalizeAnswer, reviewEntry } from './answers';
import { shuffle } from './shuffle';
import { nextLesson } from './unlock';

export const QUESTIONS_PER_UNIT = 3;
/** Right answers a unit takes to pass. A unit too small to ask that many wants all it has. */
export const UNIT_PASS_MARK = 2;

/** One round of the test: the questions that stand for a unit. */
export interface PlacementUnit {
  unit: Unit;
  questions: Exercise[];
}

/** How far a test has got. */
export interface PlacementState {
  /** For each round that is decided, whether it was passed. */
  won: boolean[];
  /** The answers given so far in the round after those. */
  answers: boolean[];
}

interface PlacementContent {
  courses: Course[];
  getExercisesForLesson: (lessonId: string) => Exercise[];
}

const CHOICE: ExerciseType[] = ['multiple_choice'];
/** Whole words come before grammar blanks: one wrong ending says little about how much someone knows. */
const TYPED: ExerciseType[][] = [['writing', 'translation'], ['fill_blank']];

/** What a question is about, so the same word is not asked twice in one test. */
const subjectOf = (ex: Exercise) => normalizeAnswer(reviewEntry(ex, 'en', []).ku);

/**
 * The rounds of a test, in course order. Each takes two questions to choose from
 * and one to type, from different lessons where it can. The typed one comes last,
 * so it is asked only where the other two leave the round open. With one of the
 * two sorts missing the other fills the round. A unit with nothing to ask has no
 * round. The pick is random, so taking the test again does not ask the same
 * questions.
 */
export function placementUnits({ courses, getExercisesForLesson }: PlacementContent): PlacementUnit[] {
  const rounds: PlacementUnit[] = [];
  const asked = new Set<string>();

  for (const unit of courses.flatMap((c) => c.units)) {
    const pool = shuffle(unit.lessons.flatMap((l) => getExercisesForLesson(l.id)));
    const picked: Exercise[] = [];
    const take = (types: ExerciseType[], upTo: number) => {
      const usable = () =>
        pool.filter((ex) => types.includes(ex.type) && !picked.includes(ex) && !asked.has(subjectOf(ex)));
      while (picked.length < upTo) {
        const left = usable();
        const next = left.find((ex) => !picked.some((p) => p.lessonId === ex.lessonId)) ?? left[0];
        if (!next) return;
        picked.push(next);
        asked.add(subjectOf(next));
      }
    };

    for (const types of TYPED) take(types, 1);
    take(CHOICE, QUESTIONS_PER_UNIT);
    for (const types of TYPED) take(types, QUESTIONS_PER_UNIT);

    if (picked.length === 0) continue;
    const isChoice = (ex: Exercise) => CHOICE.includes(ex.type);
    rounds.push({ unit, questions: [...picked.filter(isChoice), ...picked.filter((ex) => !isChoice(ex))] });
  }
  return rounds;
}

/**
 * Where a round stands after these answers. It is over as soon as the pass mark
 * is reached or out of reach, so nobody has to answer a question that cannot
 * matter.
 */
export function roundVerdict(answers: boolean[], questions: number): 'open' | 'passed' | 'failed' {
  const needed = Math.min(UNIT_PASS_MARK, questions);
  const right = answers.filter(Boolean).length;
  if (right >= needed) return 'passed';
  return answers.length - right > questions - needed ? 'failed' : 'open';
}

/** The test after one more answer. */
export function withAnswer({ won, answers }: PlacementState, right: boolean, rounds: PlacementUnit[]): PlacementState {
  const given = [...answers, right];
  const verdict = roundVerdict(given, rounds[won.length].questions.length);
  return verdict === 'open' ? { won, answers: given } : { won: [...won, verdict === 'passed'], answers: [] };
}

/**
 * Whether the test is over: a unit was lost, or none is left to ask about. A late
 * addition does not end it, because nothing in the course needs one: someone who
 * grew up speaking the language can miss a question about its letters and still
 * know every unit after it.
 */
export function isTestOver({ won }: PlacementState, rounds: PlacementUnit[]): boolean {
  return won.length >= rounds.length || won.some((passed, i) => !passed && !rounds[i].unit.lateAddition);
}

export interface PlacementResult {
  /** The lessons to skip if the learner agrees. Empty when no unit was passed. */
  skip: string[];
  /** The lesson to start with after skipping them; undefined when nothing is left. */
  start?: { courseId: string; unitId: string; lessonId: string };
}

/**
 * The result of the rounds decided so far. A unit that was passed is skipped, and
 * so is one with nothing to ask that lies before it. One that was lost is not.
 */
export function placementResult(rounds: PlacementUnit[], won: boolean[], courses: Course[]): PlacementResult {
  const lost = new Set(rounds.filter((_, i) => !won[i]).map((r) => r.unit));
  const units = courses.flatMap((c) => c.units);
  const lastPassed = units.indexOf(rounds[won.lastIndexOf(true)]?.unit);
  const skip = units.slice(0, lastPassed + 1).filter((u) => !lost.has(u)).flatMap((u) => u.lessons.map((l) => l.id));
  const behind = new Set(skip);
  return { skip, start: nextLesson((id) => behind.has(id), courses) };
}
