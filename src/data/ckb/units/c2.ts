// Fêrbûn: the three units of the Sorani course "Describing Things".
// Titles answer to the cited/authored split ../courses.ts sets out. The comment
// above each unit records which theme each of its lessons draws on and which
// words, because the exercises milestone has to pick from exactly that pool and
// the Lesson type has no field for it.
// The exercises themselves are authored in ./c2-exercises.ts and attached
// below, one array per lesson.

import { CKB_L4_1, CKB_L4_2, CKB_L4_3, CKB_L4_4, CKB_L5_1, CKB_L5_2, CKB_L5_3, CKB_L5_4, CKB_L6_1, CKB_L6_2, CKB_L6_3, CKB_L6_4 } from './c2-exercises';
import { REVIEW_TITLE, REVIEW_TITLE_KU } from './review';
import type { SoraniUnit } from '../courses';

export const CKB_C2_UNITS: SoraniUnit[] = [
  // description (21). 21 words.
  //  ckb-l4_1  description  sûr, reş, sewz, zerd, spî, şîn, bor
  //  ckb-l4_2  description  gewre, biçûk, berz, qûll, dirêj, kurt, giran
  //  ckb-l4_3  description  germ, sard, nwê, kon, pak, cwan, nerm
  //  ckb-l4_4  review, all 21
  {
    id: 'ckb-u4', courseId: 'ckb-c2', title: 'Descriptions', titleKu: 'gewre u biçûk',
    description: 'Colors, sizes, and the adjectives that describe a thing',
    titleTr: 'Betimlemeler',
    descriptionTr: 'Renkler, boyutlar ve bir şeyi niteleyen sıfatlar',
    icon: 'color-palette-outline', order: 4,
    titleOrigin: 'authored',
    titleNote:
      'Composed for this app from gewre "large, big, great" (THK06:185, gawra) and biçûk "small, little" ' +
      '(THK06:171, bichûk), joined by u "and" (THK06:234). The theme label reng is not reused here because ' +
      'the first lesson under this unit carries it, and reng names only the colours.',
    lessons: [
      {
        id: 'ckb-l4_1', unitId: 'ckb-u4', title: 'Colors', titleKu: 'reng',
        titleTr: 'Renkler', type: 'vocab', order: 1, xpReward: 10, exercises: CKB_L4_1,
        titleOrigin: 'cited', src: 'THK06:219', from: 'rang',
        fromNote: 'p. 219 prints this as rang1. rang2, eight lines below it, is "possible".',
      },
      {
        id: 'ckb-l4_2', unitId: 'ckb-u4', title: 'Size & Shape', titleKu: 'berz u dirêj',
        titleTr: 'Boyut & Biçim', type: 'vocab', order: 2, xpReward: 10, exercises: CKB_L4_2,
        titleOrigin: 'authored',
        titleNote:
          'Composed for this app from berz "high, tall" (THK06:169, barz) and dirêj "long" (THK06:182, ' +
          'printed drezh), joined by u "and" (THK06:234). Both are taught by this lesson.',
      },
      {
        id: 'ckb-l4_3', unitId: 'ckb-u4', title: 'Quality & Condition', titleKu: 'nwê u kon',
        titleTr: 'Nitelik & Durum', type: 'vocab', order: 3, xpReward: 10, exercises: CKB_L4_3,
        titleOrigin: 'authored',
        titleNote:
          'Composed for this app from nwê "new" (THK06:212, nwe) and kon "old" (THK06:202, kon), joined by ' +
          'u "and" (THK06:234). Both are taught by this lesson.',
      },
      {
        id: 'ckb-l4_4', unitId: 'ckb-u4', title: 'Review: Descriptions', titleKu: REVIEW_TITLE_KU,
        titleTr: 'Tekrar: Betimlemeler', type: 'vocab', order: 4, xpReward: 10, exercises: CKB_L4_4,
        ...REVIEW_TITLE,
      },
    ],
  },
  // nature (20) + animals (15). 35 words.
  //  ckb-l5_1  nature  çiya, çom, dar, zewî, berd, xak, asman, bakûr, başûr
  //  ckb-l5_2  animals  gurg, seg, merr, bizin, esp, ballinde, mar, pişîle, mêrûle, rêwî, ker, manga, gwêreke, mirîşk, wiştir
  //  ckb-l5_3  nature  befr, baran, ba, xor, mang, estêre, hewr, behar, hawîn, payiz, zistan
  //  ckb-l5_4  review, all 35
  {
    id: 'ckb-u5', courseId: 'ckb-c2', title: 'Nature & Animals', titleKu: 'siruşt u ajell',
    description: 'The land, the sky, the seasons, and the animals that live among them',
    titleTr: 'Doğa & Hayvanlar',
    descriptionTr: 'Kara, gökyüzü, mevsimler ve aralarında yaşayan hayvanlar',
    icon: 'leaf-outline', order: 5,
    titleOrigin: 'authored',
    titleNote:
      'Composed for this app from the two theme labels the unit covers, siruşt "nature" (THK06:228, sirusht) ' +
      'and ajell "animal", joined by u "and" (THK06:234). ajell is not in the glossary; the animals theme in ' +
      '../vocabulary.ts names the dictionaries it comes from.',
    lessons: [
      {
        id: 'ckb-l5_1', unitId: 'ckb-u5', title: 'Land & Sky', titleKu: 'siruşt',
        titleTr: 'Kara & Gökyüzü', type: 'vocab', order: 1, xpReward: 10, exercises: CKB_L5_1,
        titleOrigin: 'cited', src: 'THK06:228', from: 'sirusht',
      },
      {
        id: 'ckb-l5_2', unitId: 'ckb-u5', title: 'Animals', titleKu: 'ajell',
        titleTr: 'Hayvanlar', type: 'vocab', order: 2, xpReward: 10, exercises: CKB_L5_2,
        titleOrigin: 'authored',
        titleNote:
          'The word the English-Kurdish dictionaries Kurdistanica and Zhyan and the school books have for an ' +
          'animal, ئاژەڵ; Wahby and Edmonds, Xall and Henbane Borîne have it only for flocks or livestock. The ' +
          'glossary has only jânawar (THK06:193), which most dictionaries give as a wild beast. The animals theme in ../vocabulary.ts ' +
          'names them.',
      },
      {
        id: 'ckb-l5_3', unitId: 'ckb-u5', title: 'Weather & Seasons', titleKu: 'befr u baran',
        titleTr: 'Hava & Mevsimler', type: 'vocab', order: 3, xpReward: 10, exercises: CKB_L5_3,
        titleOrigin: 'authored',
        titleNote:
          'Composed for this app from befr "snow" (THK06:167, bafr) and baran "rain" (THK06:170, bârân), ' +
          'joined by u "and" (THK06:234). No headword in the glossary is glossed "weather": the closest the ' +
          'nature theme found was siruşt "nature", which the first lesson of this unit already carries.',
      },
      {
        id: 'ckb-l5_4', unitId: 'ckb-u5', title: 'Review: Nature & Animals', titleKu: REVIEW_TITLE_KU,
        titleTr: 'Tekrar: Doğa & Hayvanlar', type: 'vocab', order: 4, xpReward: 10, exercises: CKB_L5_4,
        ...REVIEW_TITLE,
      },
    ],
  },
  // numbers (16) + time (20). 36 words. The days of the week sit with the
  // numbers because five of them are a number and the word for Saturday.
  //  ckb-l6_1  numbers  yek, dû, sê, çwar, pênc, şeş, hewt, heşt, no, de
  //  ckb-l6_2  numbers + time  bîst, sî, çil, penca, sed, hezar | şemme, yekşemme, dûşemme, sêşemme, çwarşemme, pêncşemme, heynî
  //  ckb-l6_3  time  roj, şew, hefte, sall, seat, beyanî, êware, êsta, emrro, dwênê, zû, direng, hemîşe
  //  ckb-l6_4  review, all 36
  {
    id: 'ckb-u6', courseId: 'ckb-c2', title: 'Numbers & Time', titleKu: 'jimare u kat',
    description: 'Counting, the parts of a day, and saying when something happens',
    titleTr: 'Sayılar & Zaman',
    descriptionTr: 'Sayma, günün bölümleri ve bir şeyin ne zaman olduğunu söyleme',
    icon: 'time-outline', order: 6,
    titleOrigin: 'authored',
    titleNote:
      'Composed for this app from the two theme labels the unit covers, jimare "number" (THK06:239, zhimâra) ' +
      'and kat "time" (THK06:195, kât), joined by u "and" (THK06:234).',
    lessons: [
      {
        id: 'ckb-l6_1', unitId: 'ckb-u6', title: 'Numbers 1-10', titleKu: 'jimare',
        titleTr: 'Sayılar 1-10', type: 'vocab', order: 1, xpReward: 10, exercises: CKB_L6_1,
        titleOrigin: 'cited', src: 'THK06:239', from: 'zhimâra',
        fromNote: 'p. 239 glosses this "number, issue". Only the counting sense is meant by the title; the other is the issue of a periodical.',
      },
      {
        id: 'ckb-l6_2', unitId: 'ckb-u6', title: 'Tens & Weekdays', titleKu: 'sed u hezar',
        titleTr: 'Onluklar & Haftanın Günleri', type: 'vocab', order: 2, xpReward: 10, exercises: CKB_L6_2,
        titleOrigin: 'authored',
        titleNote:
          'Composed for this app from sed "hundred" (THK06:17, sad) and hezar "thousand" (THK06:17, hazâr), ' +
          'joined by u "and" (THK06:234). p. 17 is the numeral table in the body of the grammar, not the ' +
          'glossary, which is where every numeral this track teaches is cited from. The weekdays of the English ' +
          'title are left out: no headword checked names them as a group.',
      },
      {
        id: 'ckb-l6_3', unitId: 'ckb-u6', title: 'Days & Times of Day', titleKu: 'kat',
        titleTr: 'Günler & Günün Saatleri', type: 'vocab', order: 3, xpReward: 10, exercises: CKB_L6_3,
        titleOrigin: 'cited', src: 'THK06:195', from: 'kât',
        fromNote: 'p. 195 prints this as kât1. kât2, five lines below it, is "back of the neck".',
      },
      {
        id: 'ckb-l6_4', unitId: 'ckb-u6', title: 'Review: Numbers & Time', titleKu: REVIEW_TITLE_KU,
        titleTr: 'Tekrar: Sayılar & Zaman', type: 'vocab', order: 4, xpReward: 10, exercises: CKB_L6_4,
        ...REVIEW_TITLE,
      },
    ],
  },
];
