import { courses } from '../src/data/courses';
import { getTrack } from '../src/data/tracks';
import type { LessonRecord } from '../src/stores/progressMigration';
import { hanging, nextOn, readLoom, signatureOf } from '../src/kilim/loom';
import { UNIT_MOTIFS } from '../src/kilim/motifs';
import { PALETTES, SIGN_DYES, palette, signDye } from '../src/kilim/palettes';
import { DYE } from '../src/theme';

const units = courses.flatMap((c) => c.units);
const lessonIds = units.flatMap((u) => u.lessons.map((l) => l.id));
const done = (ids: string[], score = 83, completedAt = '2025-03-01T10:00:00.000Z'): Record<string, LessonRecord> =>
  Object.fromEntries(ids.map((lessonId) => [lessonId, { lessonId, completed: true, score, completedAt }]));
const skipped = (ids: string[]): Record<string, LessonRecord> =>
  Object.fromEntries(ids.map((lessonId) => [lessonId, { lessonId, completed: false, score: 0, skipped: true }]));
const lessonsOf = (...unitIds: string[]) => units.filter((u) => unitIds.includes(u.id)).flatMap((u) => u.lessons.map((l) => l.id));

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

  it('units added later are open to someone past them, but do not call them back', () => {
    const loom = readLoom(courses, done(lessonsOf('u1', 'u2', 'u3', 'u4')));
    expect(nextOn(loom)?.unit.unit.id).toBe('u5');
    const late = loom.filter((u) => u.unit.lateAddition).slice(0, 3);
    expect(late.map((u) => [u.open, u.done, u.lessons[0].open, u.lessons[1].open])).toEqual(Array(3).fill([true, 0, true, false]));
    expect(loom.flatMap((u) => u.lessons).filter((l) => l.state === 'next')).toHaveLength(1);
  });

  it('a skipped lesson opens what follows and is woven by nobody', () => {
    const loom = readLoom(courses, skipped(lessonsOf('u1', 'u11', 'u2')));
    expect(loom[0]).toMatchObject({ done: 0, passed: true });
    expect(loom[0].lessons[0]).toMatchObject({ state: 'bare', open: true, skipped: true });
    expect(nextOn(loom)?.unit.unit.id).toBe('u12');
  });

  it('a gap is what comes next once nothing lies after it', () => {
    const loom = readLoom(courses, done(lessonIds.filter((id) => id !== lessonIds[2])));
    expect(nextOn(loom)?.lesson.id).toBe(lessonIds[2]);
  });

  it('hangs without a hole: units added or skipped wait below what is woven, the next one first', () => {
    const old = hanging(readLoom(courses, done(lessonsOf('u1', 'u2', 'u3', 'u4')))).map((u) => u.unit.id);
    expect(old.slice(0, 5)).toEqual(['u1', 'u2', 'u3', 'u4', 'u5']);
    const placed = hanging(readLoom(courses, { ...skipped(lessonsOf('u1', 'u11', 'u2')), ...done([lessonsOf('u12')[0]]) })).map((u) => u.unit.id);
    expect(placed.slice(0, 2)).toEqual(['u12', 'u1']);
    expect([...old].sort()).toEqual(units.map((u) => u.id).sort());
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

describe('the bands', () => {
  it.each(['kmr', 'ckb'])('each unit has a figure and dyes of its own, and no two neighbours share a ground: %s', (track) => {
    const looks = readLoom(getTrack(track).content.courses, {}).map((u) => u.look);
    expect(new Set(looks).size).toBe(looks.length);
    expect(Math.max(...looks)).toBeLessThan(Math.min(UNIT_MOTIFS.length, PALETTES.length));
    const grounds = looks.map((look) => palette(look).field);
    expect(grounds.slice(1).map((ground, i) => ground === grounds[i])).not.toContain(true);
  });

  it('a unit keeps its look wherever it stands in the course', () => {
    expect(Object.fromEntries(readLoom(courses, {}).map((u) => [u.unit.id, u.look]))).toMatchObject({ u1: 0, u2: 1, u10: 9, u11: 10, u16: 15 });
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
