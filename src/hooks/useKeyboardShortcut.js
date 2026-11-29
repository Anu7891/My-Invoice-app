import { useEffect, useRef } from 'react';

/** Runs `handler` on Ctrl/Cmd + `key` (e.g. useKeyboardShortcut('s', save)). */
export default function useKeyboardShortcut(key, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === key.toLowerCase()) {
        e.preventDefault();
        handlerRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key]);
}
