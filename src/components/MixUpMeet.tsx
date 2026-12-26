import React from 'react';
import { markDifferences } from '../mixUps';
import { findGap } from '../sentences';
import { MixUp } from '../types/vocabulary';
import { LookupWords } from './LookupWords';
import { SpeakButton } from './SpeakButton';

/** The first step: the words side by side, with what they mean and how to tell them apart. */
export const MixUpMeet: React.FC<{ group: MixUp }> = ({ group }) => {
  const all = group.words.map(word => word.english);

  return (
    <>
      <ul className={`mt-4 grid gap-2.5 ${all.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {group.words.map(({ english, ukrainian, phrases, speech }) => (
          <li key={english} className="rounded-2xl border-2 border-line px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[28px] font-bold leading-tight" aria-label={english}>
                {markDifferences(english, all).map(({ letter, isDifferent }, index) => (
                  <span key={index} className={isDifferent ? 'text-accent underline decoration-2 underline-offset-4' : ''}>
                    {letter}
                  </span>
                ))}
              </h2>
              <SpeakButton text={speech ?? english} label={`Listen: ${english}`} className="-mr-2" />
            </div>
            <p lang="uk" className="font-semibold">
              {ukrainian}
            </p>
            <p className="mt-1 text-muted [text-wrap:pretty]">
              {findGap(phrases[0], english)?.parts.map(({ text, isGap }, index, parts) => {
                const offset = parts.slice(0, index).reduce((length, part) => length + part.text.length, 0);
                const words = <LookupWords key={index} text={text} sentence={phrases[0]} offset={offset} />;
                return isGap ? (
                  <strong key={index} className="text-ink">
                    {words}
                  </strong>
                ) : (
                  words
                );
              })}
            </p>
          </li>
        ))}
      </ul>
      <p lang="uk" className="mt-4 rounded-2xl bg-accent/10 px-4 py-3 leading-snug">
        {group.tip}
      </p>
    </>
  );
};
