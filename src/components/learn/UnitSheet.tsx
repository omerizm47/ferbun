import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { MAX_WIDTH } from '../../theme';
import { useColors } from '../../theme/themeContext';
import { useLang } from '../../i18n/LanguageProvider';
import { lessonTitle, unitDescription, unitTitle } from '../../i18n/content';
import { LoomUnit } from '../../kilim/loom';
import { unitMotif } from '../../kilim/motifs';
import { palette } from '../../kilim/palettes';
import Band from '../kilim/Band';
import Btn from '../ui/Btn';
import Icon from '../ui/Icon';
import { sentence } from '../ui/Ku';
import Row from '../ui/Row';
import Sheet from '../ui/Sheet';
import Txt from '../ui/Txt';

/** The four lessons of a unit: which are done, which is next, which still have to wait. */
export default function UnitSheet({ item, onClose, onStart }: { item: LoomUnit | null; onClose: () => void; onStart: (lessonId: string, unitId: string) => void }) {
  const { t, lang } = useLang();
  const c = useColors();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  if (!item) return null;
  const upNext = item.lessons.find((l) => l.state === 'next');

  return (
    <Sheet
      open
      onClose={onClose}
      header={<Band motif={unitMotif(item.index)} palette={palette(item.index)} cells={item.lessons.map((l) => l.state)} width={width} />}
      footer={upNext
        ? <Btn over={lessonTitle(upNext.lesson, lang)} label={t.home.start} onPress={() => onStart(upNext.lesson.id, item.unit.id)} />
        : <Btn label={t.common.close} kind="outline" onPress={onClose} />}
    >
      <Txt v="heading" accessibilityRole="header">{sentence(item.unit.titleKu)}</Txt>
      <Txt v="strong">{unitTitle(item.unit, lang)}</Txt>
      <Txt color={c.ink2} style={s.about}>{item.open ? unitDescription(item.unit, lang) : t.unit.lockedUnit}</Txt>
      <View>
        {item.lessons.map((l) => {
          const done = l.state === 'woven' || l.state === 'perfect';
          const title = lessonTitle(l.lesson, lang), ku = sentence(l.lesson.titleKu);
          return (
            <Row
              key={l.lesson.id}
              title={title}
              sub={ku}
              end={done ? <Icon name="check" color={c.rightInk} size={22} weight={3} /> : null}
              locked={!l.open}
              disabled={!l.open}
              onPress={() => onStart(l.lesson.id, item.unit.id)}
              accessibilityLabel={[title, ku, l.open ? (done ? t.unit.again : t.unit.start) : t.unit.locked].join('. ')}
            />
          );
        })}
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({ about: { marginTop: 6, marginBottom: 16 } });
