// Fêrbûn: the exercises for the sixteen lessons of the Sorani course "Actions
// & Verbs". Attached to their lessons in ./c3.ts, which is where the tree says
// which words each lesson draws on.
//
// The standing rules are set out at the head of ./c1-exercises.ts and hold here
// unchanged: an exercise carries no citation of its own, so every Sorani token
// in one is a wordKu the glossary already cites (LEX-01 in ../../validate.ts);
// no exercise joins two Sorani words into a phrase; the English and Turkish
// sides are bridge copy with no locator; distractors come from the lesson's own
// pool. The first six exercises of a lesson are in course 1's shape, and
// match_pairs follow where those leave words of the pool out.
//
// THE INFINITIVE IS THE WHOLE OF WHAT UNIT 7 TEACHES. ../vocab/verbs.ts stores
// an infinitive and nothing else, because that is the string Thackston prints
// as a headword with a gloss on it, and the present stems he prints beside them
// are not in this corpus at all. So no exercise below conjugates anything. A
// past tense would need a past stem, which Sorani forms unpredictably and which
// this corpus does not hold; a present tense would need the stem and a prefix,
// which is grammar. "How do you say 'to come' in Sorani?" is the whole question
// a glossary can ask about a verb, and it is the question asked.
//
// THREE VERBS THIS COURSE CANNOT PUT IN AN EXERCISE. qise-kirdin, fêr-bûn and
// xoş-wîstin are compounds Thackston files under their nonverbal element, and
// they are stored with the hyphen he prints. The hyphen is legal Sorani
// punctuation (p. 89) and it is not a letter, so LEX-01 reads such a string as
// two words either side of a break and asks the glossary for each half: kirdin
// is a headword, qise is not, and the exercise fails. That is the rule working,
// not misfiring, and it is left alone. The three words are taught by the
// cards of ckb-l7_3, which show the headword whole, and the exercises of that
// lesson are built from the other verbs in its pool. Widening LEX-01
// to admit the halves, or to treat the hyphen as a letter, would be the escape
// hatch the rule exists to refuse. Their cards come from the `teach` list of
// ckb-l7_3-e7, which is how an exercise adds words it does not ask for.
//
// UNIT 10 AND THE GLOSSES THAT ARE NOT THE OBVIOUS ONES. ../vocab/culture.ts
// records them: newroz leads with the new year and keeps the equinox; goranî is
// taught on the second of its two senses, the song and not the Gorani dialect;
// şorriş leads with the revolution and keeps the uprising. The exercises below
// teach exactly those glosses.
//
// Where two entries of one lesson share an English word they are kept out of
// each other's option sets: xoşhall "happy, pleased" and şad "happy" are never
// offered together, and no exercise asks for "happy" in Sorani, because two of
// this lesson's words would answer it.
//
// No native speaker has reviewed any of it: not the forms, not the glosses and
// not whether these are the right words to teach in this order.

import type { SoraniExercise } from '../exercises';

// ===== UNIT 7: COMMON VERBS =====

// ckb-l7_1 Go, Come & Be: çûn, hatin, bûn, man, danîştin, kewtin, gerran, jiyan,
// mirdin
export const CKB_L7_1: SoraniExercise[] = [
  { id: 'ckb-l7_1-e1', lessonId: 'ckb-l7_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'çûn', questionEn: 'What does this word mean?', options: ['to go', 'to come', 'to remain', 'to sit'], correctAnswer: 'to go', questionTr: 'Bu kelime ne demek?', optionsTr: ['gitmek', 'gelmek', 'kalmak', 'oturmak'], correctAnswerTr: 'gitmek', order: 1 },
  { id: 'ckb-l7_1-e2', lessonId: 'ckb-l7_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'jiyan', questionEn: 'What does this word mean?', options: ['to live', 'to die', 'to remain', 'to sit'], correctAnswer: 'to live', questionTr: 'Bu kelime ne demek?', optionsTr: ['yaşamak', 'ölmek', 'kalmak', 'oturmak'], correctAnswerTr: 'yaşamak', order: 2 },
  { id: 'ckb-l7_1-e3', lessonId: 'ckb-l7_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "to come" in Sorani?', options: ['hatin', 'çûn', 'man', 'bûn'], correctAnswer: 'hatin', questionTr: '"gelmek" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l7_1-e4', lessonId: 'ckb-l7_1', type: 'true_false', answerIn: 'bridge', questionKu: 'mirdin', questionEn: 'Does this word mean "to live"?', correctAnswer: 'False', explanation: 'It means "to die".', questionTr: 'Bu kelime "yaşamak" demek mi?', explanationTr: '"Ölmek" demek.', order: 4 },
  { id: 'ckb-l7_1-e5', lessonId: 'ckb-l7_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "to sit" in Sorani.', correctAnswer: 'danîştin', questionTr: '"oturmak" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l7_1-e6', lessonId: 'ckb-l7_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "to be, to become, to happen" in Sorani.', correctAnswer: 'bûn', questionTr: '"olmak" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l7_2 Eat, Drink & See: xwardin, xwardinewe, dîtin, bîstin, girtin, dan,
// kirdin, kirdinewe, şitin
export const CKB_L7_2: SoraniExercise[] = [
  { id: 'ckb-l7_2-e1', lessonId: 'ckb-l7_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'xwardin', questionEn: 'What does this word mean?', options: ['to eat', 'to drink', 'to see', 'to hear'], correctAnswer: 'to eat', questionTr: 'Bu kelime ne demek?', optionsTr: ['yemek', 'içmek', 'görmek', 'duymak'], correctAnswerTr: 'yemek', order: 1 },
  { id: 'ckb-l7_2-e2', lessonId: 'ckb-l7_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'kirdinewe', questionEn: 'What does this word mean?', options: ['to open', 'to do', 'to wash', 'to take, hold'], correctAnswer: 'to open', questionTr: 'Bu kelime ne demek?', optionsTr: ['açmak', 'yapmak', 'yıkamak', 'almak, tutmak'], correctAnswerTr: 'açmak', order: 2 },
  { id: 'ckb-l7_2-e3', lessonId: 'ckb-l7_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "to see" in Sorani?', options: ['dîtin', 'bîstin', 'girtin', 'dan'], correctAnswer: 'dîtin', questionTr: '"görmek" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l7_2-e4', lessonId: 'ckb-l7_2', type: 'true_false', answerIn: 'bridge', questionKu: 'şitin', questionEn: 'Does this word mean "to wash"?', correctAnswer: 'True', questionTr: 'Bu kelime "yıkamak" demek mi?', order: 4 },
  { id: 'ckb-l7_2-e5', lessonId: 'ckb-l7_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "to drink" in Sorani.', correctAnswer: 'xwardinewe', questionTr: '"içmek" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l7_2-e6', lessonId: 'ckb-l7_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "to give, pay" in Sorani.', correctAnswer: 'dan', questionTr: '"vermek, ödemek" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l7_2-e7', lessonId: 'ckb-l7_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'girtin', en: 'to take, hold', tr: 'almak, tutmak' }, { ku: 'kirdin', en: 'to do', tr: 'yapmak' }, { ku: 'bîstin', en: 'to hear', tr: 'duymak' }, { ku: 'dan', en: 'to give, pay', tr: 'vermek, ödemek' }], order: 7 },
];

// ckb-l7_3 Say, Know & Want: gutin, zanîn, nûsîn, twanîn, wîstin, tirsan,
// xwêndinewe. The other three words of the lesson, qise-kirdin, fêr-bûn and
// xoş-wîstin, are the hyphenated compounds the header explains, and no exercise
// can hold them.
export const CKB_L7_3: SoraniExercise[] = [
  { id: 'ckb-l7_3-e1', lessonId: 'ckb-l7_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'gutin', questionEn: 'What does this word mean?', options: ['to say', 'to know', 'to write', 'to want'], correctAnswer: 'to say', questionTr: 'Bu kelime ne demek?', optionsTr: ['söylemek', 'bilmek', 'yazmak', 'istemek'], correctAnswerTr: 'söylemek', order: 1 },
  { id: 'ckb-l7_3-e2', lessonId: 'ckb-l7_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'twanîn', questionEn: 'What does this word mean?', options: ['to be able', 'to want', 'to know', 'to be afraid of, to fear'], correctAnswer: 'to be able', questionTr: 'Bu kelime ne demek?', optionsTr: ['yapabilmek', 'istemek', 'bilmek', 'korkmak'], correctAnswerTr: 'yapabilmek', order: 2 },
  { id: 'ckb-l7_3-e3', lessonId: 'ckb-l7_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "to know" in Sorani?', options: ['zanîn', 'gutin', 'nûsîn', 'wîstin'], correctAnswer: 'zanîn', questionTr: '"bilmek" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l7_3-e4', lessonId: 'ckb-l7_3', type: 'true_false', answerIn: 'bridge', questionKu: 'tirsan', questionEn: 'Does this word mean "to be afraid of, to fear"?', correctAnswer: 'True', questionTr: 'Bu kelime "korkmak" demek mi?', order: 4 },
  { id: 'ckb-l7_3-e5', lessonId: 'ckb-l7_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "to write" in Sorani.', correctAnswer: 'nûsîn', questionTr: '"yazmak" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l7_3-e6', lessonId: 'ckb-l7_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "to want" in Sorani.', correctAnswer: 'wîstin', questionTr: '"istemek" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l7_3-e7', lessonId: 'ckb-l7_3', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'xwêndinewe', en: 'to read', tr: 'okumak' }, { ku: 'gutin', en: 'to say', tr: 'söylemek' }, { ku: 'nûsîn', en: 'to write', tr: 'yazmak' }, { ku: 'tirsan', en: 'to be afraid of, to fear', tr: 'korkmak' }], teach: [{ ku: 'xwêndinewe', en: 'to read', tr: 'okumak' }, { ku: 'gutin', en: 'to say', tr: 'söylemek' }, { ku: 'nûsîn', en: 'to write', tr: 'yazmak' }, { ku: 'tirsan', en: 'to be afraid of, to fear', tr: 'korkmak' }, { ku: 'qise-kirdin', en: 'to speak, to tell a story', tr: 'konuşmak, hikâye anlatmak' }, { ku: 'fêr-bûn', en: 'to learn', tr: 'öğrenmek' }, { ku: 'xoş-wîstin', en: 'to love, to like', tr: 'sevmek' }], order: 7 },
];

// ckb-l7_4 Review: Verbs, across the 25 words of the unit an exercise can hold
export const CKB_L7_4: SoraniExercise[] = [
  { id: 'ckb-l7_4-e1', lessonId: 'ckb-l7_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'çûn', en: 'to go', tr: 'gitmek' }, { ku: 'hatin', en: 'to come', tr: 'gelmek' }, { ku: 'xwardin', en: 'to eat', tr: 'yemek' }, { ku: 'dîtin', en: 'to see', tr: 'görmek' }], order: 1 },
  { id: 'ckb-l7_4-e2', lessonId: 'ckb-l7_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'gerran', questionEn: 'What does this word mean?', options: ['to turn, wander, search', 'to fall, befall', 'to remain', 'to open'], correctAnswer: 'to turn, wander, search', questionTr: 'Bu kelime ne demek?', optionsTr: ['dönmek, dolaşmak, aramak', 'düşmek, başına gelmek', 'kalmak', 'açmak'], correctAnswerTr: 'dönmek, dolaşmak, aramak', order: 2 },
  { id: 'ckb-l7_4-e3', lessonId: 'ckb-l7_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "to hear" in Sorani?', options: ['bîstin', 'dîtin', 'gutin', 'zanîn'], correctAnswer: 'bîstin', questionTr: '"duymak" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l7_4-e4', lessonId: 'ckb-l7_4', type: 'true_false', answerIn: 'bridge', questionKu: 'kewtin', questionEn: 'Does this word mean "to fall, befall"?', correctAnswer: 'True', questionTr: 'Bu kelime "düşmek, başına gelmek" demek mi?', order: 4 },
  { id: 'ckb-l7_4-e5', lessonId: 'ckb-l7_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "to do" in Sorani.', correctAnswer: 'kirdin', questionTr: '"yapmak" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l7_4-e6', lessonId: 'ckb-l7_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "to remain" in Sorani.', correctAnswer: 'man', questionTr: '"kalmak" kelimesini Soranca yaz.', order: 6 },
];

// ===== UNIT 8: BODY & FEELINGS =====

// ckb-l8_1 Body Parts: ser, dill, çaw, dest, pê, dem, gwê, lût, rû, mil, şan,
// sik, pişt, leş
export const CKB_L8_1: SoraniExercise[] = [
  { id: 'ckb-l8_1-e1', lessonId: 'ckb-l8_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'çaw', questionEn: 'What does this word mean?', options: ['eye', 'ear', 'mouth', 'nose'], correctAnswer: 'eye', questionTr: 'Bu kelime ne demek?', optionsTr: ['göz', 'kulak', 'ağız', 'burun'], correctAnswerTr: 'göz', order: 1 },
  { id: 'ckb-l8_1-e2', lessonId: 'ckb-l8_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'mil', questionEn: 'What does this word mean?', options: ['neck', 'shoulder', 'back', 'belly'], correctAnswer: 'neck', questionTr: 'Bu kelime ne demek?', optionsTr: ['boyun', 'omuz', 'sırt', 'karın'], correctAnswerTr: 'boyun', order: 2 },
  { id: 'ckb-l8_1-e3', lessonId: 'ckb-l8_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "hand" in Sorani?', options: ['dest', 'pê', 'ser', 'rû'], correctAnswer: 'dest', questionTr: '"el" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l8_1-e4', lessonId: 'ckb-l8_1', type: 'true_false', answerIn: 'bridge', questionKu: 'dill', questionEn: 'Does this word mean "heart"?', correctAnswer: 'True', questionTr: 'Bu kelime "kalp, gönül" demek mi?', order: 4 },
  { id: 'ckb-l8_1-e5', lessonId: 'ckb-l8_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "head" in Sorani.', correctAnswer: 'ser', questionTr: '"baş, kafa" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l8_1-e6', lessonId: 'ckb-l8_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "face" in Sorani.', correctAnswer: 'rû', questionTr: '"yüz (surat)" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l8_1-e7', lessonId: 'ckb-l8_1', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'pê', en: 'foot', tr: 'ayak' }, { ku: 'dem', en: 'mouth', tr: 'ağız' }, { ku: 'lût', en: 'nose', tr: 'burun' }, { ku: 'gwê', en: 'ear', tr: 'kulak' }], order: 7 },
  { id: 'ckb-l8_1-e8', lessonId: 'ckb-l8_1', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'şan', en: 'shoulder', tr: 'omuz' }, { ku: 'sik', en: 'belly', tr: 'karın' }, { ku: 'pişt', en: 'back', tr: 'sırt' }, { ku: 'mil', en: 'neck', tr: 'boyun' }], order: 8 },
];

// ckb-l8_2 Sick & Well: nexoş, sax, êş, birîn, derman, xwên
export const CKB_L8_2: SoraniExercise[] = [
  { id: 'ckb-l8_2-e1', lessonId: 'ckb-l8_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'nexoş', questionEn: 'What does this word mean?', options: ['ill', 'healthy', 'wound', 'pain'], correctAnswer: 'ill', questionTr: 'Bu kelime ne demek?', optionsTr: ['hasta', 'sağlıklı', 'yara', 'ağrı, acı'], correctAnswerTr: 'hasta', order: 1 },
  { id: 'ckb-l8_2-e2', lessonId: 'ckb-l8_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'derman', questionEn: 'What does this word mean?', options: ['medicine', 'blood', 'wound', 'pain'], correctAnswer: 'medicine', questionTr: 'Bu kelime ne demek?', optionsTr: ['ilaç', 'kan', 'yara', 'ağrı, acı'], correctAnswerTr: 'ilaç', order: 2 },
  { id: 'ckb-l8_2-e3', lessonId: 'ckb-l8_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "healthy" in Sorani?', options: ['sax', 'nexoş', 'birîn', 'xwên'], correctAnswer: 'sax', questionTr: '"sağlıklı" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l8_2-e4', lessonId: 'ckb-l8_2', type: 'true_false', answerIn: 'bridge', questionKu: 'xwên', questionEn: 'Does this word mean "blood"?', correctAnswer: 'True', questionTr: 'Bu kelime "kan" demek mi?', order: 4 },
  { id: 'ckb-l8_2-e5', lessonId: 'ckb-l8_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "pain (in the body)" in Sorani.', correctAnswer: 'êş', questionTr: '"ağrı, acı" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l8_2-e6', lessonId: 'ckb-l8_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "wound" in Sorani.', correctAnswer: 'birîn', questionTr: '"yara" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l8_3 Feelings: xoşhall, şad, xemgîn, tûrre, mandû, birsî, bêdeng, ewîn,
// tirs, hîwa, derd, çermeserî, tînû
export const CKB_L8_3: SoraniExercise[] = [
  { id: 'ckb-l8_3-e1', lessonId: 'ckb-l8_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'xemgîn', questionEn: 'What does this word mean?', options: ['sorrowful, sad', 'angry, mad', 'tired', 'hungry'], correctAnswer: 'sorrowful, sad', questionTr: 'Bu kelime ne demek?', optionsTr: ['kederli, üzgün', 'kızgın, öfkeli', 'yorgun', 'aç'], correctAnswerTr: 'kederli, üzgün', order: 1 },
  { id: 'ckb-l8_3-e2', lessonId: 'ckb-l8_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'hîwa', questionEn: 'What does this word mean?', options: ['hope', 'fear', 'love', 'pain, trouble'], correctAnswer: 'hope', questionTr: 'Bu kelime ne demek?', optionsTr: ['umut', 'korku', 'aşk, sevgi', 'dert, sıkıntı'], correctAnswerTr: 'umut', order: 2 },
  { id: 'ckb-l8_3-e3', lessonId: 'ckb-l8_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "tired" in Sorani?', options: ['mandû', 'birsî', 'tûrre', 'bêdeng'], correctAnswer: 'mandû', questionTr: '"yorgun" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l8_3-e4', lessonId: 'ckb-l8_3', type: 'true_false', answerIn: 'bridge', questionKu: 'birsî', questionEn: 'Does this word mean "hungry"?', correctAnswer: 'True', questionTr: 'Bu kelime "aç" demek mi?', order: 4 },
  { id: 'ckb-l8_3-e5', lessonId: 'ckb-l8_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "fear" in Sorani.', correctAnswer: 'tirs', questionTr: '"korku" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l8_3-e6', lessonId: 'ckb-l8_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "love" in Sorani.', correctAnswer: 'ewîn', questionTr: '"aşk, sevgi" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l8_3-e7', lessonId: 'ckb-l8_3', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'xoşhall', en: 'happy, pleased', tr: 'mutlu, memnun' }, { ku: 'derd', en: 'pain, trouble', tr: 'dert, sıkıntı' }, { ku: 'bêdeng', en: 'quiet, silent', tr: 'sessiz' }, { ku: 'tînû', en: 'thirsty', tr: 'susamış' }], order: 7 },
  { id: 'ckb-l8_3-e8', lessonId: 'ckb-l8_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'şad', questionEn: 'What does this word mean?', options: ['happy', 'tired', 'hungry', 'sorrowful, sad'], correctAnswer: 'happy', questionTr: 'Bu kelime ne demek?', optionsTr: ['mutlu', 'yorgun', 'aç', 'kederli, üzgün'], correctAnswerTr: 'mutlu', order: 8 },
];

// ckb-l8_4 Review: Body & Feelings, across all 33 words of the unit
export const CKB_L8_4: SoraniExercise[] = [
  { id: 'ckb-l8_4-e1', lessonId: 'ckb-l8_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'ser', en: 'head', tr: 'baş, kafa' }, { ku: 'çaw', en: 'eye', tr: 'göz' }, { ku: 'dest', en: 'hand', tr: 'el' }, { ku: 'dill', en: 'heart', tr: 'kalp, gönül' }], order: 1 },
  { id: 'ckb-l8_4-e2', lessonId: 'ckb-l8_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'çermeserî', questionEn: 'What does this word mean?', options: ['suffering, hardship', 'happy, pleased', 'fear', 'hope'], correctAnswer: 'suffering, hardship', questionTr: 'Bu kelime ne demek?', optionsTr: ['ıstırap, zorluk', 'mutlu, memnun', 'korku', 'umut'], correctAnswerTr: 'ıstırap, zorluk', order: 2 },
  { id: 'ckb-l8_4-e3', lessonId: 'ckb-l8_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "angry, mad" in Sorani?', options: ['tûrre', 'xemgîn', 'mandû', 'birsî'], correctAnswer: 'tûrre', questionTr: '"kızgın, öfkeli" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l8_4-e4', lessonId: 'ckb-l8_4', type: 'true_false', answerIn: 'bridge', questionKu: 'gwê', questionEn: 'Does this word mean "nose"?', correctAnswer: 'False', explanation: 'It means "ear".', questionTr: 'Bu kelime "burun" demek mi?', explanationTr: '"Kulak" demek.', order: 4 },
  { id: 'ckb-l8_4-e5', lessonId: 'ckb-l8_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "body" in Sorani.', correctAnswer: 'leş', questionTr: '"vücut, beden" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l8_4-e6', lessonId: 'ckb-l8_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "quiet, silent" in Sorani.', correctAnswer: 'bêdeng', questionTr: '"sessiz" kelimesini Soranca yaz.', order: 6 },
];

// ===== UNIT 9: CLOTHES & AROUND TOWN =====

// ckb-l9_1 Clothes: cil, berg, kiras, demerqopan, pantoll, pêllaw, xurî. Seven
// words, which is the whole clothing theme. demerqopan and pantoll are both
// trousers, so neither is an option where the other is asked for. cil "clothes,
// togs" and berg "clothes; cover" are two headwords whose glosses open on the
// same English word, so the question that asks for clothes accepts both.
export const CKB_L9_1: SoraniExercise[] = [
  { id: 'ckb-l9_1-e1', lessonId: 'ckb-l9_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'kiras', questionEn: 'What does this word mean?', options: ['shirt', 'shoe', 'wool', 'clothes, togs'], correctAnswer: 'shirt', questionTr: 'Bu kelime ne demek?', optionsTr: ['gömlek', 'ayakkabı', 'yün', 'giysi, üstbaş'], correctAnswerTr: 'gömlek', order: 1 },
  { id: 'ckb-l9_1-e2', lessonId: 'ckb-l9_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'demerqopan', questionEn: 'What does this word mean?', options: ['baggy Kurdish trousers', 'shirt', 'shoe', 'clothes; cover'], correctAnswer: 'baggy Kurdish trousers', questionTr: 'Bu kelime ne demek?', optionsTr: ['bol Kürt şalvarı', 'gömlek', 'ayakkabı', 'giysi; kapak, kılıf'], correctAnswerTr: 'bol Kürt şalvarı', order: 2 },
  { id: 'ckb-l9_1-e3', lessonId: 'ckb-l9_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "shoe" in Sorani?', options: ['pêllaw', 'kiras', 'xurî', 'demerqopan'], correctAnswer: 'pêllaw', questionTr: '"ayakkabı" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l9_1-e4', lessonId: 'ckb-l9_1', type: 'true_false', answerIn: 'bridge', questionKu: 'xurî', questionEn: 'Does this word mean "wool"?', correctAnswer: 'True', questionTr: 'Bu kelime "yün" demek mi?', order: 4 },
  { id: 'ckb-l9_1-e5', lessonId: 'ckb-l9_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "clothes" in Sorani.', correctAnswer: ['cil', 'berg'], questionTr: '"giysi" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l9_1-e6', lessonId: 'ckb-l9_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'berg', questionEn: 'What does this word mean?', options: ['clothes', 'shirt', 'shoe', 'wool'], correctAnswer: 'clothes', questionTr: 'Bu kelime ne demek?', optionsTr: ['giysi', 'gömlek', 'ayakkabı', 'yün'], correctAnswerTr: 'giysi', order: 6 },
  { id: 'ckb-l9_1-e7', lessonId: 'ckb-l9_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'pantoll', questionEn: 'What does this word mean?', options: ['pants, trousers', 'clothes, togs', 'shirt', 'shoe'], correctAnswer: 'pants, trousers', questionTr: 'Bu kelime ne demek?', optionsTr: ['pantolon', 'giysi, üstbaş', 'gömlek', 'ayakkabı'], correctAnswerTr: 'pantolon', order: 7 },
];

// ckb-l9_2 City & Village: şar, gund, willat, kurdistan, cê, minare
export const CKB_L9_2: SoraniExercise[] = [
  { id: 'ckb-l9_2-e1', lessonId: 'ckb-l9_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'şar', questionEn: 'What does this word mean?', options: ['city', 'village', 'place', 'minaret'], correctAnswer: 'city', questionTr: 'Bu kelime ne demek?', optionsTr: ['şehir', 'köy', 'yer, mekân', 'minare'], correctAnswerTr: 'şehir', order: 1 },
  { id: 'ckb-l9_2-e2', lessonId: 'ckb-l9_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'willat', questionEn: 'What does this word mean?', options: ['country', 'city', 'village', 'place'], correctAnswer: 'country', questionTr: 'Bu kelime ne demek?', optionsTr: ['ülke', 'şehir', 'köy', 'yer, mekân'], correctAnswerTr: 'ülke', order: 2 },
  { id: 'ckb-l9_2-e3', lessonId: 'ckb-l9_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "village" in Sorani?', options: ['gund', 'şar', 'cê', 'minare'], correctAnswer: 'gund', questionTr: '"köy" Soranca nasıl denir?', order: 3 },
  // Thackston files this headword lower case and the taught form follows him,
  // as ../vocab/places.ts records, so the prompt asks about the string the
  // corpus holds rather than the capitalised name a learner expects.
  { id: 'ckb-l9_2-e4', lessonId: 'ckb-l9_2', type: 'true_false', answerIn: 'bridge', questionKu: 'kurdistan', questionEn: 'Does this word mean "Kurdistan"?', correctAnswer: 'True', questionTr: 'Bu kelime "Kürdistan" demek mi?', order: 4 },
  { id: 'ckb-l9_2-e5', lessonId: 'ckb-l9_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "place" in Sorani.', correctAnswer: 'cê', questionTr: '"yer, mekân" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l9_2-e6', lessonId: 'ckb-l9_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "minaret" in Sorani.', correctAnswer: 'minare', questionTr: '"minare" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l9_3 Streets & Shops: rê, şeqam, kollan, dukan, qutabxane, dûr, nizîk.
// şeqam is the broad street and kollan the small one. Both are "street" in
// English, so neither is an option where the other is asked for.
export const CKB_L9_3: SoraniExercise[] = [
  { id: 'ckb-l9_3-e1', lessonId: 'ckb-l9_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'şeqam', questionEn: 'What does this word mean?', options: ['street', 'way, road', 'shop', 'school'], correctAnswer: 'street', questionTr: 'Bu kelime ne demek?', optionsTr: ['cadde', 'yol', 'dükkân', 'okul'], correctAnswerTr: 'cadde', order: 1 },
  { id: 'ckb-l9_3-e2', lessonId: 'ckb-l9_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'qutabxane', questionEn: 'What does this word mean?', options: ['school', 'shop', 'street', 'way, road'], correctAnswer: 'school', questionTr: 'Bu kelime ne demek?', optionsTr: ['okul', 'dükkân', 'cadde', 'yol'], correctAnswerTr: 'okul', order: 2 },
  { id: 'ckb-l9_3-e3', lessonId: 'ckb-l9_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "near" in Sorani?', options: ['nizîk', 'dûr', 'rê', 'dukan'], correctAnswer: 'nizîk', questionTr: '"yakın" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l9_3-e4', lessonId: 'ckb-l9_3', type: 'true_false', answerIn: 'bridge', questionKu: 'dûr', questionEn: 'Does this word mean "near"?', correctAnswer: 'False', explanation: 'It means "far".', questionTr: 'Bu kelime "yakın" demek mi?', explanationTr: '"Uzak" demek.', order: 4 },
  { id: 'ckb-l9_3-e5', lessonId: 'ckb-l9_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "shop" in Sorani.', correctAnswer: 'dukan', questionTr: '"dükkân" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l9_3-e6', lessonId: 'ckb-l9_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "way, road" in Sorani.', correctAnswer: 'rê', questionTr: '"yol" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l9_3-e7', lessonId: 'ckb-l9_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'kollan', questionEn: 'What does this word mean?', options: ['street, lane', 'way, road', 'shop', 'near'], correctAnswer: 'street, lane', questionTr: 'Bu kelime ne demek?', optionsTr: ['sokak', 'yol', 'dükkân', 'yakın'], correctAnswerTr: 'sokak', order: 7 },
];

// ckb-l9_4 Review: Clothes & Town, across all 20 words of the unit
export const CKB_L9_4: SoraniExercise[] = [
  { id: 'ckb-l9_4-e1', lessonId: 'ckb-l9_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'cil', en: 'clothes, togs', tr: 'giysi, üstbaş' }, { ku: 'pêllaw', en: 'shoe', tr: 'ayakkabı' }, { ku: 'şar', en: 'city', tr: 'şehir' }, { ku: 'gund', en: 'village', tr: 'köy' }], order: 1 },
  { id: 'ckb-l9_4-e2', lessonId: 'ckb-l9_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'cê', questionEn: 'What does this word mean?', options: ['place', 'city', 'street', 'way, road'], correctAnswer: 'place', questionTr: 'Bu kelime ne demek?', optionsTr: ['yer', 'şehir', 'cadde', 'yol'], correctAnswerTr: 'yer', order: 2 },
  { id: 'ckb-l9_4-e3', lessonId: 'ckb-l9_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "shirt" in Sorani?', options: ['kiras', 'pêllaw', 'xurî', 'dukan'], correctAnswer: 'kiras', questionTr: '"gömlek" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l9_4-e4', lessonId: 'ckb-l9_4', type: 'true_false', answerIn: 'bridge', questionKu: 'nizîk', questionEn: 'Does this word mean "near"?', correctAnswer: 'True', questionTr: 'Bu kelime "yakın" demek mi?', order: 4 },
  { id: 'ckb-l9_4-e5', lessonId: 'ckb-l9_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "street" in Sorani.', correctAnswer: ['şeqam', 'kollan'], questionTr: '"cadde" kelimesini Soranca yaz.', correctAnswerTr: 'şeqam', order: 5 },
  { id: 'ckb-l9_4-e6', lessonId: 'ckb-l9_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "school" in Sorani.', correctAnswer: 'qutabxane', questionTr: '"okul" kelimesini Soranca yaz.', order: 6 },
];

// ===== UNIT 10: LANGUAGE & CULTURE =====

// ckb-l10_1 School & Work: mamosta, qutabî, wane, zanko, kar, xebat
export const CKB_L10_1: SoraniExercise[] = [
  { id: 'ckb-l10_1-e1', lessonId: 'ckb-l10_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'mamosta', questionEn: 'What does this word mean?', options: ['teacher', 'student', 'lesson', 'university'], correctAnswer: 'teacher', questionTr: 'Bu kelime ne demek?', optionsTr: ['öğretmen', 'öğrenci', 'ders', 'üniversite'], correctAnswerTr: 'öğretmen', order: 1 },
  // "work" is not among the options: Henbane Borîne gives it for the same word,
  // and so does the Kurmanji track.
  { id: 'ckb-l10_1-e2', lessonId: 'ckb-l10_1', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'xebat', questionEn: 'What does this word mean?', options: ['struggle', 'teacher', 'lesson', 'university'], correctAnswer: 'struggle', questionTr: 'Bu kelime ne demek?', optionsTr: ['mücadele', 'öğretmen', 'ders', 'üniversite'], correctAnswerTr: 'mücadele', order: 2 },
  { id: 'ckb-l10_1-e3', lessonId: 'ckb-l10_1', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "student" in Sorani?', options: ['qutabî', 'mamosta', 'wane', 'kar'], correctAnswer: 'qutabî', questionTr: '"öğrenci" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l10_1-e4', lessonId: 'ckb-l10_1', type: 'true_false', answerIn: 'bridge', questionKu: 'zanko', questionEn: 'Does this word mean "university"?', correctAnswer: 'True', questionTr: 'Bu kelime "üniversite" demek mi?', order: 4 },
  { id: 'ckb-l10_1-e5', lessonId: 'ckb-l10_1', type: 'writing', answerIn: 'ckb', questionEn: 'Write "work" in Sorani.', correctAnswer: 'kar', questionTr: '"iş" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l10_1-e6', lessonId: 'ckb-l10_1', type: 'translation', answerIn: 'ckb', questionEn: 'Write "lesson" in Sorani.', correctAnswer: 'wane', questionTr: '"ders" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l10_2 Books & Language: ziman, pertûk, govar, çîrok, edebiyat, mêjû,
// goranî
export const CKB_L10_2: SoraniExercise[] = [
  { id: 'ckb-l10_2-e1', lessonId: 'ckb-l10_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'pertûk', questionEn: 'What does this word mean?', options: ['book', 'magazine, journal', 'story', 'literature'], correctAnswer: 'book', questionTr: 'Bu kelime ne demek?', optionsTr: ['kitap', 'dergi', 'hikâye', 'edebiyat'], correctAnswerTr: 'kitap', order: 1 },
  { id: 'ckb-l10_2-e2', lessonId: 'ckb-l10_2', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'ziman', questionEn: 'What does this word mean?', options: ['language', 'story', 'history', 'song'], correctAnswer: 'language', questionTr: 'Bu kelime ne demek?', optionsTr: ['dil', 'hikâye', 'tarih', 'şarkı'], correctAnswerTr: 'dil', order: 2 },
  { id: 'ckb-l10_2-e3', lessonId: 'ckb-l10_2', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "history" in Sorani?', options: ['mêjû', 'edebiyat', 'govar', 'goranî'], correctAnswer: 'mêjû', questionTr: '"tarih" Soranca nasıl denir?', order: 3 },
  // The song is the second of Thackston's two senses for this sub-entry and the
  // only one taught; the first is the Gorani dialect, as ../vocab/culture.ts
  // records. The prompt names the taught sense and nothing else.
  { id: 'ckb-l10_2-e4', lessonId: 'ckb-l10_2', type: 'true_false', answerIn: 'bridge', questionKu: 'goranî', questionEn: 'Does this word mean "song"?', correctAnswer: 'True', questionTr: 'Bu kelime "şarkı" demek mi?', order: 4 },
  { id: 'ckb-l10_2-e5', lessonId: 'ckb-l10_2', type: 'writing', answerIn: 'ckb', questionEn: 'Write "story" in Sorani.', correctAnswer: 'çîrok', questionTr: '"hikâye" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l10_2-e6', lessonId: 'ckb-l10_2', type: 'translation', answerIn: 'ckb', questionEn: 'Write "magazine, journal" in Sorani.', correctAnswer: 'govar', questionTr: '"dergi" kelimesini Soranca yaz.', order: 6 },
  { id: 'ckb-l10_2-e7', lessonId: 'ckb-l10_2', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'edebiyat', en: 'literature', tr: 'edebiyat' }, { ku: 'govar', en: 'magazine, journal', tr: 'dergi' }, { ku: 'mêjû', en: 'history', tr: 'tarih' }, { ku: 'çîrok', en: 'story', tr: 'hikâye' }], order: 7 },
];

// ckb-l10_3 Kurdish Culture: newroz, hellperrkê, azadî, şorriş, kurd, kurdî.
// kurdî is read as the language because Thackston's bare "Kurdish" does not say
// which it is.
export const CKB_L10_3: SoraniExercise[] = [
  { id: 'ckb-l10_3-e1', lessonId: 'ckb-l10_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'newroz', questionEn: 'What does this word mean?', options: ['Kurdish New Year', 'freedom', 'revolution, uprising', 'type of Kurdish dance'], correctAnswer: 'Kurdish New Year', questionTr: 'Bu kelime ne demek?', optionsTr: ['Kürt yeni yılı', 'özgürlük', 'devrim, ayaklanma', 'bir Kürt halk dansı türü'], correctAnswerTr: 'Kürt yeni yılı', explanation: 'It falls on the spring equinox, around 21 March.', explanationTr: 'İlkbahar ekinoksuna, 21 Mart dolaylarına denk gelir.', order: 1 },
  { id: 'ckb-l10_3-e2', lessonId: 'ckb-l10_3', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'hellperrkê', questionEn: 'What does this word mean?', options: ['type of Kurdish dance', 'Kurdish New Year', 'revolution, uprising', 'freedom'], correctAnswer: 'type of Kurdish dance', questionTr: 'Bu kelime ne demek?', optionsTr: ['bir Kürt halk dansı türü', 'Kürt yeni yılı', 'devrim, ayaklanma', 'özgürlük'], correctAnswerTr: 'bir Kürt halk dansı türü', order: 2 },
  { id: 'ckb-l10_3-e3', lessonId: 'ckb-l10_3', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "freedom" in Sorani?', options: ['azadî', 'şorriş', 'newroz', 'kurdî'], correctAnswer: 'azadî', questionTr: '"özgürlük" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l10_3-e4', lessonId: 'ckb-l10_3', type: 'true_false', answerIn: 'bridge', questionKu: 'şorriş', questionEn: 'Does this word mean "revolution, uprising"?', correctAnswer: 'True', questionTr: 'Bu kelime "devrim, ayaklanma" demek mi?', order: 4 },
  { id: 'ckb-l10_3-e5', lessonId: 'ckb-l10_3', type: 'writing', answerIn: 'ckb', questionEn: 'Write "Kurd" in Sorani.', correctAnswer: 'kurd', questionTr: '"Kürt" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l10_3-e6', lessonId: 'ckb-l10_3', type: 'translation', answerIn: 'ckb', questionEn: 'Write "Kurdish (language)" in Sorani.', correctAnswer: 'kurdî', questionTr: '"Kürtçe" kelimesini Soranca yaz.', order: 6 },
];

// ckb-l10_4 Review: Language & Culture, across all 19 words of the unit
export const CKB_L10_4: SoraniExercise[] = [
  { id: 'ckb-l10_4-e1', lessonId: 'ckb-l10_4', type: 'match_pairs', answerIn: 'bridge', questionEn: 'Match each word to its meaning.', questionTr: 'Her kelimeyi anlamıyla eşleştir.', correctAnswer: '', pairs: [{ ku: 'mamosta', en: 'teacher', tr: 'öğretmen' }, { ku: 'qutabî', en: 'student', tr: 'öğrenci' }, { ku: 'pertûk', en: 'book', tr: 'kitap' }, { ku: 'ziman', en: 'tongue, language', tr: 'dil' }], order: 1 },
  { id: 'ckb-l10_4-e2', lessonId: 'ckb-l10_4', type: 'multiple_choice', answerIn: 'bridge', questionKu: 'azadî', questionEn: 'What does this word mean?', options: ['freedom', 'revolution, uprising', 'history', 'literature'], correctAnswer: 'freedom', questionTr: 'Bu kelime ne demek?', optionsTr: ['özgürlük', 'devrim, ayaklanma', 'tarih', 'edebiyat'], correctAnswerTr: 'özgürlük', order: 2 },
  { id: 'ckb-l10_4-e3', lessonId: 'ckb-l10_4', type: 'multiple_choice', answerIn: 'ckb', questionEn: 'How do you say "song" in Sorani?', options: ['goranî', 'çîrok', 'govar', 'edebiyat'], correctAnswer: 'goranî', questionTr: '"şarkı" Soranca nasıl denir?', order: 3 },
  { id: 'ckb-l10_4-e4', lessonId: 'ckb-l10_4', type: 'true_false', answerIn: 'bridge', questionKu: 'newroz', questionEn: 'Does this word mean "Kurdish New Year"?', correctAnswer: 'True', questionTr: 'Bu kelime "Kürt yeni yılı" demek mi?', explanation: 'It falls on the spring equinox, around 21 March.', explanationTr: 'İlkbahar ekinoksuna, 21 Mart dolaylarına denk gelir.', order: 4 },
  { id: 'ckb-l10_4-e5', lessonId: 'ckb-l10_4', type: 'writing', answerIn: 'ckb', questionEn: 'Write "teacher" in Sorani.', correctAnswer: 'mamosta', questionTr: '"öğretmen" kelimesini Soranca yaz.', order: 5 },
  { id: 'ckb-l10_4-e6', lessonId: 'ckb-l10_4', type: 'translation', answerIn: 'ckb', questionEn: 'Write "university" in Sorani.', correctAnswer: 'zanko', questionTr: '"üniversite" kelimesini Soranca yaz.', order: 6 },
];
