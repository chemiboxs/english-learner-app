import path from 'node:path';
import { createServer } from 'vite';

const root = path.resolve(import.meta.dirname, '../..');

/** Texts that are not in the word lists. */
const OTHER_TEXTS = ['This is how your sentences will sound.'];

/** Every text that the app can read aloud, collected with the app's own code. A new kind of text is added here. */
export const getTexts = async () => {
  const server = await createServer({
    root,
    server: { middlewareMode: true, hmr: false, watch: null },
    logLevel: 'error',
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const { dictionaries, getListEntries } = await server.ssrLoadModule('/src/dictionaries.ts');
    const { splitWords } = await server.ssrLoadModule('/src/utils/lookup.ts');
    const { getRecordingName } = await server.ssrLoadModule('/src/utils/recordingName.ts');
    const sentences = new Set(OTHER_TEXTS);
    const words = new Set();
    /** "meet, met, met" -> its parts. They are recorded one by one, so that there is a pause between them. */
    const joined = new Map();
    const addForms = (forms, spoken) => {
      const text = forms.flatMap(form => form.split(' / ')).join(', ');
      const parts = spoken.flatMap(form => form.split(' / '));
      parts.forEach(part => words.add(part));
      joined.set(text, parts);
    };
    /** Sentences on the screen. Each word in them can be looked up and heard. */
    const shown = new Set();
    const addPhrases = (phrases = []) =>
      phrases.forEach(phrase => {
        sentences.add(phrase);
        shown.add(phrase);
      });

    for (const dictionary of dictionaries) {
      for (const entry of getListEntries(dictionary)) {
        if (dictionary.mode === 'words' || dictionary.mode === 'phrases') words.add(entry.english);
        addPhrases(entry.phrases);
      }
      for (const item of dictionary.items) {
        addPhrases(item.phrases);
        if (dictionary.mode === 'mixups') {
          addForms(
            item.words.map(word => word.english),
            // "to live" is only for the single word
            item.words.map(({ english, speech }) => speech?.replace(/^to /, '') ?? english),
          );
          for (const word of item.words) {
            words.add(word.speech ?? word.english);
            addPhrases(word.phrases);
          }
        }
        if (dictionary.mode === 'irregular') {
          const forms = ['base', 'past', 'participle'];
          addForms(
            forms.map(form => item[form]),
            forms.map(form => item.speech?.[form] ?? item[form]),
          );
          for (const form of forms) {
            const examples = item.examples?.[form] ?? [];
            addPhrases(examples);
            examples.forEach((example, i) => sentences.add(item.speechExamples?.[form]?.[i] ?? example));
          }
        }
      }
    }
    for (const sentence of shown) {
      for (const { isWord, text } of splitWords(sentence)) {
        if (isWord) words.add(text.toLowerCase().replace(/’/g, "'"));
      }
    }
    for (const sentence of sentences) words.delete(sentence);

    return [
      ...[...sentences].map(text => ({ text, isWord: false })),
      ...[...words].map(text => ({ text, isWord: true })),
      ...[...joined].map(([text, parts]) => ({ text, isWord: true, parts: parts.map(getRecordingName) })),
    ].map(entry => ({ ...entry, name: getRecordingName(entry.text) }));
  } finally {
    await server.close();
  }
};
