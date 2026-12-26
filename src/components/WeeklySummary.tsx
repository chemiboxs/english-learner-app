import React, { useState } from 'react';
import { getAllListEntries, getFullTitle } from '../dictionaries';
import { ENOUGH, getAdvice, getListenedPercent, getPercent, getProblemPercent } from '../progress/advice';
import { EntryKey, KEPT_WEEKS, getSeconds, getWeek } from '../progress/history';
import { getTimedLists } from '../progress/listTime';
import { ListEntry, Mode } from '../types/vocabulary';
import { formatTime } from '../utils/formatTime';
import { Modal } from './Modal';
import { PanelHeader } from './PanelHeader';
import { Segmented } from './Segmented';

const WEEKS = [
  { value: 'this', label: 'This week' },
  { value: 'last', label: 'Last week' },
] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** The most words shown as difficult. */
const MISSED_LIMIT = 10;

const formatDay = (day: number, month: 'long' | 'short' = 'long'): string =>
  new Date(day * 86_400_000).toLocaleDateString('en-US', { month, day: 'numeric', timeZone: 'UTC' });

/** Entries of all lists. One that was removed from the app has none. */
const findEntries = (keys: EntryKey[]): Map<EntryKey, ListEntry> => {
  const found = new Map<EntryKey, ListEntry>();
  const wanted = new Set(keys);
  for (const mode of new Set(keys.map(key => key.split(':')[0] as Mode))) {
    for (const entry of getAllListEntries(mode)) {
      const key: EntryKey = `${mode}:${entry.id}`;
      if (wanted.has(key)) found.set(key, entry);
    }
  }
  return found;
};

const KINDS: { mode: Mode; label: string }[] = [
  { mode: 'words', label: 'Words' },
  { mode: 'irregular', label: 'Verb forms' },
  { mode: 'mixups', label: 'Mix-ups' },
  { mode: 'phrases', label: 'Phrases' },
];

const toMap = (counts: { key: EntryKey; count: number }[]) => new Map(counts.map(({ key, count }) => [key, count]));

const Entry: React.FC<{ entry: ListEntry; note?: string }> = ({ entry, note }) => (
  <li className="flex items-baseline justify-between gap-3 border-t border-line py-2">
    <span className="min-w-0 break-words">
      <b>{entry.english}</b>{' '}
      <span lang="uk" className="text-muted">
        {entry.ukrainian}
      </span>
    </span>
    {note && <span className="flex-shrink-0 text-[15px] text-muted">{note}</span>}
  </li>
);

const without = (count: number): string => (count > 0 ? `, without the first ${count} learned` : '');

/** How long each whole list took, or takes so far. */
const ListTimes: React.FC = () => {
  const lists = getTimedLists();
  if (lists.length === 0) return null;
  return (
    <section>
      <h3 className="text-[17px] font-bold">Time for a whole list</h3>
      <p className="mt-1 text-[15px] text-muted">On the right: the usual time for one learned word or phrase.</p>
      <ul className="mt-1">
        {lists.map(({ list, finished, running, learned, pace }) => (
          <li key={list.name} className="border-t border-line py-2 first:border-t-0">
            <span className="flex items-baseline justify-between gap-3">
              <b>
                {KINDS.find(({ mode }) => mode === list.mode)?.label}: {getFullTitle(list)}
              </b>
              {pace !== undefined && (
                <span className="flex-shrink-0 text-[15px] text-muted">{(pace / 60).toFixed(1)} min each</span>
              )}
            </span>
            {finished && (
              <span className="block text-[15px] text-muted">
                Finished on {formatDay(finished.day)} in {formatTime(finished.seconds)}
                {without(finished.learnedBefore)}
              </span>
            )}
            {running && (
              <span className="block text-[15px] text-muted">
                {finished && 'Again: '}
                {formatTime(running.seconds)} so far{without(running.learnedBefore)}, {learned} of {list.ids.length} learned
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

/** For a parent: what was practiced, and which words need help. */
export const WeeklySummary: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [chosen, setChosen] = useState<'this' | 'last'>('this');
  const weeks = Array.from({ length: KEPT_WEEKS }, (_, weeksAgo) => getWeek(weeksAgo));
  const index = chosen === 'this' ? 0 : 1;
  const { monday, since, days, seconds, met, learned, reviewed, remembered, missed, wrong, skipped, heard } = weeks[index];
  const advice = getAdvice(weeks[index], weeks[index + 1], index > 0);
  const practicedWeeks = weeks.filter(week => week.met.length > 0);
  const practicedDays = days.filter(Boolean).length;
  const entries = findEntries([...met, ...learned, ...missed.map(({ key }) => key)]);
  const [wrongCount, missedCount, skippedCount] = [wrong, missed, skipped].map(toMap);
  const heardCount = toMap(heard);
  const heardTotal = heard.reduce((sum, { count }) => sum + count, 0);
  const practiced = met.flatMap(key => {
    const entry = entries.get(key);
    return entry ? [{ key, entry, count: heardCount.get(key) ?? 0 }] : [];
  });
  const listened = practiced.filter(({ count }) => count > 0).sort((a, b) => b.count - a.count);
  const silent = practiced.filter(({ count }) => count === 0);
  const describeProblems = (key: EntryKey): string =>
    [
      { name: 'wrong', count: wrongCount.get(key) },
      { name: 'help', count: missedCount.get(key) },
      { name: 'skipped', count: skippedCount.get(key) },
    ]
      .flatMap(({ name, count }) => (count ? [`${name} ${count}×`] : []))
      .join(', ');
  const silentProblems = silent.filter(({ key }) => describeProblems(key) !== '');
  const learnedEntries = learned.flatMap(key => entries.get(key) ?? []);
  const missedEntries = missed
    .flatMap(({ key, count }) => {
      const entry = entries.get(key);
      return entry ? [{ key, count, entry }] : [];
    })
    .slice(0, MISSED_LIMIT);

  return (
    <Modal labelledBy="summary-title" onClose={onClose} placement="right">
      <PanelHeader id="summary-title" title="Weekly summary" onClose={onClose} />
      <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 pb-6 pt-2 md:px-7">
        <section className="flex flex-col gap-3">
          <Segmented label="Week" value={chosen} onChange={setChosen} options={WEEKS} />
          <p className="text-[15px] text-muted">
            {formatDay(monday)} – {formatDay(monday + 6)}
            {since !== undefined && since <= monday + 6 && `. Counted since ${formatDay(since)}.`}
          </p>
        </section>

        {practicedDays === 0 ? (
          <p>{since !== undefined && since > monday + 6 ? 'Nothing was counted yet in this week.' : 'No practice in this week.'}</p>
        ) : (
          <>
            <section>
              <h3 className="text-[17px] font-bold">
                Practiced on {practicedDays} {practicedDays === 1 ? 'day' : 'days'}, {formatTime(seconds)}
              </h3>
              <ol className="mt-2 flex gap-1.5">
                {WEEKDAYS.map((name, i) => {
                  const day = days[i];
                  return (
                    <li
                      key={name}
                      className={`flex-1 rounded-lg py-2 text-center text-sm font-bold ${
                        day ? 'bg-accent text-on-accent' : 'bg-line/60 text-muted'
                      }`}
                    >
                      {name}
                      <span className="block text-xs font-medium">
                        {day ? `${Math.max(1, Math.round(getSeconds(day) / 60))} min` : <span aria-label="no practice">–</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-2 text-[15px] text-muted">Only active time: pauses longer than a minute are not counted.</p>
            </section>

            <section>
              <h3 className="text-[17px] font-bold">Recommendations</h3>
              {advice && advice.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1.5 rounded-xl bg-accent/10 py-3 pl-8 pr-4">
                  {advice.map(text => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1">
                  {advice ? 'Everything looks good. Keep going like this.' : 'There is too little practice for advice yet.'}
                </p>
              )}
            </section>

            <section>
              <h3 className="text-[17px] font-bold">Learned: {learnedEntries.length}</h3>
              {learnedEntries.length > 0 && (
                <details>
                  <summary className="cursor-pointer rounded-lg py-2.5 text-[15px] font-bold text-accent">
                    Show them
                  </summary>
                  <ul>
                    {learnedEntries.map(entry => (
                      <Entry key={`${entry.id} ${entry.english}`} entry={entry} />
                    ))}
                  </ul>
                </details>
              )}
            </section>

            <section>
              <h3 className="text-[17px] font-bold">Review of learned words</h3>
              <p className="mt-1">{reviewed > 0 ? `Remembered ${remembered} of ${reviewed}.` : 'Nothing was reviewed.'}</p>
            </section>

            <section>
              <h3 className="text-[17px] font-bold">
                Listening: {listened.length} of {practiced.length}
              </h3>
              <p className="mt-1 text-[15px] text-muted">
                How many of the practiced or skipped words and phrases were also listened to. A tap on a speaker button
                counts if the sound was heard to the end. The listening step of mix-ups plays by itself and is not counted.
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {KINDS.map(({ mode, label }) => {
                  const all = practiced.filter(({ key }) => key.startsWith(`${mode}:`)).length;
                  const count = listened.filter(({ key }) => key.startsWith(`${mode}:`)).length;
                  return (
                    all > 0 && (
                      <li key={mode} className="flex items-center gap-3">
                        <span className="w-16 font-semibold">{label}</span>
                        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
                          <span className="block h-full bg-accent" style={{ width: `${(100 * count) / all}%` }} />
                        </span>
                        <span className="w-16 text-right text-[15px] text-muted">
                          {count} of {all}
                        </span>
                      </li>
                    )
                  );
                })}
              </ul>
              <p className="mt-2">
                Listened {heardTotal} {heardTotal === 1 ? 'time' : 'times'} in all, with the word lists.
              </p>
              {listened.length > 0 && silent.length > 0 && (
                <>
                  <table className="mt-3 w-full text-[15px]">
                    <caption className="pb-1 text-left text-[17px] font-bold">Does listening help?</caption>
                    <thead>
                      <tr className="text-left text-muted">
                        <td />
                        <th className="py-1.5 pr-2 font-semibold">Listened</th>
                        <th className="py-1.5 font-semibold">Not listened</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: 'Wrong answers', counts: wrongCount },
                        { label: 'Needed help', counts: missedCount },
                        { label: 'Skipped', counts: skippedCount },
                      ].map(({ label, counts }) => (
                        <tr key={label} className="border-t border-line">
                          <th className="py-1.5 pr-2 text-left font-semibold">{label}</th>
                          {[listened, silent].map((group, i) => {
                            const count = group.filter(({ key }) => counts.has(key)).length;
                            return (
                              <td key={i} className="py-1.5 pr-2">
                                {count} of {group.length} ({getPercent(count, group.length)}%)
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {Math.min(listened.length, silent.length) < ENOUGH && (
                    <p className="mt-1 text-[15px] text-muted">There are too few words to compare yet.</p>
                  )}
                </>
              )}
              {[
                { title: `Mistakes or skipped, not listened to (${silentProblems.length})`, rows: silentProblems },
                { title: `Listened to (${listened.length})`, rows: listened },
                { title: `Not listened to (${silent.length})`, rows: silent },
              ].map(
                ({ title, rows }) =>
                  rows.length > 0 && (
                    <details key={title}>
                      <summary className="cursor-pointer rounded-lg py-2.5 text-[15px] font-bold text-accent">
                        {title}
                      </summary>
                      <ul>
                        {rows.map(({ key, entry, count }) => (
                          <Entry key={key} entry={entry} note={count > 0 ? `${count}×` : describeProblems(key)} />
                        ))}
                      </ul>
                    </details>
                  )
              )}
            </section>

            <section>
              <h3 className="text-[17px] font-bold">Need more practice</h3>
              {missedEntries.length > 0 ? (
                <>
                  <p className="mb-2 mt-1 text-[15px] text-muted">How many times help was needed with the answer.</p>
                  <ul>
                    {missedEntries.map(({ key, count, entry }) => (
                      <Entry key={key} entry={entry} note={`${count}×${heardCount.has(key) ? '' : ', not listened to'}`} />
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-1">None: every answer came without help.</p>
              )}
            </section>
          </>
        )}

        <ListTimes />

        {practicedWeeks.length > 1 && (
          <table className="w-full whitespace-nowrap text-sm">
            <caption className="pb-1 text-left text-[17px] font-bold">Week by week</caption>
            <thead>
              <tr className="text-left text-muted">
                {['From', 'Days', 'Time', 'New', 'Heard', 'Hard'].map(name => (
                  <th key={name} className="py-1.5 pr-2 font-semibold">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {practicedWeeks.map(week => (
                <tr key={week.monday} className="border-t border-line">
                  <th className="py-1.5 pr-2 text-left font-semibold">{formatDay(week.monday, 'short')}</th>
                  <td className="py-1.5 pr-2">{week.days.filter(Boolean).length}</td>
                  <td className="py-1.5 pr-2">{formatTime(week.seconds)}</td>
                  <td className="py-1.5 pr-2">{week.learned.length}</td>
                  <td className="py-1.5 pr-2">{getListenedPercent(week)}%</td>
                  <td className="py-1.5">{getProblemPercent(week)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Modal>
  );
};
