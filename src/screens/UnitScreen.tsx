import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, StatusBar } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACING, RADIUS, FONT_SIZE, SHADOWS, ThemeColors } from '../theme';
import { useTheme } from '../theme/ThemeProvider';
import { useLang } from '../i18n/LanguageProvider';
import { formatPercent, lessonTitle, unitDescription, unitTitle } from '../i18n/content';
import { UiStrings } from '../i18n/types';
import type { Lesson } from '../data/types';
import { lessonXpOnOffer, useProgressStore } from '../stores/progressStore';
import { announce } from '../hooks/useAnnounce';
import { useChrome } from '../hooks/useChrome';
import { useNow } from '../hooks/useNow';
import { useTrackContent } from '../hooks/useTrackContent';
import { isPassed as isRecordPassed, nextLesson } from '../utils/unlock';
import { RootStackParamList } from '../navigation/AppNavigator';
import { haptics } from '../utils/haptics';
import Button from '../components/ui/Button';
import ScreenHeader from '../components/ui/ScreenHeader';
import MotifTile from '../components/ui/MotifTile';
import PressableScale from '../components/ui/PressableScale';
import EmptyState from '../components/ui/EmptyState';
import { restoreRun } from '../components/lesson/draft';
import { isReviewLesson, openerOf, whatNext } from '../components/lesson/path';

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type RP = RouteProp<RootStackParamList, 'Unit'>;

function tagOf(lesson: Lesson, t: UiStrings): string {
  if (isReviewLesson(lesson)) return t.review.kicker;
  return {
    vocab: t.unit.tagVocab,
    grammar: t.unit.tagGrammar,
    culture: t.unit.tagCulture,
    reading: t.unit.tagReading,
  }[lesson.type];
}

export default function UnitScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RP>();
  const { courses, getUnitById, getLessonById, getExercisesForLesson, getOrderedExercisesForLesson } = useTrackContent();
  const unit = getUnitById(route.params.unitId);
  const insets = useSafeAreaInsets();
  const lessonProgress = useProgressStore((state) => state.lessonProgress);
  const lessonDrafts = useProgressStore((state) => state.lessonDrafts);
  const { colors: c, scheme } = useTheme();
  const { t, lang } = useLang();
  const chrome = useChrome();
  const now = useNow();
  const s = useMemo(() => makeStyles(c), [c]);
  // The locked lesson that was tapped, which then says what opens it.
  const [asked, setAsked] = useState<string | null>(null);

  if (!unit) return (
    <View style={s.container}>
      <EmptyState
        icon="map-outline"
        titleKu={chrome.unitNotFoundTitle}
        title={t.unit.notFoundTitle}
        message={t.unit.notFoundMessage}
        actionLabel={t.common.goBack}
        onAction={() => navigation.goBack()}
      />
    </View>
  );

  const isPassed = (id: string) => isRecordPassed(lessonProgress[id]);
  const open = (lesson: Lesson) => navigation.navigate('Lesson', { lessonId: lesson.id, unitId: lesson.unitId });

  const targetId = nextLesson(isPassed, courses)?.lessonId;
  const target = targetId ? getLessonById(targetId) : undefined;

  const last = unit.lessons[unit.lessons.length - 1];
  const finished = !!last && unit.lessons.every((l) => lessonProgress[l.id]?.completed);
  const next = finished ? whatNext(last.id, isPassed, courses) : null;

  const renderLesson = (lesson: Lesson, i: number) => {
    const record = lessonProgress[lesson.id];
    const done = !!record?.completed;
    const opener = openerOf(lesson.id, isPassed, courses);
    const locked = !!opener;
    const openerTitle = opener ? lessonTitle(opener, lang) : '';
    const halfway = restoreRun(lessonDrafts[lesson.id], getOrderedExercisesForLesson(lesson.id));

    const status = locked ? t.unit.statusLocked(openerTitle)
      : done ? t.unit.statusDone(formatPercent(record.score, lang))
      : halfway ? t.lesson.halfway(halfway.index + 1, halfway.queue.length)
      : record?.skipped ? t.unit.statusSkipped
      : t.unit.statusOpen;
    const exerciseCount = getExercisesForLesson(lesson.id).length;
    const offer = lessonXpOnOffer(record, exerciseCount, new Date(now));
    const xp = exerciseCount === 0 ? '' : offer > 0 ? t.unit.xpUpTo(offer) : t.unit.xpAllEarned;
    const title = lessonTitle(lesson, lang);
    const tag = tagOf(lesson, t);

    const press = () => {
      if (locked) {
        haptics.light();
        setAsked(lesson.id);
        announce(t.unit.lockedNotice(openerTitle));
      } else {
        haptics.selection();
        open(lesson);
      }
    };

    return (
      <View key={lesson.id} style={s.item}>
        <PressableScale
          style={[s.card, locked && s.cardLocked]}
          onPress={press}
          accessibilityLabel={[title, status, tag, xp].filter(Boolean).join('. ')}
        >
          {locked ? (
            <View style={s.lockTile}><Ionicons name="lock-closed" size={16} color={c.lockedText} /></View>
          ) : (
            <MotifTile
              {...(done ? { icon: 'checkmark' as const, color: c.kurdish[500] } : { label: String(i + 1), color: c.fire[500] })}
              size={40}
            />
          )}
          <View style={s.cardInfo}>
            <Text style={[s.cardTitle, locked && s.lockedText]}>{title}</Text>
            <Text style={[s.status, done && !locked && s.statusDone, !done && !locked && s.statusOpen]}>{status}</Text>
            <View style={s.meta}>
              <Text style={[s.tag, lesson.type === 'grammar' && s.tagGrammar]}>{tag}</Text>
              {xp ? <Text style={s.xp}>{xp}</Text> : null}
            </View>
          </View>
        </PressableScale>
        {locked && asked === lesson.id ? (
          <Animated.View entering={FadeIn.duration(200)} style={s.notice}>
            <Text style={s.noticeText}>{t.unit.lockedNotice(openerTitle)}</Text>
            {target ? (
              <Button
                label={t.unit.goToLesson(lessonTitle(target, lang))}
                variant="secondary"
                icon="arrow-forward"
                iconPosition="right"
                onPress={() => open(target)}
              />
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScreenHeader
        titleEn={unitTitle(unit, lang)}
        titleKu={unit.titleKu}
        onBack={() => navigation.goBack()}
        topInset={insets.top}
      />
      <ScrollView style={s.scroll} contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + SPACING.lg }]}>
        <Text style={s.desc}>{unitDescription(unit, lang)}</Text>
        {next ? (
          <View style={s.finished}>
            <Text style={s.finishedTitle} accessibilityRole="header">{t.unit.finished}</Text>
            {next.kind === 'unit' ? (
              <Button
                label={t.lesson.nextUnit(unitTitle(next.unit, lang))}
                icon="arrow-forward"
                iconPosition="right"
                onPress={() => navigation.replace('Unit', { unitId: next.unit.id, courseId: next.unit.courseId })}
              />
            ) : (
              <>
                <Text style={s.finishedText}>{t.unit.courseFinished}</Text>
                <Button
                  label={t.review.title}
                  icon="arrow-forward"
                  iconPosition="right"
                  onPress={() => navigation.navigate('Flashcard', { mode: 'review' })}
                />
              </>
            )}
          </View>
        ) : null}
        {unit.lessons.map(renderLesson)}
      </ScrollView>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  desc: { fontSize: FONT_SIZE.sm, color: c.gray[500], textAlign: 'center', paddingHorizontal: SPACING.md, marginBottom: SPACING.lg },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: SPACING.lg },
  item: { marginBottom: SPACING.sm },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: c.white, padding: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: c.gray[100], ...SHADOWS.sm,
  },
  cardLocked: { backgroundColor: c.lockedBg, elevation: 0, shadowOpacity: 0 },
  lockTile: { width: 40, height: 40, borderRadius: 13, backgroundColor: c.gray[200], justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1, gap: 4 },
  cardTitle: { fontSize: FONT_SIZE.md, fontWeight: '600', color: c.midnight[800] },
  lockedText: { color: c.lockedText },
  status: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: c.lockedText },
  statusDone: { color: c.successText },
  statusOpen: { color: c.fireText },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: SPACING.sm, rowGap: 4 },
  tag: {
    fontSize: 11, fontWeight: '700', letterSpacing: 0.5, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
    backgroundColor: c.fireSoft, color: c.fireText, overflow: 'hidden',
  },
  tagGrammar: { backgroundColor: c.kurdishSoft, color: c.successText },
  xp: { fontSize: FONT_SIZE.xs, color: c.gray[500] },
  notice: { gap: SPACING.sm, padding: SPACING.md, marginTop: SPACING.xs, borderRadius: RADIUS.md, backgroundColor: c.fireSoft, borderWidth: 1, borderColor: c.fireSoftBorder },
  noticeText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: c.midnight[800], lineHeight: 20 },
  finished: { gap: SPACING.sm, padding: SPACING.md, marginBottom: SPACING.lg, borderRadius: RADIUS.lg, backgroundColor: c.successBg, borderWidth: 1, borderColor: c.successBorder },
  finishedTitle: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.successText, textAlign: 'center' },
  finishedText: { fontSize: FONT_SIZE.sm, color: c.gray[600], textAlign: 'center', lineHeight: 20 },
});
