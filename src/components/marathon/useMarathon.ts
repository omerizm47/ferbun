import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useTrackContent } from '../../hooks/useTrackContent';
import { useLang } from '../../i18n/LanguageProvider';
import { RapidFireResult, useProgressStore } from '../../stores/progressStore';
import { CardState, dealWords, makeRapidFireCard } from '../../utils/rapidFire';
import { marathonWords } from './marathonWords';
import { answer, pause, proceed, Round, startRound, stop, tick } from './round';

/** How long the right meaning stays up while the clock waits. */
export const CORRECTION_MS = 2000;

interface Options {
  /** After every step: an answer, a tick of the clock, a pause, the next card. */
  onStep: (next: Round, previous: Round) => void;
  /** The round is over and saved. */
  onOver: (round: Round, result: RapidFireResult) => void;
}

/** Runs the rounds of the Word Marathon: the clock, the pause, the cards, and saving the result. */
export function useMarathon({ onStep, onOver }: Options) {
  const content = useTrackContent();
  const { lang } = useLang();
  const vocabMastery = useProgressStore((st) => st.vocabMastery);
  const isLessonPassed = useProgressStore((st) => st.isLessonPassed);
  const best = useProgressStore((st) => st.rapidFireBest[st.activeTrack] ?? 0);
  const recordRapidFire = useProgressStore((st) => st.recordRapidFire);
  const asks = useMemo(() => marathonWords(content, vocabMastery, isLessonPassed), [content, vocabMastery, isLessonPassed]);

  const [round, setRound] = useState<Round | null>(null);
  // The clock, a swipe that is still flying and the app going away all act on
  // the round as it is now, which the last render may not show yet.
  const live = useRef<Round | null>(null);
  const deal = useRef<() => CardState>(() => { throw new Error('No round has been started'); });

  const save = useCallback(({ right, maxCombo, missed }: Round) =>
    recordRapidFire({ right, maxCombo, missedIds: missed.map((word) => word.id) }), [recordRapidFire]);

  const callbacks = useRef({ onStep, onOver });
  useEffect(() => { callbacks.current = { onStep, onOver }; });

  const move = useCallback((step: (current: Round) => Round) => {
    const current = live.current;
    if (!current) return;
    const next = step(current);
    if (next === current) return;
    live.current = next;
    setRound(next);
    callbacks.current.onStep(next, current);
    if (next.phase === 'over') callbacks.current.onOver(next, save(next));
  }, [save]);

  const start = (timed: boolean): Round => {
    const nextWord = dealWords(asks.words);
    deal.current = () => makeRapidFireCard(nextWord(), lang, asks.words, content.vocabulary);
    const first = startRound(timed, deal.current());
    live.current = first;
    setRound(first);
    return first;
  };

  const phase = round?.phase;
  const timed = round?.timed ?? false;

  useEffect(() => {
    if (!timed || phase !== 'asking') return;
    const clock = setInterval(() => move(tick), 1000);
    return () => clearInterval(clock);
  }, [timed, phase, move]);

  const next = useCallback(() => move((current) => proceed(current, deal.current)), [move]);
  useEffect(() => {
    // Without a clock the learner decides when they have read it.
    if (!timed || phase !== 'correcting') return;
    const timer = setTimeout(next, CORRECTION_MS);
    return () => clearTimeout(timer);
  }, [timed, phase, next]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') move(pause);
    });
    return () => sub.remove();
  }, [move]);

  // A round that disappears with its screen was still played.
  useEffect(() => () => {
    const last = live.current;
    live.current = null;
    if (last && last.phase !== 'over' && last.asked > 0) save(last);
  }, [save]);

  return {
    round,
    best,
    /** How many of the words that will be asked the learner has met, and whether others had to be added. */
    met: asks.met,
    toppedUp: asks.words.length > asks.met,
    start,
    answer: (saysCorrect: boolean) => move((current) => answer(current, saysCorrect, deal.current)),
    next,
    stop: () => move(stop),
  };
}
