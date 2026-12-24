import {
  checkTypedAnswer, displayAnswer, evaluateFillBlank, evaluateTypedAnswer, homographsOf, normalizeAnswer, quotedText,
  reviewEntry, sameMeaningWords, wordsMeaning,
} from '../src/utils/answers';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';
import { getExercisesForLesson } from '../src/data/exercises';
import { KMR_EXERCISES } from '../src/data/kmr/exercises';
import { Exercise } from '../src/data/types';
import { vocabulary } from '../src/data/vocabulary';
import { resolveTypedAnswer } from '../src/i18n/content';

describe('normalizeAnswer', () => {
  it('ignores case, outer/inner extra spaces and trailing punctuation', () => {
    expect(normalizeAnswer('  Baş   e.  ')).toBe('baş e');
    expect(normalizeAnswer('Silav li te!')).toBe('silav li te');
  });

  it('composes decomposed Unicode (e + combining circumflex → ê)', () => {
    expect(normalizeAnswer('sê')).toBe('sê');
  });

  it('maps Turkish-keyboard İ / ı onto i', () => {
    expect(normalizeAnswer('İro')).toBe('iro');
    expect(normalizeAnswer('bılıyorum')).toBe('biliyorum');
  });
});

describe('evaluateTypedAnswer', () => {
  it('accepts an exact answer', () => {
    expect(evaluateTypedAnswer(' Heval. ', 'heval')).toEqual({ correct: true, exact: true, expected: 'heval' });
  });

  it('accepts any listed alternative and reports the one matched', () => {
    expect(evaluateTypedAnswer('kûçik', ['se', 'kûçik'])).toEqual({ correct: true, exact: true, expected: 'kûçik' });
    expect(evaluateTypedAnswer('roj baş', ['rojbaş', 'roj baş']).correct).toBe(true);
  });

  it('accepts plain letters typed for special ones, but flags the spelling', () => {
    expect(evaluateTypedAnswer('rojbas', ['rojbaş', 'roj baş'])).toEqual({ correct: true, exact: false, expected: 'rojbaş', note: 'accents' });
    expect(evaluateTypedAnswer('car', 'çar')).toEqual({ correct: true, exact: false, expected: 'çar', note: 'accents' });
    expect(evaluateTypedAnswer('sev', 'şev')).toEqual({ correct: true, exact: false, expected: 'şev', note: 'accents' });
  });

  it('rejects a different Kurmanji word even if it only lacks the special letter', () => {
    // Each plain spelling is itself a word the course teaches.
    expect(checkTypedAnswer('se', 'sê')).toBe(false); // dog ≠ three
    expect(checkTypedAnswer('jin', 'jîn')).toBe(false); // woman ≠ life
    expect(checkTypedAnswer('cil', 'çil')).toBe(false); // clothes ≠ forty
    expect(checkTypedAnswer('sal', 'şal')).toBe(false); // year ≠ şal
  });

  it('looks for the different word inside a phrase too', () => {
    // we = your, wê = her: both are taught.
    expect(checkTypedAnswer('navê we', 'navê wê')).toBe(false);
    expect(checkTypedAnswer('nave we', 'navê wê')).toBe(false);
    expect(checkTypedAnswer('Navê we çiye?', 'Navê wê çi ye?')).toBe(false); // another space left out
    expect(evaluateTypedAnswer('nave wê', 'navê wê')).toEqual({ correct: true, exact: false, expected: 'navê wê', note: 'accents' });
  });

  it('keeps a word that was typed right when it corrects the rest', () => {
    // ku is a taught word, so "ku dere" is "ku derê" without its hat, not "kû derê".
    expect(evaluateTypedAnswer('ku dere', ['kû derê', 'ku derê']))
      .toEqual({ correct: true, exact: false, expected: 'ku derê', note: 'accents' });
  });

  it('rejects input that uses a special letter where the answer has none', () => {
    expect(checkTypedAnswer('sê', 'se')).toBe(false);
    expect(checkTypedAnswer('sêv', 'şev')).toBe(false); // apple ≠ night
    expect(checkTypedAnswer('çil', 'cil')).toBe(false);
  });

  it('strict mode (grammar fill-ins) requires the exact letter', () => {
    expect(checkTypedAnswer('e', 'ê', { strict: true })).toBe(false); // ezafe ≠ copula
    expect(checkTypedAnswer('in', 'în', { strict: true })).toBe(false);
    expect(checkTypedAnswer('ê', 'ê', { strict: true })).toBe(true);
    expect(checkTypedAnswer('Î', 'î', { strict: true })).toBe(true);
  });

  it('never accepts an empty or blank answer', () => {
    expect(checkTypedAnswer('', 'heval')).toBe(false);
    expect(checkTypedAnswer('   ', 'heval')).toBe(false);
    expect(checkTypedAnswer('?', 'heval')).toBe(false);
  });

  it('rejects wrong words', () => {
    expect(checkTypedAnswer('xyz', 'heval')).toBe(false);
    expect(checkTypedAnswer('hevalan', 'heval')).toBe(false);
  });

  it('handles Turkish bridge-language answers (TR mode)', () => {
    expect(checkTypedAnswer('BİLİYORUM', ['biliyorum', 'bilirim'])).toBe(true);
    expect(checkTypedAnswer('bilirim', ['biliyorum', 'bilirim'])).toBe(true);
  });
});

describe('spacing, punctuation and track vocabulary', () => {
  it('accepts a different spacing with a spelling note, and ignores sentence punctuation', () => {
    expect(evaluateTypedAnswer('roj baş', 'rojbaş')).toEqual({ correct: true, exact: false, expected: 'rojbaş', note: 'spacing' });
    expect(evaluateTypedAnswer('roj bas', 'rojbaş')).toEqual({ correct: true, exact: false, expected: 'rojbaş', note: 'accents' });
    expect(evaluateTypedAnswer('Silav tu çawa yî', 'Silav, tu çawa yî?').exact).toBe(true);
  });

  it('judges a plain spelling against the learner\'s own track vocabulary', () => {
    expect(checkTypedAnswer('se', 'sê')).toBe(false); // Kurmanji teaches se "dog"
    expect(evaluateTypedAnswer('se', 'sê', { vocabulary: CKB_VOCABULARY })).toEqual({ correct: true, exact: false, expected: 'sê', note: 'accents' });
  });

  it('never folds the Sorani digraphs ll and rr, but names them as the mistake', () => {
    expect(evaluateTypedAnswer('mer', 'merr', { vocabulary: CKB_VOCABULARY }))
      .toEqual({ correct: false, exact: false, expected: 'merr', note: 'digraph' });
    expect(evaluateTypedAnswer('gul', 'gull', { vocabulary: CKB_VOCABULARY }).note).toBe('digraph');
    // Any other mistake is just wrong, and Kurmanji has no such pair of sounds.
    expect(evaluateTypedAnswer('gur', 'gull', { vocabulary: CKB_VOCABULARY }).note).toBeUndefined();
    expect(evaluateTypedAnswer('gull', 'gul', { vocabulary }).note).toBeUndefined();
  });
});

const exercise = (lessonId: string, id: string): Exercise => {
  const found = getExercisesForLesson(lessonId).find((e) => e.id === id);
  if (!found) throw new Error(`no exercise ${id}`);
  return found;
};

describe('evaluateFillBlank', () => {
  const check = (ex: Exercise, input: string, lang: 'en' | 'tr' = 'en') =>
    evaluateFillBlank(ex, input, resolveTypedAnswer(ex, lang), vocabulary);
  const ending = exercise('l10_3', 'bd14'); // Ser__ min mezin e. → ê
  const copula = exercise('l1_3', 'e14'); // Tu xwendekar ____. → î
  const word = exercise('l4_3', 'gc3'); // xaniyê ____ → biçûk

  it('takes the blank alone, the word around it, or the whole sentence', () => {
    for (const input of ['ê', '-ê', 'serê', 'Serê min mezin e.', 'serê min mezin e']) {
      expect({ input, ...check(ending, input) }).toMatchObject({ input, correct: true, exact: true });
    }
    for (const input of ['î', 'Tu xwendekar î.', 'tu xwendekar î']) {
      expect({ input, ...check(copula, input) }).toMatchObject({ input, correct: true, exact: true });
    }
  });

  it('stays strict about the letter a grammar blank tests, in the sentence too', () => {
    for (const input of ['e', 'sere', 'Sere min mezin e.']) {
      expect({ input, ...check(ending, input) }).toMatchObject({ input, correct: false });
    }
    for (const input of ['i', 'Tu xwendekar i.', 'Tu xwendekar e.']) {
      expect({ input, ...check(copula, input) }).toMatchObject({ input, correct: false });
    }
  });

  it('only notes accents missing outside the blank', () => {
    const ex = exercise('l2_3', 'e40'); // Mala ____ mezin e. → te
    expect(check(ex, 'Mala te mezin e.')).toMatchObject({ correct: true, exact: true });
    const clothes: Exercise = { id: 'x', lessonId: 'x', type: 'fill_blank', questionKu: 'Pênc ____ hene.', correctAnswer: 'kiras', order: 1 };
    expect(check(clothes, 'penc kiras hene')).toEqual({ correct: true, exact: false, expected: 'Pênc kiras hene.', note: 'accents' });
  });

  it('accepts accents left off a vocabulary blank, with a note', () => {
    expect(check(word, 'bicuk')).toEqual({ correct: true, exact: false, expected: 'biçûk', note: 'accents' });
    expect(check(word, 'xaniye bicuk')).toMatchObject({ correct: true, exact: false, note: 'accents' });
    expect(check(word, 'mezin').correct).toBe(false);
  });

  it('rejects a different taught word in a vocabulary blank, in the sentence too', () => {
    const three: Exercise = { id: 'x', lessonId: 'x', type: 'fill_blank', questionKu: 'Ez ____ nan dixwim.', correctAnswer: 'sê', lenientSpelling: true, order: 1 };
    expect(check(three, 'Ez sê nan dixwim.')).toMatchObject({ correct: true, exact: true });
    for (const input of ['se', 'Ez se nan dixwim.', 'Ez senan dixwim.']) { // se = dog
      expect({ input, ...check(three, input) }).toMatchObject({ input, correct: false });
    }
    const there = exercise('l13_2', 'aq12'); // Kitêb li ____ e. → wir, wira, wê derê
    for (const input of ['we derê', 'Kitêb li we derê e.']) { // we = your
      expect({ input, ...check(there, input) }).toMatchObject({ input, correct: false });
    }
    expect(check(there, 'Kiteb li wê dere e.')).toEqual({ correct: true, exact: false, expected: 'Kitêb li wê derê e.', note: 'accents' });
  });

  it('rejects the right blank between wrong words', () => {
    const there = exercise('l13_2', 'aq12');
    for (const input of ['Kitêb ji wir e.', 'Kîtap lo wir a']) {
      expect({ input, ...check(there, input) }).toMatchObject({ input, correct: false });
    }
    expect(check(ending, 'Serê te mezin e.').correct).toBe(false);
  });

  it('finds the exact answer before one that only lacks accents', () => {
    // Kitêb li ____ ye?, with the kû forms put first, so that the exact answer is not the first one that fits.
    const where = { ...exercise('l13_2', 'aq11'), correctAnswer: ['kû', 'ku', 'kû derê', 'ku derê'] };
    expect(check(where, 'Kitêb li ku derê ye?')).toEqual({ correct: true, exact: true, expected: 'Kitêb li ku derê ye?' });
    expect(check(where, 'Kitêb li kuderê ye?')).toEqual({ correct: true, exact: false, expected: 'Kitêb li ku derê ye?', note: 'spacing' });
    expect(check(where, 'Kitêb li ku dere ye?')).toEqual({ correct: true, exact: false, expected: 'Kitêb li ku derê ye?', note: 'accents' });
  });

  it('reads a blank printed in the bridge-language prompt', () => {
    const ex = exercise('l7_3', 'gv6'); // Ez dizanim. This means: "I ____."
    expect(check(ex, 'know').correct).toBe(true);
    expect(check(ex, 'I know').correct).toBe(true);
    expect(check(ex, 'bılıyorum', 'tr').correct).toBe(true);
    expect(check(ex, 'I say').correct).toBe(false);
  });

  it('takes both wî and wê where Turkish says only "onun"', () => {
    const ex = exercise('l2_4', 'r5');
    expect(check(ex, 'wê', 'tr').correct).toBe(true);
    expect(check(ex, 'wî', 'tr').correct).toBe(true);
    expect(check(ex, 'wê', 'en').correct).toBe(false); // the English prompt says "his"
  });

  it('never accepts an empty answer', () => {
    expect(check(ending, '').correct).toBe(false);
    expect(check(ending, ' - ').correct).toBe(false);
  });
});

describe('what the learner is shown', () => {
  it('shows the taught form, not every accepted one', () => {
    expect(displayAnswer(['baş', 'rind', 'qenc'])).toBe('baş');
    expect(displayAnswer('nan')).toBe('nan');
  });

  it('quotedText keeps an apostrophe inside double quotes', () => {
    expect(quotedText('Write "o\'clock" in Kurdish.')).toBe("o'clock");
    expect(quotedText('Which pair means "I" (subject) and "me/my" (object)?')).toBe('I / me/my');
    expect(quotedText('What does this word mean?')).toBeUndefined();
  });

  it('answers a missed false statement with what the word does mean', () => {
    const falseStatement: Exercise = { id: 'x', lessonId: 'x', type: 'true_false', questionKu: 'na = yes', questionKuTr: 'na = evet', correctAnswer: 'False', order: 1 };
    expect(reviewEntry(falseStatement, 'en', vocabulary)).toEqual({ ku: 'na', gloss: 'no', words: ['na'] });
    expect(reviewEntry(falseStatement, 'tr', vocabulary).gloss).toBe('hayır');
  });

  it('fills the blank and names each word of a matching question', () => {
    expect(reviewEntry(exercise('l10_3', 'bd14'), 'en', vocabulary)).toMatchObject({ ku: 'Serê min mezin e.', gloss: 'My head is big.' });
    const pairs = exercise('l6_1', 'nm15');
    expect(reviewEntry(pairs, 'tr', vocabulary).words).toEqual(pairs.pairs!.map((p) => p.ku));
  });

  it('shows what a question means when its right answer is a reply in Kurdish', () => {
    const added = (id: string) => Object.values(KMR_EXERCISES).flat().find((e) => e.id === id)!;
    const gloss = (id: string, lang: 'en' | 'tr') => reviewEntry(added(id), lang, vocabulary).gloss;
    expect([gloss('aq25', 'en'), gloss('aq25', 'tr')]).toEqual(['Are you Kurdish?', 'Kürt müsün?']);
    expect([gloss('wd17', 'en'), gloss('wd17', 'tr')]).toEqual(['Today is Thursday.', 'Bugün perşembe.']);
  });

  it('does not send an ending to the deck as the word it is spelled like', () => {
    const words = (id: string) => reviewEntry(Object.values(KMR_EXERCISES).flat().find((e) => e.id === id)!, 'en', vocabulary).words;
    expect(words('mt17')).toEqual([]); // "me" = am, not "me" = our
    expect(words('mt24')).toEqual(['me']);
  });

  it('gives every exercise a non-empty Kurdish line and meaning', () => {
    for (const lesson of ['l1_1', 'l1_2', 'l1_3', 'l2_3', 'l3_3', 'l4_3', 'l5_3', 'l6_1', 'l7_3', 'l8_3', 'l9_2', 'l10_3']) {
      for (const ex of getExercisesForLesson(lesson)) {
        for (const lang of ['en', 'tr'] as const) {
          const entry = reviewEntry(ex, lang, vocabulary);
          expect({ id: ex.id, lang, ku: !!entry.ku, gloss: !!entry.gloss, blank: /_/.test(entry.ku + entry.gloss) })
            .toEqual({ id: ex.id, lang, ku: true, gloss: true, blank: false });
        }
      }
    }
  });
});

describe('words that share a meaning or a spelling', () => {
  const ku = (words: { wordKu: string }[]) => words.map((w) => w.wordKu).sort();

  it('finds every word that answers a meaning', () => {
    expect(ku(wordsMeaning('dog', vocabulary, 'en'))).toEqual(['kûçik', 'se'].sort());
    expect(ku(wordsMeaning('ev', vocabulary, 'tr'))).toEqual(['mal', 'xanî']);
    expect(wordsMeaning('', vocabulary, 'en')).toEqual([]);
  });

  it('keeps bracketed notes apart, so "yüz (sayı)" is not "yüz (surat)"', () => {
    const face = vocabulary.find((w) => w.wordKu === 'rû')!;
    expect(ku(sameMeaningWords(face, vocabulary, 'tr'))).toEqual([]);
  });

  it('lists the other word, never the word itself', () => {
    const dog = vocabulary.find((w) => w.wordKu === 'se')!;
    expect(ku(sameMeaningWords(dog, vocabulary, 'en'))).toEqual(['kûçik']);
  });

  it('finds the second entry with the same spelling', () => {
    const [sun, day] = vocabulary.filter((w) => w.wordKu === 'roj');
    expect(homographsOf(sun, vocabulary)).toEqual([day]);
    expect(homographsOf(vocabulary.find((w) => w.wordKu === 'nan')!, vocabulary)).toEqual([]);
  });
});
