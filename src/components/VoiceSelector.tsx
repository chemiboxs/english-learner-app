import React from 'react';
import { getVoiceLabel } from '../context/SpeechProvider';
import useSpeech from '../hooks/useSpeech';
import { RECORDED_VOICES } from '../utils/recordings';
import { Select } from './Select';
import { SpeakButton } from './SpeakButton';
import { VoiceHelp } from './VoiceHelp';

export const VoiceSelector: React.FC = () => {
  const { seriousVoices, selectedVoiceURI, setSelectedVoice } = useSpeech();
  const options = [
    ...RECORDED_VOICES.map(({ uri, label }) => ({ value: uri, label })),
    { value: '', label: 'Automatic (best on this device)' },
    ...seriousVoices.map(voice => ({ value: voice.voiceURI || voice.name, label: getVoiceLabel(voice) })),
  ];

  return (
    <div>
      <label htmlFor="voice" className="mb-2 block text-[17px] font-bold">
        Voice
      </label>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Select
            id="voice"
            value={selectedVoiceURI}
            onChange={setSelectedVoice}
            options={options}
          />
        </div>
        <SpeakButton text="This is how your sentences will sound." label="Try the voice" />
      </div>
      <VoiceHelp />
    </div>
  );
};
