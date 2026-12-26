// How to say words that the voice reads wrong. See VOICE-RECORDINGS.md for the steps.

/**
 * The easy way: write the text for the voice as it sounds. The learner never sees this spelling.
 * Example: { find: /\bSpongeBob\b/g, say: 'Sponge Bob' }
 */
export const RESPELL = [];

/** Sentences where "read" is in the past and sounds like "red". Add a new one here. */
const PAST_READ =
  /^(I read a book on the train|(have|has) you read|I read (the whole|the first|that|all|your|the book to)|Yesterday Dad read|She read|We read (three|a book about)|She put on her glasses and read|My (sister|brother|dad|mom|grandpa|grandma) read)|exciting that I read|(have|has|had|'ve|ever|never) read\b|red, read$/i;

/**
 * The exact way: replace sounds in texts that contain `word`. Rules are applied from top to bottom.
 * - without `word`: in every text
 * - when / unless: only in (or never in) texts like this
 * - voice: only for American (a) or British (b) voices
 * - from / to: sounds in the phonetic alphabet, as `npm run voices -- --say "..."` prints them
 */
export const SOUNDS = [
  // "Close the door" has z, "a close friend" has s
  {
    word: 'close',
    unless: /\b(a|one|few|been|so|this|really|too|very) close\b/i,
    from: /(kl[ˈˌ]?(?:oʊ|əʊ))s(?!t)/g,
    to: '$1z',
  },
  { word: 'use', from: /(?<![a-zɹ])(j[ˈˌ]?uː)s(?![tf])/g, to: '$1z' },
  { word: 'live', from: /l([ˈˌ]?)aɪv(?!z)/g, to: 'l$1ɪv' },
  { word: 'lives', unless: /nine lives/i, from: /l([ˈˌ]?)aɪvz/g, to: 'l$1ɪvz' },
  { word: 'house', when: /which house/i, from: /(h[ˈˌ]?aʊ)z/g, to: '$1s' },
  { word: 'excuse', when: /excuse me|^excuse$/i, from: /(kskj[ˈˌ]?uː)s/g, to: '$1z' },
  { word: 'record', when: /let's record/i, from: /ɹˈɛkɚd/g, to: 'ɹᵻkˈoːɹd' },
  { word: 'record', when: /let's record/i, from: /ɹˈɛkɔːd/g, to: 'ɹɪkˈɔːd' },
  // The verb "tear", not the tears of someone who cries
  { word: 'tear', when: /^tear/i, from: /tˈɪɹ/g, to: 'tˈɛɹ' },
  { word: 'tear', when: /^tear/i, from: /tˈiə/g, to: 'tˈeə' },
  { word: 'read', when: PAST_READ, from: /ɹ([ˈˌ]?)iːd(?!ɪ)/g, to: 'ɹ$1ɛd' },
  {
    word: 'read',
    unless: new RegExp(`${PAST_READ.source}|\\bred\\b|^read, read, read$`, 'i'),
    from: /(?<![bpθ])ɹ([ˈˌ]?)ɛd(?![iɪ])/g,
    to: 'ɹ$1iːd',
  },
  { word: 'read', when: /^read, read, read$/i, from: /^.*$/s, to: 'ɹˈiːd, ɹˈɛd, ɹˈɛd.' },
  { word: 'cupboard', voice: 'a', from: /kˈʌbəd/g, to: 'kˈʌbɚd' },
  // The voice's own sign for "oy". With the two usual signs, "toy" at the end of a sentence sounds like "tie"
  { voice: 'a', from: /ɔɪ/g, to: 'Y' },
  // Alone, "fourteen" is stressed at the end
  ...['thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].map(word => ({
    word,
    when: new RegExp(`^${word}$`, 'i'),
    from: /ˈ(.*?)tˌ?iːn/g,
    to: 'ˌ$1tˈiːn',
  })),
];

const plain = text => text.replace(/’/g, "'");

/** True if the text contains the word or phrase as whole words. */
export const hasWord = (text, word) => {
  const safe = plain(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z'])${safe}(?![a-z'])`, 'i').test(plain(text));
};

export const respell = text => RESPELL.reduce((result, { find, say }) => result.replace(find, say), text);

export const correctSounds = (text, sounds, voice = '') =>
  SOUNDS.reduce((result, { word, voice: only, when, unless, from, to }) => {
    const applies =
      (!word || hasWord(text, word)) && (!only || voice.startsWith(only)) && (!when || when.test(plain(text))) && !(unless && unless.test(plain(text)));
    return applies ? result.replace(from, to) : result;
  }, sounds);
