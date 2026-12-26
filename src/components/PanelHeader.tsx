import React from 'react';
import { Icon } from './Icon';

export const PanelHeader: React.FC<{ id: string; title: string; onClose: () => void }> = ({ id, title, onClose }) => (
  <div className="flex h-16 shrink-0 items-center justify-between pl-5 pr-2.5 md:pl-7">
    <h2 id={id} className="text-[21px] font-bold">
      {title}
    </h2>
    <button type="button" onClick={onClose} aria-label="Close" className="icon-button">
      <Icon name="close" size={24} />
    </button>
  </div>
);
