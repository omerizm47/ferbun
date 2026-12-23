import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, BackHandler, LayoutChangeEvent } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING, FONT_SIZE, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { exerciseExplanation, resolveChoices, resolveTypedAnswer, unitTitle } from '../i18n/content';
import { bilingualKicker } from '../data/chrome';
import type { Exercise } from '../data/types';
import { useChrome } from '../hooks/useChrome';
import { useTrackContent } from '../hooks/useTrackContent';
import { useAnnounce } from '../hooks/useAnnounce';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useProgressStore } from '../stores/progressStore';
import { displayAnswer } from '../utils/answers';
import { haptics } from '../utils/haptics';
import { PlacementResult, PlacementState, isTestOver, placementResult, placementUnits, withAnswer } from '../utils/placement';
import AnimatedProgressBar from '../components/ui/AnimatedProgressBar';
import AnswerSheet from '../components/ui/AnswerSheet';
import Button from '../components/ui/Button';
import FocusAwareStatusBar from '../components/ui/FocusAwareStatusBar';
import MotifTile from '../components/ui/MotifTile';
import { AnswerHandler, AnswerMeta } from '../components/exercises/answerTypes';
import FillBlankExercise from '../components/exercises/FillBlankExercise';
import MultipleChoiceExercise from '../components/exercises/MultipleChoiceExercise';
import TranslationExercise from '../components/exercises/TranslationExercise';
import WritingExercise from '../components/exercises/WritingExercise';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

/** The kinds of question placementUnits() picks; each draws itself as it does in a lesson. */
const QUESTION_TYPES: Partial<Record<Exercise['type'], React.ComponentType<{
  exercise: Exercise;
  onAnswer: AnswerHandler;
  disabled: boolean;
  keyboardVerticalOffset?: number;
}>>> = {
  multiple_choice: MultipleChoiceExercise,
  translation: TranslationExercise,
  writing: WritingExercise,
  fill_blank: FillBlankExercise,
};

/**
 * The placement test: a few questions per unit in course order, until one that
 * the rest of the course needs is too hard. Nothing is recorded while it runs.
 * Only a yes on the result page changes anything, and all it does is mark lessons
 * as skipped.
 */
export default function PlacementScreen() {
  const navigation = useNavigation<NavProp>();
  const insets = useSafeAreaInsets();
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const s = useMemo(() => makeStyles(c), [c]);
  const content = useTrackContent();
  const [rounds] = useState(() => placementUnits(content));
  const [test, setTest] = useState<PlacementState>({ won: [], answers: [] });
  const [feedback, setFeedback] = useState<{ correct: boolean; meta?: AnswerMeta } | null>(null);
  const [finished, setFinished] = useState(rounds.length === 0);
  const [headerHeight, setHeaderHeight] = useState(0);

  // An answer counts from the moment its sheet is shown, not from the tap that closes the sheet.
  const counted = useMemo(() => (feedback ? withAnswer(test, feedback.correct, rounds) : test), [feedback, test, rounds]);
  const goOn = useCallback((over: boolean) => {
    setTest(counted);
    setFeedback(null);
    setFinished(over);
  }, [counted]);

  const leave = useCallback(() => {
    haptics.selection();
    // What was passed so far still says where to start, so it is not thrown away.
    if (!finished && counted.won.includes(true)) goOn(true);
    else navigation.popTo('MainTabs');
  }, [finished, counted, goOn, navigation]);

  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; });
    return () => sub.remove();
  }, [leave]));

  const statusBar = <FocusAwareStatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />;
  const closeButton = (
    <Pressable onPress={leave} style={s.close} accessibilityRole="button" accessibilityLabel={finished ? t.common.close : t.placement.leaveA11y}>
      <Ionicons name="close" size={28} color={c.gray[600]} />
    </Pressable>
  );

  if (finished) {
    return (
      <View style={[s.container, { paddingTop: insets.top }]}>
        {statusBar}
        <View style={s.header}>{closeButton}</View>
        <Result
          result={placementResult(rounds, test.won, content.courses)}
          first={placementResult(rounds, [], content.courses).start}
          navigation={navigation}
        />
      </View>
    );
  }

  const { won, answers } = test;
  const round = rounds[won.length];
  const question = round.questions[answers.length];
  const Question = QUESTION_TYPES[question.type]!;

  const choices = question.type === 'multiple_choice' ? resolveChoices(question, lang).correct : null;
  const spelling = feedback?.correct && feedback.meta?.spelling
    ? `${bilingualKicker(chrome.spellingLabel, t.exercises.correctSpelling)}: ${feedback.meta.spelling}`
    : undefined;

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      {statusBar}
      <View onLayout={(e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <View style={s.header}>
          {closeButton}
          <Text style={s.heading} accessibilityRole="header">{t.placement.title}</Text>
        </View>
        <View style={s.where}>
          <AnimatedProgressBar progress={won.length / rounds.length} valueText={`${won.length} / ${rounds.length}`} minFill={0.02} />
          <Text style={s.whereText}>{unitTitle(round.unit, lang)} · {t.placement.question(answers.length + 1, round.questions.length)}</Text>
        </View>
      </View>

      <View key={question.id} style={[s.question, { paddingBottom: feedback ? 0 : Math.max(SPACING.sm, insets.bottom) }]}>
        <Question
          exercise={question}
          onAnswer={(correct, meta) => setFeedback({ correct, meta })}
          disabled={!!feedback}
          keyboardVerticalOffset={insets.top + headerHeight}
        />
        {/* The typed questions have this button already. A guess would place the learner too far on. */}
        {choices !== null && !feedback && (
          <Button label={t.exercises.dontKnow} variant="ghost" color={c.gray[600]} onPress={() => setFeedback({ correct: false, meta: { gaveUp: true } })} />
        )}
      </View>

      {feedback && (
        <AnswerSheet
          correct={feedback.correct}
          gaveUp={feedback.meta?.gaveUp}
          bottomInset={insets.bottom}
          correctAnswer={displayAnswer(choices ?? resolveTypedAnswer(question, lang))}
          explanation={exerciseExplanation(question, lang)}
          spokenNote={spelling}
          action={<Button label={t.common.continue} icon="arrow-forward" iconPosition="right" onPress={() => goOn(isTestOver(counted, rounds))} />}
        >
          {spelling ? <Text style={s.spelling}>{spelling}</Text> : null}
        </AnswerSheet>
      )}
    </View>
  );
}

/** Where to start, in plain words, and the choice. */
function Result({ result, first, navigation }: { result: PlacementResult; first: PlacementResult['start']; navigation: NavProp }) {
  const insets = useSafeAreaInsets();
  const { colors: c } = useTheme();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const { courses } = useTrackContent();
  const { skipLessons, isLessonPassed } = useProgressStore();
  const { skip, start } = result;
  // Counted once: after a yes there is nothing left to skip.
  const [toSkip] = useState(() => skip.filter((id) => !isLessonPassed(id)).length);
  const unit = start && courses.flatMap((course) => course.units).find((u) => u.id === start.unitId);
  const placed = skip.length > 0;
  const lines = !placed
    ? [t.placement.fromStart]
    : unit
      ? [t.placement.startAt(unitTitle(unit, lang)), t.placement.skips(toSkip)]
      : [t.placement.allPassed];
  useAnnounce([t.placement.resultTitle, ...lines].join('. '));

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
      <ScrollView style={s.fill} contentContainerStyle={s.result} alwaysBounceVertical={false}>
        <MotifTile icon="compass" color={c.kurdish[600]} size={72} />
        <Text style={s.resultTitle} accessibilityRole="header">{t.placement.resultTitle}</Text>
        {lines.map((line, i) => <Text key={line} style={i === 0 ? s.resultLead : s.resultText}>{line}</Text>)}
      </ScrollView>
      <View style={[s.actions, { paddingBottom: insets.bottom + SPACING.md }]}>
        {placed ? (
          <>
            <Button label={unit ? t.placement.accept : t.placement.acceptAll} onPress={accept} />
            <Button label={t.placement.decline} variant="ghost" color={c.gray[600]} onPress={() => open(first)} />
          </>
        ) : (
          <Button label={t.placement.startFirst} onPress={() => open(first)} />
        )}
      </View>
    </>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.sm, paddingTop: SPACING.xs },
  close: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  heading: { flex: 1, fontSize: FONT_SIZE.md, fontWeight: '800', color: c.midnight[800] },
  where: { paddingHorizontal: SPACING.lg, gap: 6 },
  whereText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.gray[500] },
  question: { flex: 1, paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
  spelling: { fontSize: FONT_SIZE.md, fontWeight: '700', color: c.midnight[800], marginBottom: SPACING.sm },

  result: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', width: '100%', maxWidth: 560, alignSelf: 'center', padding: SPACING.lg, gap: SPACING.md },
  resultTitle: { fontSize: 24, fontWeight: '800', color: c.midnight[800], textAlign: 'center' },
  resultLead: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800], textAlign: 'center', lineHeight: 26 },
  resultText: { fontSize: FONT_SIZE.md, color: c.gray[600], textAlign: 'center', lineHeight: 24 },
  actions: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, gap: SPACING.xs },
});
