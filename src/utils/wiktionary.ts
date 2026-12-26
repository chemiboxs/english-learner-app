/**
 * Explanations in simple English from Simple English Wiktionary. Free, without a key, and it may be called from any
 * site. Only the word itself is sent.
 */
const API = 'https://simple.wiktionary.org/w/api.php';
const TIMEOUT = 8000;
const MAX_KINDS = 3;
const MAX_SENSES = 3;

/** The learner is a child, so these senses are left out. */
const NOT_FOR_CHILDREN = /\b(vulgar|offensive|slang|taboo|swear|sex\w*|penis|vagina|breasts?|drugs?|prostitut\w*|genital\w*)\b/i;
const GRAMMAR_NOTE =
  /^(\((?:usually |often |sometimes )?(?:countable|uncountable|transitive|intransitive|plural|singular|linking verb|[ ,;&/]|and|or|usually)+\)\s*)+/i;
const SPECIALIST = /^\([^)]*\b(?:nautical|computing|military|physics|mathematics|law|medicine|archaic|obsolete|dated)\b/i;
/** "The past participle of come", "Antonym: go": the card has the basic form already. */
const FORM_OF = /^the (?:\w+ )*(?:form|tense|participle|plural|singular) (?:form )?of\b/i;
const NOT_AN_EXAMPLE = /^(?:synonym|antonym|see also|usage)/i;
const OTHER_SECTIONS = /pronunciation|homophone|synonym|antonym|related|see also|reference|etymology|spelling|symbol|abbreviation/i;

export interface Explanation {
  /** "Noun", "Verb" */
  kind: string;
  senses: { text: string; example?: string }[];
}

export const getWiktionaryUrl = (word: string): string =>
  `https://simple.wiktionary.org/wiki/${encodeURIComponent(word)}`;

const getText = (element: Element): string => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

const parseSense = (item: Element) => {
  const example = [...item.querySelectorAll('dd, ul > li')].map(getText).find(text => text && !NOT_AN_EXAMPLE.test(text));
  const copy = item.cloneNode(true) as Element;
  copy.querySelectorAll('dl, ul, ol, table, style, sup').forEach(element => element.remove());
  return { full: getText(copy), example };
};

/** Takes only plain text out of the page: nothing of its HTML gets into the app. */
export const parseExplanations = (html: string): Explanation[] => {
  const page = new DOMParser().parseFromString(html, 'text/html');
  const explanations: Explanation[] = [];
  let kind = '';
  for (const element of page.querySelectorAll('h2, h3, h4, ol')) {
    if (element.tagName !== 'OL') {
      kind = getText(element);
      continue;
    }
    if (!kind || OTHER_SECTIONS.test(kind) || element.parentElement?.closest('ol, ul, dl')) continue;
    const senses = [...element.children]
      .map(parseSense)
      .filter(
        ({ full, example = '' }) => full && !SPECIALIST.test(full) && !NOT_FOR_CHILDREN.test(`${full} ${example}`)
      )
      .map(({ full, example }) => ({ text: full.replace(GRAMMAR_NOTE, ''), example }))
      .filter(({ text }) => !FORM_OF.test(text))
      .slice(0, MAX_SENSES);
    if (senses.length > 0) explanations.push({ kind, senses });
    kind = '';
  }
  return explanations.slice(0, MAX_KINDS);
};

const loaded = new Map<string, Explanation[]>();

/** An empty list means that the dictionary does not have the word. Throws if it cannot be reached. */
export const loadExplanations = async (word: string): Promise<Explanation[]> => {
  const known = loaded.get(word);
  if (known) return known;
  const query = new URLSearchParams({
    action: 'parse',
    page: word,
    prop: 'text',
    redirects: '1',
    disabletoc: '1',
    disableeditsection: '1',
    format: 'json',
    formatversion: '2',
    origin: '*',
  });
  const response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(TIMEOUT), referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error(`Wiktionary answered ${response.status}`);
  const answer = (await response.json()) as { parse?: { text?: string }; error?: { code?: string } };
  if (answer.error && answer.error.code !== 'missingtitle') throw new Error(`Wiktionary: ${answer.error.code}`);
  const explanations = parseExplanations(answer.parse?.text ?? '');
  loaded.set(word, explanations);
  return explanations;
};
