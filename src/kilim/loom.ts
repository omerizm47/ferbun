// The course seen as cloth: which motifs are woven, which one is next, and
// what is still bare thread. Pure, so the map can be tested without a screen.

import type { Course, Lesson, Unit } from '../data/types';
import type { LessonRecord } from '../stores/progressMigration';
import { isLessonUnlocked, isPassed, isUnitUnlocked, nextLesson } from '../utils/unlock';

/** perfect: every answer right first time, so a fine thread runs around it. bare: threads, nothing woven yet. */
export type CellState = 'woven' | 'perfect' | 'next' | 'bare';

export interface LoomLesson {
  lesson: Lesson;
  state: CellState;
  /** Can be started now: done or skipped before, or the lesson in front of it is. */
  open: boolean;
  /** Passed over by the placement test. It opens what follows, but nothing is woven for it. */
  skipped: boolean;
}

export interface LoomUnit {
  unit: Unit;
  course: Course;
  /** Position in the whole course. */
  index: number;
  /** Which figure and dyes it is woven in: its own number, so a unit added in the middle does not repaint the ones after it. */
  look: number;
  open: boolean;
  done: number;
  /** Nothing in it is left to do before the course goes on: every lesson is done or skipped. */
  passed: boolean;
  lessons: LoomLesson[];
}

/** u11 and ckb-u4 are the eleventh and the fourth unit written, wherever they stand. */
const lookOf = (unit: Unit, index: number) => {
  const number = /(\d+)$/.exec(unit.id);
  return number ? Number(number[1]) - 1 : index;
};

export function readLoom(courses: Course[], progress: Record<string, LessonRecord>): LoomUnit[] {
  const passed = (id: string) => isPassed(progress[id]);
  const next = nextLesson(passed, courses)?.lessonId;
  const loom: LoomUnit[] = [];
  courses.forEach((course, ci) => {
    course.units.forEach((unit, ui) => {
      const lessons = unit.lessons.map((lesson): LoomLesson => {
        const record = progress[lesson.id];
        const done = record?.completed ?? false;
        return {
          lesson,
          state: done ? (record.score >= 100 ? 'perfect' : 'woven') : lesson.id === next ? 'next' : 'bare',
          open: passed(lesson.id) || isLessonUnlocked(lesson.id, passed, courses),
          skipped: !done && passed(lesson.id),
        };
      });
      loom.push({
        unit,
        course,
        index: loom.length,
        look: lookOf(unit, loom.length),
        open: isUnitUnlocked(ci, ui, passed, courses),
        done: lessons.filter((l) => l.state === 'woven' || l.state === 'perfect').length,
        passed: unit.lessons.every((l) => passed(l.id)),
        lessons,
      });
    });
  });
  return loom;
}

/** Where the course goes on for this learner, or null when it is behind them (or there is none yet). */
export function nextOn(loom: LoomUnit[]): { unit: LoomUnit; at: number; lesson: Lesson } | null {
  for (const unit of loom) {
    const at = unit.lessons.findIndex((l) => l.state === 'next');
    if (at !== -1) return { unit, at, lesson: unit.lessons[at].lesson };
  }
  return null;
}

/**
 * The bands in the order they hang: what is begun on top, as the course has it,
 * then what is still to come, the next one first. A unit that was skipped, or that
 * came with an update, waits below and never leaves a hole in the cloth.
 */
export function hanging(loom: LoomUnit[]): LoomUnit[] {
  const next = nextOn(loom)?.unit;
  const waiting = loom.filter((u) => u.done === 0);
  return [...loom.filter((u) => u.done > 0), ...waiting.filter((u) => u === next), ...waiting.filter((u) => u !== next)];
}

/** What the weaver signs at the end of the cloth: their name, and the year it was begun. */
export function signatureOf(name: string, progress: Record<string, LessonRecord>, now: number): string {
  const years = Object.values(progress)
    .map((p) => (p.completed && p.completedAt ? new Date(p.completedAt).getFullYear() : NaN))
    .filter((year) => !Number.isNaN(year));
  return [name.trim(), Math.min(new Date(now).getFullYear(), ...years)].filter(Boolean).join(' · ');
}
