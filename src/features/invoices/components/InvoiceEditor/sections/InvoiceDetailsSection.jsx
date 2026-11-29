import React from 'react';
import { Hash } from 'lucide-react';
import Card from 'components/ui/Card';
import Field from 'components/ui/Field';

/** Invoice number, dates and tax rate. */
const InvoiceDetailsSection = ({ invoice, bind, settings, onInvoiceDateChange }) => (
  <Card icon={Hash} title="Invoice details" subtitle="Number, dates and tax">
    <div className="grid-2 keep-2">
      <Field label="Invoice number">
        <input type="text" {...bind('invoiceNumber')} />
      </Field>
      <Field label="Invoice date">
        <input type="date" value={invoice.invoiceDate} onChange={(e) => onInvoiceDateChange(e.target.value)} />
      </Field>
      <Field label="Due date" hint={settings.dueDays ? `Auto: ${settings.dueDays} days after invoice date` : null}>
        <input type="date" {...bind('dueDate')} />
      </Field>
      <Field label={`${settings.taxLabel || 'Tax'} rate`}>
        <div className="input-affix">
          <input type="number" min="0" step="0.01" inputMode="decimal" {...bind('taxRate')} placeholder="0" />
          <span>%</span>
        </div>
      </Field>
    </div>
  </Card>
);

export default InvoiceDetailsSection;
