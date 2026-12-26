import React from 'react';
import { Backup } from '../progress/backup';
import { Practice } from '../progress/usePractice';
import { SENTENCE_MODES, Settings, THEMES } from '../settings';
import { BackupSection } from './BackupSection';
import { Button } from './Button';
import { Modal } from './Modal';
import { PanelHeader } from './PanelHeader';
import { Segmented } from './Segmented';
import { Toggle } from './Toggle';
import { VoiceSelector } from './VoiceSelector';

/** "Dec 25, 2026, 3:40 PM" in the time zone of the device. */
const deployedAt = __DEPLOYED_AT__
  ? new Date(__DEPLOYED_AT__).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
  : 'Not deployed';

interface SettingsPanelProps {
  settings: Settings;
  practice: Practice;
  noun: string;
  onReset: () => void;
  onOpenSummary: () => void;
  onOpenBackup: (backup: Backup) => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  practice,
  noun,
  onReset,
  onOpenSummary,
  onOpenBackup,
  onClose,
}) => (
  <Modal labelledBy="settings-title" onClose={onClose} placement="right">
    <PanelHeader id="settings-title" title="Settings" onClose={onClose} />
    <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 pb-6 pt-2 md:px-7">
      <section className="flex flex-col gap-2">
        <h3 className="text-[17px] font-bold">Example sentences</h3>
        <Segmented
          label="Example sentences"
          value={settings.sentenceMode}
          onChange={settings.setSentenceMode}
          options={SENTENCE_MODES}
        />
        <p className="text-[15px] text-muted">
          {SENTENCE_MODES.find(({ value }) => value === settings.sentenceMode)?.help}
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-[17px] font-bold">Colors</h3>
        <Segmented label="Colors" value={settings.theme} onChange={settings.setTheme} options={THEMES} />
      </section>
      <Toggle
        enabled={practice.repeatSkipped}
        onChange={practice.setRepeatSkipped}
        label={`Bring back skipped ${noun}`}
        help="They come up again in this list."
      />
      <VoiceSelector />
      <section className="flex flex-col items-start gap-2">
        <h3 className="text-[17px] font-bold">For parents</h3>
        <p className="text-[15px] text-muted">Days of practice, new words and the ones that need help.</p>
        <Button variant="outline" onClick={onOpenSummary}>
          Weekly summary
        </Button>
      </section>
      <BackupSection onOpen={onOpenBackup} />
      <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
        <button
          type="button"
          onClick={onReset}
          className="-ml-3.5 h-11 rounded-[10px] px-3.5 font-bold text-danger hover:bg-danger/10"
        >
          Reset progress…
        </button>
        <p className="text-right text-sm text-muted">
          Version {__COMMIT_SHA__}
          <br />
          {deployedAt}
        </p>
      </div>
    </div>
  </Modal>
);
