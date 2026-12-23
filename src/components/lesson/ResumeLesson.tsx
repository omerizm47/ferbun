import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { FONT_SIZE, SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useT } from '../../i18n/LanguageProvider';
import Button from '../ui/Button';
import MotifTile from '../ui/MotifTile';
import LessonHeader from './LessonHeader';

interface Props {
  title: string;
  /** The question to go on with and how many there are, counted as in the lesson. */
  at: number;
  of: number;
  onResume: () => void;
  onStartOver: () => void;
  onClose: () => void;
  topInset: number;
  bottomInset: number;
}

/** Opens a lesson that was left halfway: go on, or start over. */
export default function ResumeLesson({ title, at, of, onResume, onStartOver, onClose, topInset, bottomInset }: Props) {
  const c = useColors();
  const t = useT();
  const styles = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <LessonHeader onClose={onClose} closeLabel={t.lesson.closeLessonA11y}>
        <Text style={styles.headerTitle} maxFontSizeMultiplier={1.5} accessibilityRole="header">{title}</Text>
        {/* As wide as the close button, so the title stays in the middle. */}
        <View style={styles.headerEnd} />
      </LessonHeader>

      <ScrollView style={styles.fill} contentContainerStyle={styles.body} alwaysBounceVertical={false}>
        <MotifTile icon="bookmark" color={c.fire[500]} size={72} />
        {/* Full size would break the longest word in two. */}
        <Text style={styles.title} maxFontSizeMultiplier={1.5} accessibilityRole="header">{t.lesson.resumeTitle}</Text>
        <Text style={styles.sub}>{t.lesson.resumeSub(at, of)}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: bottomInset + SPACING.md }]}>
        <Button label={t.common.continue} icon="arrow-forward" iconPosition="right" onPress={onResume} />
        <Button label={t.lesson.startOver} variant="secondary" icon="refresh" onPress={onStartOver} />
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.cream[50] },
  fill: { flex: 1 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.midnight[800] },
  headerEnd: { width: 44 },
  body: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.lg },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.midnight[800], letterSpacing: -0.5, textAlign: 'center', marginTop: SPACING.lg },
  sub: { fontSize: FONT_SIZE.md, color: c.gray[600], textAlign: 'center', lineHeight: 22, marginTop: SPACING.sm },
  footer: { gap: SPACING.sm, paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
});
