// The course seen as cloth: which motifs are woven, which one is next, and
// what is still bare thread. Pure, so the map can be tested without a screen.

import type { Course, Lesson, Unit, UserProgress } from '../data/types';
import { isLessonUnlocked, isUnitUnlocked } from '../utils/unlock';

/** perfect: every answer right first time, so a fine thread runs around it. bare: threads, nothing woven yet. */
export type CellState = 'woven' | 'perfect' | 'next' | 'bare';

export interface LoomLesson {
  lesson: Lesson;
  state: CellState;
  /** Can be started now: done before, or the lesson in front of it is done. */
  open: boolean;
}

export interface LoomUnit {
  unit: Unit;
  course: Course;
  /** Position in the whole course, which decides the motif and the dyes. */
  index: number;
  open: boolean;
  done: number;
  lessons: LoomLesson[];
}

export function readLoom(courses: Course[], progress: Record<string, UserProgress>): LoomUnit[] {
  const isDone = (id: string) => progress[id]?.completed ?? false;
  const loom: LoomUnit[] = [];
  let nextFound = false;
  courses.forEach((course, ci) => {
    course.units.forEach((unit, ui) => {
      const lessons = unit.lessons.map((lesson): LoomLesson => {
        const score = progress[lesson.id]?.score ?? 0;
        if (isDone(lesson.id)) return { lesson, state: score >= 100 ? 'perfect' : 'woven', open: true };
        const open = isLessonUnlocked(lesson.id, isDone, courses);
        const next = open && !nextFound;
        if (next) nextFound = true;
        return { lesson, state: next ? 'next' : 'bare', open };
      });
      loom.push({ unit, course, index: loom.length, open: isUnitUnlocked(ci, ui, isDone, courses), done: lessons.filter((l) => l.state === 'woven' || l.state === 'perfect').length, lessons });
    });
  });
  return loom;
}

/** Where the learner left off, or null when the cloth is finished (or there is none yet). */
export function nextOn(loom: LoomUnit[]): { unit: LoomUnit; at: number; lesson: Lesson } | null {
  for (const unit of loom) {
    const at = unit.lessons.findIndex((l) => l.state === 'next');
    if (at !== -1) return { unit, at, lesson: unit.lessons[at].lesson };
  }
  return null;
}

/** What the weaver signs at the end of the cloth: their name, and the year it was begun. */
export function signatureOf(name: string, progress: Record<string, UserProgress>, now: number): string {
  const years = Object.values(progress)
    .map((p) => (p.completed && p.completedAt ? new Date(p.completedAt).getFullYear() : NaN))
    .filter((year) => !Number.isNaN(year));
  return [name.trim(), Math.min(new Date(now).getFullYear(), ...years)].filter(Boolean).join(' · ');
}
