// Base ("bridge") language for the learning experience. Which variety is being
// taught is a separate choice, held in the track registry; this only controls
// the interface and the meaning-glosses (English by default, Turkish for
// Turkish speakers).
export type Lang = 'en' | 'tr';

export const LANGS: Lang[] = ['en', 'tr'];

/**
 * Every interface string in the app. Both locales must satisfy this interface,
 * so a missing translation is a compile error and never a blank label.
 *
 * Kurdish is not in here: the taught wording lives in data/chrome.ts, with its
 * sources. Strings are written the way they are read, in sentence case; nothing
 * is stored in capitals.
 */
export interface UiStrings {
  common: { continue: string; cancel: string; skip: string; close: string; done: string; check: string; goBack: string; save: string; on: string; off: string };
  tabs: { learn: string; words: string; stories: string; profile: string; hint: (label: string) => string };
  /** First run: language, variety, name. */
  setup: {
    /** Each option in its own language, identical in both catalogues. */
    englishName: string;
    englishSub: string;
    turkishName: string;
    turkishSub: string;
    varietyTitle: string;
    varietySub: string;
    /** Where people speak it, so a learner can recognise their own family's Kurdish. */
    spokenIn: { kmr: string; ckb: string };
    size: (lessons: number, words: number, stories: number) => string;
    growing: string;
    nameTitle: string;
    nameSub: string;
    namePlaceholder: string;
    start: string;
    stepA11y: (step: number, total: number) => string;
  };
  home: {
    greeting: { morning: string; afternoon: string; evening: string; night: string };
    streak: (days: number) => string;
    /** Beside the flame. */
    days: (days: number) => string;
    points: (points: number, goal: number) => string;
    goalLeft: (points: number) => string;
    goalMet: string;
    lessonOf: (unit: string, index: number, total: number) => string;
    start: string;
    review: (count: number) => string;
    /** Said without a full stop; where it stands as a sentence, one is added. */
    reviewWhy: string;
    allDoneTitle: string;
    allDoneSub: string;
    emptyTitle: string;
    emptySub: string;
    unitA11y: (title: string, done: number, total: number) => string;
  };
  unit: { locked: string; lockedUnit: string; start: string; again: string };
  lesson: {
    quitTitle: string;
    quitMessage: string;
    keepGoing: string;
    quit: string;
    notFoundTitle: string;
    notFoundMessage: string;
    comingSoonTitle: string;
    comingSoonMessage: (title: string) => string;
    newWords: string;
    newWordsSub: string;
    practice: string;
    progressA11y: (right: number, total: number) => string;
    inARow: (count: number) => string;
    spellingHint: string;
    complete: string;
    /** Instead of the score, when nothing was missed. */
    perfect: string;
    firstTry: (right: number, total: number) => string;
    xp: (amount: number) => string;
    replayHint: string;
    missedTitle: string;
    more: (count: number) => string;
    nextLesson: string;
  };
  exercises: {
    choose: string;
    translate: string;
    trueFalse: string;
    fill: string;
    match: string;
    write: string;
    matchHint: string;
    correctAnswer: string;
    correctSpelling: string;
    answerPlaceholder: string;
    kurdishPlaceholder: string;
    true: string;
    false: string;
    rightA11y: string;
    wrongA11y: string;
    insertA11y: (char: string) => string;
    capitals: string;
    smallLetters: string;
  };
  feedback: { correct: string; wrong: string };
  /** What a session earned, listed on its last screen. */
  rewards: { level: (level: number) => string; tier: (name: string) => string; badge: string };
  words: {
    title: string;
    search: string;
    clearSearch: string;
    noMatch: (query: string) => string;
    noneHere: string;
    /** Follows the number, which is set large above it. */
    toReview: (count: number) => string;
    reviewNow: string;
    weak: string;
    weakWhy: string;
    rapid: string;
    rapidWhy: string;
    themes: string;
    all: string;
    learning: string;
    familiar: string;
    mastered: string;
    unseen: string;
    count: (count: number) => string;
    themeA11y: (theme: string, percent: number, total: number) => string;
    emptyTitle: string;
    emptyMessage: string;
    strength: string;
    dueNow: string;
    /** 0 is later the same day. */
    dueIn: (days: number) => string;
  };
  cards: {
    showMeaning: string;
    showKurdish: string;
    flipHint: string;
    still: string;
    know: string;
    masculine: string;
    feminine: string;
    emptyTitle: string;
    emptyMessage: string;
    dueEmptyTitle: string;
    dueEmptyMessage: string;
    weakEmptyTitle: string;
    weakEmptyMessage: string;
    doneTitle: string;
    summary: (known: number, total: number) => string;
    cardOf: (index: number, total: number) => string;
  };
  rapid: {
    title: string;
    question: string;
    rules: string;
    start: string;
    right: string;
    wrong: string;
    best: (score: number) => string;
    timeUp: string;
    newBest: string;
    again: string;
    seconds: (seconds: number) => string;
    won: string;
    lost: string;
    tally: (score: number) => string;
    /** Under the final number, which is set large. */
    answers: (score: number) => string;
    secondsA11y: (seconds: number) => string;
  };
  stories: {
    title: string;
    read: string;
    levels: { beginner: string; intermediate: string; advanced: string };
    minutes: (minutes: number) => string;
    questions: (count: number) => string;
    finished: string;
    emptyTitle: string;
    emptyMessage: string;
  };
  reader: {
    tapHint: string;
    wordA11y: (word: string) => string;
    showGlosses: string;
    hideGlosses: string;
    quiz: (count: number) => string;
    notFoundTitle: string;
    notFoundMessage: string;
    passed: string;
    failed: string;
    score: (right: number, total: number) => string;
    need: (need: number, total: number) => string;
    retry: string;
    back: string;
    seeResult: string;
    nextStory: string;
  };
  profile: {
    /** Stands in for the learner's name when the taught word for it is unauthored. */
    nameFallback: string;
    editA11y: (name: string) => string;
    level: (level: number) => string;
    toNext: (points: number, level: number) => string;
    lessons: string;
    words: string;
    stories: string;
    streak: string;
    ofTotal: (count: number, total: number) => string;
    kilimA11y: (done: number, total: number) => string;
    tiers: { candle: string; spark: string; campfire: string; bonfire: string; newrozFire: string };
    tierLeft: (days: number, name: string) => string;
    tierTop: string;
    badgesTitle: string;
    badgesOf: (earned: number, total: number) => string;
    /** Before the name of the badge to go for. */
    nextBadge: string;
    earned: string;
    notEarned: string;
    settings: string;
    editTitle: string;
    editSub: string;
    figure: string;
    ground: string;
    symbolNames: { sun: string; flame: string; mountain: string; wheat: string; tulip: string; star: string; heart: string; book: string };
    dyes: { fire: string; madder: string; saffron: string; green: string; teal: string; indigo: string; plum: string; rust: string };
  };
  settings: {
    title: string;
    appearance: string;
    system: string;
    light: string;
    dark: string;
    language: string;
    variety: string;
    switchTitle: string;
    switchMessage: (label: string) => string;
    switchConfirm: string;
    varietyA11y: (endonym: string, label: string) => string;
    goal: string;
    goalSub: (points: number) => string;
    goalA11y: (points: number) => string;
    reminder: string;
    reminderSub: string;
    reminderTime: string;
    permTitle: string;
    permMessage: string;
    openSettings: string;
    sounds: string;
    haptics: string;
    cardsFirst: string;
    /** The bridge language's own name for itself. */
    bridgeName: string;
    moreApps: string;
    nisibisTitle: string;
    nisibisSub: string;
    privacy: string;
    reset: string;
    resetTitle: string;
    resetMessage: string;
    resetConfirm: string;
  };
  notifications: { wordOfDayTitle: string; wordOfDayBody: (word: string, meaning: string) => string };
}
