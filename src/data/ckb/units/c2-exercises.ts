// Fêrbûn: the exercises for the twelve lessons of the Sorani course "Describing
// Things". Attached to their lessons in ./c2.ts, which is where the tree
// says which words each lesson draws on.
//
// The standing rules are set out at the head of ./c1-exercises.ts and hold here
// unchanged: an exercise carries no citation of its own, so every Sorani token
// in one is a wordKu the glossary already cites (LEX-01 in ../../validate.ts);
// no exercise joins two Sorani words into a phrase, because a phrase is a claim
// about grammar this corpus has not made; the English and Turkish sides are
// bridge copy with no locator; distractors come from the lesson's own pool.
// Each lesson opens with six exercises in the shape course 1 settled on: two
// multiple_choice reading Sorani, one writing it, one true_false, one writing
// and one translation, with the review lesson trading a multiple_choice for a
// match_pairs. Where that leaves words of the pool out, match_pairs follow.
//
// WHAT IS DIFFERENT ABOUT THIS COURSE. Nothing in the rules, and one thing in
// the material: unit 4 is adjectives and unit 6 is numerals, and an adjective
// or a numeral is the part of speech a sentence exercise would most want to put
// to work. None does. gewre is taught as the word for large, not as the large
// half of a noun phrase, because attributive order and the izafe that carries
// it are grammar and this is a glossary.
//
// Where two entries of one lesson share an English word, they are kept out of
// each other's option sets or glossed apart: berz "high, tall" and dirêj "long"
// both reach uzun in Turkish, so berz is uzun boylu and the bare word is left
// to dirêj.
//
// No native speaker has reviewed any of it: not the forms, not the glosses and
// not whether these are the right words to teach in this order.

import { DARK_L } from '../sounds';
import type { SoraniExercise } from '../exercises';

// ===== UNIT 4: DESCRIPTIONS =====

// ckb-l4_1 Colors: sûr, reş, sewz, zerd, spî, şîn, bor
export const CKB_L4_1: SoraniExercise[] = [
  { id: 'ckb-l4_1-e1', lessonId: 'ckb-l4_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'sûr', questionEn: 'What does this word mean?', options: ['red', 'black', 'green', 'yellow'], correctAnswer: 'red', questionTr: 'Bu kelime ne demek?', optionsTr: ['kırmızı', 'siyah', 'yeşil', 'sarı'], correctAnswerTr: 'kırmızı', order: 1 },
  { id: 'ckb-l4_1-e2', lessonId: 'ckb-l4_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'şîn', questionEn: 'What does this word mean?', options: ['blue', 'gray', 'white', 'black'], correctAnswer: 'blue', questionTr: 'Bu kelime ne demek?', optionsTr: ['mavi', 'gri', 'beyaz', 'siyah'], correctAnswerTr: 'mavi', order: 2 },
  { id: 'ckb-l4_1-e3', lessonId: 'ckb-l4_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "green" in Sorani?', options: ['sewz', 'zerd', 'spî', 'bor'], correctAnswer: 'sewz', questionTr: '"yeşil" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l4_1-e4', lessonId: 'ckb-l4_1', type: 'true_false', answerIn: 'bridge', questionKu: 'zerd', questionEn: 'Does this word mean "white"?', correctAnswer: 'False', explanation: 'It means "yellow".', questionTr: 'Bu kelime "beyaz" demek mi?', explanationTr: '"Sarı" demek.', order: 4 },
  { id: 'ckb-l4_1-e5', lessonId: 'ckb-l4_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "black" in Sorani.', correctAnswer: 'reş', questionTr: '"siyah" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l4_1-e6', lessonId: 'ckb-l4_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "gray" in Sorani.', correctAnswer: 'bor', questionTr: '"gri" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l4_2 Size & Shape: gewre, biçûk, berz, qûll, dirêj, kurt, giran
export const CKB_L4_2: SoraniExercise[] = [
  { id: 'ckb-l4_2-e1', lessonId: 'ckb-l4_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'gewre', questionEn: 'What does this word mean?', options: ['large, big, great', 'small, little', 'high, tall', 'deep'], correctAnswer: 'large, big, great', questionTr: 'Bu kelime ne demek?', optionsTr: ['büyük, ulu', 'küçük, ufak', 'yüksek, uzun boylu', 'derin'], correctAnswerTr: 'büyük, ulu', order: 1 },
  { id: 'ckb-l4_2-e2', lessonId: 'ckb-l4_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'kurt', questionEn: 'What does this word mean?', options: ['short', 'long', 'deep', 'heavy'], correctAnswer: 'short', questionTr: 'Bu kelime ne demek?', optionsTr: ['kısa', 'uzun', 'derin', 'ağır'], correctAnswerTr: 'kısa', order: 2 },
  { id: 'ckb-l4_2-e3', lessonId: 'ckb-l4_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "small, little" in Sorani?', options: ['biçûk', 'gewre', 'dirêj', 'giran'], correctAnswer: 'biçûk', questionTr: '"küçük, ufak" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l4_2-e4', lessonId: 'ckb-l4_2', type: 'true_false', answerIn: 'bridge', questionKu: 'giran', questionEn: 'Does this word mean "heavy"?', correctAnswer: 'True', questionTr: 'Bu kelime "ağır" demek mi?', order: 4 },
  { id: 'ckb-l4_2-e5', lessonId: 'ckb-l4_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "long" in Sorani.', correctAnswer: 'dirêj', questionTr: '"uzun" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l4_2-e6', lessonId: 'ckb-l4_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "deep" in Sorani.', correctAnswer: 'qûll', questionTr: '"derin" kelimesini Soranca yaz.', explanation: DARK_L.en, explanationTr: DARK_L.tr, order: 6 },
];

// ckb-l4_3 Quality & Condition: germ, sard, nwê, kon, pak, cwan, nerm. The
// spelling of cwan is awaiting review in ../vocab/description.ts, so it is
// recognised here and never typed.
export const CKB_L4_3: SoraniExercise[] = [
  { id: 'ckb-l4_3-e1', lessonId: 'ckb-l4_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'germ', questionEn: 'What does this word mean?', options: ['hot', 'cold', 'new', 'old'], correctAnswer: 'hot', questionTr: 'Bu kelime ne demek?', optionsTr: ['sıcak', 'soğuk', 'yeni', 'eski'], correctAnswerTr: 'sıcak', order: 1 },
  { id: 'ckb-l4_3-e2', lessonId: 'ckb-l4_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'cwan', questionEn: 'What does this word mean?', options: ['pretty, beautiful', 'pure, clean', 'soft', 'new'], correctAnswer: 'pretty, beautiful', questionTr: 'Bu kelime ne demek?', optionsTr: ['güzel', 'saf, temiz', 'yumuşak', 'yeni'], correctAnswerTr: 'güzel', order: 2 },
  { id: 'ckb-l4_3-e3', lessonId: 'ckb-l4_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "cold" in Sorani?', options: ['sard', 'germ', 'nwê', 'nerm'], correctAnswer: 'sard', questionTr: '"soğuk" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l4_3-e4', lessonId: 'ckb-l4_3', type: 'true_false', answerIn: 'bridge', questionKu: 'kon', questionEn: 'Does this word mean "new"?', correctAnswer: 'False', explanation: 'It means "old".', questionTr: 'Bu kelime "yeni" demek mi?', explanationTr: '"Eski" demek.', order: 4 },
  { id: 'ckb-l4_3-e5', lessonId: 'ckb-l4_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "new" in Sorani.', correctAnswer: 'nwê', questionTr: '"yeni" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l4_3-e6', lessonId: 'ckb-l4_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "pure, clean" in Sorani.', correctAnswer: 'pak', questionTr: '"saf, temiz" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l4_3-e7', lessonId: 'ckb-l4_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'nerm', questionEn: 'What does this word mean?', options: ['soft', 'cold', 'old', 'new'], correctAnswer: 'soft', questionTr: 'Bu kelime ne demek?', optionsTr: ['yumuşak', 'soğuk', 'eski', 'yeni'], correctAnswerTr: 'yumuşak', order: 7 },
];

// ckb-l4_4 Review: Descriptions, across all 21 words of the unit
export const CKB_L4_4: SoraniExercise[] = [
  { id: 'ckb-l4_4-e1', lessonId: 'ckb-l4_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'sûr', en: 'red', tr: 'kırmızı' }, { ku: 'reş', en: 'black', tr: 'siyah' }, { ku: 'sewz', en: 'green', tr: 'yeşil' }, { ku: 'spî', en: 'white', tr: 'beyaz' }], order: 1 },
  { id: 'ckb-l4_4-e2', lessonId: 'ckb-l4_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'nerm', questionEn: 'What does this word mean?', options: ['soft', 'heavy', 'deep', 'short'], correctAnswer: 'soft', questionTr: 'Bu kelime ne demek?', optionsTr: ['yumuşak', 'ağır', 'derin', 'kısa'], correctAnswerTr: 'yumuşak', order: 2 },
  { id: 'ckb-l4_4-e3', lessonId: 'ckb-l4_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "high, tall" in Sorani?', options: ['berz', 'gewre', 'qûll', 'giran'], correctAnswer: 'berz', questionTr: '"yüksek, uzun boylu" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l4_4-e4', lessonId: 'ckb-l4_4', type: 'true_false', answerIn: 'bridge', questionKu: 'biçûk', questionEn: 'Does this word mean "large, big, great"?', correctAnswer: 'False', explanation: 'It means "small, little".', questionTr: 'Bu kelime "büyük, ulu" demek mi?', explanationTr: '"Küçük, ufak" demek.', order: 4 },
  { id: 'ckb-l4_4-e5', lessonId: 'ckb-l4_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "yellow" in Sorani.', correctAnswer: 'zerd', questionTr: '"sarı" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l4_4-e6', lessonId: 'ckb-l4_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "warm, hot" in Sorani.', correctAnswer: 'germ', questionTr: '"sıcak, ılık" kelimesini Soranca yaz.', order: 6 },
];

// ===== UNIT 5: NATURE & ANIMALS =====

// ckb-l5_1 Land & Sky: çiya, çom, dar, zewî, berd, xak, asman, bakûr, başûr
export const CKB_L5_1: SoraniExercise[] = [
  { id: 'ckb-l5_1-e1', lessonId: 'ckb-l5_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'çiya', questionEn: 'What does this word mean?', options: ['mountain', 'river', 'tree', 'stone'], correctAnswer: 'mountain', questionTr: 'Bu kelime ne demek?', optionsTr: ['dağ', 'nehir', 'ağaç', 'taş'], correctAnswerTr: 'dağ', order: 1 },
  // zewî "ground, earth" is not among the options: Şêxanî explains xak by it, so
  // the question would have two right answers.
  { id: 'ckb-l5_1-e2', lessonId: 'ckb-l5_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'xak', questionEn: 'What does this word mean?', options: ['earth', 'tree', 'stone', 'sky'], correctAnswer: 'earth', questionTr: 'Bu kelime ne demek?', optionsTr: ['toprak', 'ağaç', 'taş', 'gökyüzü'], correctAnswerTr: 'toprak', order: 2 },
  { id: 'ckb-l5_1-e3', lessonId: 'ckb-l5_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "sky" in Sorani?', options: ['asman', 'çom', 'berd', 'dar'], correctAnswer: 'asman', questionTr: '"gökyüzü" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l5_1-e4', lessonId: 'ckb-l5_1', type: 'true_false', answerIn: 'bridge', questionKu: 'bakûr', questionEn: 'Does this word mean "south"?', correctAnswer: 'False', explanation: 'It means "north".', questionTr: 'Bu kelime "güney" demek mi?', explanationTr: '"Kuzey" demek.', order: 4 },
  { id: 'ckb-l5_1-e5', lessonId: 'ckb-l5_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "river" in Sorani.', correctAnswer: 'çom', questionTr: '"nehir" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l5_1-e6', lessonId: 'ckb-l5_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "tree" in Sorani.', correctAnswer: 'dar', questionTr: '"ağaç" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l5_1-e7', lessonId: 'ckb-l5_1', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'zewî', en: 'ground, earth', tr: 'yer, zemin, toprak' }, { ku: 'berd', en: 'stone', tr: 'taş' }, { ku: 'başûr', en: 'south', tr: 'güney' }, { ku: 'asman', en: 'sky', tr: 'gökyüzü' }], order: 7 },
];

// ckb-l5_2 Animals: gurg, seg, merr, bizin, esp, ballinde, mar, pişîle, mêrûle,
// rêwî, ker, manga, gwêreke, mirîşk, wiştir
export const CKB_L5_2: SoraniExercise[] = [
  { id: 'ckb-l5_2-e1', lessonId: 'ckb-l5_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'seg', questionEn: 'What does this word mean?', options: ['dog', 'wolf', 'cat', 'fox'], correctAnswer: 'dog', questionTr: 'Bu kelime ne demek?', optionsTr: ['köpek', 'kurt', 'kedi', 'tilki'], correctAnswerTr: 'köpek', order: 1 },
  { id: 'ckb-l5_2-e2', lessonId: 'ckb-l5_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'pişîle', questionEn: 'What does this word mean?', options: ['cat', 'dog', 'goat', 'ant'], correctAnswer: 'cat', questionTr: 'Bu kelime ne demek?', optionsTr: ['kedi', 'köpek', 'keçi', 'karınca'], correctAnswerTr: 'kedi', order: 2 },
  { id: 'ckb-l5_2-e3', lessonId: 'ckb-l5_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "horse" in Sorani?', options: ['esp', 'ker', 'manga', 'merr'], correctAnswer: 'esp', questionTr: '"at" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l5_2-e4', lessonId: 'ckb-l5_2', type: 'true_false', answerIn: 'bridge', questionKu: 'ballinde', questionEn: 'Does this word mean "bird"?', correctAnswer: 'True', questionTr: 'Bu kelime "kuş" demek mi?', order: 4 },
  { id: 'ckb-l5_2-e5', lessonId: 'ckb-l5_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "snake" in Sorani.', correctAnswer: 'mar', questionTr: '"yılan" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l5_2-e6', lessonId: 'ckb-l5_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "camel" in Sorani.', correctAnswer: 'wiştir', questionTr: '"deve" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l5_2-e7', lessonId: 'ckb-l5_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'merr', en: 'sheep', tr: 'koyun' }, { ku: 'bizin', en: 'goat', tr: 'keçi' }, { ku: 'gwêreke', en: 'calf', tr: 'buzağı' }, { ku: 'mirîşk', en: 'chicken', tr: 'tavuk' }], order: 7 },
  { id: 'ckb-l5_2-e8', lessonId: 'ckb-l5_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'gurg', en: 'wolf', tr: 'kurt' }, { ku: 'rêwî', en: 'fox', tr: 'tilki' }, { ku: 'ker', en: 'donkey', tr: 'eşek' }, { ku: 'manga', en: 'cow', tr: 'inek' }], order: 8 },
  { id: 'ckb-l5_2-e9', lessonId: 'ckb-l5_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'mêrûle', questionEn: 'What does this word mean?', options: ['ant', 'snake', 'bird', 'chicken'], correctAnswer: 'ant', questionTr: 'Bu kelime ne demek?', optionsTr: ['karınca', 'yılan', 'kuş', 'tavuk'], correctAnswerTr: 'karınca', order: 9 },
];

// ckb-l5_3 Weather & Seasons: befr, baran, ba, xor, mang, estêre, hewr, behar,
// hawîn, payiz, zistan
export const CKB_L5_3: SoraniExercise[] = [
  { id: 'ckb-l5_3-e1', lessonId: 'ckb-l5_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'befr', questionEn: 'What does this word mean?', options: ['snow', 'rain', 'wind', 'cloud'], correctAnswer: 'snow', questionTr: 'Bu kelime ne demek?', optionsTr: ['kar', 'yağmur', 'rüzgâr', 'bulut'], correctAnswerTr: 'kar', order: 1 },
  { id: 'ckb-l5_3-e2', lessonId: 'ckb-l5_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'payiz', questionEn: 'What does this word mean?', options: ['autumn', 'spring', 'summer', 'winter'], correctAnswer: 'autumn', questionTr: 'Bu kelime ne demek?', optionsTr: ['sonbahar', 'ilkbahar', 'yaz', 'kış'], correctAnswerTr: 'sonbahar', order: 2 },
  { id: 'ckb-l5_3-e3', lessonId: 'ckb-l5_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "star" in Sorani?', options: ['estêre', 'mang', 'xor', 'hewr'], correctAnswer: 'estêre', questionTr: '"yıldız" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l5_3-e4', lessonId: 'ckb-l5_3', type: 'true_false', answerIn: 'bridge', questionKu: 'baran', questionEn: 'Does this word mean "snow"?', correctAnswer: 'False', explanation: 'It means "rain".', questionTr: 'Bu kelime "kar" demek mi?', explanationTr: '"Yağmur" demek.', order: 4 },
  { id: 'ckb-l5_3-e5', lessonId: 'ckb-l5_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "wind" in Sorani.', correctAnswer: 'ba', questionTr: '"rüzgâr" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l5_3-e6', lessonId: 'ckb-l5_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "winter" in Sorani.', correctAnswer: 'zistan', questionTr: '"kış" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l5_3-e7', lessonId: 'ckb-l5_3', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'xor', en: 'sun', tr: 'güneş' }, { ku: 'hewr', en: 'cloud', tr: 'bulut' }, { ku: 'behar', en: 'spring', tr: 'ilkbahar' }, { ku: 'hawîn', en: 'summer', tr: 'yaz' }], order: 7 },
];

// ckb-l5_4 Review: Nature & Animals, across all 35 words of the unit
export const CKB_L5_4: SoraniExercise[] = [
  { id: 'ckb-l5_4-e1', lessonId: 'ckb-l5_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'çiya', en: 'mountain', tr: 'dağ' }, { ku: 'dar', en: 'tree', tr: 'ağaç' }, { ku: 'befr', en: 'snow', tr: 'kar' }, { ku: 'seg', en: 'dog', tr: 'köpek' }], order: 1 },
  { id: 'ckb-l5_4-e2', lessonId: 'ckb-l5_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'mêrûle', questionEn: 'What does this word mean?', options: ['ant', 'fox', 'calf', 'sheep'], correctAnswer: 'ant', questionTr: 'Bu kelime ne demek?', optionsTr: ['karınca', 'tilki', 'buzağı', 'koyun'], correctAnswerTr: 'karınca', order: 2 },
  { id: 'ckb-l5_4-e3', lessonId: 'ckb-l5_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "moon, month" in Sorani?', options: ['mang', 'xor', 'estêre', 'asman'], correctAnswer: 'mang', questionTr: '"ay" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l5_4-e4', lessonId: 'ckb-l5_4', type: 'true_false', answerIn: 'bridge', questionKu: 'hawîn', questionEn: 'Does this word mean "summer"?', correctAnswer: 'True', questionTr: 'Bu kelime "yaz" demek mi?', order: 4 },
  { id: 'ckb-l5_4-e5', lessonId: 'ckb-l5_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "cow" in Sorani.', correctAnswer: 'manga', questionTr: '"inek" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l5_4-e6', lessonId: 'ckb-l5_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'başûr', questionEn: 'What does this word mean?', options: ['south', 'sky', 'mountain', 'sun'], correctAnswer: 'south', questionTr: 'Bu kelime ne demek?', optionsTr: ['güney', 'gökyüzü', 'dağ', 'güneş'], correctAnswerTr: 'güney', order: 6 },
  { id: 'ckb-l5_4-e7', lessonId: 'ckb-l5_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "spring" in Sorani.', correctAnswer: 'behar', questionTr: '"ilkbahar" kelimesini Soranca yaz.', order: 7 },
];

// ===== UNIT 6: NUMBERS & TIME =====

// ckb-l6_1 Numbers 1-10: yek, dû, sê, çwar, pênc, şeş, hewt, heşt, no, de
export const CKB_L6_1: SoraniExercise[] = [
  { id: 'ckb-l6_1-e1', lessonId: 'ckb-l6_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'sê', questionEn: 'What does this word mean?', options: ['three', 'two', 'four', 'five'], correctAnswer: 'three', questionTr: 'Bu kelime ne demek?', optionsTr: ['üç', 'iki', 'dört', 'beş'], correctAnswerTr: 'üç', order: 1 },
  { id: 'ckb-l6_1-e2', lessonId: 'ckb-l6_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'heşt', questionEn: 'What does this word mean?', options: ['eight', 'seven', 'nine', 'ten'], correctAnswer: 'eight', questionTr: 'Bu kelime ne demek?', optionsTr: ['sekiz', 'yedi', 'dokuz', 'on'], correctAnswerTr: 'sekiz', order: 2 },
  { id: 'ckb-l6_1-e3', lessonId: 'ckb-l6_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "one" in Sorani?', options: ['yek', 'dû', 'no', 'de'], correctAnswer: 'yek', questionTr: '"bir" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l6_1-e4', lessonId: 'ckb-l6_1', type: 'true_false', answerIn: 'bridge', questionKu: 'şeş', questionEn: 'Does this word mean "six"?', correctAnswer: 'True', questionTr: 'Bu kelime "altı" demek mi?', order: 4 },
  { id: 'ckb-l6_1-e5', lessonId: 'ckb-l6_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "ten" in Sorani.', correctAnswer: 'de', questionTr: '"on" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l6_1-e6', lessonId: 'ckb-l6_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "five" in Sorani.', correctAnswer: 'pênc', questionTr: '"beş" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l6_1-e7', lessonId: 'ckb-l6_1', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'dû', en: 'two', tr: 'iki' }, { ku: 'hewt', en: 'seven', tr: 'yedi' }, { ku: 'no', en: 'nine', tr: 'dokuz' }, { ku: 'çwar', en: 'four', tr: 'dört' }], order: 7 },
];

// ckb-l6_2 Tens & Weekdays: bîst, sî, çil, penca, sed, hezar | şemme, yekşemme,
// dûşemme, sêşemme, çwarşemme, pêncşemme, cume
export const CKB_L6_2: SoraniExercise[] = [
  { id: 'ckb-l6_2-e1', lessonId: 'ckb-l6_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'bîst', questionEn: 'What does this word mean?', options: ['twenty', 'thirty', 'forty', 'fifty'], correctAnswer: 'twenty', questionTr: 'Bu kelime ne demek?', optionsTr: ['yirmi', 'otuz', 'kırk', 'elli'], correctAnswerTr: 'yirmi', order: 1 },
  { id: 'ckb-l6_2-e2', lessonId: 'ckb-l6_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'hezar', questionEn: 'What does this word mean?', options: ['thousand', 'hundred', 'fifty', 'forty'], correctAnswer: 'thousand', questionTr: 'Bu kelime ne demek?', optionsTr: ['bin', 'yüz', 'elli', 'kırk'], correctAnswerTr: 'bin', order: 2 },
  { id: 'ckb-l6_2-e3', lessonId: 'ckb-l6_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "thirty" in Sorani?', options: ['sî', 'çil', 'penca', 'bîst'], correctAnswer: 'sî', questionTr: '"otuz" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l6_2-e4', lessonId: 'ckb-l6_2', type: 'true_false', answerIn: 'bridge', questionKu: 'sed', questionEn: 'Does this word mean "thousand"?', correctAnswer: 'False', explanation: 'It means "hundred".', questionTr: 'Bu kelime "bin" demek mi?', explanationTr: '"Yüz" demek.', order: 4 },
  { id: 'ckb-l6_2-e5', lessonId: 'ckb-l6_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "forty" in Sorani.', correctAnswer: 'çil', questionTr: '"kırk" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l6_2-e6', lessonId: 'ckb-l6_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "fifty" in Sorani.', correctAnswer: 'penca', questionTr: '"elli" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l6_2-e7', lessonId: 'ckb-l6_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'şemme', en: 'Saturday', tr: 'cumartesi' }, { ku: 'yekşemme', en: 'Sunday', tr: 'pazar' }, { ku: 'dûşemme', en: 'Monday', tr: 'pazartesi' }, { ku: 'sêşemme', en: 'Tuesday', tr: 'salı' }], explanation: 'Sunday to Thursday are a number in front of the word for Saturday: one for Sunday, two for Monday, and so on up to five.', explanationTr: 'Pazardan perşembeye kadar günler, cumartesi kelimesinin önüne gelen bir sayıdır: pazar için bir, pazartesi için iki, böyle beşe kadar.', order: 7 },
  { id: 'ckb-l6_2-e8', lessonId: 'ckb-l6_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'çwarşemme', en: 'Wednesday', tr: 'çarşamba' }, { ku: 'pêncşemme', en: 'Thursday', tr: 'perşembe' }, { ku: 'cume', en: 'Friday', tr: 'cuma' }, { ku: 'şemme', en: 'Saturday', tr: 'cumartesi' }], order: 8 },
  { id: 'ckb-l6_2-e9', lessonId: 'ckb-l6_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "Friday" in Sorani?', options: ['cume', 'şemme', 'yekşemme', 'pêncşemme'], correctAnswer: 'cume', questionTr: '"cuma" Soranca nasıl denir?', order: 9 },
];

// ckb-l6_3 Days & Times of Day: roj, şew, hefte, sall, seat, beyanî, êware,
// êsta, imrro, dwênê, zû, direng, hemîşe
export const CKB_L6_3: SoraniExercise[] = [
  { id: 'ckb-l6_3-e1', lessonId: 'ckb-l6_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'roj', questionEn: 'What does this word mean?', options: ['day', 'night', 'week', 'year'], correctAnswer: 'day', questionTr: 'Bu kelime ne demek?', optionsTr: ['gün', 'gece', 'hafta', 'yıl'], correctAnswerTr: 'gün', order: 1 },
  { id: 'ckb-l6_3-e2', lessonId: 'ckb-l6_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'beyanî', questionEn: 'What does this word mean?', options: ['morning', 'evening', 'night', 'today'], correctAnswer: 'morning', questionTr: 'Bu kelime ne demek?', optionsTr: ['sabah', 'akşam', 'gece', 'bugün'], correctAnswerTr: 'sabah', order: 2 },
  { id: 'ckb-l6_3-e3', lessonId: 'ckb-l6_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "now" in Sorani?', options: ['êsta', 'imrro', 'dwênê', 'hemîşe'], correctAnswer: 'êsta', questionTr: '"şimdi" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l6_3-e4', lessonId: 'ckb-l6_3', type: 'true_false', answerIn: 'bridge', questionKu: 'direng', questionEn: 'Does this word mean "early, soon"?', correctAnswer: 'False', explanation: 'It means "late".', questionTr: 'Bu kelime "erken, yakında" demek mi?', explanationTr: '"Geç" demek.', order: 4 },
  { id: 'ckb-l6_3-e5', lessonId: 'ckb-l6_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "week" in Sorani.', correctAnswer: 'hefte', questionTr: '"hafta" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l6_3-e6', lessonId: 'ckb-l6_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "yesterday" in Sorani.', correctAnswer: 'dwênê', questionTr: '"dün" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l6_3-e7', lessonId: 'ckb-l6_3', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'êware', en: 'evening', tr: 'akşam' }, { ku: 'imrro', en: 'today', tr: 'bugün' }, { ku: 'zû', en: 'early, soon', tr: 'erken, yakında' }, { ku: 'şew', en: 'night', tr: 'gece' }], order: 7 },
];

// ckb-l6_4 Review: Numbers & Time, across all 36 words of the unit
export const CKB_L6_4: SoraniExercise[] = [
  { id: 'ckb-l6_4-e1', lessonId: 'ckb-l6_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'yek', en: 'one', tr: 'bir' }, { ku: 'sê', en: 'three', tr: 'üç' }, { ku: 'de', en: 'ten', tr: 'on' }, { ku: 'sed', en: 'hundred', tr: 'yüz (sayı)' }], order: 1 },
  { id: 'ckb-l6_4-e2', lessonId: 'ckb-l6_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'hemîşe', questionEn: 'What does this word mean?', options: ['always', 'now', 'late', 'early, soon'], correctAnswer: 'always', questionTr: 'Bu kelime ne demek?', optionsTr: ['her zaman', 'şimdi', 'geç', 'erken, yakında'], correctAnswerTr: 'her zaman', order: 2 },
  { id: 'ckb-l6_4-e3', lessonId: 'ckb-l6_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "night" in Sorani?', options: ['şew', 'roj', 'sall', 'hefte'], correctAnswer: 'şew', questionTr: '"gece" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l6_4-e4', lessonId: 'ckb-l6_4', type: 'true_false', answerIn: 'bridge', questionKu: 'çwar', questionEn: 'Does this word mean "four"?', correctAnswer: 'True', questionTr: 'Bu kelime "dört" demek mi?', order: 4 },
  { id: 'ckb-l6_4-e5', lessonId: 'ckb-l6_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "year" in Sorani.', correctAnswer: 'sall', questionTr: '"yıl" kelimesini Soranca yaz.', explanation: DARK_L.en, explanationTr: DARK_L.tr, order: 5 },
  { id: 'ckb-l6_4-e6', lessonId: 'ckb-l6_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "hour, clock, o\'clock" in Sorani.', correctAnswer: 'seat', questionTr: '"saat" kelimesini Soranca yaz.', order: 6 },
];
