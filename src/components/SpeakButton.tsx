import React, { useContext, useEffect, useRef } from 'react';
import { EntryContext } from '../context/EntryContext';
import useSpeech from '../hooks/useSpeech';
import { recordHeard } from '../progress/history';
import { Icon } from './Icon';

interface SpeakButtonProps {
  text: string;
  /** Name for screen readers, for example "Listen to sentence 1". */
  label: string;
  className?: string;
}

/** Reads the text aloud. While it is being read, the same button stops it. */
export const SpeakButton: React.FC<SpeakButtonProps> = ({ text, label, className = '' }) => {
  const { speak, cancel, speakingText } = useSpeech();
  const entry = useContext(EntryContext);
  const isPlaying = speakingText === text;
  const play = () => speak(text, { lang: 'en-US', rate: 0.9, onHeard: () => entry && recordHeard(entry) });

  // The sound stops when its button disappears or gets another text, otherwise nothing on the screen could stop it
  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    stopRef.current = isPlaying ? cancel : null;
  });
  useEffect(() => () => stopRef.current?.(), [text]);

  return (
    <button
      type="button"
      onMouseDown={e => e.preventDefault()}
      onClick={() => (isPlaying ? cancel() : play())}
      aria-label={isPlaying ? 'Stop' : label}
      className={`icon-button text-accent ${className}`}
    >
      <Icon name={isPlaying ? 'stop' : 'speaker'} />
    </button>
  );
};
