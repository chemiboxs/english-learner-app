import { useLayoutEffect, useRef } from 'react';

const MIN_SCALE = 0.6;
const STEP = 0.05;

/**
 * Shrinks text until it fits a box of fixed height, so that long content does not move the elements below the box.
 * The text must use the CSS variable: font-size: calc(30px * var(--fit)). `content` is anything that changes the text.
 */
export const useFitText = <T extends HTMLElement>(content: unknown) => {
  const boxRef = useRef<T>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const fit = () => {
      let scale = 1;
      box.style.setProperty('--fit', '1');
      while (box.scrollHeight > box.clientHeight && scale > MIN_SCALE) {
        scale -= STEP;
        box.style.setProperty('--fit', scale.toFixed(2));
      }
    };

    fit();
    // Runs again when the screen is resized or rotated, and when the web font replaces the fallback font
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [content]);

  return boxRef;
};
