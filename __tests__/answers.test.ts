import { checkTypedAnswer, evaluateTypedAnswer, normalizeAnswer } from '../src/utils/answers';
import { CKB_VOCABULARY } from '../src/data/ckb/vocabulary';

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
    expect(evaluateTypedAnswer('rojbas', ['rojbaş', 'roj baş'])).toEqual({ correct: true, exact: false, expected: 'rojbaş' });
    expect(evaluateTypedAnswer('car', 'çar')).toEqual({ correct: true, exact: false, expected: 'çar' });
    expect(evaluateTypedAnswer('sev', 'şev')).toEqual({ correct: true, exact: false, expected: 'şev' });
  });

  it('rejects a different Kurmanji word even if it only lacks the special letter', () => {
    // Each plain spelling is itself a word the course teaches.
    expect(checkTypedAnswer('se', 'sê')).toBe(false); // dog ≠ three
    expect(checkTypedAnswer('jin', 'jîn')).toBe(false); // woman ≠ life
    expect(checkTypedAnswer('cil', 'çil')).toBe(false); // clothes ≠ forty
    expect(checkTypedAnswer('sal', 'şal')).toBe(false); // year ≠ şal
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
    expect(evaluateTypedAnswer('roj baş', 'rojbaş')).toEqual({ correct: true, exact: false, expected: 'rojbaş' });
    expect(evaluateTypedAnswer('roj bas', 'rojbaş')).toEqual({ correct: true, exact: false, expected: 'rojbaş' });
    expect(evaluateTypedAnswer('Silav tu çawa yî', 'Silav, tu çawa yî?').exact).toBe(true);
  });

  it('judges a plain spelling against the learner\'s own track vocabulary', () => {
    expect(checkTypedAnswer('se', 'sê')).toBe(false); // Kurmanji teaches se "dog"
    expect(evaluateTypedAnswer('se', 'sê', { vocabulary: CKB_VOCABULARY })).toEqual({ correct: true, exact: false, expected: 'sê' });
  });

  it('never folds the Sorani digraphs ll and rr', () => {
    expect(checkTypedAnswer('mer', 'merr', { vocabulary: CKB_VOCABULARY })).toBe(false);
  });
});
