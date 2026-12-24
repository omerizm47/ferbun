import type { Course, Unit } from '../../data/types';

/**
 * The unit that has to be finished before this one opens: the last one before it
 * that is not a late addition. The first unit of a later course needs all of the
 * course before, but those open one after the other, so the last one stands for
 * them. The same rule as isUnitUnlocked (utils/unlock.ts), put as an answer
 * instead of a yes or no. Undefined for a unit that nothing locks.
 */
export function lockReason(courseIndex: number, unitIndex: number, courses: Course[]): Unit | undefined {
  const inCourse = courses[courseIndex]?.units.slice(0, unitIndex) ?? [];
  const inCourseBefore = courses[courseIndex - 1]?.units ?? [];
  return [...inCourseBefore, ...inCourse].filter((u) => !u.lateAddition).pop();
}
