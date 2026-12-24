import React from 'react';
import { View } from 'react-native';
import { DYE } from '../../theme';
import Mark from '../kilim/Mark';

/**
 * Shown for the moment it takes to read the saved theme, language, fonts and
 * progress. The same orange as the native splash, and it carries no words because
 * the typefaces may not have loaded yet.
 */
export default function BrandSplash() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: DYE.fire }}>
      <Mark width={112} />
    </View>
  );
}
