import React from 'react';
import { X } from 'lucide-react';
import './MoreSheet.css';

/**
 * Bottom action sheet (phones). `actions` = [{ icon: Icon, label, onClick }].
 * Picking an action closes the sheet first.
 */
const MoreSheet = ({ actions, onClose }) => (
  <div className="sheet-backdrop" onClick={onClose}>
    <div className="sheet" onClick={(e) => e.stopPropagation()} role="menu">
      <div className="sheet-handle" />
      {actions.map(({ icon: Icon, label, onClick }) => (
        <button
          key={label}
          role="menuitem"
          className="sheet-item"
          onClick={() => {
            onClose();
            onClick();
          }}
        >
          <Icon />
          {label}
        </button>
      ))}
      <button className="sheet-item muted-item" onClick={onClose}>
        <X />
        Close
      </button>
    </div>
  </div>
);

export default MoreSheet;
