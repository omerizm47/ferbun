<div align="center">

<img src="assets/icon-playstore.png" alt="Fêrbûn" width="88">

# Fêrbûn

**Learn Kurdish, step by step.** Free, offline, no account.

<a href="https://omerizm47.github.io/ferbun/get.html"><img alt="Get the app" src="https://img.shields.io/badge/Get_the_app-E85D00?style=for-the-badge"></a>
<img alt="iOS and Android" src="https://img.shields.io/badge/iOS_and_Android-1C1C1E?style=for-the-badge">

![Expo](https://img.shields.io/badge/Expo_SDK_54-000020?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native_0.81-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)

<img src="docs/readme/learn.jpg" alt="The course as a kilim, one motif per lesson" width="22%"> <img src="docs/readme/cards.jpg" alt="A word card" width="22%"> <img src="docs/readme/story.jpg" alt="A story with every meaning shown under its word" width="22%"> <img src="docs/readme/you.jpg" alt="The learner's own kilim, badges and streak" width="22%">

</div>

## Why it exists

Kurdish has tens of millions of speakers and almost no decent learning software. The apps that do exist want an account, a subscription, and a signal. Fêrbûn wants none of those. Every lesson, story and word ships inside the app, so it works on a village bus with no coverage and on a phone that has never been signed in to anything.

## What is in it

The interface speaks **English or Turkish**, and that choice is separate from the variety you are learning.

| Track | Status | Content |
|---|---|---|
| **Kurmancî** (Latin script) | Complete | 3 courses, 16 units, 67 lessons, 346 words across 17 themes, 14 interactive stories |
| **Sorani** (Latin script) | Written, not yet fully checked by a native speaker | 3 courses, 10 units, 40 lessons, 275 words across 17 themes, 1 story |

265 of the Kurmancî words can be heard. Every recording is of a native speaker of Kurdish, never a synthetic voice, and a word nobody has recorded has no listen button. Sorani has no recordings yet.

Lessons come in four shapes: `vocab`, `grammar`, `culture`, `reading`. Stories carry a gloss for every single word, a translation for every sentence and comprehension questions, so tapping an unknown word never breaks the reading.

Whoever knows some Kurdish already can take a short placement test and start where it fits. A lesson can be left at any question and goes on from there.

## How it looks, and why

Learning a language takes as long as weaving a kilim, and is done the same way, one row at a time. So the course *is* a kilim. Sixty-seven lessons are sixty-seven motifs in sixteen bands, one figure and one set of dyes per unit. Finishing a lesson weaves its motif in front of you; a lesson with no mistakes gets a fine thread around its motif; what you have not learned yet is bare warp. At the end of the cloth is your own name.

The cloth is the reward, not the interface. A few rules keep it out of the way:

- **One thing to do.** Learn, Words and Stories each open with a single suggestion and one orange button that says what it does. There is never a second one, so nobody has to look for where to tap.
- **Everything else is a plain list.** A line with an arrow opens; a line with a lock does not yet. The language you read comes first, the Kurdish second.
- **One piece of cloth per page.** Pattern is kept for the lesson you are on and for the rug you have woven so far, which hangs in You.
- **Kurdish has its own typeface.** Titles are set in Kilim, drawn for this app out of straight edges and 45 degree cuts, with a circumflex as big as a mountain because `ê` and `e` are different letters. The words you are there to learn are set in Kufam, which is made for reading.
- **Nothing in the way.** No pop-ups after a lesson, no tour, no ads. Right and wrong are said in pale colours and in words.

## How the learning works

**Spaced repetition.** Each word carries a mastery level from 0 to 5. Getting it right pushes the next review out along a fixed ladder of 0, 1, 3, 7, 14 and 30 days. Getting it wrong drops it one rung, never all the way back to zero, and brings it back the same day. That is one rule for word cards and lessons alike. The home screen derives a live "due now" count straight from that state, so there is no queue to rebuild and nothing to sync.

```mermaid
graph LR
  L0["level 0<br/>today"] -->|correct| L1["level 1<br/>1 day"]
  L1 -->|correct| L2["level 2<br/>3 days"]
  L2 -->|correct| L3["level 3<br/>7 days"]
  L3 -->|correct| L4["level 4<br/>14 days"]
  L4 -->|correct| L5["level 5<br/>30 days"]
  L1 -.->|wrong| L0
  L2 -.->|wrong| L1
  L3 -.->|wrong| L2
  L4 -.->|wrong| L3
  L5 -.->|wrong| L4
```

**Words to practice.** Words you have missed and not known again since are available as their own deck, so you can drill what is actually failing without waiting for a review to come due.

**Word marathon.** A timed round for when you want pressure instead of patience, or the same without a clock. A round with at least 5 right answers keeps your streak.

**Streaks that mean something.** Consecutive days move you through Candle, Spark, Campfire, Bonfire and Newroz Fire at 3, 7, 14 and 30 days. One missed day a week is forgiven. 100 points is a level. There is a daily goal in points that resets at midnight without a background timer, and 12 badges to find.

## Offline and private

There is no backend of our own, no account and no analytics. The one network request is the check for app updates, which goes to Expo and is described in the [privacy policy](https://omerizm47.github.io/ferbun/privacy-policy.html).

Progress lives on the device in `AsyncStorage` under a versioned schema, with a migration path and a backup key, so an app update cannot quietly eat a 40 day streak. If the saved data cannot be read, the app says so and never saves over it.

## Content provenance

The recordings were made for [Lingua Libre](https://lingualibre.org) and are published on Wikimedia Commons by Ebulfîda ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), Key Mîrza, Dildadil and Mihemed Qers ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). [`src/data/recordings.ts`](src/data/recordings.ts) names the speaker and the original file of every recording. The files in `assets/audio/kmr` were trimmed, levelled and converted to AAC; in Dildadil's and Key Mîrza's recordings the faint high tones were raised as well. They stay under the licence of their original.

Language content is not vibes. Taught Sorani entries cite a source declared in [`src/data/sources.ts`](src/data/sources.ts), currently Thackston's *Sorani Kurdish: A Reference Grammar with Selected Readings* (Harvard). Three checks run over the content:

```bash
npm test                               # content rules, answer checking, progress, pages
npm run selfcheck                      # structural integrity of the content tree
npm run verify-citations -- --offline  # every cited page number exists in the volume
```

Without `--offline`, the citation check also searches the book itself. That needs your own copy at `docs/sources/thackston-sorani-grammar.pdf` (it is under copyright, so it is not in this repository) and Python with `pymupdf`.

The citation check is deliberately honest about its own limits. It proves a locator is well formed and points inside a part of the book that exists. It does not prove the cited page says what the author claims, and it cannot tell you whether a form is idiomatic or current. That still needs a speaker.

## Running it locally

Requires Node.js 18+ and npm.

```bash
npm install
npm start           # Expo dev server
npm run android     # or: npm run ios
npm run typecheck
npm run lint
npm test
```

The icon, splash and store graphic are drawn from the same mark, motifs and dyes as the app. After changing any of those, run `node generate-assets.js`. The fonts are built by the two `tools/build-*-font*.py` scripts, which say what they need at the top.

Builds are produced with EAS, configured in [`eas.json`](eas.json).

## Project layout

```
App.tsx                 Root: fonts, theme, navigation, providers
src/
  screens/              Setup (first run), Home, Placement, Lesson, Vocab, Flashcard,
                        RapidFire, StoriesList, Story, Profile, Settings
  kilim/                Motifs, dyes, and the course read as cloth. No UI in here
  components/
    kilim/              Bands, motifs, the shuttle, the hanging rug
    ui/                 Text, buttons, sheets and the other shared pieces
    lesson/ exercises/  A run through a lesson, and its kinds of questions
    flashcards/ words/  Word cards and the dictionary
    marathon/ story/    The rules of the word marathon and of story words
  data/
    tracks.ts           Track registry: one entry per taught variety
    courses.ts          Kurmancî course tree
    vocabulary.ts       Words, themes and example sentences
    kmr/                The units added to Kurmancî later
    stories.ts          14 stories with per-word glosses
    exercises.ts        Teach cards and exercises per lesson
    sources.ts          Provenance registry for cited content
    ckb/                The Sorani corpus, same shape
  stores/               zustand stores + AsyncStorage migration
  i18n/                 English and Turkish interface strings
  hooks/ theme/ utils/
assets/fonts/           Kilim (drawn for the app) and Kufam (SIL Open Font License)
tools/                  Content self-check, citation verification, font builds
docs/                   GitHub Pages: download page, privacy policy
```

Adding a variety means adding an entry to the track registry, not teaching a screen a new id. Script is a stored field and is never inferred from the track id, so an Arabic-script Sorani is a second script on the same track rather than a fork of every screen.

## Links

[Download](https://omerizm47.github.io/ferbun/get.html) &nbsp;·&nbsp; [Privacy policy](https://omerizm47.github.io/ferbun/privacy-policy.html)
