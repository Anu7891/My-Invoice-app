import React from 'react';
import { Save } from 'lucide-react';
import { formatCurrency } from 'features/invoices/lib/invoice';
import './SummaryBar.css';

/** Sticky footer with the totals and the Save button. */
const SummaryBar = ({ totals, taxLabel, isSaved, isDirty, onSave }) => (
  <div className="summary-bar">
    <div className="summary-figures">
      <div className="summary-line">
        <span>Subtotal</span>
        <span className="tnum">{formatCurrency(totals.subtotal)}</span>
      </div>
      {totals.taxRate > 0 && (
        <div className="summary-line">
          <span>
            {taxLabel || 'Tax'} {totals.taxRate}%
          </span>
          <span className="tnum">{formatCurrency(totals.tax)}</span>
        </div>
      )}
    </div>
    <div className="summary-total">
      <span>Total</span>
      <strong className="tnum" key={totals.total}>
        {formatCurrency(totals.total)}
      </strong>
    </div>
    <button className="btn btn-lg summary-save" onClick={onSave} disabled={isSaved && !isDirty}>
      <Save />
      {isSaved && !isDirty ? 'Saved' : 'Save'}
    </button>
  </div>
);

export default SummaryBar;
