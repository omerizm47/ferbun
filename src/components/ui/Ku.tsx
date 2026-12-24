import React from 'react';
import type { TypeName } from '../../theme';
import Txt, { TxtProps } from './Txt';

/** First letter up, the rest as written. Sorani headwords are stored in lower case; old slots in capitals. */
export function sentence(s: string): string {
  const body = s === s.toUpperCase() ? s.toLowerCase() : s;
  return body.charAt(0).toUpperCase() + body.slice(1);
}

const SIZES: TypeName[] = ['title', 'heading', 'lead'];

interface Props extends Omit<TxtProps, 'v' | 'children'> {
  children: string;
  max?: 'title' | 'heading';
}

/**
 * A Kurdish title. Short ones get the cloth-cut face; anything that runs to a
 * sentence falls back to the text face, because the cut letters are made to be
 * looked at and not read by the line. Words to be learned are set in Word.
 */
export default function Ku({ children, max = 'title', ...rest }: Props) {
  const longest = Math.max(...children.split(/\s+/).map((w) => w.length));
  const size: TypeName = children.length > 24 ? 'lead' : children.length > 14 || longest > 8 ? 'heading' : 'title';
  // A short last word stays with the one before it: "Azad / Nexweş e", never an "e" on a line of its own.
  return <Txt v={SIZES[Math.max(SIZES.indexOf(size), SIZES.indexOf(max))]} {...rest}>{children.replace(/ (\S{1,3})$/, '\u00A0$1')}</Txt>;
}
