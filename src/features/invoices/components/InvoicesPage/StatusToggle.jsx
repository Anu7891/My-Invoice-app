import React from 'react';

/** Paid / Unpaid badge that flips the status when clicked. */
const StatusToggle = ({ invoice, onToggle }) => {
  const paid = invoice.status === 'paid';
  return (
    <button
      className={`status-toggle ${paid ? 'is-paid' : 'is-unpaid'}`}
      onClick={() => onToggle(invoice)}
      title={`Mark as ${paid ? 'unpaid' : 'paid'}`}
    >
      <span className="dot" />
      {paid ? 'Paid' : 'Unpaid'}
    </button>
  );
};

export default StatusToggle;
