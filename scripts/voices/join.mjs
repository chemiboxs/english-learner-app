import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { RATE } from './quality.mjs';

/** Silence between two forms, in seconds. The recordings have about 0.2 s of their own. */
const PAUSE = 0.35;

/** Puts finished recordings one after another: "meet", "met", "met". */
export const joinRecordings = (files, file) => {
  const inputs = files.flatMap(part => ['-i', part]);
  const padded = files.map((_, i) => (i < files.length - 1 ? `[${i}]apad=pad_dur=${PAUSE}[p${i}]` : `[${i}]anull[p${i}]`));
  const filter = `${padded.join(';')};${files.map((_, i) => `[p${i}]`).join('')}concat=n=${files.length}:v=0:a=1`;
  const output = ['-ar', String(RATE), '-ac', '1', '-c:a', 'aac', '-b:a', '32k', '-movflags', '+faststart', '-f', 'ipod'];
  const { status, stderr } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filter, ...output, `${file}.tmp`]);
  if (status !== 0) throw new Error(`ffmpeg: ${stderr}`);
  fs.renameSync(`${file}.tmp`, file);
};
