import React from 'react';
import { Check } from 'lucide-react';

/** Draft / Saved / Unsaved changes indicator next to the invoice number. */
const StatusPill = ({ isSaved, isDirty }) => {
  if (!isSaved) {
    return (
      <span className="pill pill-neutral">
        <span className="dot" />
        Draft
      </span>
    );
  }
  return isDirty ? (
    <span className="pill pill-warning">
      <span className="dot" />
      Unsaved changes
    </span>
  ) : (
    <span className="pill pill-success">
      <Check size={12} strokeWidth={3} />
      Saved
    </span>
  );
};

export default StatusPill;
