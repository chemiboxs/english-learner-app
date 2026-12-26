import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import { correctSounds, respell } from './pronunciation.mjs';
import { RATE, cleanStart, cutExtraWord, findFaults, getLength, shortenAir, softenEnd } from './quality.mjs';

/**
 * A little slower than normal speech, for a learner. The finished recording is slowed down, not the voice: at a slower
 * speed Kokoro also stretches the silence before the text and fills it with voice (github.com/hexgrad/kokoro/issues/344).
 */
const SPEED = 0.9;

/**
 * Alone, a short text gets sounds that do not belong to it. With another word after it, which is cut off again, most of
 * them are gone. No extra word is good for every text, so they are tried until there is no fault.
 */
const EXTRA_WORDS = {
  a: ['” “nˈaʊ.', ' — ˌoʊkˈeɪ.', ' ˌoʊkˈeɪ.', ' . . ˌoʊkˈeɪ.', ' — . ˌoʊkˈeɪ.', '” “jˈɛs.', '” — “tˈiː.', ' — . — . tˈiː.'],
  b: [
    '” “kˈʌm ɒn.', ', pˈɑːt tˈuː.', ', ðə bˈʊk ɪz ɹˈɛd.', ', kˈʌm ɒn.', ' ðə bˈʊk ɪz ɹˈɛd.', '. dˈʌn.', '” — “tˈiː.',
    ' — ˌəʊkˈeɪ.', '” “pˈɑː.', '. kˈʌm ɒn.', '; kˈʌm ɒn.', ', dˈʌn.', '. ðə bˈʊk ɪz ɹˈɛd.', ' — . — . tˈiː.',
  ],
};

/** Loads the voice model. The first time it downloads about 330 MB into scripts/voices/model. */
export const loadModel = async () => {
  env.cacheDir = path.join(import.meta.dirname, 'model');
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  // Kokoro turns the text into sounds and passes them to the tokenizer: this is the moment to correct them
  const tokenizer = tts.tokenizer;
  let current = '';
  let sounds = '';
  let currentVoice = '';
  tts.tokenizer = (raw, options) => {
    sounds = correctSounds(current, raw, currentVoice);
    return tokenizer(sounds, options);
  };
  const speak = async (spoken, voice) => {
    const { input_ids } = tokenizer(spoken, { truncation: true });
    return (await tts.generate_from_ids(input_ids, { voice, speed: 1 })).audio;
  };

  /**
   * Writes the recording. Returns the sounds that were spoken and the faults that are left.
   * Another `attempt` leaves out the first extra words, for a text that still sounds wrong.
   */
  return async ({ text, isWord, attempt = 0 }, voice, file) => {
    current = text;
    currentVoice = voice;
    // A single word needs a capital letter and a period to sound finished
    const spoken = respell(isWord ? `${text[0].toUpperCase()}${text.slice(1)}.` : text);
    const alone = (await tts.generate(spoken, { voice, speed: 1 })).audio;
    const usualLength = getLength(cleanStart(alone, sounds) ?? alone);
    const tolerance = isWord && !text.includes(',') ? 0.22 : 0.12;
    const rate = audio => {
      const faults = findFaults(audio, sounds, usualLength, tolerance);
      return { audio, faults, size: Object.values(faults).reduce((sum, size) => sum + size, 0) };
    };

    let best = rate(alone);
    // Not every sound at the start of a word can be checked, so a word is never taken as it was spoken alone
    if (isWord || attempt) best.size += 1;
    for (const extra of EXTRA_WORDS[voice[0]].slice(attempt)) {
      if (best.size === 0) break;
      // Two punctuation marks in a row spoil the pause that is needed for the cut
      const text = /^[.,;]/.test(extra) ? sounds.replace(/[.,;]$/, '') : sounds;
      const audio = cutExtraWord(await speak(text + extra, voice), extra);
      if (!audio) continue;
      const start = shortenAir(cleanStart(audio, sounds) ?? audio, sounds);
      for (const version of [softenEnd(start, sounds), start]) {
        const next = version && rate(version);
        if (next && next.size < best.size) best = { ...next, extra };
      }
    }
    await encode(trim(best.audio), file);
    return { sounds, faults: Object.keys(best.faults), extra: best.extra };
  };
};

/** Cuts the silence around the speech and makes all recordings equally loud. */
const trim = audio => {
  const peak = audio.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  if (!(peak > 0.02)) throw new Error('The recording is silent');
  const isLoud = value => Math.abs(value) >= peak * 0.02;
  const start = Math.max(0, audio.findIndex(isLoud) - RATE * 0.05);
  const end = audio.findLastIndex(isLoud) + RATE * 0.15;
  return audio.slice(start, end).map(value => (value * 0.85) / peak);
};

/** Writes under a temporary name first, so an interrupted run never leaves half a recording. */
const encode = (audio, file) =>
  new Promise((resolve, reject) => {
    const input = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-'];
    const output = ['-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', '-f', 'ipod', `${file}.tmp`];
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', ...input, '-af', `atempo=${SPEED}`, ...output]);
    ffmpeg.on('error', reject);
    ffmpeg.on('close', code => {
      if (code) return reject(new Error(`ffmpeg stopped with code ${code}`));
      fs.renameSync(`${file}.tmp`, file);
      resolve();
    });
    ffmpeg.stdin.end(Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength));
  });
