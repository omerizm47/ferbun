import { courses } from '../src/data/courses';
import type { UserProgress } from '../src/data/types';
import { nextOn, readLoom, signatureOf } from '../src/kilim/loom';
import { SIGN_DYES, signDye } from '../src/kilim/palettes';
import { DYE } from '../src/theme';

const lessonIds = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.map((l) => l.id)));
const done = (ids: string[], score = 83, completedAt = '2025-03-01T10:00:00.000Z'): Record<string, UserProgress> =>
  Object.fromEntries(ids.map((lessonId) => [lessonId, { lessonId, completed: true, score, completedAt }]));

describe('the course as cloth', () => {
  it('a new loom is bare, with only the first lesson waiting', () => {
    const loom = readLoom(courses, {});
    const states = loom.flatMap((u) => u.lessons.map((l) => l.state));
    expect(states).toEqual(['next', ...Array(lessonIds.length - 1).fill('bare')]);
    expect(nextOn(loom)?.lesson.id).toBe(lessonIds[0]);
  });

  it('a perfect lesson is told apart, and the next one is in the unit after a finished one', () => {
    const first = courses[0].units[0].lessons.map((l) => l.id);
    const loom = readLoom(courses, { ...done(first), ...done([first[0]], 100) });
    expect(loom[0].lessons.map((l) => l.state)).toEqual(['perfect', ...first.slice(1).map(() => 'woven')]);
    expect(loom[0].done).toBe(first.length);
    expect(nextOn(loom)).toMatchObject({ at: 0, unit: { index: 1 } });
  });

  it('a gap left by an older version is what comes next, ahead of later lessons', () => {
    const loom = readLoom(courses, done(lessonIds.filter((id) => id !== lessonIds[2])));
    expect(nextOn(loom)?.lesson.id).toBe(lessonIds[2]);
    expect(loom.flatMap((u) => u.lessons).filter((l) => l.state === 'next')).toHaveLength(1);
  });

  it('a finished cloth, and an empty course, have nothing next', () => {
    expect(nextOn(readLoom(courses, done(lessonIds)))).toBeNull();
    expect(nextOn(readLoom([], {}))).toBeNull();
  });

  it('is signed with the name and the year it was begun', () => {
    const now = new Date(2027, 5, 1).getTime();
    expect(signatureOf(' Rojda ', { ...done(['a'], 83, '2026-06-01T10:00:00.000Z'), ...done(['b']) }, now)).toBe('Rojda · 2025');
    expect(signatureOf('', {}, now)).toBe('2027');
    expect(signatureOf('Rojda', { a: { lessonId: 'a', completed: true, score: 100 } }, now)).toBe('Rojda · 2027');
  });
});

describe('the learner\'s mark', () => {
  it('keeps the dyes it saves and finds a near one for colours from older versions', () => {
    for (const dye of SIGN_DYES) expect(signDye(DYE[dye])).toBe(dye);
    expect(signDye('#e85d00')).toBe('fire');
    expect(signDye('#0F766E')).toBe('teal');
    expect(['#F5C518', '#AE2A2F', '#27348B', '#22694F', '#E0728C', '#1B2260'].map(signDye)).toEqual(['saffron', 'madder', 'indigo', 'green', 'rust', 'indigo']);
    expect(signDye('not a colour')).toBe('fire');
  });
});
