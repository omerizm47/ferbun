import { courses as allCourses } from '../data/courses';
import type { Course, Unit } from '../data/types';

/**
 * Answers "is this lesson behind the learner?". Pass the store's isLessonPassed,
 * not isLessonCompleted, so lessons skipped by the placement test open what
 * follows them. Skipped is not learned: counts, scores, XP and badges go by
 * isLessonCompleted.
 */
type IsDone = (lessonId: string) => boolean;

/** Completed, or skipped by the placement test. */
export function isPassed(lesson: { completed: boolean; skipped?: boolean } | undefined): boolean {
  return !!lesson && (lesson.completed || lesson.skipped === true);
}

const isUnitDone = (unit: Unit, isDone: IsDone) => unit.lessons.every((l) => isDone(l.id));

/**
 * Linear progression through the course map:
 * - the first unit of the first course is always open;
 * - the first unit of any later course opens once the whole previous course is done;
 * - every other unit opens once the unit before it (same course) is done.
 * Late additions are passed over when looking back: they lock nothing.
 */
export function isUnitUnlocked(
  courseIndex: number,
  unitIndex: number,
  isDone: IsDone,
  courses: Course[] = allCourses,
): boolean {
  const course = courses[courseIndex];
  if (!course || unitIndex < 0 || unitIndex >= course.units.length) return false;
  const before = course.units.slice(0, unitIndex).filter((u) => !u.lateAddition);
  if (before.length > 0) return isUnitDone(before[before.length - 1], isDone);
  if (courseIndex === 0) return true;
  return courses[courseIndex - 1].units.every((u) => u.lateAddition || isUnitDone(u, isDone));
}

/**
 * The lesson to offer next: the first open one after the furthest lesson behind
 * the learner, and only then an earlier one they have not done. Without this a
 * unit added near the start would send an advanced learner back to it.
 */
export function nextLesson(
  isDone: IsDone,
  courses: Course[] = allCourses,
): { courseId: string; unitId: string; lessonId: string } | undefined {
  const path = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => ({ courseId: c.id, unitId: u.id, lessonId: l.id }))));
  let furthest = -1;
  path.forEach((l, i) => { if (isDone(l.lessonId)) furthest = i; });
  const open = (l: (typeof path)[number]) => !isDone(l.lessonId) && isLessonUnlocked(l.lessonId, isDone, courses);
  return path.slice(furthest + 1).find(open) ?? path.find(open);
}

/**
 * The late additions that are new to a learner who was past them already: once
 * they finished a unit that comes after one they never opened, every late
 * addition they have not started. Whoever takes the course in order has none, and
 * neither has whoever took the placement test, which asks about these units too.
 * Both arguments are the store's functions of that name.
 */
export function unitsAddedSince(isLessonCompleted: IsDone, isLessonPassed: IsDone, courses: Course[] = allCourses): Unit[] {
  const units = courses.flatMap((c) => c.units);
  if (units.some((u) => u.lessons.some((l) => isLessonPassed(l.id) && !isLessonCompleted(l.id)))) return [];
  const untouched = units.filter((u) => u.lateAddition && !u.lessons.some((l) => isLessonCompleted(l.id)));
  const lastFinished = units.map((u) => isUnitDone(u, isLessonCompleted)).lastIndexOf(true);
  return untouched.some((u) => units.indexOf(u) < lastFinished) ? untouched : [];
}

/** Same rule, looked up by unit id. Unknown ids are locked. */
export function isUnitUnlockedById(unitId: string, isDone: IsDone, courses: Course[] = allCourses): boolean {
  for (let ci = 0; ci < courses.length; ci++) {
    const ui = courses[ci].units.findIndex((u) => u.id === unitId);
    if (ui !== -1) return isUnitUnlocked(ci, ui, isDone, courses);
  }
  return false;
}

/** A lesson is open when its unit is open and the lesson before it (if any) is done. */
export function isLessonUnlocked(lessonId: string, isDone: IsDone, courses: Course[] = allCourses): boolean {
  for (let ci = 0; ci < courses.length; ci++) {
    for (let ui = 0; ui < courses[ci].units.length; ui++) {
      const lessons = courses[ci].units[ui].lessons;
      const li = lessons.findIndex((l) => l.id === lessonId);
      if (li === -1) continue;
      if (!isUnitUnlocked(ci, ui, isDone, courses)) return false;
      return li === 0 || isDone(lessons[li - 1].id);
    }
  }
  return false;
}
