import { useState } from 'react';

const IDLE = { from: null, over: null, after: false };

/**
 * Drag & drop reordering for the item list (desktop; phones use the ↑ ↓ buttons).
 * Spread `handleProps(id)` on the grip and `targetProps(id)` on each row.
 */
export default function useItemDrag(onReorder) {
  const [state, setState] = useState(IDLE);

  const handleProps = (id) => ({
    draggable: true,
    onDragStart: (e) => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
      setState({ from: id, over: null, after: false });
    },
    onDragEnd: () => setState(IDLE),
  });

  const targetProps = (id) => ({
    onDragOver: (e) => {
      if (state.from === null) return;
      e.preventDefault();
      const r = e.currentTarget.getBoundingClientRect();
      const after = e.clientY > r.top + r.height / 2;
      if (state.over !== id || state.after !== after) setState((s) => ({ ...s, over: id, after }));
    },
    onDrop: (e) => {
      if (state.from === null) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.over !== null) onReorder(state.from, state.over, state.after);
      setState(IDLE);
    },
  });

  /** 'before' | 'after' | null — where the drop line should be drawn for this row. */
  const dropPosition = (id) => (state.over === id && state.from !== id ? (state.after ? 'after' : 'before') : null);

  return { handleProps, targetProps, dropPosition, draggingId: state.from };
}
