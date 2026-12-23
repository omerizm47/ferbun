import {
  Story,
  StoryWord,
  getStoryById,
  sentenceAt,
  sentenceTranslation,
  stories,
  storyReadMinutes,
  storySentences,
  storyText,
  storyWordCount,
} from '../src/data/stories';
import { CKB_STORIES } from '../src/data/ckb/stories';
import { vocabulary } from '../src/data/vocabulary';

const all: Story[] = [...stories, ...CKB_STORIES];
const words = (story: Story) => story.paragraphs.flat();
const filled = (s: string | undefined) => !!s && s.trim() === s && s.length > 0;

describe('story sentences', () => {
  it('every sentence has an English and a Turkish translation', () => {
    const missing = all.flatMap((story) =>
      storySentences(story)
        .filter((s) => !filled(sentenceTranslation(s, 'en')) || !filled(sentenceTranslation(s, 'tr')))
        .map((s) => `${story.id}: ${s.text}`),
    );
    expect(missing).toEqual([]);
  });

  it('a translation ends exactly where a sentence ends', () => {
    // A closing mark ends a sentence, and so does the end of a paragraph, which is
    // how a line ending in "got:" hands over to the speech in the next one.
    const wrong = all.flatMap((story) =>
      story.paragraphs.flatMap((paragraph) =>
        paragraph
          .filter((w, i) => !!w.sentence !== (/[.!?]"?$/.test(w.ku) || i === paragraph.length - 1))
          .map((w) => `${story.id}: ${w.ku}`),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('the sentences put together are the text on the screen', () => {
    for (const story of all) {
      // StoryScreen prints a paragraph as its words with one space between them.
      const shown = story.paragraphs.map((p) => p.map((w) => w.ku).join(' '));
      const joined = story.paragraphs.map((_, i) =>
        storySentences(story).filter((s) => s.paragraph === i).map((s) => s.text).join(' '),
      );
      expect(joined).toEqual(shown);
      expect(storySentences(story).flatMap((s) => s.words)).toEqual(words(story));
      expect(shown.join('\n')).toBe(shown.join('\n').normalize('NFC'));
      expect(words(story).filter((w) => !/^\S+$/.test(w.ku))).toEqual([]);
    }
  });

  it('a translation reads as a sentence by itself', () => {
    const wrong = all.flatMap((story) =>
      storySentences(story).flatMap((s) =>
        [s.translation!.en, s.translation!.tr].filter(
          (text) =>
            !/[.!?:]”?$/.test(text) ||
            /["']/.test(text) ||
            text.split('“').length !== text.split('”').length,
        ),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('finds the sentence of a tapped word', () => {
    const story = getStoryById('s1')!;
    // Second paragraph: 'Bavê min mamoste ye. Ew her roj diçe dibistanê.'
    expect(sentenceAt(story, 1, 3)?.text).toBe('Bavê min mamoste ye.');
    expect(sentenceAt(story, 1, 4)?.text).toBe('Ew her roj diçe dibistanê.');
    expect(sentenceTranslation(sentenceAt(story, 1, 4)!, 'en')).toBe('He goes to school every day.');
    expect(sentenceTranslation(sentenceAt(story, 1, 4)!, 'tr')).toBe('Her gün okula gider.');
    expect(sentenceAt(story, 1, 9)).toBeUndefined();
    expect(sentenceAt(story, 99, 0)).toBeUndefined();
  });

  it('keeps a stretch of text without a translation instead of dropping it', () => {
    const bare: Story = {
      ...getStoryById('s1')!,
      paragraphs: [[{ ku: 'Ez', en: 'I' }, { ku: 'têm.', en: 'come.' }]],
    };
    expect(storySentences(bare).map((s) => s.text)).toEqual(['Ez têm.']);
    expect(sentenceTranslation(storySentences(bare)[0], 'tr')).toBeUndefined();
  });
});

describe('story glosses', () => {
  it('every word has a gloss in both languages', () => {
    const missing = all.flatMap((story) =>
      words(story).filter((w) => !filled(w.en) || !filled(w.tr)).map((w) => `${story.id}: ${w.ku}`),
    );
    expect(missing).toEqual([]);
  });

  const lower = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
  const bare = (s: string) => lower(s).replace(/["“”.,;:!?]/g, '');

  /** The copula as Turkish vowel harmony spells it after `host`: küçük gives tür. */
  const copulaAfter = (host: string, person: 'dir' | 'im'): string => {
    const vowel = [...host].reverse().find((ch) => 'aıoueiöü'.includes(ch)) ?? 'i';
    const high = 'aı'.includes(vowel) ? 'ı' : 'ou'.includes(vowel) ? 'u' : 'öü'.includes(vowel) ? 'ü' : 'i';
    if (person === 'im') return `${/[aıoueiöü]$/.test(host) ? 'y' : ''}${high}m`;
    return `${/[fstkçşhp]$/.test(host) ? 't' : 'd'}${high}r`;
  };

  const COPULA = { dir: /[dt][ıiuü]r$/, im: /y?[ıiuü]m$/ };
  const suffixOf = (w: StoryWord) => bare(w.tr!).match(/^…(.+)$/)?.[1];
  const copulaOf = (w: StoryWord): 'dir' | 'im' | null => {
    const suffix = suffixOf(w) ?? '';
    return /^[dt][ıiuü]r$/.test(suffix) ? 'dir' : /^y?[ıiuü]m$/.test(suffix) ? 'im' : null;
  };
  /** The words of a Turkish sentence, without the apostrophe after a name: Kanî’den gives kanîden. */
  const turkishWords = (text: string) => text.split(/\s+/).map((w) => bare(w).replace(/’/g, ''));

  it('a Turkish copula gloss is the one the Turkish sentence has', () => {
    const wrong = stories.flatMap((story) =>
      storySentences(story).flatMap((s) =>
        s.words.flatMap((w, i) => {
          const person = copulaOf(w);
          if (!person) return [];
          // The word that carries the copula in Turkish is often not the word before
          // it in Kurdish: "bijîşkeke jêhatî ye" is "yetenekli bir doktordur". So the
          // sentence decides, first copula with first copula, second with second.
          const carried = turkishWords(s.translation!.tr).flatMap((t) => t.match(COPULA[person])?.[0] ?? []);
          const nth = s.words.slice(0, i).filter((x) => copulaOf(x) === person).length;
          // Turkish often drops "-dir" where Kurdish needs its verb. Only then does the
          // gloss follow the location suffix it would stand on, or the word before it.
          const place = s.words.slice(0, i).map(suffixOf).find((x) => /^[dt][ea]n?$/.test(x ?? ''));
          const needed = carried.length > 0 ? carried[nth] : copulaAfter(place ?? bare(s.words[i - 1].tr!), person);
          return suffixOf(w) === needed ? [] : [`${story.id}: ${w.ku} "${w.tr}" in "${s.translation!.tr}"`];
        }),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('a Turkish case gloss and the noun after it make a word of the Turkish sentence', () => {
    const wrong = stories.flatMap((story) =>
      storySentences(story).flatMap((s) =>
        s.words.flatMap((w, i) => {
          const suffix = suffixOf(w);
          if (!suffix || copulaOf(w)) return [];
          // The copula may stand on top of the case ending: köyde + dir.
          const inSentence = turkishWords(s.translation!.tr).flatMap((t) => [t, t.replace(COPULA.dir, '')]);
          // "için" is a word of its own in Turkish, not an ending.
          if (suffix === 'için') return inSentence.includes(suffix) ? [] : [`${story.id}: ${w.ku} "${w.tr}"`];
          // Turkish has the singular after birçok: "ji gelek deran" is "birçok yerden".
          const nouns = s.words.slice(i + 1).map((x) => {
            const noun = bare(x.tr!).replace(/ ?\(.*$/, '').split(' ').pop()!;
            return { noun, stem: noun.replace(/l[ae]r$/, '') };
          });
          // The first noun that takes an ending in the sentence decides. With two of
          // them, dağları ve çiçekleri, the gloss stands next to dağlar and is "…ı".
          const host = nouns.find(({ noun, stem }) =>
            stem !== '' && inSentence.some((t) => t.startsWith(stem) && t !== noun && t !== stem),
          );
          // A possessed noun takes an n before the ending: dağları, dağlarından.
          const made = host ? [host.noun + suffix, `${host.noun}n${suffix}`, host.stem + suffix] : [];
          return made.some((m) => inSentence.includes(m))
            ? []
            : [`${story.id}: ${w.ku} "${w.tr}" in "${s.translation!.tr}"`];
        }),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('the "de" that closes "di … de" repeats the suffix of the "di"', () => {
    const wrong = stories.flatMap((story) =>
      storySentences(story).flatMap((s) =>
        s.words.flatMap((w, i) => {
          if (bare(w.ku) !== 'de') return [];
          const di = s.words.slice(0, i).reverse().find((x) => bare(x.ku) === 'di')!;
          return bare(w.tr!) === `(${bare(di.tr!)})` ? [] : [`${story.id}: ${s.text} "${di.tr}" and "${w.tr}"`];
        }),
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('a Sorani gloss that joins a word and its copula follows vowel harmony', () => {
    const joined = CKB_STORIES.flatMap(words).flatMap((w) => {
      const m = w.tr!.match(/^(\S+) \+ …(\S+?)\.$/);
      return m ? [{ host: lower(m[1]), suffix: m[2] }] : [];
    });
    expect(joined.length).toBeGreaterThan(0);
    expect(joined.filter(({ host, suffix }) => copulaAfter(host, 'dir') !== suffix)).toEqual([]);
  });

  it('a location is said once: the suffix on the preposition, the noun bare', () => {
    const twice = stories.flatMap((story) =>
      storySentences(story).flatMap((s) =>
        s.words.flatMap((w, i) => {
          const suffix = bare(w.tr!).match(/^…([dt][ea]n?)$/)?.[1];
          const noun = bare(s.words[i + 1]?.tr ?? '');
          return suffix && /[dt][ea]n?$/.test(noun) ? [`${story.id}: ${w.ku} "${w.tr}" + "${noun}"`] : [];
        }),
      ),
    );
    expect(twice).toEqual([]);
  });

  it('a possessed noun takes the ending of its gender in the vocabulary', () => {
    // pez is left out: Wiktionary has it masculine, as the stories use it, and
    // Thackston's glossary has it feminine.
    const nouns = new Map(
      vocabulary
        .filter((v) => v.partOfSpeech === 'noun' && v.gender && v.wordKu !== 'pez')
        .map((v) => [v.wordKu, v.gender]),
    );
    const wrong = stories.flatMap((story) =>
      words(story)
        .filter((w) => {
          if (!w.en.endsWith('(of)')) return false;
          const m = lower(w.ku).match(/^(.+?)(a|ê|eke|ekî)$/);
          const gender = m && nouns.get(m[1]);
          return !!gender && gender !== (m[2] === 'a' || m[2] === 'eke' ? 'f' : 'm');
        })
        .map((w) => `${story.id}: ${w.ku}`),
    );
    expect(wrong).toEqual([]);
  });

  /** The words of a phrase as the story has them, or an empty list when it does not have the phrase. */
  const phrase = (id: string, ku: string): StoryWord[] => {
    const wanted = ku.split(' ');
    const has = words(getStoryById(id)!);
    const at = has.findIndex((_, i) => wanted.every((w, j) => has[i + j] && bare(has[i + j].ku) === lower(w)));
    return at < 0 ? [] : has.slice(at, at + wanted.length);
  };

  it.each([
    ['s1', 'xwişkeke min', 'a possessed noun with "a" takes -eke, as in "dikaneke wî"'],
    ['s1', 'nanê wê', 'nan is masculine'],
    ['s1', 'bajarê Diyarbekirê', 'the name of the city is in the oblique, as in "bajarê Amedê"'],
    ['s4', 'dostên kurdan', 'the mountains are many friends'],
    ['s8', 'xweşiyekê tîne', 'an object with "a" is in the oblique'],
    ['s11', 'ji Kaniyê', 'a name after a preposition is in the oblique'],
  ])('%s keeps the ending in "%s": %s', (id, ku) => {
    expect(phrase(id, ku)).not.toEqual([]);
  });

  it.each([
    // tê is "comes" by itself, but here it only makes the passive.
    ['s2', 'tê pîrozkirin', 'is (literally: comes) | celebrated.', '(edilgen yapar; asıl anlamı: gelir) | kutlanır.'],
    // The word card for xort says the same.
    ['s2', 'xort', 'young men', 'delikanlılar'],
    // "için" and "yanına" ask for onun, not ona.
    ['s14', 'ji bo wê', 'For | (for) | her,', '…için | (için) | onun,'],
    ['s11', 'cem wê', 'to | her.', 'yanına | onun.'],
    // "sana" is the gloss of te alone.
    ['s14', 'ji te re', 'to | you | (to),', '(…e) | sana | (…e),'],
  ])('%s explains "%s" word by word without a wrong meaning', (id, ku, en, tr) => {
    expect(phrase(id, ku).map((w) => w.en).join(' | ')).toBe(en);
    expect(phrase(id, ku).map((w) => w.tr).join(' | ')).toBe(tr);
  });
});

describe('story wording', () => {
  it('Turkish words are spelled with the circumflex the dictionary gives them', () => {
    // TDK: hikâye, rüzgâr, dükkân, kâğıt. The word cards spell them the same way.
    const wrong = all.flatMap((story) =>
      (JSON.stringify(story).match(/[^\s"“]*(?:hikaye|rüzgar|dükkan|kağıt)[^\s"”]*/gi) ?? []).map((w) => `${story.id}: ${w}`),
    );
    expect(wrong).toEqual([]);
  });

  it('a story sentence means the same on a word card', () => {
    const plain = (text: string) => text.replace(/["“”]/g, '');
    const cards = new Map(vocabulary.flatMap((v) => (v.exampleKu ? [[plain(v.exampleKu), v] as const] : [])));
    const shared = stories.flatMap(storySentences).filter((s) => cards.has(plain(s.text)));
    expect(shared.length).toBeGreaterThan(0);
    // English only: Turkish can put the same question in two equally good ways.
    const wrong = shared
      .map((s) => ({ ku: s.text, story: plain(s.translation!.en), card: plain(cards.get(plain(s.text))!.exampleEn!) }))
      .filter(({ story, card }) => story !== card);
    expect(wrong).toEqual([]);
  });
});

describe('story quizzes', () => {
  it('each answer is among its options, and it is the same option in both languages', () => {
    for (const story of all) {
      for (const q of story.comprehensionQuestions) {
        const at = q.options.indexOf(q.correctAnswer);
        expect({ id: story.id, q: q.question, at }).not.toEqual({ id: story.id, q: q.question, at: -1 });
        expect(q.optionsTr).toHaveLength(q.options.length);
        expect(filled(q.questionTr)).toBe(true);
        expect(q.optionsTr!.indexOf(q.correctAnswerTr!)).toBe(at);
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(new Set(q.optionsTr).size).toBe(q.options.length);
      }
    }
  });
});

describe('story order and length', () => {
  it('is listed from easy to hard', () => {
    const rank = { beginner: 0, intermediate: 1, advanced: 2 };
    for (const list of [stories, CKB_STORIES]) {
      const ranks = list.map((s) => rank[s.level]);
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    }
  });

  // The Turkish side shows the tense of both tracks: a past form there always ends
  // in -dı or -mış, with or without a person. These words only look like one.
  const NOT_PAST = ['kendi', 'kadın', 'yardım', 'yedi'];
  const PAST = /(?:[fstkçşhp]t[ıiuü]|[^fstkçşhp]d[ıiuü]|m[ıiuü]ş)(?:m|n|k|n[ıiuü]z|l[ae]r)?$/;
  const pastForms = (story: Story): string[] => {
    const turkish = storySentences(story).flatMap((s) => [s.translation!.tr, ...s.words.map((w) => w.tr!)]);
    const forms = turkish
      .flatMap((text) => text.split(/\s+/))
      .map((w) => w.toLocaleLowerCase('tr').replace(/[^\p{L}]/gu, ''))
      .filter((w) => PAST.test(w) && !NOT_PAST.includes(w));
    return [...new Set(forms)].sort();
  };

  it('beginner stories stay in short present-tense clauses without quoted speech', () => {
    for (const story of all.filter((s) => s.level === 'beginner')) {
      expect(words(story).filter((w) => w.ku.includes('"'))).toEqual([]);
      expect(Math.max(...storySentences(story).map((s) => s.words.length))).toBeLessThanOrEqual(10);
      expect({ id: story.id, past: pastForms(story) }).toEqual({ id: story.id, past: [] });
    }
    // The check does see a past tense where there is one.
    expect(pastForms(getStoryById('s3')!)).toEqual(['dedi', 'dolaşıyordu', 'gördü', 'güldü']);
  });

  it('keeps every id that saved progress may point at', () => {
    expect(stories.map((s) => s.id).sort()).toEqual(
      Array.from({ length: 14 }, (_, i) => `s${i + 1}`).sort(),
    );
    expect(CKB_STORIES.map((s) => s.id)).toContain('ckb-s1');
  });

  it('works the reading time out from the word count', () => {
    for (const story of all) {
      expect(storyWordCount(story)).toBe(story.paragraphs.map(storyText).join(' ').split(' ').length);
    }
    const base = getStoryById('s1')!;
    const ofLength = (n: number): Story => ({
      ...base,
      paragraphs: [Array.from({ length: n }, () => ({ ku: 'nan', en: 'bread' }))],
    });
    expect([1, 30, 60, 150].map((n) => storyReadMinutes(ofLength(n)))).toEqual([1, 1, 2, 5]);
  });
});
