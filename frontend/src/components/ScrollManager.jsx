import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const STORAGE_KEY = 'avero_scroll_v1';
const MAX_ENTRIES = 60;
const RESTORE_TIMEOUT_MS = 4000;

function readPositions() {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || []);
  } catch {
    return new Map();
  }
}

const positions = readPositions();

function writePositions() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions].slice(-MAX_ENTRIES)));
  } catch {
    // ignore storage quota errors
  }
}

function jumpTo(top) {
  // 'instant' overrides the smooth scrolling set in index.css
  window.scrollTo({ top, behavior: 'instant' });
}

/**
 * New pages open at the top; browser back/forward and refresh return to where the shopper was.
 * Navigate with `state: { keepScroll: true }` to stay in place (e.g. changing the sort order).
 */
export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const entry = `${location.key}:${location.pathname}${location.search}`;
  const keepScroll = Boolean(location.state?.keepScroll);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    window.addEventListener('pagehide', writePositions);
    return () => window.removeEventListener('pagehide', writePositions);
  }, []);

  useLayoutEffect(() => {
    let restoring = false;
    let frame = 0;

    const save = () => {
      if (restoring) return;
      positions.delete(entry);
      positions.set(entry, window.scrollY);
    };
    const stopRestoring = () => {
      restoring = false;
      cancelAnimationFrame(frame);
    };

    if (navigationType === 'POP') {
      const target = positions.get(entry) ?? 0;
      const deadline = performance.now() + RESTORE_TIMEOUT_MS;
      // The page may still be loading its products, so wait until it is tall enough.
      const restore = () => {
        jumpTo(target);
        restoring = Math.abs(window.scrollY - target) > 2 && performance.now() < deadline;
        if (restoring) frame = requestAnimationFrame(restore);
      };
      restore();
    } else if (!keepScroll) {
      jumpTo(0);
    }

    const userEvents = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    userEvents.forEach((name) => window.addEventListener(name, stopRestoring, { passive: true }));
    window.addEventListener('scroll', save, { passive: true });
    return () => {
      stopRestoring();
      userEvents.forEach((name) => window.removeEventListener(name, stopRestoring));
      window.removeEventListener('scroll', save);
    };
  }, [entry, navigationType, keepScroll]);

  return null;
}
