import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { lessonTitle, unitDescription, unitTitle } from '../../i18n/content';
import { useTrackContent } from '../../hooks/useTrackContent';
import { LoomUnit, nextOn } from '../../kilim/loom';
import { unitMotif } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import { useProgressStore } from '../../stores/progressStore';
import { lockReason } from '../home/lockReason';
import Band from '../kilim/Band';
import { restoreRun } from '../lesson/draft';
import Btn from '../ui/Btn';
import Icon from '../ui/Icon';
import { sentence } from '../ui/Ku';
import Row from '../ui/Row';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';

interface Props {
  loom: LoomUnit[];
  /** The unit to show, by its place in the course; null while the sheet is closed. */
  at: number | null;
  /** Show another unit in its place. */
  onGo: (index: number) => void;
  onClose: () => void;
  onStart: (lessonId: string, unitId: string, resume?: boolean) => void;
}

/** The lessons of a unit: which are done, which is next, which still have to wait, and what they wait for. */
export default function UnitSheet({ loom, at, onGo, onClose, onStart }: Props) {
  const { t, lang } = useLang();
  const c = useColors();
  const { courses, getOrderedExercisesForLesson } = useTrackContent();
  const lessonDrafts = useProgressStore((st) => st.lessonDrafts);
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const item = at === null ? null : loom[at];
  if (!item) return null;

  const { lessons, unit } = item;
  // Where to go on in this unit: the lesson the course is at, else one never done, else one that was skipped.
  const upNext = lessons.find((l) => l.state === 'next') ?? lessons.find((l) => l.open && l.state === 'bare' && !l.skipped) ?? lessons.find((l) => l.skipped);
  const halfway = upNext && restoreRun(lessonDrafts[upNext.lesson.id], getOrderedExercisesForLesson(upNext.lesson.id));
  // From a locked unit the way leads to the one that opens it, or, while that is locked too, to where the learner is.
  const lock = item.open ? undefined : lockReason(courses.indexOf(item.course), item.course.units.indexOf(unit), courses);
  const opener = loom.find((u) => u.unit.id === lock?.id);
  const goTo = opener?.open ? opener : lock && nextOn(loom)?.unit;

  return (
    <Sheet
      open
      onClose={onClose}
      header={<Band motif={unitMotif(item.look)} palette={palette(item.look)} cells={lessons.map((l) => l.state)} width={width} />}
      footer={lock && goTo
        ? <Btn label={t.unit.goTo(unitTitle(goTo.unit, lang))} onPress={() => onGo(goTo.index)} />
        : upNext && item.open
          ? <Btn over={lessonTitle(upNext.lesson, lang)} label={halfway ? t.common.continue : t.home.start} onPress={() => onStart(upNext.lesson.id, unit.id, true)} />
          : <Btn label={t.common.close} kind="outline" onPress={onClose} />}
    >
      <Txt v="heading" accessibilityRole="header">{sentence(unit.titleKu)}</Txt>
      <Txt v="strong">{unitTitle(unit, lang)}</Txt>
      <Txt color={c.ink2} style={s.about}>{lock ? `${t.unit.lockedUnit(unitTitle(lock, lang))}.` : unitDescription(unit, lang)}</Txt>
      <View>
        {lessons.map((l) => {
          const done = l.state === 'woven' || l.state === 'perfect';
          const title = lessonTitle(l.lesson, lang), ku = sentence(l.lesson.titleKu);
          return (
            <Row
              key={l.lesson.id}
              title={title}
              sub={ku}
              end={done ? <Icon name="check" color={c.rightInk} size={22} weight={3} /> : l.skipped ? <Txt v="smallStrong">{t.home.skipped}</Txt> : null}
              locked={!l.open}
              disabled={!l.open}
              onPress={() => onStart(l.lesson.id, unit.id)}
              accessibilityLabel={[title, ku, l.skipped && t.home.skipped, l.open ? (done ? t.unit.again : t.unit.start) : t.unit.locked].filter(Boolean).join('. ')}
            />
          );
        })}
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({ about: { marginTop: 6, marginBottom: 16 } });
