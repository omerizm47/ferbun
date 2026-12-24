import type { VocabWord } from '../../data/types';
import type { WordRecord } from '../../stores/progressMigration';
import { selectDueVocabIds, selectWeakVocabIds } from '../../stores/progressStore';
import { REVIEW_SESSION_SIZE } from '../../theme';
import { shuffle } from '../../utils/shuffle';

/** One run through a deck. Plain data, so taking an answer back is going back to the object before it. */
export interface FlashcardSession {
  /** The cards of the deck in order, then every missed one again. */
  queue: VocabWord[];
  index: number;
  /** Ids known at first sight. A word missed earlier in the session was just shown with its answer, and is not. */
  known: string[];
  missed: string[];
}

export const startSession = (cards: VocabWord[]): FlashcardSession => ({ queue: cards, index: 0, known: [], missed: [] });

/** The session after the current card was rated. A missed card comes round again at the end. */
export function rateCard(session: FlashcardSession, knows: boolean): FlashcardSession {
  const word = session.queue[session.index];
  if (!word) return session;
  const next = { ...session, index: session.index + 1 };
  const missedBefore = session.missed.includes(word.id);
  if (knows) return missedBefore ? next : { ...next, known: [...session.known, word.id] };
  return {
    ...next,
    queue: [...session.queue, word],
    missed: missedBefore ? session.missed : [...session.missed, word.id],
  };
}

/** What a deck is asked for: the params of the Flashcard route. */
export interface DeckRequest {
  theme?: string;
  mode?: 'review' | 'weak';
  vocabId?: string;
}

interface DeckSource {
  getVocabByTheme: (theme: string) => VocabWord[];
  getVocabById: (id: string) => VocabWord | undefined;
}

/**
 * A theme in a new order every time: numbers that always come as one, two, three
 * are answered by counting. New and due words lead, mastered ones close.
 */
function themeDeck(words: VocabWord[], mastery: Record<string, WordRecord>, now: number): VocabWord[] {
  const due = new Set(selectDueVocabIds(mastery, now));
  const rank = (word: VocabWord) => {
    const record = mastery[word.id];
    if (!record || due.has(word.id)) return 0;
    return record.masteryLevel >= 4 ? 2 : 1;
  };
  return shuffle(words).sort((a, b) => rank(a) - rank(b));
}

/** Long enough to play a round, look at its result and go on from there. */
const JUST_MISSED_MS = 60 * 60 * 1000;
const justMissed = (record: WordRecord | undefined, now: number) =>
  !!record?.missedAt && now - Date.parse(record.missedAt) < JUST_MISSED_MS;

/**
 * Weakest first, but the words missed just now go before them, the latest in
 * front. The Word Marathon sends its learner here from the list of those, and
 * behind twenty older weak words they would never come up.
 */
function weakIds(mastery: Record<string, WordRecord>, now: number): string[] {
  const ids = selectWeakVocabIds(mastery);
  const fresh = ids.filter((id) => justMissed(mastery[id], now))
    .sort((a, b) => Date.parse(mastery[b].missedAt!) - Date.parse(mastery[a].missedAt!));
  return [...new Set([...fresh, ...ids])];
}

/**
 * The words a review has to offer, most urgent first. `seen` are the ones already
 * answered in this sitting: a missed word is due again at once and a weak one
 * stays weak, so without it going on would bring the same cards round.
 */
export function reviewWords(
  mode: 'review' | 'weak',
  { getVocabById }: Pick<DeckSource, 'getVocabById'>,
  mastery: Record<string, WordRecord>,
  seen: ReadonlySet<string> = new Set(),
  now: number = Date.now(),
): VocabWord[] {
  const ids = mode === 'review' ? selectDueVocabIds(mastery, now) : weakIds(mastery, now);
  return ids.filter((id) => !seen.has(id)).map(getVocabById).filter((word): word is VocabWord => !!word);
}

/**
 * The cards of one sitting. A review holds REVIEW_SESSION_SIZE of them at most;
 * a theme is small enough to go through whole.
 */
export function dealDeck(
  { theme, mode, vocabId }: DeckRequest,
  source: DeckSource,
  mastery: Record<string, WordRecord>,
  seen?: ReadonlySet<string>,
  now: number = Date.now(),
): VocabWord[] {
  const first = vocabId ? source.getVocabById(vocabId) : undefined;
  // A word on its own opens its theme, so there is something to go on with.
  const themeId = theme ?? first?.theme;
  let cards: VocabWord[] = [];
  if (mode) {
    cards = reviewWords(mode, source, mastery, seen, now).slice(0, REVIEW_SESSION_SIZE);
    if (mode === 'weak') {
      const fresh = cards.filter((word) => justMissed(mastery[word.id], now));
      cards = [...shuffle(fresh), ...shuffle(cards.filter((word) => !fresh.includes(word)))];
    }
  } else if (themeId) {
    cards = themeDeck(source.getVocabByTheme(themeId), mastery, now);
  }
  return first ? [first, ...cards.filter((word) => word.id !== first.id)] : cards;
}
