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
  common: { continue: string; cancel: string; skip: string; close: string; done: string; check: string; goBack: string; save: string; on: string; off: string; retry: string };
  tabs: { learn: string; words: string; stories: string; profile: string; hint: (label: string) => string };
  /** First run: language, variety, name, and whether they know some already. */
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
    /** What a learner should know about the Sorani here before choosing it. */
    ckbNote: string;
    nameTitle: string;
    nameSub: string;
    namePlaceholder: string;
    levelTitle: string;
    levelNew: string;
    levelNewSub: string;
    levelSome: string;
    levelSomeSub: string;
    stepA11y: (step: number, total: number) => string;
  };
  home: {
    /** hello goes with a taught greeting that fits any hour. */
    greeting: { morning: string; afternoon: string; evening: string; hello: string };
    streak: (days: number) => string;
    /** Beside the flame. */
    days: (days: number) => string;
    points: (points: number, goal: number) => string;
    goalLeft: (points: number) => string;
    goalMet: string;
    /** Yesterday was missed, and practising today still saves the streak. */
    rescue: (days: number) => string;
    forgiven: string;
    lessonOf: (unit: string, index: number, total: number) => string;
    halfway: (at: number, of: number) => string;
    start: string;
    review: (count: number) => string;
    /** Said without a full stop; where it stands as a sentence, one is added. */
    reviewWhy: string;
    allDoneTitle: string;
    /** Every lesson is behind the learner, but some were skipped. */
    allBehindTitle: string;
    skippedLesson: string;
    readStory: string;
    emptyTitle: string;
    emptySub: string;
    unitA11y: (title: string, done: number, total: number) => string;
    /** A unit that came with an update, to someone who was past its place already. */
    added: string;
    skipped: string;
    placement: string;
    placementSub: string;
    plan: string;
    planSub: string;
  };
  unit: { locked: string; lockedUnit: (unit: string) => string; goTo: (unit: string) => string; start: string; again: string };
  lesson: {
    resumeTitle: string;
    resumeSub: (at: number, of: number) => string;
    startOver: string;
    notFoundTitle: string;
    notFoundMessage: string;
    comingSoonTitle: string;
    comingSoonMessage: (title: string) => string;
    newWords: string;
    newWordsSub: string;
    /** Instead of newWords, when some of them were taught before. */
    lessonWords: string;
    seen: string;
    /** A review lesson or a replay: the words are asked for, not shown. */
    recallTitle: string;
    recallSub: string;
    showWords: string;
    practice: string;
    progressA11y: (right: number, total: number) => string;
    inARow: (count: number) => string;
    spellingHint: string;
    spacingHint: string;
    digraphHint: string;
    complete: string;
    unitComplete: string;
    unitCompleteSub: (unit: string) => string;
    courseComplete: string;
    courseCompleteSub: string;
    /** Instead of the score, when nothing was missed. */
    perfect: string;
    firstTry: (right: number, total: number) => string;
    xp: (amount: number) => string;
    replayHint: string;
    allEarned: string;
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
    order: string;
    matchHint: string;
    correctAnswer: string;
    correctSpelling: string;
    answerPlaceholder: string;
    kurdishPlaceholder: string;
    orderPlaceholder: string;
    dontKnow: string;
    true: string;
    false: string;
    rightA11y: string;
    wrongA11y: string;
    insertA11y: (char: string) => string;
    capitals: string;
    smallLetters: string;
    pairA11y: (word: string, meaning: string) => string;
    pairWrongA11y: string;
    orderAddHint: string;
    orderRemoveHint: string;
    orderPlacedA11y: (word: string, position: number) => string;
    orderUsedA11y: (word: string) => string;
    /** The sentence so far; empty while no word is in it. */
    orderSentenceA11y: (sentence: string) => string;
  };
  feedback: { correct: string; wrong: string; gaveUp: string; allMatched: string };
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
    /** Other taught words with the same meaning. */
    also: (words: string) => string;
    arabicA11y: (word: string) => string;
    /** The dictionaries do not bear the word out yet. */
    unconfirmed: string;
    /** The button that reads a word aloud, for a screen reader. */
    listen: (word: string) => string;
    /** Under a word with a recording, and a link to its page on Wikimedia Commons: who reads the word, and the license. */
    readBy: (speaker: string, license: string) => string;
    practiceOne: string;
    add: string;
    added: string;
  };
  cards: {
    showMeaning: string;
    showKurdish: string;
    flipHint: string;
    still: string;
    know: string;
    undo: string;
    undone: (word: string) => string;
    masculine: string;
    feminine: string;
    emptyTitle: string;
    emptyMessage: string;
    dueEmptyTitle: string;
    dueEmptyMessage: string;
    weakEmptyTitle: string;
    weakEmptyMessage: string;
    doneTitle: string;
    /** Left before the end: what was answered is kept. */
    leftTitle: string;
    summary: (known: number, total: number) => string;
    more: (count: number) => string;
    cardOf: (index: number, total: number) => string;
  };
  rapid: {
    title: string;
    question: string;
    rules: (seconds: number, limit: number) => string;
    /** Which words will come up: only met ones, or others too. */
    askedMet: (met: number) => string;
    askedMixed: string;
    start: string;
    startUntimed: string;
    right: string;
    wrong: string;
    best: (score: number) => string;
    timeUp: string;
    roundDone: string;
    newBest: string;
    again: string;
    seconds: (seconds: number) => string;
    won: string;
    lost: string;
    /** After a mistake, above what the word does mean. */
    means: string;
    paused: string;
    pausedMessage: string;
    tally: (score: number) => string;
    /** Under the final number, which is set large. */
    answers: (score: number) => string;
    secondsA11y: (seconds: number) => string;
    notCounted: (min: number) => string;
    practiceMissed: string;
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
    /** What the whole sentence says, not just the word that was tapped. */
    sentence: string;
    quiz: (count: number) => string;
    notFoundTitle: string;
    notFoundMessage: string;
    passed: string;
    failed: string;
    score: (right: number, total: number) => string;
    need: (need: number, total: number) => string;
    best: (percent: string) => string;
    retry: string;
    back: string;
    seeResult: string;
    nextStory: string;
  };
  placement: {
    title: string;
    question: (n: number, total: number) => string;
    leave: string;
    resultTitle: string;
    startAt: (unit: string) => string;
    skips: (lessons: number) => string;
    accept: string;
    decline: string;
    fromStart: string;
    startFirst: string;
    allPassed: string;
    acceptAll: string;
  };
  /** The one time the app asks for a daily goal and a reminder. */
  plan: { title: string; sub: (points: number) => string; at: (time: string) => string; notNow: string };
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
    bestStreak: (days: number) => string;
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
    /** In the language of the reader, unlike the names the varieties give themselves. */
    varietyNames: { kmr: string; ckb: string };
    switchTitle: string;
    switchMessage: (name: string) => string;
    switchConfirm: string;
    varietyA11y: (endonym: string, name: string) => string;
    goal: string;
    goalSub: (points: number) => string;
    goalA11y: (points: number) => string;
    reminder: string;
    reminderSub: string;
    reminderBlocked: string;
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
    help: string;
    report: string;
    reportSub: string;
    contact: string;
    privacyPolicy: string;
    sources: string;
    sourcesSub: string;
    /** Heading above the people who read the words, in the list of sources. */
    speakers: string;
    speakersNote: string;
    /** How many words one of them reads. */
    speakerWords: (n: number) => string;
    speakerLicenseA11y: (speaker: string, license: string) => string;
    version: (version: string) => string;
    privacy: string;
    reset: string;
    resetTitle: string;
    resetMessage: string;
    resetConfirm: string;
    resetTrack: (name: string) => string;
    resetTrackTitle: (name: string) => string;
    resetTrackMessage: (name: string, other: string) => string;
    resetFailed: string;
  };
  /** A mail to us, started from Settings. */
  mail: { subject: string; prompt: string; details: (version: string, variety: string, language: string) => string; failed: (address: string) => string; linkFailed: (url: string) => string };
  /** Something on the device went wrong. Nothing here blames the learner or hides what it means for their progress. */
  trouble: {
    loadTitle: string;
    loadMessage: string;
    recoveredBackup: string;
    recoveredEmpty: string;
    crashTitle: string;
    crashMessage: string;
    saveCopy: string;
    copyFailed: string;
  };
  reminders: { channelName: string; wordOfDayTitle: string; wordOfDayBody: (word: string, meaning: string) => string; keepStreak: (days: number) => string; fewMinutes: string };
}
