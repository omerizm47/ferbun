import React from 'react';
import Txt, { TxtProps } from './Txt';

interface Props extends Omit<TxtProps, 'v' | 'children'> {
  children: string;
  /** The largest it may be set, where a whole page is too much. */
  max?: number;
}

/**
 * Kurdish that is there to be learned, large and in the reading face. Every
 * letter and accent of it has to be taken in, and the cut letters of the titles
 * slow that down. Sized so that no single word is broken on the narrowest phone.
 */
export default function Word({ children, max = 46, style, ...rest }: Props) {
  const longest = Math.max(...children.split(/\s+/).map((w) => w.length));
  const fits = children.length > 24 || longest > 11 ? 24 : children.length > 14 || longest > 9 ? 30 : longest > 6 ? 36 : 46;
  const fontSize = Math.min(fits, max);
  return <Txt v="lead" maxFontSizeMultiplier={1.15} {...rest} style={[{ fontSize, lineHeight: Math.round(fontSize * 1.36) }, style]}>{children}</Txt>;
}
