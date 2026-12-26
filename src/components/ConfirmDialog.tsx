import React from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  /** False for actions that delete nothing. */
  isDanger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Extra controls between the message and the buttons. */
  children?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  isDanger = true,
  onConfirm,
  onCancel,
  children,
}) => (
  <Modal labelledBy="confirm-title" onClose={onCancel}>
    <div className="overflow-y-auto p-6">
      <h2 id="confirm-title" className="text-[21px] font-bold">
        {title}
      </h2>
      <p className="mt-2 text-muted">{message}</p>
      {children}
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onCancel} variant="outline">
          Cancel
        </Button>
        <Button onClick={onConfirm} variant={isDanger ? 'danger' : 'primary'}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);
