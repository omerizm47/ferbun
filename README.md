<div align="center">

<img src="docs/icon.png" alt="Fêrbûn" width="88">

# Fêrbûn

**Learn Kurdish, step by step.** Free, offline, no account.

<a href="https://omerizm47.github.io/ferbun/get.html"><img alt="Get the app" src="https://img.shields.io/badge/Get_the_app-E85D00?style=for-the-badge"></a>
<img alt="iOS and Android" src="https://img.shields.io/badge/iOS_and_Android-1C1C1E?style=for-the-badge">

![Expo](https://img.shields.io/badge/Expo_SDK_54-000020?style=flat-square&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native_0.81-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)

<img src="docs/shot-1.jpg" width="22%"> <img src="docs/shot-2.jpg" width="22%"> <img src="docs/shot-3.jpg" width="22%"> <img src="docs/shot-4.jpg" width="22%">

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

## How the learning works

**Spaced repetition.** Each word carries a mastery level from 0 to 5. Getting it right pushes the next review out along a fixed ladder of 0, 1, 3, 7, 14 and 30 days. Getting it wrong drops it one rung, never all the way back to zero, and brings it back the same day. That is one rule for flashcards and lessons alike. The home screen derives a live "due now" count straight from that state, so there is no queue to rebuild and nothing to sync.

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

**Weak words.** Words you have missed and not known again since are available as their own flashcard deck, so you can drill what is actually failing without waiting for a review to come due.

**Word Marathon.** A timed round for when you want pressure instead of patience. A round with at least 5 right answers keeps your streak.

**Streaks that mean something.** Consecutive days move you through Candle, Spark, Campfire, Bonfire and Newroz Fire at 3, 7, 14 and 30 days. One missed day a week is forgiven. 100 XP is a level. There is a daily XP goal that resets at midnight without a background timer, and 12 badges to find.

## Offline and private

There is no backend of our own, no account and no analytics. The one network request is the check for app updates, which goes to Expo and is described in the [privacy policy](https://omerizm47.github.io/ferbun/privacy-policy.html).

Progress lives on the device in `AsyncStorage` under a versioned schema, with a migration path and a backup key, so an app update cannot quietly eat a 40 day streak. If the saved data cannot be read, the app says so and never saves over it. The phone's own backup (iCloud or Google) includes it, and Profile can save it to a file and restore it.

## Content provenance

The recordings were made for [Lingua Libre](https://lingualibre.org) and are published on Wikimedia Commons by Ebulfîda ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), Key Mîrza, Dildadil and Mihemed Qers ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). [`src/data/recordings.ts`](src/data/recordings.ts) names the speaker and the original file of every recording. The files in `assets/audio/kmr` were trimmed, levelled and converted to AAC; in Dildadil's and Key Mîrza's recordings the faint high tones were raised as well. They stay under the licence of their original.

Language content is not vibes. Taught Sorani entries cite a source declared in [`src/data/sources.ts`](src/data/sources.ts), currently Thackston's *Sorani Kurdish: A Reference Grammar with Selected Readings* (Harvard). Three checks run over the content:

```bash
npm test                               # content rules, answer checking, progress, screens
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

Builds are produced with EAS, configured in [`eas.json`](eas.json).

## Project layout

```
App.tsx                 Root: fonts, theme, navigation, providers
src/
  screens/              Home, Lesson, Unit, Flashcard, RapidFire,
                        StoriesList, Story, Vocab, Profile, Onboarding
  data/
    tracks.ts           Track registry: one entry per taught variety
    courses.ts          Kurmancî course tree
    vocabulary.ts       Words, themes and example sentences
    stories.ts          14 stories with per-word glosses
    exercises.ts        Teach cards and exercises per lesson
    sources.ts          Provenance registry for cited content
    ckb/                The Sorani corpus, same shape
  stores/               zustand stores + AsyncStorage migration
  i18n/                 English and Turkish interface strings
  components/ hooks/ theme/ utils/
tools/                  Content self-check and citation verification
docs/                   GitHub Pages: download page, privacy policy
```

Adding a variety means adding an entry to the track registry, not teaching a screen a new id. Script is a stored field and is never inferred from the track id, so an Arabic-script Sorani is a second script on the same track rather than a fork of every screen.

## Licence

- **Code** is released under the [MIT License](LICENSE).
- **Course content** written for Fêrbûn (lessons, vocabulary, example sentences and stories in `src/data`) is released under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Audio recordings** in `assets/audio/kmr` keep the licence of their original, as listed under [Content provenance](#content-provenance) and in [`src/data/recordings.ts`](src/data/recordings.ts).
- Other third-party material keeps its own licence.

## Links

[Download](https://omerizm47.github.io/ferbun/get.html) &nbsp;·&nbsp; [Privacy policy](https://omerizm47.github.io/ferbun/privacy-policy.html)
