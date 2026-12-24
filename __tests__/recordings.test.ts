/** The recorded words: each one belongs to its word, has its sound file, and names who reads it. */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { KMR_RECORDINGS, SPEAKERS, sourceUrl } from '../src/data/recordings';
import { getTrack } from '../src/data/tracks';
import { WORD_AUDIO } from '../src/utils/wordAudioFiles';

const FOLDER = join(__dirname, '../assets/audio/kmr');
const kmr = getTrack('kmr').content;
const ckb = getTrack('ckb').content;
const entries = Object.entries(KMR_RECORDINGS);
const clips = [...new Set(entries.map(([, r]) => r.clip))].sort();

/** 'LL-Q36163 (kmr)-Key Mîrza-kur (navdêr).wav' is Key Mîrza reading "kur". */
const parse = (file: string) => {
  const [, speaker, said] = /^LL-Q(?:36163 \(kmr\)|36368 \(kur\))-([^-]+)-(.+)\.wav$/.exec(file)!;
  return { speaker, said };
};

it('every recording is filed under the word it is played for', () => {
  const wrong = entries.filter(([id, { file }]) => {
    const word = kmr.getVocabById(id)?.wordKu;
    // What may follow the word says which of its meanings is read; the mark before "ezman is a letter Hawar leaves out.
    const said = parse(file).said.replace(/ ?\([^)]+\)$/, '').replace(/( [\u0600-\u06FF]+|-rengdêr|[-_ ]\d)$/, '').replace(/^'/, '');
    return !word || said.toLowerCase() !== word.toLowerCase().replace(/[.?!]$/, '');
  });
  expect(wrong).toEqual([]);
});

it('every recording credits the person its file names', () => {
  expect(entries.filter(([, r]) => parse(r.file).speaker !== SPEAKERS[r.speaker].name)).toEqual([]);
  expect(new Set(entries.map(([, r]) => r.speaker))).toEqual(new Set(Object.keys(SPEAKERS)));
  expect(sourceUrl(KMR_RECORDINGS.v107)).toBe(
    'https://commons.wikimedia.org/wiki/File:LL-Q36163_(kmr)-Ebulf%C3%AEda-mar_(Navd%C3%AAr_1).wav',
  );
});

it('every recording has its sound file, and no file is left over', () => {
  expect(Object.keys(WORD_AUDIO).sort()).toEqual(clips);
  expect(readdirSync(FOLDER).sort()).toEqual(clips.map((clip) => `${clip}.m4a`));
  // Around a second of speech: an empty or a whole other file would stand out.
  const sizes = clips.map((clip) => ({ clip, size: statSync(join(FOLDER, `${clip}.m4a`)).size }));
  expect(sizes.filter(({ size }) => size < 10000 || size > 60000)).toEqual([]);
});

it('each clip is bound to its own file', () => {
  // Every asset is the number 1 in a test, so this reads the source.
  const source = readFileSync(join(__dirname, '../src/utils/wordAudioFiles.ts'), 'utf8');
  const bound = [...source.matchAll(/^ {2}(\w+): require\('\.\.\/\.\.\/assets\/audio\/kmr\/(\w+)\.m4a'\),$/gm)];
  expect(bound.map(([, clip]) => clip).sort()).toEqual(clips);
  expect(bound.filter(([, clip, file]) => clip !== file)).toEqual([]);
});

it('entries spelled alike are read alike, so a lesson card may use either', () => {
  const clipOf = new Map<string, string | undefined>();
  const differing = kmr.vocabulary.filter((w) => {
    const clip = KMR_RECORDINGS[w.id]?.clip;
    const known = clipOf.has(w.wordKu);
    if (!known) clipOf.set(w.wordKu, clip);
    return known && clipOf.get(w.wordKu) !== clip;
  });
  expect(differing.map((w) => w.wordKu)).toEqual([]);
});

it('a word read in two ways has the recording of the meaning that is taught', () => {
  const said = (ku: string) => parse(KMR_RECORDINGS[kmr.vocabulary.find((w) => w.wordKu === ku)!.id].file).said;
  expect(['ker', 'mar', 'kur', 'gur', 'tî', 'tu', 'ba'].map(said)).toEqual([
    // Dildadil's "ker" and "gur" have no such mark; the Kurdish Wiktionary files them under the donkey and the wolf.
    'ker', 'mar (Navdêr 1)', 'kur (navdêr)', 'gur', 'tî (Navdêr 1)', 'tu (cînav)', 'ba (navdêr)',
  ]);
  // Her unmarked "kar" is another word: "work" is the marked one.
  expect(said('kar')).toBe('kar (xebat)');
});

it('a word stays silent where no recording could be told to be right', () => {
  const recorded = (ku: string) => kmr.vocabulary.filter((w) => w.wordKu === ku).map((w) => kmr.getRecording(w.id));
  // "ku" is two entries, "where?" and "that", which the Kurdish Wiktionary says are read differently.
  expect(['kolan', 'pîr', 'duh', 'û', 'ku'].flatMap(recorded)).toEqual(Array(6).fill(undefined));
  expect(kmr.getRecording('no-such-id')).toBeUndefined();
  expect(ckb.vocabulary.filter((w) => ckb.getRecording(w.id))).toEqual([]);
});
