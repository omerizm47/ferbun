import { Course, Unit } from '../types';

/**
 * Units added to the Kurmanji course after its first ten: the alphabet, meeting
 * people, asking questions, the days, the numbers 11 to 100, and a first look
 * at the past and the future. Each says where it goes, because what a unit may
 * use depends on what comes before it. All are late additions, so they close
 * nothing for learners who are already past them.
 */
export interface UnitInsertion {
  courseId: string;
  /** The unit it follows. May itself be an inserted unit that is listed earlier. */
  afterUnitId: string;
  unit: Unit;
}

export const KMR_UNIT_INSERTIONS: UnitInsertion[] = [
  {
    courseId: 'c1', afterUnitId: 'u1',
    unit: {
      id: 'u11', courseId: 'c1', title: 'Alphabet & Sounds', titleKu: 'Alfabe û Deng',
      description: 'The 31 letters and the ones that are easy to mix up',
      titleTr: 'Alfabe & Sesler',
      descriptionTr: '31 harf ve kolay karıştırılanlar',
      icon: 'text-outline', order: 11, lateAddition: true,
      lessons: [
        { id: 'l11_1', unitId: 'u11', title: 'The 31 Letters', titleKu: 'Alfabe', titleTr: '31 Harf', type: 'vocab', order: 1, xpReward: 10, exercises: [] },
        { id: 'l11_2', unitId: 'u11', title: 'E or Ê, I or Î', titleKu: 'E û Ê, I û Î', titleTr: 'E mi Ê mi, I mı Î mi', type: 'vocab', order: 2, xpReward: 10, exercises: [] },
        { id: 'l11_3', unitId: 'u11', title: 'U or Û, and Q, W, X', titleKu: 'U û Û, Q, W, X', titleTr: 'U mu Û mu; Q, W, X', type: 'vocab', order: 3, xpReward: 10, exercises: [] },
        { id: 'l11_4', unitId: 'u11', title: 'Review: Sounds', titleKu: 'Dubare', titleTr: 'Tekrar: Sesler', type: 'vocab', order: 4, xpReward: 10, exercises: [] },
      ],
    },
  },
  {
    courseId: 'c1', afterUnitId: 'u2',
    unit: {
      id: 'u12', courseId: 'c1', title: 'Meeting People', titleKu: 'Hevnasîn',
      description: 'Say your name, ask how someone is, and say goodbye',
      titleTr: 'Tanışma',
      descriptionTr: 'Adını söyle, hâl hatır sor ve vedalaş',
      icon: 'chatbubbles-outline', order: 12, lateAddition: true,
      lessons: [
        { id: 'l12_1', unitId: 'u12', title: 'What’s Your Name?', titleKu: 'Navê te çi ye?', titleTr: 'Adın Ne?', type: 'vocab', order: 1, xpReward: 10, exercises: [] },
        { id: 'l12_2', unitId: 'u12', title: 'How Are You?', titleKu: 'Tu çawa yî?', titleTr: 'Nasılsın?', type: 'grammar', order: 2, xpReward: 10, exercises: [] },
        { id: 'l12_3', unitId: 'u12', title: 'Where Are You From?', titleKu: 'Tu ji kû yî?', titleTr: 'Nerelisin?', type: 'grammar', order: 3, xpReward: 10, exercises: [] },
        { id: 'l12_4', unitId: 'u12', title: 'His, Her, Our, Their', titleKu: 'Navê wî, Navê wê', titleTr: 'Onun, Bizim, Onların', type: 'grammar', order: 4, xpReward: 10, exercises: [] },
        { id: 'l12_5', unitId: 'u12', title: 'Please, Sorry, Goodbye', titleKu: 'Bi xatirê te!', titleTr: 'Lütfen, Özür Dilerim, Hoşça Kal', type: 'vocab', order: 5, xpReward: 10, exercises: [] },
      ],
    },
  },
  {
    courseId: 'c1', afterUnitId: 'u3',
    unit: {
      id: 'u13', courseId: 'c1', title: 'Asking Questions', titleKu: 'Pirs û Bersiv',
      description: 'What, who, where, when, why, and yes or no',
      titleTr: 'Soru Sorma',
      descriptionTr: 'Ne, kim, nerede, ne zaman, neden ve evet/hayır soruları',
      icon: 'help-circle-outline', order: 13, lateAddition: true,
      lessons: [
        { id: 'l13_1', unitId: 'u13', title: 'What, Who, Which?', titleKu: 'Çi, Kî, Kîjan?', titleTr: 'Ne, Kim, Hangi?', type: 'vocab', order: 1, xpReward: 10, exercises: [] },
        { id: 'l13_2', unitId: 'u13', title: 'Where & When?', titleKu: 'Kû û Kengî?', titleTr: 'Nerede & Ne Zaman?', type: 'vocab', order: 2, xpReward: 10, exercises: [] },
        { id: 'l13_3', unitId: 'u13', title: 'Why, How, How Many?', titleKu: 'Çima, Çawa, Çend?', titleTr: 'Neden, Nasıl, Kaç?', type: 'vocab', order: 3, xpReward: 10, exercises: [] },
        { id: 'l13_4', unitId: 'u13', title: 'Yes or No?', titleKu: 'Erê an Na?', titleTr: 'Evet mi, Hayır mı?', type: 'grammar', order: 4, xpReward: 10, exercises: [] },
        { id: 'l13_5', unitId: 'u13', title: 'Review: Questions', titleKu: 'Dubare', titleTr: 'Tekrar: Sorular', type: 'vocab', order: 5, xpReward: 10, exercises: [] },
      ],
    },
  },
  {
    courseId: 'c2', afterUnitId: 'u6',
    unit: {
      id: 'u14', courseId: 'c2', title: 'Days of the Week', titleKu: 'Rojên Hefteyê',
      description: 'The seven days, and yesterday, today, and tomorrow',
      titleTr: 'Haftanın Günleri',
      descriptionTr: 'Yedi gün; dün, bugün ve yarın',
      icon: 'calendar-outline', order: 14, lateAddition: true,
      lessons: [
        { id: 'l14_1', unitId: 'u14', title: 'Monday to Thursday', titleKu: 'Duşem, Sêşem', titleTr: 'Pazartesiden Perşembeye', type: 'vocab', order: 1, xpReward: 10, exercises: [] },
        { id: 'l14_2', unitId: 'u14', title: 'Friday to Sunday', titleKu: 'În, Şemî, Yekşem', titleTr: 'Cumadan Pazara', type: 'vocab', order: 2, xpReward: 10, exercises: [] },
        { id: 'l14_3', unitId: 'u14', title: 'Yesterday & Tomorrow', titleKu: 'Duh, Îro, Sibeh', titleTr: 'Dün, Bugün, Yarın', type: 'vocab', order: 3, xpReward: 10, exercises: [] },
        { id: 'l14_4', unitId: 'u14', title: 'On Monday', titleKu: 'Duşemê', titleTr: 'Pazartesi Günü', type: 'grammar', order: 4, xpReward: 10, exercises: [] },
      ],
    },
  },
  {
    courseId: 'c2', afterUnitId: 'u14',
    unit: {
      id: 'u15', courseId: 'c2', title: 'Numbers 11 to 100', titleKu: 'Hejmar 11–100',
      description: 'The teens, all the tens, age, and prices',
      titleTr: '11’den 100’e Sayılar',
      descriptionTr: '11–19, bütün onluklar, yaş ve fiyat',
      icon: 'calculator-outline', order: 15, lateAddition: true,
      lessons: [
        { id: 'l15_1', unitId: 'u15', title: 'Numbers 11-15', titleKu: 'Hejmar 11–15', titleTr: 'Sayılar 11-15', type: 'vocab', order: 1, xpReward: 10, exercises: [] },
        { id: 'l15_2', unitId: 'u15', title: 'Numbers 16-19', titleKu: 'Hejmar 16–19', titleTr: 'Sayılar 16-19', type: 'vocab', order: 2, xpReward: 10, exercises: [] },
        { id: 'l15_3', unitId: 'u15', title: '60 to 90, and In Between', titleKu: 'Bîst û yek', titleTr: '60–90 ve Aradakiler', type: 'vocab', order: 3, xpReward: 10, exercises: [] },
        { id: 'l15_4', unitId: 'u15', title: 'Age & Price', titleKu: 'Tu çend salî yî?', titleTr: 'Yaş & Fiyat', type: 'vocab', order: 4, xpReward: 10, exercises: [] },
      ],
    },
  },
  {
    courseId: 'c3', afterUnitId: 'u10',
    unit: {
      id: 'u16', courseId: 'c3', title: 'Past & Future', titleKu: 'Dema Borî û Dema Bê',
      description: 'A first look at “I will go”, “I went” and “I ate”',
      titleTr: 'Geçmiş & Gelecek',
      descriptionTr: '“Gideceğim”, “gittim” ve “yedim”e ilk bakış',
      icon: 'hourglass-outline', order: 16, lateAddition: true,
      lessons: [
        { id: 'l16_1', unitId: 'u16', title: 'I Will Go', titleKu: 'Ez ê biçim', titleTr: 'Gideceğim', type: 'grammar', order: 1, xpReward: 10, exercises: [] },
        { id: 'l16_2', unitId: 'u16', title: 'I Will Not Go', titleKu: 'Ez ê neçim', titleTr: 'Gitmeyeceğim', type: 'grammar', order: 2, xpReward: 10, exercises: [] },
        { id: 'l16_3', unitId: 'u16', title: 'I Went, I Came, I Was', titleKu: 'Ez çûm, Ez hatim', titleTr: 'Gittim, Geldim, …idim', type: 'grammar', order: 3, xpReward: 10, exercises: [] },
        { id: 'l16_4', unitId: 'u16', title: 'I Ate, I Saw', titleKu: 'Min nan xwar', titleTr: 'Yedim, Gördüm', type: 'grammar', order: 4, xpReward: 10, exercises: [] },
        { id: 'l16_5', unitId: 'u16', title: 'Review: Past & Future', titleKu: 'Dubare', titleTr: 'Tekrar: Geçmiş & Gelecek', type: 'vocab', order: 5, xpReward: 10, exercises: [] },
      ],
    },
  },
];

/** The course tree with the new units in place and every unit numbered in study order. The input is left as it is. */
export function insertKmrUnits(courses: Course[]): Course[] {
  const tree = courses.map((course) => ({ ...course, units: [...course.units] }));
  for (const { courseId, afterUnitId, unit } of KMR_UNIT_INSERTIONS) {
    const units = tree.find((course) => course.id === courseId)?.units;
    const at = units?.findIndex((u) => u.id === afterUnitId) ?? -1;
    if (!units || at === -1) throw new Error(`Unit "${unit.id}" has no unit "${afterUnitId}" in course "${courseId}" to follow.`);
    units.splice(at + 1, 0, unit);
  }
  let order = 0;
  return tree.map((course) => ({ ...course, units: course.units.map((unit) => ({ ...unit, order: ++order })) }));
}
