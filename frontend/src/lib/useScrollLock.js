import { useEffect } from 'react';

/** Stop the page behind an open drawer from scrolling. */
export function useScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    const { style } = document.body;
    const previous = { overflow: style.overflow, paddingRight: style.paddingRight };
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = 'hidden';
    if (scrollbarWidth > 0) style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      style.overflow = previous.overflow;
      style.paddingRight = previous.paddingRight;
    };
  }, [locked]);
}
