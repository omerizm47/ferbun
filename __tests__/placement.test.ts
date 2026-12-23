/** Placement test: which questions stand for a unit, when a round is over, and where the learner starts. */
import { getTrack } from '../src/data/tracks';
import type { Course, Exercise, ExerciseType, Unit } from '../src/data/types';
import {
  PlacementState, PlacementUnit, QUESTIONS_PER_UNIT, UNIT_PASS_MARK, isTestOver, placementResult, placementUnits, roundVerdict, withAnswer,
} from '../src/utils/placement';
import { isLessonUnlocked } from '../src/utils/unlock';

const TYPED: ExerciseType[] = ['translation', 'fill_blank', 'writing'];
const isTyped = (ex: Exercise) => TYPED.includes(ex.type);

const ex = (id: string, lessonId: string, type: ExerciseType, answer = id): Exercise => ({
  id, lessonId, type, order: 1, questionEn: `"${id}"`, options: [answer, 'x'], correctAnswer: answer,
});
const unit = (id: string, lessons = 1, extra: Partial<Unit> = {}): Unit => ({
  id, courseId: 'c', title: id, titleKu: id, description: '', icon: 'x', order: 1, ...extra,
  lessons: Array.from({ length: lessons }, (_, i) => ({
    id: `${id}_${i + 1}`, unitId: id, title: '', titleKu: '', type: 'vocab' as const, order: i + 1, xpReward: 10, exercises: [],
  })),
});
const course = (id: string, units: Unit[]): Course => ({ id, title: id, titleKu: id, description: '', icon: 'x', units });
const contentOf = (courses: Course[], exercises: Exercise[]) => ({
  courses,
  getExercisesForLesson: (lessonId: string) => exercises.filter((e) => e.lessonId === lessonId),
});

/** Takes a whole test. `knows` says whether the learner gets a question right. */
function take(rounds: PlacementUnit[], knows: (ex: Exercise, unit: Unit) => boolean) {
  let state: PlacementState = { won: [], answers: [] };
  const asked: Exercise[] = [];
  while (!isTestOver(state, rounds)) {
    const { unit: u, questions } = rounds[state.won.length];
    const question = questions[state.answers.length];
    asked.push(question);
    state = withAnswer(state, knows(question, u), rounds);
  }
  return { won: state.won, asked };
}

describe.each(['kmr', 'ckb'])('the test of %s', (id) => {
  const { content } = getTrack(id);
  const units = content.courses.flatMap((c) => c.units);

  it('asks up to three questions of every unit, in course order, the typed one last', () => {
    const eligible = (u: Unit) =>
      u.lessons.flatMap((l) => content.getExercisesForLesson(l.id)).filter((e) => isTyped(e) || e.type === 'multiple_choice');
    // The pick is random, so one run proves little.
    for (let run = 0; run < 20; run++) {
      const rounds = placementUnits(content);
      expect(rounds.map((r) => r.unit.id)).toEqual(units.filter((u) => eligible(u).length > 0).map((u) => u.id));
      for (const { unit: u, questions } of rounds) {
        expect(questions).toHaveLength(Math.min(QUESTIONS_PER_UNIT, eligible(u).length));
        expect(questions.map(isTyped)).toEqual([...questions.map(isTyped)].sort());
        expect(questions.some(isTyped)).toBe(eligible(u).some(isTyped));
        const own = u.lessons.map((l) => l.id);
        questions.forEach((q) => expect(own).toContain(q.lessonId));
      }
    }
  });

  it('never asks the same question twice', () => {
    const ids = placementUnits(content).flatMap((r) => r.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('opens the lesson it sends the learner to, however many units they passed', () => {
    const rounds = placementUnits(content);
    const path = units.flatMap((u) => u.lessons.map((l) => l.id));
    for (let passed = 0; passed < rounds.length; passed++) {
      const { skip, start } = placementResult(rounds, rounds.slice(0, passed).map(() => true), content.courses);
      expect(skip).toEqual(path.slice(0, skip.length));
      expect(start?.lessonId).toBe(path[skip.length]);
      expect(isLessonUnlocked(start!.lessonId, (l) => skip.includes(l), content.courses)).toBe(true);
    }
    const all = placementResult(rounds, rounds.map(() => true), content.courses);
    expect(all.start).toBeUndefined();
    expect(all.skip).toHaveLength(content.getTotalLessons());
  });

  it('asks whoever knows it all two questions a unit, and none to type', () => {
    const rounds = placementUnits(content);
    const { won, asked } = take(rounds, () => true);
    expect(won).toEqual(rounds.map(() => true));
    expect(asked).toHaveLength(2 * rounds.length);
    expect(asked.filter(isTyped)).toEqual([]);
  });

  it('is not ended by a late addition, which is then left to be done', () => {
    const rounds = placementUnits(content);
    const late = units.filter((u) => u.lateAddition);
    const { won } = take(rounds, (_, u) => !u.lateAddition);
    expect(won).toHaveLength(rounds.length);
    const { skip, start } = placementResult(rounds, won, content.courses);
    expect(skip).toEqual(units.filter((u) => !u.lateAddition).flatMap((u) => u.lessons.map((l) => l.id)));
    expect(late.map((u) => u.id).includes(start?.unitId ?? '')).toBe(late.length > 0);
  });

  it('ends with the first unit that the rest of the course needs', () => {
    const rounds = placementUnits(content);
    rounds.forEach(({ unit: hard }, i) => {
      if (hard.lateAddition) return;
      const { won } = take(rounds, (_, u) => u !== hard);
      expect(won).toEqual(rounds.slice(0, i + 1).map((r) => r.unit !== hard));
      const { skip, start } = placementResult(rounds, won, content.courses);
      expect(start).toMatchObject({ unitId: hard.id, lessonId: hard.lessons[0].id });
      expect(isLessonUnlocked(start!.lessonId, (l) => skip.includes(l), content.courses)).toBe(true);
    });
  });
});

describe('a round', () => {
  it('takes two right answers of three', () => {
    expect(UNIT_PASS_MARK).toBe(2);
    expect(roundVerdict([], 3)).toBe('open');
    expect(roundVerdict([true, false], 3)).toBe('open');
    expect(roundVerdict([true, false, true], 3)).toBe('passed');
    expect(roundVerdict([false, true, true], 3)).toBe('passed');
    expect(roundVerdict([true, false, false], 3)).toBe('failed');
  });

  it('ends once the last question cannot change it any more', () => {
    expect(roundVerdict([true, true], 3)).toBe('passed');
    expect(roundVerdict([false], 3)).toBe('open');
    expect(roundVerdict([false, false], 3)).toBe('failed');
  });

  it('wants everything of a unit with fewer than three questions', () => {
    expect(roundVerdict([true], 1)).toBe('passed');
    expect(roundVerdict([false], 1)).toBe('failed');
    expect(roundVerdict([true, false], 2)).toBe('failed');
    expect(roundVerdict([true, true], 2)).toBe('passed');
  });
});

describe('other course structures', () => {
  const ids = (rounds: PlacementUnit[]) => rounds.map((r) => r.unit.id);

  it('fill a round with the sort there is, and never with matching or true/false', () => {
    const typedOnly = placementUnits(contentOf([course('c', [unit('a')])], [
      ex('1', 'a_1', 'writing'), ex('2', 'a_1', 'translation'), ex('3', 'a_1', 'fill_blank'), ex('4', 'a_1', 'match_pairs'),
    ]));
    expect(typedOnly[0].questions).toHaveLength(3);
    const short = placementUnits(contentOf([course('c', [unit('a')])], [
      ex('1', 'a_1', 'multiple_choice'), ex('2', 'a_1', 'true_false'), ex('3', 'a_1', 'word_order'),
    ]));
    expect(short[0].questions.map((q) => q.id)).toEqual(['1']);
  });

  it('take from different lessons before taking twice from one', () => {
    const many = ['a_1', 'a_2', 'a_3'].flatMap((l) => [0, 1, 2].map((n) => ex(`${l}-${n}`, l, 'multiple_choice')));
    for (let run = 0; run < 20; run++) {
      const [round] = placementUnits(contentOf([course('c', [unit('a', 3)])], many));
      expect(new Set(round.questions.map((q) => q.lessonId)).size).toBe(3);
    }
  });

  it('do not ask a word again in a later unit', () => {
    const rounds = placementUnits(contentOf([course('c', [unit('a'), unit('b')])], [
      ex('1', 'a_1', 'writing', 'nan'), ex('2', 'b_1', 'writing', 'nan'), ex('3', 'b_1', 'writing', 'av'),
    ]));
    expect(rounds.map((r) => r.questions.map((q) => q.id))).toEqual([['1'], ['3']]);
  });

  it('pass over a unit with nothing to ask, and skip it only with the unit after it', () => {
    const courses = [course('c1', [unit('a'), unit('empty', 2)]), course('c2', [unit('b'), unit('end')])];
    const rounds = placementUnits(contentOf(courses, [ex('1', 'a_1', 'writing'), ex('2', 'b_1', 'writing')]));
    expect(ids(rounds)).toEqual(['a', 'b']);
    expect(placementResult(rounds, [true], courses)).toMatchObject({ skip: ['a_1'], start: { unitId: 'empty' } });
    expect(placementResult(rounds, [true, true], courses)).toMatchObject({
      skip: ['a_1', 'empty_1', 'empty_2', 'b_1'], start: { courseId: 'c2', unitId: 'end', lessonId: 'end_1' },
    });
  });

  it('start at the very first lesson when nothing was passed, and cope with an empty course', () => {
    const courses = [course('c', [unit('a')])];
    const rounds = placementUnits(contentOf(courses, [ex('1', 'a_1', 'writing')]));
    expect(placementResult(rounds, [false], courses)).toEqual({ skip: [], start: { courseId: 'c', unitId: 'a', lessonId: 'a_1' } });
    expect(placementUnits(contentOf([], []))).toEqual([]);
  });

  it('ask about a late addition too, and start with it when it is the next one', () => {
    const courses = [course('c', [unit('a'), unit('late', 1, { lateAddition: true }), unit('b'), unit('d')])];
    const rounds = placementUnits(contentOf(courses, ['a_1', 'late_1', 'b_1', 'd_1'].map((l) => ex(l, l, 'writing'))));
    expect(ids(rounds)).toEqual(['a', 'late', 'b', 'd']);
    expect(isTestOver({ won: [true, false], answers: [] }, rounds)).toBe(false);
    expect(isTestOver({ won: [true, false, false], answers: [] }, rounds)).toBe(true);
    expect(placementResult(rounds, [true, false, false], courses)).toMatchObject({ skip: ['a_1'], start: { unitId: 'late' } });
    // What was passed after it counts, and the learner goes on from there.
    expect(placementResult(rounds, [true, false, true, false], courses)).toMatchObject({ skip: ['a_1', 'b_1'], start: { unitId: 'd' } });
    // With nothing left after it, the unit that was lost is what there is to do.
    expect(placementResult(rounds, [true, false, true, true], courses)).toMatchObject({ skip: ['a_1', 'b_1', 'd_1'], start: { unitId: 'late' } });
  });
});
