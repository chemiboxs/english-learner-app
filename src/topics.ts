import type { Mode } from './types/vocabulary';

interface Stage {
  name: string;
  mode: Mode;
  /** Label of its lists without the number: "vocabulary" for "vocabulary 7". */
  label: string;
  topics: Record<number, string>;
}

/** Topic names of the lists, by number. */
export const STAGES: Stage[] = [
  {
    name: 'First words',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      1: 'Family, numbers, colors',
      2: 'Home and school basics',
      3: 'Food, body, meals',
      4: 'Days, numbers, people',
      5: 'Months, seasons, animals',
    },
  },
  {
    name: 'Everyday life',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      6: 'Clothes and weather',
      7: 'At home',
      8: 'Food and cooking',
      9: 'School and computers',
      10: 'City and transport',
    },
  },
  {
    name: 'Wider world',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      11: 'Animals and actions',
      12: 'Nature and trips',
      13: 'Relatives, feelings, first jobs',
      14: 'Sport, music, free time',
      15: 'Body and health',
    },
  },
  {
    name: 'More detail',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      16: 'Things around the house',
      17: 'Travel and the world',
      18: 'Wildlife, food, shapes, space',
      19: 'Messages and study',
    },
  },
  {
    name: 'Harder words',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      20: 'Thinking and learning',
      21: 'Events and feelings',
      22: 'Less common things',
      23: 'Opinions, work, ideas',
    },
  },
  {
    name: 'Games and phones',
    mode: 'words',
    label: 'vocabulary',
    topics: {
      24: 'Games',
      25: 'Phones and internet',
      26: 'More games and phones',
    },
  },
  {
    name: 'Words that go together (collocations)',
    mode: 'phrases',
    label: 'collocations',
    topics: {
      1: 'Every day',
      2: 'School and learning',
      3: 'Friends and talking',
      4: 'Fun and trips',
      5: 'Health and feelings',
      6: 'Money, phone, trouble',
      7: 'Plans and choices',
    },
  },
  {
    name: 'Phrasal verbs',
    mode: 'phrases',
    label: 'phrasal verbs',
    topics: {
      1: 'At home',
      2: 'People and places',
      3: 'Plans and problems',
    },
  },
  {
    name: 'Idioms',
    mode: 'phrases',
    label: 'idioms',
    topics: {
      1: 'Little phrases',
      2: 'More little phrases',
      3: 'Funny pictures',
      4: 'People and problems',
    },
  },
  {
    name: 'Irregular verbs',
    mode: 'irregular',
    label: 'verbs',
    topics: {
      1: 'Most common verbs',
      2: 'Everyday verbs',
      3: 'Action verbs',
      4: 'Harder verbs',
    },
  },
  {
    name: 'Hear the difference',
    mode: 'mixups',
    label: 'mix-ups',
    topics: {
      1: 'Short and long sounds',
      2: 'Bad or bed?',
      3: 'Tricky consonants',
      11: 'More short and long sounds',
      12: 'More tricky sounds',
    },
  },
  {
    name: 'See the difference',
    mode: 'mixups',
    label: 'mix-ups',
    topics: {
      4: 'Look-alikes',
      5: 'Little look-alikes',
      6: 'Magic e',
      13: 'More look-alikes',
    },
  },
  {
    name: 'Same sound',
    mode: 'mixups',
    label: 'mix-ups',
    topics: {
      7: 'Sun or son?',
      8: 'Their or there?',
      14: 'Tail or tale?',
      15: 'New or knew?',
    },
  },
  {
    name: 'Which one do I say?',
    mode: 'mixups',
    label: 'mix-ups',
    topics: {
      9: 'Say or tell?',
      10: 'Borrow or lend?',
      16: 'Hand or arm?',
      17: 'Good or well?',
      18: 'Hope or wish?',
    },
  },
];
