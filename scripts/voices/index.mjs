// Records the texts of the app. All commands are explained in VOICE-RECORDINGS.md.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { joinRecordings } from './join.mjs';
import { hasWord } from './pronunciation.mjs';
import { getTexts } from './texts.mjs';

/** Folder in public/voices -> Kokoro voice. The first letter of the voice is the accent: a American, b British. */
const VOICES = { heart: 'af_heart', emma: 'bf_emma' };

const root = path.resolve(import.meta.dirname, '../..');
const folder = path.resolve(root, process.env.VOICES_FOLDER ?? 'public/voices');
const preview = path.join(import.meta.dirname, 'preview');

const { values: options } = parseArgs({
  options: {
    check: { type: 'boolean' },
    say: { type: 'string' },
    again: { type: 'string', multiple: true },
    listen: { type: 'boolean' },
    only: { type: 'string' },
    'remove-old': { type: 'boolean' },
    voice: { type: 'string' },
  },
});
if (options.voice && !VOICES[options.voice]) {
  console.error(`No voice "${options.voice}". Choose one of: ${Object.keys(VOICES).join(', ')}`);
  process.exit(1);
}
/** A voice without recordings takes many hours, so it is only started with --voice. */
const hasRecordings = name => fs.existsSync(path.join(folder, name));
const voices = Object.entries(VOICES).filter(([name]) => (options.voice ? name === options.voice : hasRecordings(name)));

const showProgress = (name, done, total, failed, now) => {
  const filled = Math.floor((done / total) * 30);
  const bar = '█'.repeat(filled) + '░'.repeat(30 - filled);
  const percent = Math.floor((done / total) * 100);
  console.log(`${name} [${bar}] ${done}/${total} (${percent}%) | ✗ ${failed} failed | now: ${now}`);
};

const listFiles = name => {
  const directory = path.join(folder, name);
  return fs.existsSync(directory) ? fs.readdirSync(directory).filter(file => file.endsWith('.m4a')) : [];
};

const loadTools = async () => {
  const { loadModel } = await import('./kokoro.mjs');
  const { loadListener } = await import('./listen.mjs');
  return { record: await loadModel(), listen: await loadListener() };
};

/** A text that is heard as something else is recorded again with other settings, this many times at most. */
const ATTEMPTS = 4;

/** Records the text until it is heard correctly, and keeps the best attempt. Returns what is still wrong. */
const recordAndListen = async ({ record, listen, job, file }) => {
  const trial = `${file}.trial`;
  let best;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const { sounds, faults } = await record({ ...job, attempt }, job.voice, trial);
    const heard = await listen(trial, job.text, job.voice);
    const size = faults.length + (heard ? 10 : 0);
    if (!best || size < best.size) {
      best = { sounds, faults, heard, size };
      fs.renameSync(trial, file);
    }
    if (best.size === 0) break;
  }
  fs.rmSync(trial, { force: true });
  return best;
};

const describe = ({ faults, heard }) =>
  [heard && `heard as "${heard}"`, faults?.length > 0 && faults.join(', ')].filter(Boolean).join(' | ');

const say = async text => {
  const { record, listen } = await loadTools();
  fs.mkdirSync(preview, { recursive: true });
  for (const [name, voice] of voices) {
    const file = path.join(preview, `${name}.m4a`);
    const job = { text, isWord: !/[.!?]["']?$/.test(text), voice };
    const result = await recordAndListen({ record, listen, job, file });
    const problem = describe(result);
    console.log(`${name}: ${result.sounds}${problem ? ` | check: ${problem}` : ''}\n  ${path.relative(root, file)}`);
  }
};

/** Listens to finished recordings and changes nothing. */
const listenToAll = async () => {
  const { loadListener } = await import('./listen.mjs');
  const listen = await loadListener();
  const texts = (await getTexts()).filter(({ text }) => !options.only || hasWord(text, options.only));
  const jobs = voices.flatMap(([name, voice]) => {
    const files = new Set(listFiles(name));
    return texts.filter(text => files.has(`${text.name}.m4a`)).map(text => ({ ...text, folderName: name, voice }));
  });
  let doubtful = 0;
  let shownAt = Date.now();
  for (const [i, job] of jobs.entries()) {
    if (Date.now() - shownAt > 10_000) {
      showProgress(job.folderName, i, jobs.length, 0, job.text);
      shownAt = Date.now();
    }
    const heard = await listen(path.join(folder, job.folderName, `${job.name}.m4a`), job.text, job.voice);
    if (!heard) continue;
    doubtful++;
    console.log(`  ${job.folderName}: ${job.text} | heard as "${heard}"`);
  }
  console.log(`${jobs.length} recordings, ${doubtful} heard as something else`);
};

const update = async () => {
  const texts = await getTexts();
  const names = new Set(texts.map(({ name }) => `${name}.m4a`));
  if (names.size !== texts.length) throw new Error('Two texts have the same file name');

  const again = options.again ?? [];
  const isAgain = ({ text }) => again.some(word => hasWord(text, word));
  for (const word of again) {
    if (!texts.some(({ text }) => hasWord(text, word))) throw new Error(`No text of the app contains "${word}"`);
  }

  const jobs = [];
  let old = 0;
  for (const [name, voice] of voices) {
    const files = new Set(listFiles(name));
    const missing = texts.filter(text => !files.has(`${text.name}.m4a`));
    const repeated = texts.filter(text => files.has(`${text.name}.m4a`) && isAgain(text));
    const unused = [...files].filter(file => !names.has(file));
    const counts = `${texts.length} texts, ${missing.length} not recorded, ${repeated.length} to record again`;
    console.log(`${name}: ${counts}, ${unused.length} old recordings`);
    if (missing.length <= 20) missing.forEach(({ text }) => console.log(`  not recorded: ${text}`));
    repeated.forEach(({ text }) => console.log(`  again: ${text}`));
    jobs.push(...[...missing, ...repeated].map(text => ({ ...text, folderName: name, voice })));
    if (options['remove-old']) {
      unused.forEach(file => fs.rmSync(path.join(folder, name, file)));
      console.log(`  removed ${unused.length} old recordings`);
    } else old += unused.length;
  }
  if (old > 0) console.log('Old recordings are not used any more. To delete them: npm run voices -- --remove-old');
  if (options.check) process.exitCode = jobs.length > 0 ? 1 : 0;
  if (options.check || options['remove-old'] || jobs.length === 0) return;

  // The parts of a joined recording come first
  jobs.sort((a, b) => Boolean(a.parts) - Boolean(b.parts));
  const { record, listen } = jobs.some(job => !job.parts) ? await loadTools() : {};
  const failures = [];
  const doubtful = [];
  let shownAt = 0;
  for (const [i, job] of jobs.entries()) {
    if (Date.now() - shownAt > 10_000) {
      showProgress(job.folderName, i, jobs.length, failures.length, job.text);
      shownAt = Date.now();
    }
    const directory = path.join(folder, job.folderName);
    fs.mkdirSync(directory, { recursive: true });
    const file = path.join(directory, `${job.name}.m4a`);
    try {
      if (job.parts) {
        joinRecordings(job.parts.map(name => path.join(directory, `${name}.m4a`)), file);
        continue;
      }
      const problem = describe(await recordAndListen({ record, listen, job, file }));
      if (problem) doubtful.push(`${job.folderName}: ${job.text} | ${problem}`);
    } catch (error) {
      failures.push(`${job.folderName}: ${job.text} (${error.message})`);
    }
  }
  showProgress('done', jobs.length, jobs.length, failures.length, '-');
  failures.forEach(failure => console.error(`  failed: ${failure}`));
  if (doubtful.length > 0) console.log(`Please listen to these ${doubtful.length}:`);
  doubtful.forEach(line => console.log(`  ${line}`));
  process.exitCode = failures.length > 0 ? 1 : 0;
};

await (options.say ? say(options.say) : options.listen ? listenToAll() : update());
