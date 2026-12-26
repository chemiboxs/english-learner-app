/** A piece of an example sentence. The `isGap` pieces are left out until the learner has answered. */
export interface SentencePart {
  text: string;
  isGap: boolean;
}

export interface GapSentence {
  phrase: string;
  parts: SentencePart[];
  /** True if the sentence uses the answer itself, false if it uses another form ("broke" for "break"). */
  isExact: boolean;
  /** What fits this sentence: the missing words ("give chance") and the whole piece ("give him a chance"). */
  answers: string[];
}

const EXTRA_FORMS: string[][] = [
  ['be', 'am', 'is', 'are', "i'm", "he's", "she's", "it's", "that's", "we're", "you're", "they're", 'was', 'were', 'been', 'being'],
  ['have', 'has'],
  ['can', 'could'],
  ['child', 'children'],
  ['foot', 'feet'],
  ['tooth', 'teeth'],
  ['mouse', 'mice'],
  ['man', 'men'],
  ['woman', 'women'],
  ['person', 'people'],
  ['leaf', 'leaves'],
  ['knife', 'knives'],
  ['wolf', 'wolves'],
  ['shelf', 'shelves'],
];

const POSSESSIVES = ['my', 'your', 'his', 'her', 'its', 'our', 'their', "one's", "someone's"];
const SELVES = ['myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'yourselves', 'themselves', 'oneself'];
/** Words of an answer that a sentence may change or leave out: "make a decision", "make important decisions". */
const OPTIONAL = new Set(['a', 'an', 'the', 'someone', 'somebody', 'something', 'smb', 'sth']);
/** How many other words may stand between the words of an answer: "make an important decision". */
const MAX_BETWEEN = 3;

const WORD = /[\p{L}\d]+(?:['’-][\p{L}\d]+)*/gu;
const normalize = (word: string) => word.toLowerCase().replace(/’/g, "'");

const regularForms = (word: string): string[] => {
  const forms = [word, `${word}s`, `${word}es`, `${word}ed`, `${word}ing`, `${word}'s`];
  if (word.endsWith('e')) forms.push(`${word}d`, `${word.slice(0, -1)}ing`);
  if (word.endsWith('ie')) forms.push(`${word.slice(0, -2)}ying`);
  if (/[^aeiou]y$/.test(word)) forms.push(`${word.slice(0, -1)}ies`, `${word.slice(0, -1)}ied`);
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(word)) forms.push(`${word}${word.slice(-1)}ed`, `${word}${word.slice(-1)}ing`);
  return forms;
};

/** Hides the found words. Neighbouring ones become one gap, so "make a decision" is not three gaps. */
const toParts = (phrase: string, hidden: { start: number; end: number }[]): SentencePart[] => {
  const parts: SentencePart[] = [];
  let position = 0;
  for (const { start, end } of hidden) {
    const between = phrase.slice(position, start);
    const last = parts[parts.length - 1];
    if (last?.isGap && between.trim() === '') {
      last.text += between + phrase.slice(start, end);
    } else {
      if (between) parts.push({ text: between, isGap: false });
      parts.push({ text: phrase.slice(start, end), isGap: true });
    }
    position = end;
  }
  if (position < phrase.length) parts.push({ text: phrase.slice(position), isGap: false });
  return parts;
};

/** `verbForms` are the forms of irregular verbs, for example [["break", "broke", "broken"]]. */
export const createGapFinder = (verbForms: string[][]) => {
  const irregular = new Map<string, Set<string>>();
  for (const forms of [...verbForms, ...EXTRA_FORMS]) {
    const known = irregular.get(forms[0]) ?? new Set();
    forms.forEach(form => known.add(form));
    irregular.set(forms[0], known);
  }

  const formsOf = (word: string): Set<string> => {
    if (POSSESSIVES.includes(word)) return new Set(POSSESSIVES);
    if (SELVES.includes(word)) return new Set(SELVES);
    return new Set([...regularForms(word), ...(irregular.get(word) ?? [])]);
  };

  /** Finds every place where the answer stands. Null if the sentence does not contain it. */
  const findIn = (phrase: string, answer: string, isExact: boolean): GapSentence | null => {
    const words = [...phrase.matchAll(WORD)].map(match => ({
      text: normalize(match[0]),
      start: match.index,
      end: match.index + match[0].length,
    }));
    const wanted = [...answer.replace(/\(.*?\)/g, '').matchAll(WORD)]
      .map(match => normalize(match[0]))
      .filter(word => isExact || !OPTIONAL.has(word))
      .map(word => (isExact ? new Set([word]) : formsOf(word)));
    if (wanted.length === 0) return null;

    const hidden: { start: number; end: number }[] = [];
    const answers = new Set<string>();
    let from = 0;
    while (from < words.length) {
      const found: number[] = [];
      let next = from;
      for (const forms of wanted) {
        const limit = found.length === 0 ? next + 1 : next + 1 + (isExact ? 0 : MAX_BETWEEN);
        while (next < limit && next < words.length && !forms.has(words[next].text)) next++;
        if (next >= limit || next >= words.length) break;
        found.push(next++);
      }
      if (found.length === wanted.length) {
        const match = found.map(index => words[index]);
        hidden.push(...match);
        answers.add(match.map(word => word.text).join(' '));
        answers.add(phrase.slice(match[0].start, match[match.length - 1].end));
        from = next;
      } else {
        from++;
      }
    }
    return hidden.length > 0 ? { phrase, parts: toParts(phrase, hidden), isExact, answers: [...answers] } : null;
  };

  return (phrase: string, answer: string): GapSentence | null =>
    findIn(phrase, answer, true) ?? findIn(phrase, answer, false);
};
