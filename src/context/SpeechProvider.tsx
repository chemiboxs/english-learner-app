import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { DEFAULT_VOICE, RecordedVoice, getRecordedVoice, loadRecording } from '../utils/recordings';
import { readStorage, removeStorage, writeStorage } from '../utils/storage';

type SpeakOptions = {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  /** Called when the text was read to the end, not when it was stopped. */
  onHeard?: () => void;
};
type SelectionLog = { voice?: SpeechSynthesisVoice | null; reason: string; timestamp: number; };
const STORAGE_KEY = 'speech.selectedVoiceURI';
const SERIOUS_ONLY_KEY = 'speech.seriousOnly';

/** Chrome on Android writes "en_US" instead of "en-US". */
const getLang = (v: SpeechSynthesisVoice): string => (v.lang || '').toLowerCase().replace('_', '-');

function isEnglishVoiceCandidate(v: SpeechSynthesisVoice) {
  const lang = (v.lang || '').toLowerCase();
  const name = (v.name || '').toLowerCase();
  if (lang.startsWith('en')) return true;
  // Some environments omit lang, infer from name tokens
  return ['english','en-us','en-gb','alex','samantha','daniel','siri'].some(t => name.includes(t));
}

// WHITELIST: only keep voices containing these tokens (case-insensitive)
const WHITELIST_TOKENS = [
  'google us english',
  'google uk english',
  'samantha',
  'daniel',
  'karen',
];

// Natural Apple voices. They are listed only after they have been downloaded in the settings of the Mac
const NATURAL_APPLE_VOICE = /^(ava|zoe|evan|jamie|serena)\b/i;

// Android lists accents instead of voices; the phone decides which voice reads them
const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
const ANDROID_ACCENTS: Record<string, string> = { 'en-us': 'American', 'en-gb': 'British' };

/** Name of a voice in Settings. */
export const getVoiceLabel = (v: SpeechSynthesisVoice): string => {
  const accent = ANDROID_ACCENTS[getLang(v)];
  return isAndroid && accent ? `${accent} (${v.name})` : `${v.name} (${v.lang})`;
};

function isWhitelistedVoice(v: SpeechSynthesisVoice) {
  if (NATURAL_APPLE_VOICE.test(v.name || '') || (isAndroid && getLang(v) in ANDROID_ACCENTS)) return true;
  const name = (v.name || '').toLowerCase();
  const uri = (v.voiceURI || '').toLowerCase();
  return WHITELIST_TOKENS.some(token => name.includes(token) || uri.includes(token));
}

function isSeriousEnglishVoice(v: SpeechSynthesisVoice) {
  // English-like and on the explicit whitelist
  return isEnglishVoiceCandidate(v) && isWhitelistedVoice(v);
}

function scoreVoice(v: SpeechSynthesisVoice, preferredLang?: string) {
  let score = 0;
  const name = (v.name || '').toLowerCase();
  const uri = (v.voiceURI || '').toLowerCase();
  const lang = getLang(v);
  if (preferredLang && lang.startsWith(preferredLang.toLowerCase())) score += 120;
  if (!preferredLang && lang.startsWith('en')) score += 60;
  if (uri.includes('com.apple') || name.includes('apple')) score += 50;
  if (name.includes('neural') || name.includes('enhanced') || name.includes('premium')) score += 80;
  if (['alex','samantha','siri','daniel'].some(n => name.includes(n))) score += 70;
  // @ts-ignore
  if ((v as any).default) score += 10;
  return score;
}

type SpeechState = {
  voices: SpeechSynthesisVoice[];
  englishVoices: SpeechSynthesisVoice[];    // all English-like (unfiltered)
  seriousVoices: SpeechSynthesisVoice[];     // english & whitelisted
  /** False if the device has no English voice and no recorded one is chosen. */
  canSpeak: boolean;
  speaking: boolean;
  /** The text that is being read, so that its button can show "Stop". */
  speakingText: string | null;
  /** Empty for "Automatic". */
  selectedVoiceURI: string;
  seriousOnly: boolean;
  setSeriousOnly: (on: boolean) => void;
  lastSelection: SelectionLog | null;
  setSelectedVoice: (uri: string) => void;
  speak: (text: string, opts?: SpeakOptions) => void;
  cancel: () => void;
  excludedVoices: SpeechSynthesisVoice[];    // list of English voices not in whitelist
};

const SpeechContext = createContext<SpeechState | undefined>(undefined);

export const SpeechProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** Changes with every sound, so that a recording that loads too late is not played. */
  const turnRef = useRef(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>(() => readStorage(STORAGE_KEY) ?? DEFAULT_VOICE);
  const [seriousOnly, setSeriousOnlyState] = useState<boolean>(() => (readStorage(SERIOUS_ONLY_KEY) ?? 'true') === 'true');
  const [lastSelection, setLastSelection] = useState<SelectionLog | null>(null);

  // load voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const update = () => {
      const v = synth.getVoices() || [];
      setVoices(v);
    };
    update();
    synth.addEventListener('voiceschanged', update);
    return () => synth.removeEventListener('voiceschanged', update);
  }, []);

  const getVoiceByURI = (uri?: string) => {
    if (!uri) return undefined;
    const u = uri.toLowerCase();
    return voices.find(v => (v.voiceURI || '').toLowerCase() === u || (v.name || '').toLowerCase() === u);
  };

  // Pure function: pick best voice and reason from current voices (no state updates)
  const pickBestVoice = (preferredLang?: string) => {
    const all = voices.length ? voices : (typeof window !== 'undefined' ? window.speechSynthesis.getVoices() : []);
    if (!all || all.length === 0) return { voice: undefined as SpeechSynthesisVoice | undefined, reason: 'no-voices' };

    // Build english-like list
    const englishAll = all.filter(isEnglishVoiceCandidate);
    // Build whitelist candidates (only whitelisted English voices)
    const whitelisted = englishAll.filter(isWhitelistedVoice);

    // If seriousOnly is true, only use whitelisted voices; otherwise fallback to englishAll
    const candidates = (seriousOnly && whitelisted.length > 0) ? whitelisted : (englishAll.length > 0 ? englishAll : all);

    // optional additional filtering by preferredLang
    let shortlist = candidates;
    if (preferredLang) {
      const pref = preferredLang.toLowerCase();
      const matched = candidates.filter(v => getLang(v).startsWith(pref));
      if (matched.length > 0) shortlist = matched;
    }

    const scored = shortlist.map(v => ({ v, score: scoreVoice(v, preferredLang) }));
    scored.sort((a, b) => b.score - a.score);

    const best = scored[0]?.v;
    const reason = best ? `auto-select (${preferredLang ?? 'en-prefer'}) best=${scored[0]?.score ?? 0}` : 'no-candidate';
    return { voice: best, reason };
  };

  const setSeriousOnly = (on: boolean) => {
    setSeriousOnlyState(on);
    writeStorage(SERIOUS_ONLY_KEY, String(on));
    // lastSelection will be updated by useEffect watching [voices, seriousOnly]
  };

  const setSelectedVoice = (uri: string) => {
    if (uri && !getRecordedVoice(uri)) {
      const v = getVoiceByURI(uri);
      if (!v || !isEnglishVoiceCandidate(v) || (seriousOnly && !isSeriousEnglishVoice(v))) {
        console.warn('[SpeechProvider] attempted to set invalid/non-serious voice - ignored', uri);
        return;
      }
    }
    setSelectedVoiceURI(uri);
    writeStorage(STORAGE_KEY, uri);

    // update lastSelection to reflect this user choice
    const voice = uri ? getVoiceByURI(uri) : pickBestVoice().voice;
    setLastSelection({ voice: voice || null, reason: uri ? 'user-selected' : 'auto', timestamp: Date.now() });
  };

  const cancel = () => {
    turnRef.current++;
    audioRef.current?.pause();
    try {
      if (utterRef.current) {
        utterRef.current.onend = null;
        utterRef.current.onerror = null;
      }
    } catch {}
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    utterRef.current = null;
    setSpeaking(false);
    setSpeakingText(null);
  };

  // A sound that was cut off by a closed laptop would go on when it is opened again
  useEffect(() => {
    const handle = () => {
      if (document.visibilityState === 'hidden') cancel();
    };
    document.addEventListener('visibilitychange', handle);
    return () => document.removeEventListener('visibilitychange', handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Without a recording (a new sentence, or no internet) a voice of the device reads the text. */
  const playRecording = async (text: string, voice: RecordedVoice, opts: SpeakOptions) => {
    cancel();
    const turn = turnRef.current;
    const isCurrent = () => turn === turnRef.current;
    setSpeakingText(text);
    let url = '';
    const finish = () => {
      URL.revokeObjectURL(url);
      if (!isCurrent()) return;
      setSpeaking(false);
      setSpeakingText(null);
    };
    try {
      const recording = await loadRecording(text, voice);
      if (!isCurrent()) return;
      url = URL.createObjectURL(recording);
      const audio = (audioRef.current ??= new Audio());
      audio.onended = () => {
        if (isCurrent()) opts.onHeard?.();
        finish();
      };
      audio.src = url;
      await audio.play();
      if (isCurrent()) setSpeaking(true);
    } catch {
      const wasCurrent = isCurrent();
      finish();
      if (wasCurrent) speakWithDevice(text, opts);
    }
  };

  const speak = (text: string, opts: SpeakOptions = {}) => {
    if (!text || !text.trim()) return;
    const recorded = getRecordedVoice(selectedVoiceURI);
    if (recorded) void playRecording(text, recorded, opts);
    else speakWithDevice(text, opts);
  };

  const speakWithDevice = (text: string, opts: SpeakOptions) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    cancel();
    const u = new SpeechSynthesisUtterance(text);
    utterRef.current = u;
    u.rate = opts.rate ?? 1;
    u.pitch = opts.pitch ?? 1;
    u.volume = opts.volume ?? 1;
    if (opts.lang) u.lang = opts.lang;

    const userVoice = selectedVoiceURI ? getVoiceByURI(selectedVoiceURI) : undefined;
    const chosen = userVoice || pickBestVoice(opts.lang).voice;
    if (chosen) u.voice = chosen;

    u.onstart = () => setSpeaking(true);
    u.onend = () => { opts.onHeard?.(); setSpeaking(false); setSpeakingText(null); utterRef.current = null; };
    u.onerror = () => { setSpeaking(false); setSpeakingText(null); utterRef.current = null; };
    try {
      window.speechSynthesis.speak(u);
      setSpeakingText(text);
      console.info('[SpeechProvider] speaking with voice:', u.voice?.name, u.voice?.lang, 'rate:', u.rate);
    } catch (err) {
      console.warn('[SpeechProvider] speak error', err);
      setSpeaking(false);
      utterRef.current = null;
    }
  };

  // Validate stored selection and set initial selection when voices change or seriousOnly toggles
  useEffect(() => {
    if (!voices || voices.length === 0 || getRecordedVoice(selectedVoiceURI)) return;

    // If stored selectedVoiceURI is present but no longer available or filtered out, clear it
    if (selectedVoiceURI) {
      const persisted = getVoiceByURI(selectedVoiceURI);
      if (!persisted || !isEnglishVoiceCandidate(persisted) || (seriousOnly && !isSeriousEnglishVoice(persisted))) {
        console.info('[SpeechProvider] clearing invalid/filtered persisted voice:', selectedVoiceURI);
        removeStorage(STORAGE_KEY);
        setSelectedVoiceURI(DEFAULT_VOICE);
        return;
      } else {
        // persisted selection is valid — reflect it in lastSelection
        setLastSelection({ voice: persisted, reason: 'user-selected', timestamp: Date.now() });
        return;
      }
    }

    // No valid persisted selection — compute best available voice
    const { voice: best, reason } = pickBestVoice();
    const prevURI = lastSelection?.voice?.voiceURI ?? lastSelection?.voice?.name ?? null;
    const bestURI = best ? (best.voiceURI ?? best.name) : null;
    if (bestURI !== prevURI) {
      setLastSelection({ voice: best || null, reason, timestamp: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voices, seriousOnly]);

  const englishVoices = voices.filter(isEnglishVoiceCandidate);
  const seriousVoices = englishVoices.filter(isSeriousEnglishVoice);
  const excludedVoices = englishVoices.filter(v => !isSeriousEnglishVoice(v));

  const value: SpeechState = {
    voices,
    englishVoices,
    seriousVoices,
    canSpeak: englishVoices.length > 0 || getRecordedVoice(selectedVoiceURI) !== undefined,
    speaking,
    speakingText,
    selectedVoiceURI,
    seriousOnly,
    setSeriousOnly,
    lastSelection,
    setSelectedVoice,
    speak,
    cancel,
    excludedVoices,
  };

  // Log excluded voices once for diagnostics
  useEffect(() => {
    if (!voices || voices.length === 0) return;
    if (excludedVoices.length > 0) {
      console.info('[SpeechProvider] excluded (non-whitelisted) voices:', excludedVoices.map(v => ({ name: v.name, lang: v.lang, uri: v.voiceURI })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voices, seriousOnly]);

  return <SpeechContext.Provider value={value}>{children}</SpeechContext.Provider>;
};

export function useSpeechContext() {
  const ctx = useContext(SpeechContext);
  if (!ctx) throw new Error('useSpeechContext must be used inside SpeechProvider');
  return ctx;
}
