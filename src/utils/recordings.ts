import { getRecordingName } from './recordingName';

export interface RecordedVoice {
  /** Saved as the chosen voice, like the address of a device voice. */
  uri: string;
  /** Folder in public/voices. */
  folder: string;
  label: string;
}

/** Voices recorded in advance with Kokoro-82M (Apache 2.0). They sound the same on every device. */
export const RECORDED_VOICES: RecordedVoice[] = [
  { uri: 'recorded:heart', folder: 'heart', label: 'Heart (American)' },
];

/** For everyone who has not chosen a voice in Settings. */
export const DEFAULT_VOICE = 'recorded:heart';

export const getRecordedVoice = (uri: string | null): RecordedVoice | undefined =>
  RECORDED_VOICES.find(voice => voice.uri === uri);

/** Do not let a slow connection keep the learner waiting: then the device reads the text. */
const TIMEOUT = 4000;

/** Rejects if there is no recording of this text. */
export const loadRecording = async (text: string, { folder }: RecordedVoice): Promise<Blob> => {
  const response = await fetch(`${import.meta.env.BASE_URL}voices/${folder}/${getRecordingName(text)}.m4a`, {
    signal: AbortSignal.timeout(TIMEOUT),
  });
  // The development server answers with a page if a file is missing
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error('No recording');
  return response.blob();
};
