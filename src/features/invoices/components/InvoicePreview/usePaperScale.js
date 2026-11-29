import { useLayoutEffect, useRef, useState } from 'react';

const PAPER_W = 794; // A4 width at 96dpi

/** Scales the A4 sheet down to fit the available width (never up). */
export default function usePaperScale() {
  const canvasRef = useRef(null);
  const paperRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(1123);
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const paper = paperRef.current;
    if (!canvas || !paper) return undefined;
    const update = () => {
      const styles = getComputedStyle(canvas);
      const avail = canvas.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
      setScale(Math.min(1, avail / PAPER_W));
      setHeight(paper.offsetHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(canvas);
    ro.observe(paper);
    return () => ro.disconnect();
  }, []);
  return { canvasRef, paperRef, scale, height };
}
