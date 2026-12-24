import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GUTTER, MAX_WIDTH } from '../theme';
import { useColors } from '../theme/themeContext';
import { useLang } from '../i18n/LanguageProvider';
import { exerciseExplanation, resolveChoices, resolveTypedAnswer, unitTitle } from '../i18n/content';
import { useAnnounce } from '../hooks/useAnnounce';
import { useTrackContent } from '../hooks/useTrackContent';
import { THEME_MOTIF } from '../kilim/motifs';
import { palette } from '../kilim/palettes';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useProgressStore } from '../stores/progressStore';
import { displayAnswer } from '../utils/answers';
import { PlacementResult, PlacementState, isTestOver, placementResult, placementUnits, withAnswer } from '../utils/placement';
import { AnswerMeta } from '../components/exercises/answerTypes';
import Question from '../components/exercises/Question';
import Motif from '../components/kilim/Motif';
import Verdict from '../components/lesson/Verdict';
import Btn from '../components/ui/Btn';
import SystemBar from '../components/ui/SystemBar';
import Thread from '../components/ui/Thread';
import TopBar from '../components/ui/TopBar';
import Txt from '../components/ui/Txt';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Placement'>;

/**
 * The placement test: a few questions per unit in course order, until one that
 * the rest of the course needs is too hard. Nothing is recorded while it runs.
 * Only a yes on the result page changes anything, and all it does is mark lessons
 * as skipped.
 */
export default function PlacementScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const c = useColors();
  const { t, lang } = useLang();
  const content = useTrackContent();
  const [rounds] = useState(() => placementUnits(content));
  const [test, setTest] = useState<PlacementState>({ won: [], answers: [] });
  const [verdict, setVerdict] = useState<{ correct: boolean; meta?: AnswerMeta } | null>(null);
  const [finished, setFinished] = useState(rounds.length === 0);
  const [headerHeight, setHeaderHeight] = useState(0);

  // An answer counts from the moment its verdict is shown, not from the tap that closes it.
  const counted = verdict ? withAnswer(test, verdict.correct, rounds) : test;
  const goOn = (over: boolean) => {
    setTest(counted);
    setVerdict(null);
    setFinished(over);
  };
  // What was passed so far still says where to start, so leaving halfway shows the result first.
  usePreventRemove(!finished && counted.won.includes(true), ({ data }) => {
    if (data.action.type === 'RESET') navigation.dispatch(data.action);
    else goOn(true);
  });
  const leave = () => navigation.goBack();
  const bar = <SystemBar />;

  if (finished) {
    return (
      <View style={[s.fill, { backgroundColor: c.wall }]}>
        {bar}
        <TopBar onExit={leave} />
        <Result result={placementResult(rounds, test.won, content.courses)} first={placementResult(rounds, [], content.courses).start} />
      </View>
    );
  }

  const { won, answers } = test;
  const round = rounds[won.length];
  const question = round.questions[answers.length];
  const choices = question.type === 'multiple_choice' ? resolveChoices(question, lang).correct : null;
  const right = displayAnswer(choices ?? resolveTypedAnswer(question, lang));
  const { correct, meta } = verdict ?? {};

  return (
    <View style={[s.fill, { backgroundColor: c.wall }]}>
      {bar}
      <View onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <TopBar onExit={leave} exitLabel={t.placement.leave}>
          <Thread value={won.length / rounds.length} label={`${t.placement.title}. ${won.length}/${rounds.length}`} />
        </TopBar>
        <Txt v="small" color={c.ink2} style={s.where}>{`${unitTitle(round.unit, lang)} · ${t.placement.question(answers.length + 1, round.questions.length)}`}</Txt>
      </View>

      <View key={question.id} style={s.fill}>
        <View style={s.fill}>
          <Question exercise={question} onAnswer={(ok, m) => setVerdict({ correct: ok, meta: m })} disabled={!!verdict} keyboardVerticalOffset={Math.max(headerHeight, insets.top)} />
        </View>
        {/* The typed questions have this button already. A guess would place the learner too far on. */}
        {choices !== null && !verdict && (
          <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
            <Btn label={t.exercises.dontKnow} kind="outline" onPress={() => setVerdict({ correct: false, meta: { gaveUp: true } })} feel="none" />
          </View>
        )}
      </View>

      {verdict && (
        <Verdict
          tone={correct ? 'right' : meta?.gaveUp ? 'plain' : 'wrong'}
          headline={t.feedback.gaveUp}
          answer={correct ? (meta?.spelling ? { label: t.exercises.correctSpelling, text: meta.spelling } : undefined) : { label: meta?.gaveUp ? undefined : t.exercises.correctAnswer, text: right }}
          explanation={exerciseExplanation(question, lang)}
          onNext={() => goOn(isTestOver(counted, rounds))}
        />
      )}
    </View>
  );
}

/** Where to start, in plain words, and the choice. */
function Result({ result, first }: { result: PlacementResult; first: PlacementResult['start'] }) {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const c = useColors();
  const { t, lang } = useLang();
  const { courses } = useTrackContent();
  const { skipLessons, isLessonPassed } = useProgressStore();
  const { skip, start } = result;
  // Counted once: after a yes there is nothing left to skip.
  const [toSkip] = useState(() => skip.filter((id) => !isLessonPassed(id)).length);
  const unit = start && courses.flatMap((course) => course.units).find((u) => u.id === start.unitId);
  const placed = skip.length > 0;
  const lead = !placed ? t.placement.fromStart : unit ? t.placement.startAt(unitTitle(unit, lang)) : t.placement.allPassed;
  const more = placed && unit ? t.placement.skips(toSkip) : '';
  useAnnounce([t.placement.resultTitle, lead, more].filter(Boolean).join('. '));

  const open = (lesson: PlacementResult['start']) => {
    if (lesson) navigation.replace('Lesson', { lessonId: lesson.lessonId, unitId: lesson.unitId });
    else navigation.popTo('MainTabs');
  };
  const accept = () => {
    skipLessons(skip);
    open(start);
  };

  return (
    <>
      <ScrollView contentContainerStyle={s.result} showsVerticalScrollIndicator={false}>
        <Motif name={THEME_MOTIF.places} palette={palette(6)} width={132} />
        <Txt v="heading" style={s.title} accessibilityRole="header">{t.placement.resultTitle}</Txt>
        <Txt v="lead">{lead}</Txt>
        {more ? <Txt color={c.ink2} style={s.more}>{more}</Txt> : null}
      </ScrollView>
      <View style={[s.foot, { paddingBottom: insets.bottom + 14 }]}>
        {placed ? (
          <>
            <Btn label={unit ? t.placement.accept : t.placement.acceptAll} onPress={accept} />
            <Btn label={t.placement.decline} kind="outline" onPress={() => open(first)} />
          </>
        ) : <Btn label={t.placement.startFirst} onPress={() => open(first)} />}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  where: { paddingHorizontal: GUTTER, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  result: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: GUTTER, paddingBottom: 20, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  title: { marginTop: 18, marginBottom: 8 },
  more: { marginTop: 10 },
  foot: { paddingHorizontal: GUTTER, paddingTop: 10, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
});
