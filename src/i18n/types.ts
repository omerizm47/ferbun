import type { GreetingKey, TaughtChrome } from '../data/chrome';
import type { Story } from '../data/stories';
import type { TrackId } from '../data/tracks';
import type { ImportFailure } from '../stores/progressTransfer';

// Base ("bridge") language for the learning experience. Which variety is being
// taught is a separate choice, held in the track registry; this only controls
// the interface chrome and the meaning-glosses (English by default, Turkish for
// Turkish speakers).
export type Lang = 'en' | 'tr';

export const LANGS: Lang[] = ['en', 'tr'];

/** How much there is to study in a variety. Counted by trackSize() (i18n/content). */
export interface TrackSize {
  lessons: number;
  words: number;
  stories: number;
}

type PraiseSlot = Extract<keyof TaughtChrome, `encourage${number}`>;

/**
 * Shape of every user-facing interface string in the app. Both locales must
 * satisfy this interface, so TypeScript guarantees the Turkish catalogue stays
 * in parity with English — a missing key is a compile error, never a blank label.
 *
 * Grows section-by-section as screens are migrated off inline strings. Kurmanji
 * text that is intentionally shown to every learner (e.g. "Pîroz be") is NOT in
 * here — it lives in the screens unchanged.
 */
export interface UiStrings {
  // Shared action labels reused across screens.
  common: {
    continue: string;
    cancel: string;
    skip: string;
    close: string;
    done: string;
    next: string;
    check: string;
    goBack: string;
    save: string;
    /** Spoken name of a progress bar that has no more specific one. */
    progressA11y: string;
  };
  // First-run coach-mark (spotlight) chrome. Step content lives in home.coach /
  // lesson.coach; these are the shared control labels.
  coach: {
    gotIt: string;
    tapHint: string;
    /** Bridge-language half of the "RÊBER · …" kicker. */
    kicker: string;
  };
  // Bottom tab-bar labels.
  tabs: {
    learn: string;
    words: string;
    stories: string;
    profile: string;
    /** Accessibility hint template for switching to a tab. */
    hint: (label: string) => string;
  };
  // First-run base-language picker screen.
  language: {
    title: string;
    subtitle: string;
    englishName: string;
    englishSub: string;
    turkishName: string;
    turkishSub: string;
    continue: string;
    /** Label for the Appearance-style control in Profile. */
    settingTitle: string;
  };
  // Taught-variety picker in Profile. The endonym comes from the track registry
  // and is the same for everyone; the name a learner reads under it is here.
  track: {
    settingTitle: string;
    /** Each variety's name in the bridge language. */
    names: Record<TrackId, string>;
    /** Pill on a variety whose content is not signed off yet. */
    inProgress: string;
    switchTitle: string;
    /** Build the argument with trackSize() (i18n/content), so the counts are always the real ones. */
    switchMessage: (track: { id: TrackId } & TrackSize) => string;
    switchConfirm: string;
    /** `name` is track.names[id]. */
    optionA11y: (endonym: string, name: string) => string;
  };
  // First start (which Kurdish, how much of it), and the intro carousel (5 slides)
  // that Profile replays. titleKu + visuals of a slide stay in the screen; only the
  // label/description and CTA gloss are localized here.
  onboarding: {
    varietyTitle: string;
    varietySub: string;
    /** What there is to study in a variety today. Take the numbers from trackSize() (i18n/content). */
    varietySize: (lessons: number, words: number, stories: number) => string;
    /** What to know about a variety before choosing it. Only for one that needs it said. */
    varietyNotes: Partial<Record<TrackId, string>>;
    levelTitle: string;
    levelNew: string;
    levelNewSub: string;
    levelSome: string;
    levelSomeSub: string;
    /** Takes the active track so slide 1 can say which variety is taught. */
    slides: (track: { id: TrackId }) => { label: string; description: string }[];
    /** Gloss half of the final bilingual CTA ("Dest pê bike — …"). */
    start: string;
    /** Accessibility label for the back chevron. */
    goBack: string;
    /** Same chevron on the first step of the first start, where it leads to the language picker. */
    changeLanguage: string;
    /**
     * Sample cards of the slides (kept in the bridge language). The sample word
     * and its gloss come from the active track through introSample() (i18n/content);
     * the gloss is also the correct option of the sample question.
     */
    preview: {
      unitKicker: string;
      question: (word: string) => string;
      opt2: string;
      opt3: string;
      storyGloss: string;
    };
  };
  // Placement test: a few questions per unit, to find where someone starts who
  // already knows some Kurdish.
  placement: {
    title: string;
    /** The way in, on Home. */
    offerTitle: string;
    offerSub: string;
    /** Above each question, next to the name of the unit it belongs to. */
    question: (n: number, total: number) => string;
    leaveA11y: string;
    resultTitle: string;
    /** `unit` is the bridge-language title of the unit the learner would start with. */
    startAt: (unit: string) => string;
    /** What saying yes does. `lessons` counts those of the units that were passed. */
    skips: (lessons: number) => string;
    accept: string;
    decline: string;
    /** No unit was passed. */
    fromStart: string;
    startFirst: string;
    /** Every unit was passed. */
    allPassed: string;
    acceptAll: string;
  };
  // Home screen chrome. The taught greetings/titles come from data/chrome.ts; only
  // the gloss line + labels are localized.
  home: {
    /** Keyed by homeGreeting().key (data/chrome.ts). */
    greeting: Record<GreetingKey, string>;
    /** Meaning of the streak chip, whose own noun is in the taught language. */
    streakDays: (n: number) => string;
    /** Yesterday was missed, and practicing today still keeps the streak (StreakStatus 'rescue'). */
    streakRescue: (n: number) => string;
    /** Today's practice carried the streak over the missed day. */
    streakForgiven: string;
    level: string;
    /** Gloss half of the bilingual "BIDOMÎNE · …" continue kicker. */
    continueKicker: string;
    /** Gloss half of the bilingual "PÎROZ BE · …" all-done kicker. */
    allDoneKicker: string;
    allDoneSub: string;
    /** Same place, when the placement test skipped some of them. */
    allBehindSub: string;
    /** Under it, over the list of things that are still there to do. */
    whatNext: string;
    nextStory: string;
    skippedLesson: string;
    /** Gloss half of the bilingual "BÊ DERS · …" kicker for a track with nothing authored yet. */
    emptyTrackKicker: string;
    emptyTrackSub: string;
    /** Stored already-uppercased. */
    wordOfDayKicker: string;
    wordOfDayHint: string;
    // Where a unit stands, in words, on its card.
    unitLessons: (n: number) => string;
    unitProgress: (done: number, total: number) => string;
    unitDone: string;
    unitSkipped: string;
    unitLocked: string;
    /** A unit that was added after the learner had gone past it; `size` is unitLessons or unitProgress. */
    unitAdded: (size: string) => string;
    /** What opens a locked unit: the bridge-language title of the unit to finish first. */
    opensAfterUnit: (unit: string) => string;
    goToUnit: (unit: string) => string;
    /** One card, for what the first start and the intro slides leave out. */
    coach: { title: string; description: string }[];
  };
  // Offered once, after the first finished lesson: a daily goal and a reminder.
  plan: {
    title: string;
    /** `xp` is what the smallest perfect lesson pays. */
    sub: (xp: number) => string;
    goalA11y: (xp: number) => string;
    remind: (time: string) => string;
    notNow: string;
  };
  // Shown in place of the app when a screen failed to draw.
  crash: {
    title: string;
    message: string;
    saveCopy: string;
  };
  // Words/vocabulary tab list.
  vocab: {
    title: string;
    wordCount: (n: number) => string;
    /** Under a theme once at least one of its words is in the deck. */
    themeProgress: (started: number, total: number) => string;
    searchPlaceholder: string;
    clearSearchA11y: string;
    filterAll: string;
    filterLearning: string;
    filterFamiliar: string;
    filterMastered: string;
    filterNotStudied: string;
    /** A search that matched nothing. */
    noResults: string;
    /** A filter with nothing in it and no search typed, keyed by the filter's id. */
    filterEmpty: { learning: string; familiar: string; mastered: string; not_studied: string };
    // Word detail sheet. The section labels render small, so they are stored
    // already-uppercased. The status line itself is built by wordStatus()
    // (i18n/content).
    meaningLabel: string;
    arabicLabel: string;
    exampleLabel: string;
    statusLabel: string;
    /** The button that reads a word aloud, for a screen reader. */
    listen: (word: string) => string;
    /** Under a word with a recording, and a link to it: who reads the word, and the licence. */
    readBy: (speaker: string, licence: string) => string;
    practiceWord: string;
    statusNotStudied: string;
    reviewNow: string;
    /** Calendar days until the word comes back; 0 is later today. */
    nextReview: (days: number) => string;
    /** Beside a word the dictionaries do not bear out (TrackContent.isAwaitingReview). */
    awaitingReview: string;
    /** Shown when the active track has no vocabulary authored yet. */
    emptyTitle: string;
    emptyMessage: string;
  };
  // The quick swipe game, reached from the Words tab. The buttons and the labels
  // on the playing screen are stored already-uppercased, and so is missedTitle.
  marathon: {
    title: string;
    bannerSub: string;
    startA11y: string;
    welcome: string;
    /** Seconds on the clock at the start, and the most a round can last. */
    howTo: (seconds: number, limit: number) => string;
    /** The round without a clock has a fixed number of words instead. */
    howToUntimed: (cards: number) => string;
    /** Which words come up: all of them met before, or too few met and the round filled up. */
    askedMet: (met: number) => string;
    askedToppedUp: (met: number) => string;
    start: string;
    startUntimed: string;
    bestScore: (n: number) => string;
    score: string;
    combo: (n: number) => string;
    time: string;
    secondsLeft: (n: number) => string;
    correct: string;
    wrong: string;
    swipeCorrect: string;
    swipeWrong: string;
    // The two answers as a screen reader says them.
    correctA11y: string;
    wrongA11y: string;
    /** Over the right pair, after a wrong answer. */
    rightPair: string;
    /** The app went to the background mid-round. */
    paused: string;
    pausedMessage: string;
    resume: string;
    timeUp: string;
    /** Headlines for a round without a clock, and for one the learner ended. */
    roundDone: string;
    roundLeft: string;
    newRecord: string;
    /** Instead of a celebration when nothing was right. */
    noPoints: string;
    mistakes: string;
    missedTitle: string;
    yourScore: string;
    highScore: string;
    tryAgain: string;
    quit: string;
    /** The round kept the streak. */
    counted: string;
    /** Too few right answers for that; `min` of them would have done. */
    notCounted: (min: number) => string;
  };
  // Unit (lesson list) screen. tag* render under an uppercase style, so they are
  // stored already-uppercased (Turkish with correct İ/I).
  unit: {
    notFoundTitle: string;
    notFoundMessage: string;
    tagGrammar: string;
    tagVocab: string;
    tagCulture: string;
    tagReading: string;
    // Where a lesson stands, in words, beside its icon. `score` is formatted
    // with formatPercent() and `title` is the lesson that opens this one.
    statusDone: (score: string) => string;
    statusOpen: string;
    /** Passed over by the placement test, and still there to be done. */
    statusSkipped: string;
    statusLocked: (title: string) => string;
    /** The most a run of the lesson can still pay today. */
    xpUpTo: (n: number) => string;
    xpAllEarned: string;
    /** Answers a tap on a locked lesson. */
    lockedNotice: (title: string) => string;
    /** Leads there: the lesson the learner can do now. */
    goToLesson: (title: string) => string;
    /** Heads the unit once all its lessons are done. */
    finished: string;
    /** Under it when no unit is left to go on to. Lessons may have been skipped on the way. */
    courseFinished: string;
  };
  // Stories list.
  stories: {
    title: string;
    hint: string;
    /** Abbreviation in "{n} min" read time. */
    min: string;
    /** Meaning of the taught level badge, keyed by Story.level. */
    level: Record<Story['level'], string>;
    /** Meaning of the taught pill on a finished story. */
    done: string;
    /** Meaning of the taught pill that opens a story. */
    readCta: string;
    /** Shown when the active track has no stories authored yet. */
    emptyTitle: string;
    emptyMessage: string;
  };
  // Flashcard review. known/learning render under an uppercase style, so they are
  // stored already-uppercased (Turkish with correct İ).
  flashcard: {
    noWordsTitle: string;
    noWordsMessage: string;
    reviewComplete: string;
    /** Heads the summary when the learner closes the deck before its end. */
    leftEarly: string;
    reviewed: (n: number) => string;
    /** Over the button that goes on with the rest of a long review. */
    moreDue: (n: number) => string;
    known: string;
    learning: string;
    tapReveal: string;
    showAnswer: string;
    /** On the first card of a session. */
    swipeHint: string;
    undo: string;
    undoA11y: string;
    /** Spoken when the card is back. */
    undoneA11y: (word: string) => string;
    /** Other taught words with the same meaning, joined with commas. */
    also: (words: string) => string;
    kurdish: string;
    back: string;
    flipHint: string;
    masculine: string;
    feminine: string;
    knowPrompt: string;
    stillLearning: string;
    iKnow: string;
  };
  // Exercise chrome. *Kicker glosses render under an uppercase style, so they
  // are stored already-uppercased (Turkish with correct İ).
  exercises: {
    chooseKicker: string;
    translateKicker: string;
    trueFalseKicker: string;
    fillKicker: string;
    matchKicker: string;
    writeKicker: string;
    matchInstruction: string;
    correctAnswer: string;
    correctSpelling: string;
    typeAnswer: string;
    fillBlank: string;
    writePlaceholder: string;
    true: string;
    false: string;
    /** Spoken form of an option once the answer is shown. */
    optionCorrectA11y: (label: string) => string;
    optionWrongA11y: (label: string) => string;
    // The Kurdish letter row under a typed answer.
    insertLetterA11y: (letter: string) => string;
    lowercaseA11y: string;
    uppercaseA11y: string;
    /** Spoken name of the typed-answer field; its placeholder goes away once typing starts. */
    answerFieldA11y: string;
    /** Gives up on a question the learner would otherwise have to guess at. */
    dontKnow: string;
    // Match pairs, spoken as each pair is tried.
    pairMatchedA11y: (word: string, meaning: string) => string;
    pairWrongA11y: string;
    tileMatchedA11y: (label: string) => string;
    // Word order: tap the tiles into a sentence.
    orderKicker: string;
    orderPlaceholder: string;
    orderAddHint: string;
    orderRemoveHint: string;
    orderPlacedA11y: (word: string, position: number) => string;
    orderUsedA11y: (word: string) => string;
    /** Spoken after every tile; empty while no word is placed. */
    orderSentenceA11y: (sentence: string) => string;
  };
  // Answer-feedback gloss line (the Kurmanji headline stays in the sheet).
  feedback: {
    correct: string;
    wrong: string;
    /** Headline after "I don't know": the answer follows, with no verdict. */
    gaveUp: string;
    /** Headline when every pair was matched, but not each at the first try. */
    allMatched: string;
    /** Over the pairs that took more than one try; stored already-uppercased. */
    lookAgain: string;
    answerA11y: (answer: string) => string;
  };
  // Profile screen. Section titles + subtitle render under uppercase styles, so
  // they are stored already-uppercased (Turkish with correct İ). Tier names are
  // natural case (shown mostly in the natural-case streak list).
  profile: {
    subtitle: string;
    editProfileA11y: string;
    editNameA11y: (name: string) => string;
    level: string;
    statStreak: string;
    statStreakA11y: (value: string, tier: string) => string;
    statXp: string;
    statXpA11y: (value: string) => string;
    statDone: string;
    statDoneA11y: (value: string, progress: string) => string;
    srsTitle: string;
    srsLearning: string;
    srsFamiliar: string;
    statMastered: string;
    /** Heads the tip card, so the tip itself does not ask the question again. */
    tipTitle: string;
    forgettingCurveTip: string;
    srsEmptyState: string;
    xpToNext: (xp: number, level: number) => string;
    bestStreak: (n: number) => string;
    tiers: { candle: string; spark: string; campfire: string; bonfire: string; newrozFire: string };
    /** `days` more in a row reach the next streak tier. */
    nextTier: (days: number, tier: string) => string;
    learningSettings: string;
    appSettings: string;
    yourData: string;
    appearance: string;
    appSystem: string;
    appLight: string;
    appDark: string;
    appearanceA11y: (label: string) => string;
    replayIntro: string;
    replayIntroSub: string;
    reset: string;
    resetTitle: string;
    resetMessage: string;
    resetConfirm: string;
    resetFailedTitle: string;
    resetFailedMessage: string;
    /** Erasing one variety. `name` is t.track.names, `others` the varieties that stay. */
    resetTrack: (name: string) => string;
    resetTrackSub: string;
    resetTrackTitle: (name: string) => string;
    resetTrackMessage: (name: string, others: string) => string;
    resetTrackDoneTitle: (name: string) => string;
    resetTrackDoneMessage: string;
    editTitle: string;
    editSub: string;
    namePlaceholder: string;
    /** Stands in for the learner's name when the taught word for it is unauthored. */
    nameFallback: string;
    symbol: string;
    /** Meanings of the avatar symbols; the taught word is joined on by spokenPair() (data/chrome). */
    symbolNames: { sun: string; flame: string; mountain: string; wheat: string; tulip: string; star: string; heart: string; book: string };
    color: string;
    colorNames: {
      newrozFire: string;
      flagRed: string;
      flagGreen: string;
      sunGold: string;
      mountainSky: string;
      twilight: string;
      kilimEarth: string;
      cedar: string;
    };
    /** `name` is one of colorNames. */
    colorA11y: (name: string) => string;
    prefSoundEffects: string;
    prefHaptics: string;
    prefCardDirection: string;
    /** Explains the arrow line above it ("Kurdî → English"): which side comes first. */
    prefCardDirKuTrEn: string;
    prefCardDirTrEnKu: string;
  };
  // Badges, in Profile and in the reward popup. A badge's own name and
  // description are data (data/badges.ts). title is stored already-uppercased.
  badges: {
    title: string;
    progress: (earned: number, total: number) => string;
    cardA11y: (name: string, description: string, earned: boolean) => string;
    /** Spoken after cardA11y on a locked badge whose card shows "6 / 10". */
    towardA11y: (current: number, target: number) => string;
    showAll: (total: number) => string;
    showFewer: string;
  };
  // Lesson screen. *Gloss/stat/kicker labels render under uppercase styles, so
  // they are stored already-uppercased (Turkish with correct İ).
  lesson: {
    coach: { title: string; description: string }[];
    keepGoing: string;
    /** A lesson left halfway, on its card: the question to go on with, counted as in the lesson. */
    halfway: (at: number, of: number) => string;
    /** Asked when a lesson that was left halfway is opened again. */
    resumeTitle: string;
    resumeSub: (at: number, of: number) => string;
    startOver: string;
    notFoundTitle: string;
    notFoundMessage: string;
    comingSoonTitle: string;
    comingSoonMessage: (title: string) => string;
    complete: string;
    finishMessages: { min0: string; min50: string; min80: string; min100: string };
    scoreLabel: string;
    correctLabel: string;
    xpLabel: string;
    newWords: string;
    learnFirst: string;
    learnFirstSub: string;
    /** In place of newWords when some of the words were taught before. */
    lessonWords: string;
    /** On the card of a word taught before. */
    seenBefore: string;
    // The start of a review lesson or a replay: the words stay hidden until asked for.
    recallTitle: string;
    recallSub: string;
    showWords: string;
    startPractice: string;
    closeIntroA11y: string;
    closeLessonA11y: string;
    /** Rendered small, so stored already-uppercased. */
    comboBroke: (n: number) => string;
    maxCombo: (n: number) => string;
    /** Bridge half of the combo kicker over the praise; stored already-uppercased. */
    comboKicker: (n: number) => string;
    /** Meanings of the taught combo praise, keyed by its chrome slot. */
    praise: Record<PraiseSlot, string>;
    bonusXp: (n: number) => string;
    /** Rendered uppercase, so stored already-uppercased. */
    mistakesTitle: string;
    // Where to go from the finish screen. *Complete are stored already-uppercased.
    nextLesson: (title: string) => string;
    nextUnit: (title: string) => string;
    backToUnit: string;
    tryAgain: string;
    unitComplete: string;
    unitCompleteSub: (title: string) => string;
    courseComplete: string;
    courseCompleteSub: string;
    /** Under the spelling note when accented letters were typed plain (AnswerNote 'accents'). */
    spellingHint: string;
    /** Under the spelling note when only spaces or hyphens differ (AnswerNote 'spacing'). */
    spacingHint: string;
    /** Under the right answer when l/ll or r/rr was the mistake (AnswerNote 'digraph'). */
    digraphHint: string;
    /**
     * A replay that paid nothing while one without mistakes still could. It does
     * not ask for a better score: the best one can be 100% already, saved when
     * the lesson was shorter, and a little better can round to the same XP.
     */
    replayXpHint: string;
    /** A replay that paid nothing because the best score has already paid everything. */
    replayAllEarned: string;
  };
  // Story reader + comprehension quiz. *Gloss labels render under uppercase
  // styles, so they are stored already-uppercased (Turkish with correct İ).
  story: {
    notFoundTitle: string;
    notFoundMessage: string;
    closeQuizA11y: string;
    comprehensionComplete: string;
    scoreResult: (correct: number, total: number, pct: number) => string;
    backToStory: string;
    comprehensionKicker: string;
    seeResults: string;
    next: string;
    tapHint: string;
    /** Spoken after a word of the text, which is itself the label. */
    wordHintA11y: string;
    /** Spoken before a whole paragraph, and to say which one a button belongs to. */
    paragraphA11y: (n: number) => string;
    /** Puts the tapped word into the review deck. */
    addWord: string;
    wordAdded: string;
    wordInDeck: string;
    /** Leaving the quiz after an answer was given. */
    quitQuizTitle: string;
    quitQuizMessage: string;
    quitQuiz: string;
    /** Shows or hides what the sentences say, for a reader who wants to check. */
    showTranslation: string;
    hideTranslation: string;
    testComprehension: string;
    questionsCount: (n: number) => string;
    /** Rendered uppercase, so stored already-uppercased. */
    failGloss: string;
    passNeeded: (need: number, total: number) => string;
    /** Best quiz result of a story; `pct` comes from formatPercent. */
    best: (pct: string) => string;
    /** This result beat the best one before it. */
    newBest: (before: string) => string;
    retryQuiz: string;
  };
  // Spaced-repetition review (reuses the flashcard flow for words that are due).
  // kicker renders under an uppercase style, so it is stored already-uppercased.
  review: {
    kicker: string;
    title: string;
    due: (n: number) => string;
    emptyTitle: string;
    emptyMessage: string;
    a11y: string;
    weakTitle: string;
    weakDue: (n: number) => string;
    weakA11y: string;
    weakEmptyTitle: string;
    weakEmptyMessage: string;
  };
  // Daily goal + reminders. *Section/label headers render uppercase, so they are
  // stored already-uppercased (Turkish with correct İ). wordOfDay* is the
  // scheduled notification copy; perm* is the permission-denied alert.
  reminders: {
    dailyGoal: string;
    /** Takes the taught praise; an unauthored one leaves the bridge line alone. */
    goalMet: (praise: string) => string;
    goalRemaining: (xp: number) => string;
    remindersLabel: string;
    remindersSub: string;
    /** Replaces remindersSub while reminders are wanted but the system blocks them. */
    blocked: string;
    reminderTime: string;
    goalPickerTitle: string;
    /** Name of the Android notification channel, listed in the system settings. */
    channelName: string;
    wordOfDayTitle: string;
    wordOfDayBody: (word: string, meaning: string) => string;
    // Second sentence of the notification: one while there is a streak to keep, one without.
    keepStreak: (days: number) => string;
    fewMinutes: string;
    permTitle: string;
    permMessage: string;
    openSettings: string;
  };
  // Reading, saving and moving the learner's progress.
  storage: {
    loadErrorTitle: string;
    loadErrorMessage: string;
    retry: string;
    /** Shown once after damaged data was replaced, keyed by the store's `recovery`. */
    recovered: Record<'backup' | 'empty', string>;
    /** Asked before a progress file replaces what is on the phone. */
    importTitle: string;
    importMessage: (lessons: number, words: number, stories: number) => string;
    /** Added to importMessage when the file says when it was made. */
    importSavedOn: (date: string) => string;
    importConfirm: string;
    importDoneTitle: string;
    importDoneMessage: string;
    importFailedTitle: string;
    importFailed: Record<ImportFailure, string>;
    // The two file rows in Profile.
    saveFile: string;
    saveFileSub: string;
    saveFailedTitle: string;
    saveFailedMessage: string;
    restoreFile: string;
    restoreFileSub: string;
  };
  // Help, contact and credits at the end of Profile, and the mail they open.
  about: {
    title: string;
    report: string;
    reportSub: string;
    contact: string;
    privacy: string;
    privacySub: string;
    sources: string;
    sourcesSub: string;
    /** Heading above the people who read the words, in the list of sources. */
    speakers: string;
    speakersNote: string;
    /** How many words one of them reads. */
    speakerWords: (n: number) => string;
    speakerLicenceA11y: (speaker: string, licence: string) => string;
    version: (version: string) => string;
    /** First line of a report mail, above the space for the learner's own text. */
    mailPrompt: string;
    mailSubject: string;
    /** Last lines of every mail. Nothing in them says who the learner is. */
    mailDetails: (version: string, variety: string, language: string) => string;
    mailFailedTitle: string;
    mailFailedMessage: (address: string) => string;
    linkFailedTitle: string;
    linkFailedMessage: (url: string) => string;
  };
  // Full-screen reward popup (level-up / new streak tier / new badge). The
  // taught-language headline and dismiss label come from data/chrome.ts; only the
  // eyebrow and the level detail are localized here.
  celebration: {
    levelUp: string;
    newStreakTier: string;
    newBadge: string;
    /** Two or more badges won by the same activity. */
    newBadges: string;
    reachedLevel: (n: number) => string;
  };
}
