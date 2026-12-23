// Fêrbûn — Course & Unit structure
// Derived from Thackston's Kurmanji Kurdish Reference Grammar

export interface Course {
  id: string;
  title: string;
  titleKu: string;
  description: string;
  icon: string;
  units: Unit[];
  // Optional Turkish bridge-language text (falls back to English when absent).
  titleTr?: string;
  descriptionTr?: string;
}

export interface Unit {
  id: string;
  courseId: string;
  title: string;
  titleKu: string;
  description: string;
  icon: string;
  order: number;
  lessons: Lesson[];
  // Optional Turkish bridge-language text (falls back to English when absent).
  titleTr?: string;
  descriptionTr?: string;
  /**
   * Added after learners were already past this point of the course. It opens
   * like any other unit but never locks what follows it, so nobody finds a unit
   * closed that was open before the update.
   */
  lateAddition?: boolean;
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  titleKu: string;
  type: 'vocab' | 'grammar' | 'culture' | 'reading';
  order: number;
  xpReward: number;
  exercises: Exercise[];
  // Optional Turkish bridge-language title (falls back to English when absent).
  titleTr?: string;
}

export type ExerciseType =
  | 'multiple_choice'
  | 'translation'
  | 'fill_blank'
  | 'match_pairs'
  | 'true_false'
  | 'writing'  // Show meaning → user writes Kurdish word/phrase
  | 'word_order';  // Show meaning → user taps word tiles into a Kurdish sentence

export interface Exercise {
  id: string;
  lessonId: string;
  type: ExerciseType;
  questionEn?: string;
  questionKu?: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation?: string;
  order: number;
  // Optional Turkish bridge-language fields (fall back to English when absent).
  // questionKuTr only for the rare statement that embeds a gloss (e.g. 'na = yes').
  // optionsTr + correctAnswerTr are resolved together so a multiple-choice answer
  // can never desync across languages.
  questionTr?: string;
  questionKuTr?: string;
  optionsTr?: string[];
  correctAnswerTr?: string | string[];
  explanationTr?: string;
  // For match_pairs only: Kurdish↔meaning pairs to connect. The bridge language
  // picks the gloss side (tr when present, else en). These exercises use `pairs`
  // instead of options/correctAnswer.
  pairs?: MatchPair[];
  // For word_order only: the Kurdish tiles to arrange. `questionEn`/`questionTr`
  // hold the bare meaning of the sentence, and `correctAnswer` the finished
  // sentence, as a list when more than one order is right (the first is the one
  // shown as the answer). Every accepted sentence is built from `words` alone.
  words?: string[];
  /** Extra word_order tiles that belong in no accepted sentence. */
  distractors?: string[];
  /**
   * fill_blank only: the blank is a vocabulary word, so a missing accent is
   * accepted with a spelling note, as in every other typed question. Left out,
   * the blank tests a grammar form and its letters have to be exact.
   */
  lenientSpelling?: boolean;
  /**
   * The words this exercise adds to the lesson's teach cards, in place of the
   * card read off its prompt. For answers that are no translation pair ("ez /
   * min") and for words with more meanings than the exercise asks about. An
   * empty list adds no card.
   */
  teach?: MatchPair[];
}

/** A single Kurdish word and its meaning, for match_pairs exercises. */
export interface MatchPair {
  ku: string;
  en: string;
  tr?: string;
}

/**
 * Grammatical gender of a noun. 'm/f' is for a noun that names a person of
 * either sex: "mamoste" is masculine for a man and feminine for a woman, so
 * the ending follows the person (mamosteyê min, mamosteya min).
 */
export type Gender = 'm' | 'f' | 'm/f';

export interface VocabWord {
  id: string;
  wordKu: string;
  wordEn: string;
  gender?: Gender;
  partOfSpeech: string;
  exampleKu?: string;
  exampleEn?: string;
  theme: string;
  unitId?: string;
  // Optional Turkish bridge-language gloss/example (fall back to English when absent).
  wordTr?: string;
  exampleTr?: string;
}

export interface UserProgress {
  lessonId: string;
  completed: boolean;
  score: number;
  completedAt?: string;
  /** Best XP ever earned on this lesson; replays only award the improvement over it. */
  xpEarned?: number;
}

export interface VocabMastery {
  vocabId: string;
  masteryLevel: number; // 0-5
  nextReviewAt?: string;
  lastReviewedAt?: string;
}
