import { courses as allCourses } from '../data/courses';
import type { Course } from '../data/types';

type IsDone = (lessonId: string) => boolean;

/**
 * Linear progression through the course map:
 * - the first unit of the first course is always open;
 * - the first unit of any later course opens once the whole previous course is done;
 * - every other unit opens once the unit before it (same course) is done.
 */
export function isUnitUnlocked(
  courseIndex: number,
  unitIndex: number,
  isDone: IsDone,
  courses: Course[] = allCourses,
): boolean {
  const course = courses[courseIndex];
  if (!course || unitIndex < 0 || unitIndex >= course.units.length) return false;
  if (unitIndex === 0) {
    if (courseIndex === 0) return true;
    const prevCourse = courses[courseIndex - 1];
    return prevCourse.units.every((u) => u.lessons.every((l) => isDone(l.id)));
  }
  return course.units[unitIndex - 1].lessons.every((l) => isDone(l.id));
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
