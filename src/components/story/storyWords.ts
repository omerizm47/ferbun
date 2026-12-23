// What a tapped story word is called once it stands alone, and which vocabulary
// entry it is.

import type { Story, StoryWord } from '../../data/stories';
import type { SoraniStory } from '../../data/ckb/stories';
import type { VocabWord } from '../../data/types';
import { glossSenses } from '../../utils/rapidFire';

/** Where a word stands in a story. A text says "û" six times; only one was tapped. */
export interface WordPosition {
  paragraph: number;
  word: number;
}

/**
 * A word or gloss without the quotation marks and punctuation it carries in the
 * text: '"Rêvî,' is Rêvî. The "…" of a suffix gloss and brackets mean something
 * and stay.
 */
export const bare = (text: string): string => text.replace(/^["“”]+|["“”.,;:!?]+$/g, '');

/** Lower case by Turkish rules, so "İki" and "iki" are one word. */
const lowerTr = (text: string) => text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();

/**
 * The senses of a gloss in the form a dictionary lists them. A story glosses a
 * word as its sentence uses it ("the mountains"), and a Kurdish noun without an
 * ending is one or many, so article and plural are taken off as well. A Sorani
 * gloss of a noun with its verb ("village + is") counts by its first part.
 */
function dictionarySenses(gloss: string, article: RegExp, plural: RegExp): Set<string> {
  const senses = new Set<string>();
  for (const sense of glossSenses(bare(gloss).split(' + ')[0])) {
    const word = sense.replace(article, '');
    senses.add(word).add(word.replace(plural, ''));
  }
  return senses;
}

const shares = (a: Set<string>, b: Set<string>) => [...a].some((sense) => b.has(sense));

/**
 * The vocabulary entry a story word is a form of, or undefined when that is not
 * certain. A spelling alone proves little: "ku" is both "that" and "where", and
 * Evîn is a name as well as the word for love. So the entry must be spelled the
 * same and mean the same in both bridge languages, and be the only one that
 * does. A Sorani story also says itself which headword an inflected form is
 * built on. Any other inflected form is left alone.
 */
export function vocabEntryFor(word: StoryWord, story: Story, vocabulary: VocabWord[]): VocabWord | undefined {
  const form = bare(word.ku).toLowerCase();
  const { derivations } = story as Partial<SoraniStory>;
  const declared = derivations?.find((d) => d.form === form || d.form.split(' ')[0] === form);
  if (declared) {
    const entries = vocabulary.filter((v) => v.wordKu === declared.base);
    return entries.length === 1 ? entries[0] : undefined;
  }

  const en = dictionarySenses(word.en, /^(the|an?) /, /s$/);
  const tr = dictionarySenses(lowerTr(word.tr ?? ''), /^bir /, /l[ae]r$/);
  const entries = vocabulary.filter(
    (v) =>
      v.wordKu.toLowerCase() === form &&
      shares(en, glossSenses(v.wordEn)) &&
      shares(tr, glossSenses(lowerTr(v.wordTr ?? ''))),
  );
  return entries.length === 1 ? entries[0] : undefined;
}
