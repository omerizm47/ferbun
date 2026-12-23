import { useCallback } from 'react';
import type { Gender, VocabWord } from '../../data/types';
import { bilingualKicker, ChromeText } from '../../data/chrome';
import { useChrome } from '../../hooks/useChrome';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { themeLabel, vocabExample, vocabGloss } from '../../i18n/content';
import { partOfSpeechLabel } from '../../i18n/partOfSpeech';
import type { UiStrings } from '../../i18n/types';
import { homographsOf, sameMeaningWords } from '../../utils/answers';
import { areSynonyms } from '../../utils/rapidFire';

/** Everything the app can say about a word, worded for the learner. A part it has nothing on is undefined. */
export interface WordFacts {
  gloss: string;
  partOfSpeech: string;
  /** "nêr · masculine". The taught half is left out on a track that has no word for it. */
  gender?: string;
  /** Part of speech and gender in one phrase, for a line of its own or a screen reader. */
  grammar: string;
  arabic?: string;
  /** Other taught words that mean the same: "also: kûçik". */
  also?: string;
  /**
   * What tells a word from another one that is spelled like it: the theme (roj "sun" and roj "day"),
   * or the part of speech where both stand in one theme (ku "where?" and ku "that").
   */
  sense?: string;
  example?: { ku: string; gloss?: string };
  /** The dictionaries do not bear the word out, and the learner is told so. */
  awaitingReview: boolean;
}

function genderBadge(gender: Gender, chrome: ChromeText, t: UiStrings): string {
  if (gender === 'm') return bilingualKicker(chrome.genderM, t.flashcard.masculine);
  if (gender === 'f') return bilingualKicker(chrome.genderF, t.flashcard.feminine);
  const taught = chrome.genderM && chrome.genderF ? `${chrome.genderM} / ${chrome.genderF}` : '';
  return bilingualKicker(taught, `${t.flashcard.masculine} / ${t.flashcard.feminine}`);
}

/** Looks a word of the active track up; shared by the flashcard and the detail sheet, so both say the same. */
export function useWordFacts(): (word: VocabWord) => WordFacts {
  const { vocabulary, vocabThemes, getArabicForm, isAwaitingReview } = useTrackContent();
  const { t, lang } = useLang();
  const chrome = useChrome();
  return useCallback((word) => {
    const synonyms = sameMeaningWords(word, vocabulary, lang).filter((w) => areSynonyms(w, word)).map((w) => w.wordKu);
    const theme = vocabThemes.find((th) => th.id === word.theme);
    const twins = homographsOf(word, vocabulary);
    const sense = twins.some((w) => w.theme === word.theme)
      ? partOfSpeechLabel(word.partOfSpeech, lang)
      : theme && themeLabel(theme, lang);
    return {
      gloss: vocabGloss(word, lang),
      partOfSpeech: partOfSpeechLabel(word.partOfSpeech, lang),
      gender: word.gender && genderBadge(word.gender, chrome, t),
      grammar: partOfSpeechLabel(word.partOfSpeech, lang, word.gender),
      arabic: getArabicForm(word.id),
      also: synonyms.length > 0 ? t.flashcard.also([...new Set(synonyms)].join(', ')) : undefined,
      sense: twins.length > 0 ? sense : undefined,
      example: word.exampleKu ? { ku: word.exampleKu, gloss: vocabExample(word, lang) } : undefined,
      awaitingReview: isAwaitingReview(word.id),
    };
  }, [vocabulary, vocabThemes, getArabicForm, isAwaitingReview, t, lang, chrome]);
}
