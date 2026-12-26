import React from 'react';

interface PracticeFrameProps {
  /** Verbs need room for three columns. */
  isWide?: boolean;
  children: React.ReactNode;
}

export const PracticeFrame: React.FC<PracticeFrameProps> = ({ isWide = false, children }) => (
  <main className="px-5 pb-6 pt-5 md:px-7 md:pt-[6vh] short:pt-2.5">
    <div
      className={`mx-auto md:rounded-[20px] md:bg-surface md:px-11 md:pb-8 md:pt-9 ${
        isWide ? 'max-w-[980px]' : 'max-w-[720px]'
      }`}
    >
      {children}
    </div>
  </main>
);
