import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { DYE } from '../../theme';
import { MARK, WORDMARK } from '../../kilim/mark';

/** The app's mark, for an orange ground. */
export default function Mark({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * MARK.height) / MARK.width} viewBox={`0 0 ${MARK.width} ${MARK.height}`}>
      <Path d={MARK.letter} fill={DYE.wool} fillRule="evenodd" />
      <Path d={MARK.peak} fill={DYE.sun} />
    </Svg>
  );
}

export function Wordmark({ width }: { width: number }) {
  return (
    <Svg width={width} height={(width * WORDMARK.height) / WORDMARK.width} viewBox={`0 0 ${WORDMARK.width} ${WORDMARK.height}`}>
      <Path d={WORDMARK.letters} fill={DYE.wool} fillRule="evenodd" />
      <Path d={WORDMARK.peaks} fill={DYE.sun} />
    </Svg>
  );
}
