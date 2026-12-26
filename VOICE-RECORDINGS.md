# Voice recordings

**Heart** (American) is the recorded voice of the app: one file per text in `public/voices/heart/`, about 123 MB. The
recordings are made on a Mac with the free model Kokoro-82M. All other voices come from the device. **Emma** (British) is
paused and not in the app.

The file name is calculated from the text. So a changed text needs a new recording, and until then a device voice reads it.

| I want to | Go to |
| --- | --- |
| add, change or delete words or phrases | [Update the recordings](#update-the-recordings) |
| correct a recording with a wrong or extra sound | [A recording sounds wrong](#a-recording-sounds-wrong) |
| correct a word that is read wrongly | [Fix a pronunciation](#fix-a-pronunciation) |

## Once on each computer

```bash
brew install ffmpeg
npm install
npm install --prefix scripts/voices
```

The first recording also downloads the voice model (about 330 MB) and the speech recogniser Whisper (about 250 MB). Both
are free, stay on the computer and are not part of the app.

## Update the recordings

Do this after every change of English text in `src/data/`. Changes of Ukrainian text need no recordings.

1. **See what is missing.** Nothing is changed yet:

   ```bash
   npm run voices -- --check
   ```

   | You did this | What you see |
   | --- | --- |
   | added a phrase | the phrase, and each word in it that is new to the app: words can be tapped and heard |
   | changed a phrase, even a comma | the new phrase as "not recorded", the earlier one as an old recording |
   | deleted a phrase | old recordings only |
   | added a verb or mix-up | its single forms, their sentences and the whole set ("meet, met, met") |
   | moved a word to another list | nothing |

   If there is much more than you changed, find out why before going on.

2. **Record what is missing.** It takes some seconds per text. Finished recordings are not touched:

   ```bash
   npm run voices
   ```

   If you stop it, start it again: it goes on where it was. Record the text shown last after `now:` again with `--again`.

3. **Listen.** Each text is recorded, measured and listened to by the computer, and repeated up to four times if something
   is wrong. What is still doubtful is listed at the end:

   ```
   Please listen to these 2:
     heart: cook | heard as "Hooked"
     heart: My cat likes milk. | noise before
   ```

   Play these and all new phrases: `npm run dev`, then Word list → Find any word. Not everything listed is wrong. If
   something is, see [A recording sounds wrong](#a-recording-sounds-wrong).

4. **Delete the old recordings.** This command only deletes, it does not record:

   ```bash
   npm run voices -- --remove-old
   ```

5. **Finish.** `--check` must show `0 not recorded` and `0 old recordings`. Commit `public/voices` together with the changed
   texts, then `npm run deploy`.

**If you change only `speech` of a verb or mix-up** (how a form is spoken), its set is not found as missing. Join it again
with the forms as they are written: `npm run voices -- --again "read, read, read"`.

## A recording sounds wrong

1. **Record a trial.** The app is not changed. It prints the sounds and what is wrong, and writes
   `scripts/voices/preview/heart.m4a`:

   ```bash
   npm run voices -- --say "cook"
   open scripts/voices/preview/heart.m4a
   ```

2. **The trial sounds right:** record it for the app.

   ```bash
   npm run voices -- --again "Can you cook?"   # only this sentence, written exactly as in the app
   npm run voices -- --again "cook"            # EVERY text with this word, also the good ones
   ```

3. **The trial sounds wrong too:** recording it again does not help, because the same text always gives the same result.
   Something must be changed first:
   - the word is read wrongly, like "close" in "close the door": [Fix a pronunciation](#fix-a-pronunciation)
   - a sound is extra or missing: [Patterns](#patterns) and [How it works](#how-it-works)
   - only one phrase is bad: often the quickest way is to word it a little differently
4. **Listen to the new recordings,** then commit `public/voices` and deploy. If they are worse, and nothing is committed yet,
   this brings back the recordings of the last commit, and drops everything you recorded again since:

   ```bash
   git restore public/voices
   ```

5. **Look for the same fault in other recordings.** One fault is rarely alone. This only listens and changes nothing:

   ```bash
   npm run voices -- --listen --only "cook"       # recordings with this word
   npm run voices -- --listen                     # all recordings, takes hours
   ```

**Sets of forms** like "meet, met, met" are not spoken together: `join.mjs` joins the recordings of the single words with a
pause. If one form sounds wrong, correct that word (`--again "met"`): every set with it is joined again too.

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
   - `SOUNDS`, for words with two pronunciations: replace the printed sounds. American (`a`) and British (`b`) sounds differ.
   - `PAST_READ`: sentences where "read" sounds like "red".
3. Repeat step 1 until it sounds right. Try a sentence with the other meaning too. Then record every text with this word
   again:

   ```bash
   npm run voices -- --again "close"
   ```

4. Listen, commit `public/voices` and `pronunciation.mjs`, and deploy. A device that has played the old recording uses the
   new one from the second time.

Always listen to new sentences with: close, excuse, house, lead, live, lives, minute, object, present, read, record, tear,
use, wind, wound.

## Other changes

- **The app reads a new kind of text:** add it in `scripts/voices/texts.mjs`, exactly as it is passed to `speak(...)`.
  New word lists are found automatically.
- **Another voice:** add it to `VOICES` in `scripts/voices/index.mjs` and `RECORDED_VOICES` in `src/utils/recordings.ts`, then
  run `npm run voices -- --voice <name>`. It takes a few hours.
  [List of voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md)

- **Emma:** her state and the next steps are in `.claude/voice-build/EMMA.md`, only on the Mac where she was started.

## Limits

GitHub Pages allows 1 GB per site; one voice takes about 123 MB, 100 new recordings less than 1 MB. Git keeps every old
version, so record a whole voice again only if it is really needed.
