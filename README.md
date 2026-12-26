# Daily Lingo

Helps a Ukrainian-speaking child of about 10 (level A2–B1) learn English words, phrases, irregular verbs and
easily confused words. It runs in the browser, works offline and has no server:
<https://daily-lingo.github.io/>

## Commands

Node 22.12 or newer.

| Command | What it does |
| --- | --- |
| `npm install` | Installs the packages |
| `npm run dev` | Starts the app at <http://localhost:3000> |
| `npm run build` | Checks the types and word lists and builds the app into `dist/` |
| `npm run deploy` | Builds the app and publishes it in the repository `daily-lingo/daily-lingo.github.io` |
| `npm run voices` | Records new and changed texts for the voice Heart |

## Where things are

| Place | Contents |
| --- | --- |
| `src/data/` | Word lists, one JSON file per list |
| `src/topics.ts` | Names and groups of the lists |
| `src/glossary.json` | Meanings shown when a word in a sentence is tapped |
| `src/progress/` | Learned words, reviews, weekly summary, progress file |
| `src/index.css` | Color themes |
| `public/voices/` | Recordings of the voice Heart |

## Good to know

- Progress is kept only in the browser (`localStorage`). To keep it safe or move it: Settings → Progress file.
- A learned word comes back for review after 1, 3, 7, 16 and 35 days, at most 20 a day.
- "Tricky words" collects entries whose answer had to be shown. One leaves after right answers on two other days.
- The weekly summary keeps four weeks on this device. It is not part of the progress file, and "Reset progress" does not
  clear it. Pauses longer than a minute are not counted as time.
- A parent clears the summary by opening the app with `?clear-summary` at the end of the address. The first time it asks
  to choose a PIN. A forgotten PIN is the `localStorage` entry `english-learner-app:parentPin`: delete it to choose again.

## More

- [CONTENT-NOTES.md](CONTENT-NOTES.md): how to add or change words and sentences
- [VOICE-RECORDINGS.md](VOICE-RECORDINGS.md): how to record new or changed texts and correct a recording

Voices: Kokoro-82M (Apache 2.0). "More in English": Simple English Wiktionary (CC BY-SA).
