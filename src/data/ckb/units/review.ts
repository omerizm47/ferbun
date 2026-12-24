// Fêrbûn: the one authored word the ten Sorani review lessons share.
// It lives in its own module because it is one string with one justification
// used ten times across three unit files, and a note copied ten times is a note
// that drifts. The unit files spread it into each review lesson.
// A runtime import from ../courses.ts would close a cycle, since that barrel
// imports the unit files; the type comes in with `import type`, which erases.

import type { AuthoredTitle } from '../courses';

/**
 * `dûbare`, the Sorani title on every "Review: …" lesson, and the only authored
 * title in the tree that is a single word rather than a phrase composed of
 * cited headwords.
 */
export const REVIEW_TITLE: AuthoredTitle = {
  titleOrigin: 'authored',
  titleNote:
    'The word is Thackston\'s own, dûbâra "again" (THK06:182), which ../chrome.ts cites for the review kicker. ' +
    'Xal, Henbane Borîne, Wişename, Şêxanî and Merdox list it as well (دووبارە), Henbane Borîne also for a ' +
    'repetition. Using it by itself as the name of a review lesson is this app\'s doing, on the same footing ' +
    'as the Turkish "Tekrar", so the title stays authored and no speaker has confirmed that use.',
};

/** The taught string itself, kept beside its note so the two cannot be separated. */
export const REVIEW_TITLE_KU = 'dûbare';
