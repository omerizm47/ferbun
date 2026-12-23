// Content resolution layer: given a content object and the active bridge
// language, return the right string. Turkish is used only when present;
// otherwise English is returned. This means partial translation can never
// break the app — an untranslated lesson simply shows English.
//
// The language being taught (Kurmanji: titleKu, wordKu, StoryWord.ku, the
// Kurdish story text) is never routed through here — it is identical for every
// learner.

import { Lang, TrackSize, UiStrings } from './types';
import type { Course, Unit, Lesson, Exercise, VocabMastery, VocabWord } from '../data/types';
import type { Story, StoryWord, ComprehensionQuestion } from '../data/stories';
import type { TrackContent, TrackDef } from '../data/tracks';
import { calendarDaysSince } from '../utils/dates';

/** Bridge-language pick: Turkish when active and provided, else English. */
function bridge(lang: Lang, tr: string | undefined, en: string): string {
  return lang === 'tr' && tr ? tr : en;
}

// --- Course / Unit / Lesson ------------------------------------------------
export const courseTitle = (c: Course, lang: Lang): string => bridge(lang, c.titleTr, c.title);
export const courseDescription = (c: Course, lang: Lang): string =>
  bridge(lang, c.descriptionTr, c.description);
export const unitTitle = (u: Unit, lang: Lang): string => bridge(lang, u.titleTr, u.title);
export const unitDescription = (u: Unit, lang: Lang): string =>
  bridge(lang, u.descriptionTr, u.description);
export const lessonTitle = (l: Lesson, lang: Lang): string => bridge(lang, l.titleTr, l.title);

// --- Exercises -------------------------------------------------------------
/** The bridge-language instruction/gloss (questionEn slot). */
export const exercisePrompt = (e: Exercise, lang: Lang): string | undefined =>
  e.questionEn === undefined ? undefined : bridge(lang, e.questionTr, e.questionEn);

/** The displayed Kurmanji line; localized only when it embeds a gloss (e.g. "na = yes"). */
export const exercisePromptKu = (e: Exercise, lang: Lang): string | undefined =>
  e.questionKu === undefined ? undefined : bridge(lang, e.questionKuTr, e.questionKu);

export const exerciseExplanation = (e: Exercise, lang: Lang): string | undefined =>
  e.explanation === undefined ? undefined : bridge(lang, e.explanationTr, e.explanation);

/**
 * Multiple-choice options and their correct answer, resolved together so they
 * always come from the same language. If the Turkish pair is incomplete, both
 * fall back to English — the answer can never desync.
 */
export function resolveChoices(
  e: Exercise,
  lang: Lang,
): { options: string[] | undefined; correct: string | string[] } {
  if (lang === 'tr' && e.optionsTr && e.correctAnswerTr !== undefined) {
    return { options: e.optionsTr, correct: e.correctAnswerTr };
  }
  return { options: e.options, correct: e.correctAnswer };
}

/**
 * Correct answer for a typed (translation / fill-in) exercise. Normally the
 * answer is Kurmanji (typed identically in either bridge language), so this
 * just returns correctAnswer. The rare exception is a fill-in-the-gloss item
 * (e.g. "Ez dizanim → I ____"), where correctAnswerTr supplies the Turkish word.
 */
export function resolveTypedAnswer(e: Exercise, lang: Lang): string | string[] {
  if (lang === 'tr' && e.correctAnswerTr !== undefined) return e.correctAnswerTr;
  return e.correctAnswer;
}

// --- Vocabulary ------------------------------------------------------------
export const vocabGloss = (w: VocabWord, lang: Lang): string => bridge(lang, w.wordTr, w.wordEn);
export const vocabExample = (w: VocabWord, lang: Lang): string | undefined =>
  w.exampleEn === undefined ? undefined : bridge(lang, w.exampleTr, w.exampleEn);

/**
 * Where a word stands, for its detail sheet: the same three stages as the filter
 * chips, then when it comes back ("Familiar · next review in 3 days").
 */
export function wordStatus(mastery: VocabMastery | undefined, t: UiStrings, now: Date = new Date()): string {
  if (!mastery) return t.vocab.statusNotStudied;
  const stage =
    mastery.masteryLevel >= 4 ? t.vocab.filterMastered
    : mastery.masteryLevel >= 2 ? t.vocab.filterFamiliar
    : t.vocab.filterLearning;
  const due = mastery.nextReviewAt ? new Date(mastery.nextReviewAt) : null;
  const daysAgo = calendarDaysSince(mastery.nextReviewAt, now);
  if (!due || daysAgo === null) return stage;
  return `${stage} · ${due <= now ? t.vocab.reviewNow : t.vocab.nextReview(-daysAgo)}`;
}

/** Theme label resolver (structural: works for VOCAB_THEMES entries). */
export const themeLabel = (
  t: { label: string; labelTr?: string },
  lang: Lang,
): string => bridge(lang, t.labelTr, t.label);

// --- Tracks ------------------------------------------------------------------
/** What a learner can study in a track today. A lesson counts once it has exercises to answer. */
export function trackSize(content: TrackContent): TrackSize {
  const lessons = content.courses.flatMap((c) => c.units.flatMap((u) => u.lessons));
  return {
    lessons: lessons.filter((l) => content.getExercisesForLesson(l.id).length > 0).length,
    words: content.vocabulary.length,
    stories: content.stories.length,
  };
}

/** Body of the "switch variety?" dialog for the track being switched to. */
export const trackSwitchMessage = (track: TrackDef, t: UiStrings): string =>
  t.track.switchMessage({ id: track.id, ...trackSize(track.content) });

/**
 * The word on the intro's mock-up cards with its meaning, read from the track's
 * own vocabulary so the intro never shows a word the track does not teach.
 * Undefined when the track has no sample word; the cards are then left out.
 */
export function introSample(track: TrackDef, lang: Lang): { word: string; gloss: string } | undefined {
  const word = track.chrome.onbSampleWord.text;
  const entry = track.content.vocabulary.find((w) => w.wordKu === word);
  return entry && { word: entry.wordKu, gloss: vocabGloss(entry, lang) };
}

// --- Stories ---------------------------------------------------------------
/** Bridge-language title gloss (story.title stays Kurmanji). */
export const storyTitleGloss = (s: Story, lang: Lang): string => bridge(lang, s.titleTr, s.titleEn);
export const storyDescription = (s: Story, lang: Lang): string =>
  bridge(lang, s.descriptionTr, s.description);
export const storyWordGloss = (w: StoryWord, lang: Lang): string => bridge(lang, w.tr, w.en);

/** Comprehension question + options + answer, resolved together (same-language guarantee). */
export function resolveStoryQuestion(
  q: ComprehensionQuestion,
  lang: Lang,
): { question: string; options: string[]; correct: string } {
  if (lang === 'tr' && q.questionTr && q.optionsTr && q.correctAnswerTr !== undefined) {
    return { question: q.questionTr, options: q.optionsTr, correct: q.correctAnswerTr };
  }
  return { question: q.question, options: q.options, correct: q.correctAnswer };
}

// --- Display casing ----------------------------------------------------------
/**
 * Uppercase a bridge-language (TR/EN) label for display. Native and CSS
 * `textTransform: 'uppercase'` ignore Turkish casing rules (i → İ), turning
 * "Sistem" into "SISTEM"; pre-uppercasing with the right rule fixes that (the
 * style's own transform then leaves it unchanged). Never use on Kurmanji text:
 * in Kurmanji, i uppercases to a dotless I.
 */
export function upper(s: string, lang: Lang): string {
  return lang === 'tr' ? s.replace(/i/g, 'İ').toUpperCase() : s.toUpperCase();
}

// --- Numbers -----------------------------------------------------------------
/** A percentage as the bridge language writes it: 80% in English, %80 in Turkish. */
export const formatPercent = (value: number, lang: Lang): string => (lang === 'tr' ? `%${value}` : `${value}%`);

// --- Streak tiers ------------------------------------------------------------
/** Localized name of a streak tier (STREAK_LEVELS[*].label is the stable English key). */
export function streakTierName(label: string, t: UiStrings): string {
  switch (label) {
    case 'Candle': return t.profile.tiers.candle;
    case 'Spark': return t.profile.tiers.spark;
    case 'Campfire': return t.profile.tiers.campfire;
    case 'Bonfire': return t.profile.tiers.bonfire;
    case 'Newroz Fire': return t.profile.tiers.newrozFire;
    default: return label;
  }
}
