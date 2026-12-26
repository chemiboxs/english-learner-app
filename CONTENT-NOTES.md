# Words and sentences

How to change the lists in `src/data`. `npm run build` stops if a file is broken.

## Rules

- American spelling is the main one. British words go into `british`: they are accepted and shown with "(Br)".
- Other right answers go into `alternatives`. Two entries must not need the same answer for the same prompt.
- Ukrainian prompts start with a lowercase letter, except names. Different meanings are separated with ";". If a prompt
  fits several words, add a hint: "північ (час доби)".
- A list has about 50 words or 25 phrases. Example sentences are short and suit a 10-year-old at A2–B1.
- In mix-ups, a sentence contains its word exactly once, and no other word of the group fits there.

## Adding or changing

1. Change the JSON file. A new entry needs a new `id`; never reuse or change an old one, because progress is saved by id.
2. A new list also needs a name in `src/topics.ts`.
3. An entry that moves to another list loses its learned mark, unless the move is added to
   `src/progress/moveSortedMarks.ts`.
4. Tap the words of the new sentences in the app. If a card says "No translation in the app yet", add the word to
   `src/glossary.json`:
   - `words`: the meaning
   - `forms`: forms that no rule finds ("struck" → "strike")
   - `ownSentencesOnly`: phrases that often stand together by chance ("get in")
5. After any change of English text, also a deleted one: [update the recordings](VOICE-RECORDINGS.md#update-the-recordings).

## Decisions

- `fly`, `watch` and `free` are taught twice on purpose, with different meanings.
- Close pairs that both stay: also / too, every / each, speak / talk, difficult / hard, receive / get, problem / trouble,
  photo / picture, usual / ordinary, unusual / strange, wrong / false, amazing / awesome, apartment / flat,
  confident / certain.
- `queue` is the only British main word; `line` is accepted.
- Left out: rare or technical words (cache, sync, trackpad) and words for adults.

## Not checked by a teacher or native speaker

The example sentences, their level, the Ukrainian tips of the mix-ups and the meanings in `src/glossary.json`.
