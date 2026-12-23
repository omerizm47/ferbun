// Fêrbûn: Sorani time vocabulary, the twelfth authored Sorani theme.
// Source: Thackston, W. M., "Sorani Kurdish: A Reference Grammar with Selected
// Readings", declared as THK06 in src/data/sources.ts. Every `src` names the
// Kurdish-English glossary page carrying that headword and its English gloss.
// Provenance, spelling and review status are exactly as ./family.ts states
// them, and the claim also ships as CKB_GLOSS_PROVENANCE in ../vocabulary.ts.
//
// The Kurmanji time theme fills fourteen slots (v151 to v164). Thirteen are
// filled here. The one that is not is listed below with what was rejected for
// it, so a gap reads as a decision.
//
// THE CALENDAR WAS READ IN THE GRAMMAR AS WELL AS THE GLOSSARY. p. 18 is the
// only page in the volume that sets either list out whole: "§ 12.2 Days of the
// Week and Months of the Year" runs shamma Saturday through jum'a Friday, and
// "§ 12.3 Months of the Year and the Kurdish Calendar" runs the twelve zodiac
// months. The days are taught, from that page. The months are not, and not for
// want of a page to cite: this file fills Kurmanji slots, and the Kurmanji time
// theme has no month-name slot. For both lists p. 18 is the citation and the
// glossary is not, because the glossary prints those words one at a time and off the
// list, a weekday under its number word (~shamma under se, p. 225, "Tuesday")
// and a month under its zodiac sign (jozardân, p. 193, "the month of Gemini").
//
// ONE SLOT LEFT EMPTY:
//  - month (Kurmanji meh): the only headword glossed "month" is mâng (p. 206,
//    "moon, month"), and mâng is already ckb-v060, the moon of ./nature.ts. One
//    headword cannot be two cards, exactly as nân could not be both bread and
//    food in ./food.ts. Nothing else in the volume is the bare noun. kânûn
//    (p. 195) has no gloss of its own at all, only the sub-entries "~ i yekam
//    December; ~ i dûham January", and every other month in the book names one
//    month rather than the class: âzâr2 (p. 167) is "March", jozardân (p. 193)
//    "the month of Gemini", rashama (p. 219) "the month of Pisces", and so on
//    down the zodiac.
//
// FOUR CHOICES BETWEEN RIVAL HEADWORDS. Thackston glosses more than one word
// with the sense the slot wants and says nothing about which a beginner should
// meet first. Each pick is editorial and each needs a speaker's confirmation:
//  - today: amřo (p. 164) over imřo (p. 192). Both are bare "today", neither
//    cross-references the other, and each heads a parallel pair with its own
//    tonight, amshaw on p. 164 and imshaw on p. 192. The school books of the
//    Kurdistan Region write ئەمڕۆ, so emrro is taught and imrro is accepted when
//    typed.
//  - now: estâ (p. 183, a bare "now") over amjâ (p. 164, "now, at this time")
//    and nûka (p. 211, "now, at that time"), which fix a moment rather than
//    name the present. al'ân (p. 163) is a bare "now" too, and it is the one
//    rival in this file with no mechanical spelling at all: p. 163 sets its
//    mark as U+2019, and the ayn row of the conversion table at p. 88 is
//    U+2018, so toHawar throws on it instead of deciding which mark was meant.
//  - yesterday: dwene (p. 183, a bare "yesterday") over dwe(ka) (p. 182,
//    "yesterday, last night"), whose final syllable is printed parenthesised
//    and optional and whose second gloss dwene carries on a sub-entry of its
//    own, "~ sháwe last night".
//  - early, soon: zû (p. 240) over gurj (p. 187, "quick, soon"), kherâ (p. 197,
//    "quick, soon, fast") and peshwakht (p. 215, "early, untimely"). zû is the
//    only one of the four glossed with the slot's two senses and nothing else,
//    and it is the Kurmanji slot's own form.
//
// ONE ONE-TO-MANY SPLIT. Kurmanji sibeh is glossed "morning; tomorrow".
// Thackston keeps the two apart, so the slot is filled at the morning sense
// with bayânî (p. 169) and the tomorrow half is dropped, taking the Turkish
// yarın with it. It is dropped rather than cited because the sources disagree on
// the word: p. 225 heads it sbayn|î and sends sbene on the next line to it,
// while Wiktionary writes سبەینێ, with the ending of the second.
//
// ONE WIDENED GLOSS. rozh (p. 221) is "day". Wahby and Edmonds have "day, sun",
// and Xall, Henbane Borîne and Wiktionary give the sun as well, so the card says
// both. With "day" alone, Word Marathon would offer the "sun" of xor as a wrong
// meaning of roj.
//
// SENSES THACKSTON GIVES THAT THIS FILE DOES NOT TEACH, listed rather than
// lost: nothing beyond the split above. Sub-entries and worked examples are
// dropped without comment: rozh is glossed "day; ~âna daily; ~(h)alât east,
// orient, dawn", shaw "night; am~ tonight; ~chara banquet; ~è by night; ~gâr
// all night long", sâł "year; ~gâr a long period of time", dwene "yesterday;
// ~ sháwe last night", zû "early, soon; ba ~î quickly, fast", dirang "late;
// ~-bûn to be late", hamîsha "always; ~î constant", ewâra "evening; ~t bâsh
// good evening", estâ "now; l'~wa as of now, from now on", sa'ât "hour, clock,
// o'clock: la ~ (i) chwâr-dâ at four o'clock".
//
// The furtive i is not in play. Every headword below was read span by span off
// the page rather than out of the extracted text, which drops italics, and each
// one is a single upright Times-Bold span with no italic letter inside it.
// dirang, hamîsha, bayânî, hafta and amřo were the ones worth checking, each
// with an interior consonant cluster or unstressed vowel where a furtive i
// would go.
//
// THE DAYS OF THE WEEK come from § 12.2 (p. 18), which prints all seven with
// their English. Five of them are a number in front of shamma, so they follow
// the numerals of ./numbers.ts, and Sunday carries the same yek for yak that
// ./numbers.ts explains. Friday is the one the page leaves behind: it has the Arabic
// loan jum‘a, and the written language has heynî.
//
// No `gender` and no `exampleKu`, for the reasons ./family.ts gives.

import type { SoraniVocabWord } from '../vocabulary';

export const CKB_TIME: SoraniVocabWord[] = [
  {
    id: 'ckb-v186', wordKu: 'roj', wordEn: 'day, sun', wordTr: 'gün, güneş', partOfSpeech: 'noun', theme: 'time', src: 'THK06:221',
    from: 'rozh',
    dict: ['WE66:ṟoj', 'XALL:ڕۆژ', 'HENB:ڕۆژ', 'WIKT:ڕۆژ'],
  },
  { id: 'ckb-v187', wordKu: 'şew', wordEn: 'night', wordTr: 'gece', partOfSpeech: 'noun', theme: 'time', src: 'THK06:226', from: 'shaw' },
  { id: 'ckb-v188', wordKu: 'hefte', wordEn: 'week', wordTr: 'hafta', partOfSpeech: 'noun', theme: 'time', src: 'THK06:188', from: 'hafta' },
  { id: 'ckb-v189', wordKu: 'sall', wordEn: 'year', wordTr: 'yıl', partOfSpeech: 'noun', theme: 'time', src: 'THK06:225', from: 'sâł' },
  // wordTr stays the Kurmanji 'saat', which is the one Turkish word for all
  // three of Thackston's senses.
  { id: 'ckb-v190', wordKu: 'seat', wordEn: 'hour, clock, o\'clock', wordTr: 'saat', partOfSpeech: 'noun', theme: 'time', src: 'THK06:222', from: 'sa‘ât' },
  // wordTr trimmed from the Kurmanji 'sabah; yarın': bayânî is the morning
  // alone, and the word for tomorrow is the sbayn|î the header explains.
  { id: 'ckb-v191', wordKu: 'beyanî', wordEn: 'morning', wordTr: 'sabah', partOfSpeech: 'noun', theme: 'time', src: 'THK06:169', from: 'bayânî' },
  { id: 'ckb-v192', wordKu: 'êware', wordEn: 'evening', wordTr: 'akşam', partOfSpeech: 'noun', theme: 'time', src: 'THK06:183', from: 'ewâra' },
  { id: 'ckb-v193', wordKu: 'êsta', wordEn: 'now', wordTr: 'şimdi', partOfSpeech: 'adv', theme: 'time', src: 'THK06:183', from: 'estâ' },
  { id: 'ckb-v194', wordKu: 'emrro', wordEn: 'today', wordTr: 'bugün', partOfSpeech: 'adv', theme: 'time', src: 'THK06:164', from: 'amřo', alsoKu: ['imrro'] },
  { id: 'ckb-v195', wordKu: 'dwênê', wordEn: 'yesterday', wordTr: 'dün', partOfSpeech: 'adv', theme: 'time', src: 'THK06:183', from: 'dwene' },
  // In Thackston's order. His soon is the quick one, "ba ~î quickly, fast", and
  // Wahby and Edmonds open with quick, so it is Turkish çabuk and not yakında.
  { id: 'ckb-v196', wordKu: 'zû', wordEn: 'early, soon', wordTr: 'erken, çabuk', partOfSpeech: 'adv', theme: 'time', src: 'THK06:240', from: 'zû', dict: ['WE66:zû', 'HENB:زوو'] },
  { id: 'ckb-v197', wordKu: 'direng', wordEn: 'late', wordTr: 'geç', partOfSpeech: 'adj', theme: 'time', src: 'THK06:181', from: 'dirang' },
  { id: 'ckb-v198', wordKu: 'hemîşe', wordEn: 'always', wordTr: 'her zaman', partOfSpeech: 'adv', theme: 'time', src: 'THK06:189', from: 'hamîsha' },
  { id: 'ckb-v265', wordKu: 'şemme', wordEn: 'Saturday', wordTr: 'cumartesi', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18', from: 'shamma' },
  {
    id: 'ckb-v266', wordKu: 'yekşemme', wordEn: 'Sunday', wordTr: 'pazar', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18',
    from: 'yakshamma', printed: 'yekshamma',
    fromNote: 'p. 18 transcribes this yekshamma but sets it یەکشەممە in the Arabic column, with the vowel the p. 88 table writes e. The Arabic spelling is the one taught, as for yek.',
  },
  { id: 'ckb-v267', wordKu: 'dûşemme', wordEn: 'Monday', wordTr: 'pazartesi', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18', from: 'dûshamma', alsoKu: ['duşemme'] },
  { id: 'ckb-v268', wordKu: 'sêşemme', wordEn: 'Tuesday', wordTr: 'salı', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18', from: 'seshamma' },
  { id: 'ckb-v269', wordKu: 'çwarşemme', wordEn: 'Wednesday', wordTr: 'çarşamba', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18', from: 'chwârshamma' },
  { id: 'ckb-v270', wordKu: 'pêncşemme', wordEn: 'Thursday', wordTr: 'perşembe', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18', from: 'penjshamma' },
  {
    id: 'ckb-v271', wordKu: 'heynî', wordEn: 'Friday', wordTr: 'cuma', partOfSpeech: 'noun', theme: 'time', src: 'THK06:18',
    from: 'haynî', printed: 'jum‘a',
    fromNote: 'p. 18 has only jum‘a, the Arabic word, which is heard in speech. Wahby and Edmonds and Henbane Borîne head هەینی, and it is the name of the day in writing.',
    dict: ['WE66:heynî', 'HENB:هەینی'],
    alsoKu: ['cume'],
  },
];
