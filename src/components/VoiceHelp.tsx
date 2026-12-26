import React from 'react';

const GUIDES = [
  {
    title: 'On a MacBook (macOS 26)',
    isHere: /macintosh/i.test(navigator.userAgent),
    steps: [
      <>Open <b>System Settings → Accessibility → Read &amp; Speak</b>. On an older macOS it is called <b>Spoken Content</b>.</>,
      <>Open the list of voices next to <b>System voice</b>. If the menu is short, click the <b>ⓘ</b> button beside it.</>,
      <>Choose <b>English</b> and find <b>Ava</b>. If there are several versions, take <b>Premium</b>.</>,
      <>Click the download icon and wait until it finishes.</>,
      <>Quit the browser with <b>Cmd+Q</b> and open it again.</>,
      <>Choose <b>Ava</b> in the Voice menu above.</>,
    ],
    note: 'Zoe and Evan (American), Jamie and Serena (British) work the same way.',
  },
  {
    title: 'On a Samsung or OnePlus phone',
    isHere: /android/i.test(navigator.userAgent),
    steps: [
      <>Open the phone’s <b>Settings</b> and search for <b>Text-to-speech</b>.</>,
      <>Choose <b>Google</b> as the preferred engine.</>,
      <>Tap the gear icon, then <b>Install voice data → English (United States)</b>.</>,
      <>Download it and pick the voice you like best.</>,
      <>Close the browser and open it again.</>,
      <>Choose <b>American</b> in the Voice menu above.</>,
    ],
    note: 'The names can differ a little from phone to phone.',
  },
];

/** Voice samples, and how to download more voices: apart from the recorded ones, the app uses those of the device. */
export const VoiceHelp: React.FC = () => (
  <details className="mt-2 text-[15px]">
    <summary className="cursor-pointer rounded-lg py-2.5 font-bold text-accent">More voices</summary>
    <a href={`${import.meta.env.BASE_URL}voice-samples.html`} className="inline-block rounded-lg py-2.5 font-bold text-accent underline">
      Listen to voice samples
    </a>
    {/* The guide for this device comes first */}
    {[...GUIDES].sort((a, b) => Number(b.isHere) - Number(a.isHere)).map(({ title, steps, note }) => (
      <section key={title} className="mt-2 rounded-xl bg-accent/10 px-4 py-3">
        <h4 className="font-bold">{title}</h4>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          {steps.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
        <p className="mt-2 text-muted">{note}</p>
      </section>
    ))}
  </details>
);
