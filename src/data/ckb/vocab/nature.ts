// Fêrbûn: Sorani nature and weather vocabulary, the fourth authored Sorani theme.
// Source: Thackston, W. M., "Sorani Kurdish: A Reference Grammar with Selected
// Readings", declared as THK06 in src/data/sources.ts. Every `src` names the
// Kurdish-English glossary page carrying that headword and its English gloss.
// Provenance, spelling and review status are exactly as ./family.ts states
// them, and the claim also ships as CKB_GLOSS_PROVENANCE in ../vocabulary.ts.
//
// The Kurmanji nature theme fills twenty-four slots (v081 to v100, v282 to
// v285). Twenty are filled here. The four that are not are listed below with
// the entry that was rejected for each, so a gap reads as a decision.
//
// SIX CHOICES BETWEEN RIVAL HEADWORDS. Thackston glosses more than one word
// with the sense the slot wants and says nothing about which a beginner should
// meet first. Each pick is editorial and each needs a speaker's confirmation:
//  - mountain: chyâ (p. 177) over kew (p. 195, "mountain") and shâkh (p. 226,
//    "mountain; horn"). chyâ is the single-sense entry, and with the short i the
//    dictionaries write it is the Kurmanji slot word çiya.
//  - river: chom (p. 176) over cham (p. 174, "river, stream") and rûbâr
//    (p. 222, "river"). chom and rûbâr are both bare one-sense entries; chom
//    was taken because cham and chom are two spellings a beginner would have to
//    tell apart, and chom is the one whose gloss carries nothing but "river".
//  - tree: dâr (p. 180) over dirakht (p. 181) and drakht (p. 182), which are
//    two separately alphabetised spellings of one loanword, both glossed
//    "tree". Picking between those two is exactly the choice ./family.ts
//    declined to make for millat and mîllat.
//  - summer: hâwîn (p. 191) over tâwistân (p. 231, "summer").
//  - autumn: pâyiz (p. 214) over khazân (p. 196, "autumn") and gałârezân
//    (p. 184, "autumn; the month of Scorpio").
//  - earth: khâk (p. 197, "earth, dust") over arz (p. 164, "earth, land") and
//    âkh (p. 165, "earth, grave"). Only khâk keeps the second sense inside the
//    same idea as the first.
//
// TWO SLOTS THAT BOTH WANT THE WORD "earth". The Kurmanji theme has erd
// "earth, ground" (v090) and ax "earth, soil" (v094), and Thackston's two
// entries are zawî "earth, ground, floor" (p. 238) and khâk "earth, dust"
// (p. 197). Teaching both by their first gloss alone would put two cards on one
// theme asking for the same English word, so zawî leads with "ground" and khâk
// is "earth". zawî keeps "earth" as its second gloss, because it is a right
// meaning: Henbane Borîne and Şêxanî explain زەوی by خاک, and without it Word
// Marathon would offer "earth" as a wrong one.
//
// NORTH AND SOUTH COME FROM THE DICTIONARIES. p. 239 has zhûrû for north and
// p. 193 jinûb for south. Wahby and Edmonds gloss jûrû "upper", the opposite of
// xuwarû "lower", and have bakûr for north; Henbane Borîne and Şêxanî define
// باکوور and باشوور as the pair, and the Kurmanji track teaches the same two
// words. So bakûr and başûr are taught. cinûb is an Arabic loan that Merdox and
// Newekan carry, and it is accepted when typed.
//
// FOUR SLOTS LEFT EMPTY:
//  - lake (Kurmanji gol): the nearest entry is gom (p. 187), "deep, stagnant
//    water; indistinct; lake, pond", where the lake sense sits third behind a
//    different primary. Sorani gol on the same page is "calf; pool, pond;
//    stupid" and has no lake sense at all.
//  - sea (derya): no headword in the glossary is glossed "sea". The word occurs
//    once, inside the gloss of bazh (p. 169), "dry land (opp. to sea)".
//  - grass (giya): the cognate gyâ (p. 188) is glossed "plant", which is not
//    the slot, and pûsh (p. 216) is "dried grass".
//  - sunlight (tav): no headword is glossed "sunlight" or "sunshine". The
//    sub-entries under khor are compass points, "east, sunrise" and "west,
//    sunset", not the light itself.
//
// TWO WORDS FOR THE SUN. Thackston has khor "sun" (p. 199) and rozh "day"
// (p. 221) as two headwords, and khor fills the slot the Kurmanji theme gives to
// roj (v087). The dictionaries have the sun under rozh as well, so ./time.ts
// teaches roj with both meanings.
//
// SENSES THACKSTON GIVES THAT THIS FILE DOES NOT TEACH, listed rather than
// lost: dâr "tree, wood; staff, rod, stick"; the floor of zawî "earth, ground,
// floor"; the dust of khâk "earth, dust". Sub-entries and worked examples are
// dropped without comment: bard is glossed "stone: dawr i ~ the Stone Age",
// bafr "snow; ~-girtin for snow to cover s.th.", khor "sun; ~ałât east,
// sunrise; ~atâw sun; ~âwâ west, sunset", âsmân "sky; ~ i dûr la zawîawa outer
// space". khoratâw, the sub-entry under khor, is glossed "sun" as well, so the
// page offers the compound beside the simple word.
//
// The furtive i is not in play. Every headword below was read span by span off
// the page rather than out of the extracted text, which drops italics, and each
// one is a single upright Times-Bold span with no italic letter inside it.
//
// No `gender` and no `exampleKu`, for the reasons ./family.ts gives.

import type { SoraniVocabWord } from '../vocabulary';

export const CKB_NATURE: SoraniVocabWord[] = [
  {
    id: 'ckb-v053', wordKu: 'çiya', wordEn: 'mountain', wordTr: 'dağ', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:177',
    from: 'chiyâ', printed: 'chyâ',
    fromNote: 'p. 177 prints chyâ, without the short i that the Arabic script does not write. Wahby and Edmonds and Wiktionary write it.',
    dict: ['WE66:chiya', 'XALL:چیا', 'WIKT:چیا'],
    alsoKu: ['çya'],
  },
  { id: 'ckb-v054', wordKu: 'çom', wordEn: 'river', wordTr: 'nehir', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:176', from: 'chom' },
  { id: 'ckb-v055', wordKu: 'dar', wordEn: 'tree', wordTr: 'ağaç', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:180', from: 'dâr' },
  { id: 'ckb-v056', wordKu: 'befr', wordEn: 'snow', wordTr: 'kar', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:167', from: 'bafr' },
  { id: 'ckb-v057', wordKu: 'baran', wordEn: 'rain', wordTr: 'yağmur', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:170', from: 'bârân' },
  {
    id: 'ckb-v058', wordKu: 'ba', wordEn: 'wind', wordTr: 'rüzgâr', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:169',
    from: 'bâ',
    fromNote: 'p. 169 prints this as bâ2. bâ1, directly above it, is a hortatory particle.',
  },
  { id: 'ckb-v059', wordKu: 'xor', wordEn: 'sun', wordTr: 'güneş', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:199', from: 'khor' },
  // One word for both in Sorani and in Turkish, so the Turkish needs no second
  // gloss.
  { id: 'ckb-v060', wordKu: 'mang', wordEn: 'moon, month', wordTr: 'ay', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:206', from: 'mâng' },
  { id: 'ckb-v061', wordKu: 'estêre', wordEn: 'star', wordTr: 'yıldız', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:164', from: 'astera' },
  {
    id: 'ckb-v062', wordKu: 'zewî', wordEn: 'ground, earth', wordTr: 'yer, zemin, toprak', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:238',
    from: 'zawî',
    fromNote: 'p. 238 prints the headword as zawî(n), with the final n parenthesised as optional. The taught form is the shorter reading.',
  },
  // wordTr trimmed from the Kurmanji 'taş, kaya': Thackston glosses bard as
  // "stone" alone, so the rock half of that pair is not his claim to make.
  { id: 'ckb-v063', wordKu: 'berd', wordEn: 'stone', wordTr: 'taş', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:168', from: 'bard' },
  { id: 'ckb-v064', wordKu: 'xak', wordEn: 'earth', wordTr: 'toprak', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:197', from: 'khâk' },
  { id: 'ckb-v065', wordKu: 'behar', wordEn: 'spring', wordTr: 'ilkbahar', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:168', from: 'bahâr' },
  { id: 'ckb-v066', wordKu: 'hawîn', wordEn: 'summer', wordTr: 'yaz', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:191', from: 'hâwîn' },
  { id: 'ckb-v067', wordKu: 'payiz', wordEn: 'autumn', wordTr: 'sonbahar', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:214', from: 'pâyiz' },
  { id: 'ckb-v068', wordKu: 'zistan', wordEn: 'winter', wordTr: 'kış', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:239', from: 'zistân' },
  { id: 'ckb-v069', wordKu: 'asman', wordEn: 'sky', wordTr: 'gökyüzü', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:166', from: 'âsmân' },
  {
    id: 'ckb-v070', wordKu: 'bakûr', wordEn: 'north', wordTr: 'kuzey', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:239',
    from: 'bâkûr', printed: 'zhûrû',
    fromNote: 'p. 239 has zhûrû for north. The dictionaries gloss that word "upper, the upper side" and have باکوور for north.',
    dict: ['WE66:bakûr', 'HENB:باکوور', 'SHEX:باکوور'],
  },
  {
    id: 'ckb-v071', wordKu: 'başûr', wordEn: 'south', wordTr: 'güney', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:193',
    from: 'bâshûr', printed: 'jinûb',
    fromNote: 'p. 193 has jinûb, the Arabic word for south. Henbane Borîne and Şêxanî define باشوور as the direction opposite باکوور.',
    dict: ['HENB:باشوور', 'SHEX:باشوور', 'WIKT:باشوور'],
    alsoKu: ['cinûb'],
  },
  { id: 'ckb-v072', wordKu: 'hewr', wordEn: 'cloud', wordTr: 'bulut', partOfSpeech: 'noun', theme: 'nature', src: 'THK06:190', from: 'hawr' },
];
