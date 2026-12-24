// Fêrbûn: Sorani colour and description vocabulary, the seventh authored
// Sorani theme.
// Source: Thackston, W. M., "Sorani Kurdish: A Reference Grammar with Selected
// Readings", declared as THK06 in src/data/sources.ts. Every `src` names the
// Kurdish-English glossary page carrying that headword and its English gloss.
// Provenance, spelling and review status are exactly as ./family.ts states
// them, and the claim also ships as CKB_GLOSS_PROVENANCE in ../vocabulary.ts.
//
// The Kurmanji description theme fills twenty-two slots (v115 to v134, v291,
// v292). Twenty-one are filled here. The one that is not is listed below with
// the entries that were rejected for it, so a gap reads as a decision.
//
// The theme label was the thing worth checking first, because "Colors &
// Description" names a grammatical class rather than a thing and a class may
// have no headword at all. It has one: rang, p. 219, glossed "color" and
// nothing else, which is registered in ../vocabulary.ts.
//
// NINE CHOICES BETWEEN RIVAL HEADWORDS. Thackston glosses more than one word
// with the sense the slot wants and says nothing about which a beginner should
// meet first. Each pick is editorial and each needs a speaker's confirmation:
//  - red: sûr (p. 228) over sija (p. 227, "red") and âl (p. 165, "red,
//    flushed"). sûr is the one the page builds sub-entries on.
//  - small: bichûk (p. 171) over bichkoł on the line directly above it,
//    "little, small", and bûchik (p. 174), the same gloss again.
//  - high: barz (p. 169) over bilind (p. 171, "high, exalted"). barz carries
//    the tall sense the Kurmanji slot wants; bilind does not.
//  - deep: qûł (p. 219) over kûř (p. 203, "deep, steep").
//  - short: kurt (p. 202) over qut (p. 218, "short, brief"). Both are bare
//    entries. Wiktionary gives کورت as the Central Kurdish word for short and
//    has no Kurdish entry for قوت, and Wahby and Edmonds gloss qut "erect,
//    projecting", so kurt is the one a learner can use.
//  - new: nwe (p. 212) over tâza (p. 231, "new, fresh").
//  - old: kon (p. 202) over kawn (p. 194, "old") and derîn (p. 181, "ancient,
//    old"). Xall and Şêxanî explain کەون by the single word کۆن, and Wiktionary
//    marks it as regional, so kon is the one a beginner needs.
//  - clean: pâk (p. 213) over khâwen (p. 197, "clean, tidy") and tamez
//    (p. 229, "clean").
//  - heavy: girân (p. 186) over qurs (p. 218, "heavy, weighty") and sangîn
//    (p. 222, "heavy").
//
// ONE SLOT LEFT EMPTY:
//  - nice, pleasant (Kurmanji xweş): the cognate khosh (p. 199) is glossed
//    "good, well", which is the sense bâsh already carries on p. 170 and which
//    belongs to the greetings theme, not this one. shîrîn (p. 227) is "sweet,
//    nice", with the pleasantness second behind the taste. Neither is the slot,
//    so the slot stays open.
//
// SOFT COMES FROM THE DICTIONARIES. The only headword glossed "soft" is noł
// (p. 211), which Wahby and Edmonds enter only through nerm-u-noł. narm, the word
// the Kurmanji slot uses, stands on the same page inside noł's own example, "O my
// soft little one", and every dictionary has it as the plain word. So nerm is
// taught. fish (p. 184) is "flabby, soft", which is not a compliment.
//
// TWO GLOSSES FOLLOW THE DICTIONARIES. shîn is "dark blue, dark green" on p. 227;
// Wahby and Edmonds have "blue, green (of nature)", Xall the colour of the sky,
// and no other word in this corpus means blue. girân is "heavy" on p. 186, and
// the dictionaries add the high price.
//
// SENSES THACKSTON GIVES THAT THIS FILE DOES NOT TEACH, listed rather than
// lost: zard "yellow, blond"; barz "high, tall, loud", with the loud sense
// carried by an example, "ba dang i ~ in a loud voice". Sub-entries are dropped
// without comment: sûr is glossed "red; ~-kirdin-awa to fry, saute", spî
// "white; ~-kirdinawa to whiten, to bleach",
// pâk "pure, clean; ~-kirdin to clean", garm "warm, hot; ~â heat".
//
// THREE HOMOGRAPH SUPERSCRIPTS, recorded in the entry's own fromNote rather than
// only here: shîn, kon and rang are each printed with a raised 1 separating them
// from a second headword spelled the same.
//
// The furtive i is not in play. Every headword below was read span by span off
// the page rather than out of the extracted text, which drops italics, and each
// one is a single upright Times-Bold span with no italic letter inside it.
//
// No `gender` and no `exampleKu`, for the reasons ./family.ts gives.

import type { SoraniVocabWord } from '../vocabulary';

export const CKB_DESCRIPTION: SoraniVocabWord[] = [
  { id: 'ckb-v108', wordKu: 'sûr', wordEn: 'red', wordTr: 'kırmızı', partOfSpeech: 'adj', theme: 'description', src: 'THK06:228', from: 'sûr' },
  { id: 'ckb-v109', wordKu: 'reş', wordEn: 'black', wordTr: 'siyah', partOfSpeech: 'adj', theme: 'description', src: 'THK06:219', from: 'rash' },
  { id: 'ckb-v110', wordKu: 'sewz', wordEn: 'green', wordTr: 'yeşil', partOfSpeech: 'adj', theme: 'description', src: 'THK06:224', from: 'sawz' },
  // wordTr trimmed from the Kurmanji 'sarı': zard also means blond, which is a
  // sense about hair rather than a colour card, and is not taught.
  { id: 'ckb-v111', wordKu: 'zerd', wordEn: 'yellow', wordTr: 'sarı', partOfSpeech: 'adj', theme: 'description', src: 'THK06:238', from: 'zard' },
  { id: 'ckb-v112', wordKu: 'spî', wordEn: 'white', wordTr: 'beyaz', partOfSpeech: 'adj', theme: 'description', src: 'THK06:228', from: 'spî' },
  // The green is the green of plants and not a second word for sewz, so the
  // gloss says so.
  {
    id: 'ckb-v113', wordKu: 'şîn', wordEn: 'blue; green (of plants)', wordTr: 'mavi; yeşil (bitki)', partOfSpeech: 'adj', theme: 'description', src: 'THK06:227',
    from: 'shîn',
    fromNote: 'p. 227 prints this as shîn1 and glosses it "dark blue, dark green". shîn2, nine lines below it, is "wail, lament".',
    dict: ['WE66:shîn', 'XALL:شین', 'WIKT:شین'],
  },
  { id: 'ckb-v114', wordKu: 'gewre', wordEn: 'large, big, great', wordTr: 'büyük, ulu', partOfSpeech: 'adj', theme: 'description', src: 'THK06:185', from: 'gawra' },
  { id: 'ckb-v115', wordKu: 'biçûk', wordEn: 'small, little', wordTr: 'küçük, ufak', partOfSpeech: 'adj', theme: 'description', src: 'THK06:171', from: 'bichûk' },
  { id: 'ckb-v116', wordKu: 'germ', wordEn: 'warm, hot', wordTr: 'sıcak, ılık', partOfSpeech: 'adj', theme: 'description', src: 'THK06:184', from: 'garm' },
  { id: 'ckb-v117', wordKu: 'sard', wordEn: 'cold', wordTr: 'soğuk', partOfSpeech: 'adj', theme: 'description', src: 'THK06:225', from: 'sârd' },
  // wordEn takes the first two of Thackston's three senses. The third, loud, is
  // a property of a voice and would not belong on a card with tall.
  { id: 'ckb-v118', wordKu: 'berz', wordEn: 'high, tall', wordTr: 'yüksek, uzun boylu', partOfSpeech: 'adj', theme: 'description', src: 'THK06:169', from: 'barz' },
  { id: 'ckb-v119', wordKu: 'qûll', wordEn: 'deep', wordTr: 'derin', partOfSpeech: 'adj', theme: 'description', src: 'THK06:219', from: 'qûł' },
  {
    id: 'ckb-v120', wordKu: 'dirêj', wordEn: 'long', wordTr: 'uzun', partOfSpeech: 'adj', theme: 'description', src: 'THK06:182',
    from: 'direzh', printed: 'drezh',
    fromNote: 'p. 182 prints drezh, without the short i that the Arabic script does not write. Wahby and Edmonds and Wiktionary write it.',
    dict: ['WE66:dirêj', 'WIKT:درێژ'],
    alsoKu: ['drêj'],
  },
  { id: 'ckb-v121', wordKu: 'kurt', wordEn: 'short', wordTr: 'kısa', partOfSpeech: 'adj', theme: 'description', src: 'THK06:202', from: 'kurt' },
  { id: 'ckb-v122', wordKu: 'nwê', wordEn: 'new', wordTr: 'yeni', partOfSpeech: 'adj', theme: 'description', src: 'THK06:212', from: 'nwe' },
  // wordTr trimmed from the Kurmanji 'eski, kadim': Thackston glosses kon as
  // "old" alone.
  {
    id: 'ckb-v123', wordKu: 'kon', wordEn: 'old', wordTr: 'eski', partOfSpeech: 'adj', theme: 'description', src: 'THK06:202',
    from: 'kon',
    fromNote: 'p. 202 prints this as kon1, the raised number telling it from a second headword spelled the same.',
    dict: ['XALL:کۆن', 'HENB:کۆن', 'WIKT:کۆن'],
    alsoKu: ['kewn'],
  },
  { id: 'ckb-v124', wordKu: 'pak', wordEn: 'pure, clean', wordTr: 'saf, temiz', partOfSpeech: 'adj', theme: 'description', src: 'THK06:213', from: 'pâk' },
  // Thackston and McCarus both write the word with j and w together, as in çwar.
  // Wahby and Edmonds have cuwan and Wiktionary ciwan; the Arabic script, جوان,
  // writes no vowel there. Both are accepted when typed.
  { id: 'ckb-v125', wordKu: 'cwan', wordEn: 'pretty, beautiful', wordTr: 'güzel', partOfSpeech: 'adj', theme: 'description', src: 'THK06:193', from: 'jwân', alsoKu: ['ciwan', 'cuwan'] },
  // wordTr trimmed from the Kurmanji 'ağır; ciddi' and widened by the price, which
  // is in the dictionaries and not on the page.
  {
    id: 'ckb-v126', wordKu: 'giran', wordEn: 'heavy; expensive', wordTr: 'ağır; pahalı', partOfSpeech: 'adj', theme: 'description', src: 'THK06:186',
    from: 'girân',
    dict: ['WE66:giran', 'HENB:گران', 'WIKT:گران'],
  },
  {
    id: 'ckb-v127', wordKu: 'nerm', wordEn: 'soft', wordTr: 'yumuşak', partOfSpeech: 'adj', theme: 'description', src: 'THK06:211',
    from: 'narm', printed: 'noł',
    fromNote: 'p. 211 glosses noł "soft" and has narm only inside its example. The dictionaries have نەرم as the plain word.',
    dict: ['WE66:nerm', 'HENB:نەرم', 'WIKT:نەرم'],
  },
  { id: 'ckb-v128', wordKu: 'bor', wordEn: 'gray', wordTr: 'gri', partOfSpeech: 'adj', theme: 'description', src: 'THK06:173', from: 'bor' },
];
