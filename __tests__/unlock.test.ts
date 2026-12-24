import { isLessonUnlocked, isUnitUnlockedById, nextLesson, unitsAddedSince } from '../src/utils/unlock';
import type { Course, Unit } from '../src/data/types';

const unit = (id: string, courseId: string, lateAddition?: boolean): Unit => ({
  id, courseId, title: id, titleKu: id, description: '', order: 1, lateAddition,
  lessons: [1, 2].map((n) => ({ id: `${id}-${n}`, unitId: id, title: '', titleKu: '', order: n })),
} as unknown as Unit);
const course = (id: string, units: Unit[]): Course => ({ id, title: id, titleKu: id, units } as unknown as Course);

// The map as shipped, and the same map with units added at the start, in the middle and at the end.
const before = [course('a', [unit('a1', 'a'), unit('a2', 'a')]), course('b', [unit('b1', 'b')])];
const after = [
  course('a', [unit('new0', 'a', true), unit('a1', 'a'), unit('new1', 'a', true), unit('a2', 'a'), unit('new2', 'a', true)]),
  course('b', [unit('b1', 'b')]),
];
const done = (...ids: string[]) => (id: string) => ids.includes(id);
const whole = (...units: string[]) => done(...units.flatMap((u) => [`${u}-1`, `${u}-2`]));

describe('units added to a course people are already in', () => {
  it('close nothing that was open', () => {
    for (const isDone of [done(), whole('a1'), whole('a1', 'a2'), whole('a1', 'a2', 'b1'), done('a1-1')]) {
      for (const lesson of before.flatMap((c) => c.units.flatMap((u) => u.lessons))) {
        if (isLessonUnlocked(lesson.id, isDone, before)) expect(isLessonUnlocked(lesson.id, isDone, after)).toBe(true);
      }
    }
  });

  it('still open in order themselves', () => {
    expect(isUnitUnlockedById('new0', done(), after)).toBe(true);
    expect(isUnitUnlockedById('new1', done(), after)).toBe(false);
    expect(isUnitUnlockedById('new1', whole('a1'), after)).toBe(true);
    expect(isUnitUnlockedById('b1', whole('a1'), after)).toBe(false);
  });
});

describe('the lesson offered next', () => {
  const next = (isDone: (id: string) => boolean) => nextLesson(isDone, after)?.lessonId;

  it('is the first one for somebody new', () => expect(next(done())).toBe('new0-1'));

  it('carries on from the furthest point instead of going back to an added unit', () => {
    expect(next(done('a1-1', 'a1-2', 'a2-1'))).toBe('a2-2');
    expect(next(whole('a1'))).toBe('new1-1');
  });

  it('turns to what was passed over once the end is reached, and to nothing when all is done', () => {
    expect(next(whole('a1', 'a2', 'b1'))).toBe('new0-1');
    expect(next(whole('new0', 'a1', 'new1', 'a2', 'new2', 'b1'))).toBeUndefined();
  });
});

describe('the units that are new to a learner', () => {
  const added = (isDone: (id: string) => boolean, isPassed = isDone) => unitsAddedSince(isDone, isPassed, after).map((u) => u.id);

  it('are the untouched additions, for somebody who was past one of them', () => {
    expect(added(whole('a1', 'a2', 'b1'))).toEqual(['new0', 'new1', 'new2']);
    expect(added(done('a1-1', 'a1-2', 'new1-1'))).toEqual(['new0', 'new2']);
  });

  it('are none for somebody who takes the course in order', () => {
    for (const units of [[], ['new0'], ['new0', 'a1'], ['new0', 'a1', 'new1', 'a2'], ['new0', 'a1', 'new1', 'a2', 'new2', 'b1']]) {
      expect(added(whole(...units))).toEqual([]);
    }
    expect(added(done('a1-1'))).toEqual([]);
  });

  it('are none after the placement test, which asked about them', () => {
    expect(added(whole('a2'), whole('a1', 'a2'))).toEqual([]);
  });
});
