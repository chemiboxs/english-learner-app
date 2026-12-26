# Voice recordings

**Heart** (American) is a set of recordings: one file per text in `public/voices/heart/`, about 126 MB. **Emma** (British) is
prepared but not finished, so she is not in the app yet. They are made on a Mac with the free model Kokoro-82M. All other voices come from the device.

The file name is calculated from the text. A changed sentence is read by a device voice until it is recorded.

## Once on each computer

```bash
brew install ffmpeg
npm install
npm install --prefix scripts/voices
```

The first recording also downloads the voice model (about 330 MB) and the speech recogniser Whisper (about 250 MB). Both
are free, stay on the computer and are not part of the app.

## Update the recordings

After adding, changing or removing English words or sentences:

```bash
npm run voices -- --check        # shows what is missing, changes nothing
npm run voices                   # records what is missing, for every voice in public/voices
npm run voices -- --remove-old   # deletes recordings that no text needs
```

Every text is recorded, measured and listened to. If something is wrong, it is recorded again with other settings, up to
four times. What is still doubtful is listed at the end:

```
Please listen to these 2:
  heart: cook | heard as "Hooked"
  emma: egg | extra syllable
```

Forms like "meet, met, met" are not spoken together: `join.mjs` joins the recordings of the single words with a pause.
If one form sounds wrong, record that word again (`--again "met"`); every set of forms with it is joined again too.

Play only these (see "A recording sounds wrong"). Then commit `public/voices` together with the changed words and deploy.
If `--check` finds many more old or missing recordings than you changed, find out why first.

## A recording sounds wrong

1. **Hear it alone.** This records a trial with every voice in the app, prints the sounds and what is wrong, and writes
   `scripts/voices/preview/heart.m4a`. The app is not changed.

   ```bash
   npm run voices -- --say "cook"
   ```

2. **Is it an extra or missing sound?** See the patterns below. If the trial is fine, record it again for the app:

   ```bash
   npm run voices -- --again "cook"                 # every text with this word
   npm run voices -- --again "cook" --voice heart   # only one voice
   ```

3. **Is the word itself said wrongly**, like "close" in "close the door"? See "Fix a pronunciation".
4. **Look for the same fault in other recordings.** One fault is rarely alone. This only listens and changes nothing:

   ```bash
   npm run voices -- --listen --only "cook"         # recordings with this word
   npm run voices -- --listen --voice heart         # a whole voice, takes hours
   ```

### Patterns

Kokoro speaks single words and short phrases badly, because it learned from long sentences. Long sentences rarely have
these faults.

| You hear | Example | Printed as | Cause and solution |
| --- | --- | --- | --- |
| "a" before the word | speak → "a speak", blue → "a blue" | `voice before`, `extra syllable` | Voice in the silence before the word. It is cut off (`cleanStart`) |
| a scratch before n, m, l, r, w | noun, know, new | `noise before` | Slow speech. Everything is spoken at normal speed and slowed down afterwards |
| a weak or creaky start | I, or, apple | `uneven start` | The start is cut to the steady voice, only if the first vowel is stressed |
| the first sound is missing | cook → "ook", cookie → "key" | `start missing`, `syllable missing` | Too much was cut. Another setting is tried |
| the last sound is missing | box → "bok" | `end missing` | The cut was too early. Another setting is tried |
| half of the word is missing | button → "ba", kitten → "tn", fixed → "fic" | `syllable missing`, `end missing` | The cut was in a small pause inside the word. It must be the last pause before the other word (`cutExtraWord`) |
| a rest of another word | speak → "speak up", six → "six at" | `extra syllable`, `length` | See "How it works". Another setting is tried |
| a click or "d" at the end | one → "oned", in → "int" | `click` | The end is faded out (`softenEnd`) |
| hiss or breath at the end | or → "ors", more → "morehh", have → "haff" | `breath`, `hiss` | The end is faded out (`softenEnd`) |
| long air after k, t, p | cook → "cookhh", kept → "keptch" | `air after`, `voice after` | The air is shortened (`shortenAir`) |
| another vowel | toy → "tie", boy → "bye" | not found by the check, only by ear | The voice has its own sign for this sound: a rule in `pronunciation.mjs` (`ɔɪ` → `Y`) |

`heard as "…"` means that Whisper wrote down something else. Whisper can be wrong with names, rare words and lists like
"eat, ate, eaten". It can also miss a quiet noise. **Your ear decides.**

### How it works

A short text is spoken with another word after it, for example `speak” “now`. Then the text sounds natural, and the other
word is cut off in the pause. No other word is good for every text, so several are tried: `EXTRA_WORDS` in
`scripts/voices/kokoro.mjs`, one list per accent, the best first.

If a fault keeps coming back:

- **Only in a few words:** add an extra word to the end of `EXTRA_WORDS`. It should begin with p, t, k or n, so that there
  is a clear pause. Try it with `--say`.
- **You hear it, but nothing is printed:** the limit for it in `findFaults` (`scripts/voices/quality.mjs`) is too high. After a
  change, try good words too: one, speak, cook, cookie, or, door, have, know, nine, six, blue, about, take a nap, button,
  kitten, fixed, thoughts, flats.
- Never cut more at the start without trying "cookie", "about" and "take a nap": a first syllable is easily lost.

## Fix a pronunciation

1. Record a trial of the whole sentence. It prints the sounds:

   ```bash
   npm run voices -- --say "Please close the door."
   ```

2. Correct it in `scripts/voices/pronunciation.mjs`:
   - `RESPELL`, the easy way: `{ find: /\bSpongeBob\b/g, say: 'Sponge Bob' }`. The learner never sees this spelling.
   - `SOUNDS`, for words with two pronunciations: replace the printed sounds. Check both voices, their sounds differ.
   - `PAST_READ`: sentences where "read" sounds like "red".
3. Repeat step 1 until it sounds right. Then record every text with this word again:

   ```bash
   npm run voices -- --again "close"
   ```

4. Commit and deploy. A device that has played the old recording uses the new one from the second time.

Always listen to new sentences with: close, excuse, house, lead, live, lives, minute, object, present, read, record, tear,
use, wind, wound.

## Other changes

- **The app reads a new kind of text:** add it in `scripts/voices/texts.mjs`, exactly as it is passed to `speak(...)`.
  New word lists are found automatically.
- **Another voice:** add it to `VOICES` in `scripts/voices/index.mjs` and `RECORDED_VOICES` in `src/utils/recordings.ts`, then
  run `npm run voices -- --voice <name>`. It takes a few hours.
  [List of voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)

## Limits

GitHub Pages allows 1 GB per site; one voice takes about 126 MB. Git keeps every old version, so record a whole voice
again only if it is really needed.
