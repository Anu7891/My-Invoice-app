import { useEffect, useState } from 'react';

const imagesOf = (files) => Array.from(files || []).filter((f) => f.type.startsWith('image/'));

/**
 * Lets the user drop or paste images anywhere on the page.
 * Calls `onImages(files)`; returns `true` while files are being dragged over the window.
 */
export default function useImageDrop({ enabled, paused, onImages }) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let depth = 0;
    const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');

    const onEnter = (e) => {
      if (!hasFiles(e) || paused) return;
      depth += 1;
      setDragging(true);
    };
    const onLeave = (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (!depth) setDragging(false);
    };
    const onOver = (e) => hasFiles(e) && e.preventDefault();
    const onDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const imgs = imagesOf(e.dataTransfer.files);
      if (!paused && imgs.length) onImages(imgs);
    };
    const onPaste = (e) => {
      const imgs = imagesOf(e.clipboardData?.files);
      if (paused || !imgs.length) return;
      e.preventDefault();
      onImages(imgs);
    };

    const events = { dragenter: onEnter, dragleave: onLeave, dragover: onOver, drop: onDrop, paste: onPaste };
    Object.entries(events).forEach(([name, fn]) => window.addEventListener(name, fn));
    return () => Object.entries(events).forEach(([name, fn]) => window.removeEventListener(name, fn));
  }, [enabled, paused, onImages]);

  return dragging;
}
