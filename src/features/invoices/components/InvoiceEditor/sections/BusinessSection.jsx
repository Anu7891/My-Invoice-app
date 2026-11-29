import React from 'react';
import { Landmark } from 'lucide-react';
import Card from 'components/ui/Card';
import Field from 'components/ui/Field';

/** This invoice's copy of the business, bank and signature details (defaults come from Settings). */
const BusinessSection = ({ bind, onOpenSettings }) => (
  <Card
    icon={Landmark}
    title="Your business, bank & signature"
    subtitle="Pre-filled from Settings · changes apply to this invoice only"
    collapsible
    defaultOpen={false}
  >
    <Field label="Business name">
      <input type="text" {...bind('companyName')} />
    </Field>
    <Field label="Address">
      <textarea rows="3" {...bind('companyAddress')} />
    </Field>
    <div className="grid-2">
      <Field label="PAN">
        <input type="text" {...bind('panNumber')} />
      </Field>
      <Field label="Phone">
        <input type="text" inputMode="tel" {...bind('phoneNumber')} />
      </Field>
    </div>
    <Field label="Email">
      <input type="email" {...bind('email')} />
    </Field>
    <Field label="Bank">
      <input type="text" {...bind('bankName')} />
    </Field>
    <div className="grid-2">
      <Field label="Account number">
        <input type="text" {...bind('accountNumber')} />
      </Field>
      <Field label="IFSC">
        <input type="text" {...bind('ifscCode')} />
      </Field>
      <Field label="Signature name">
        <input type="text" {...bind('signatureName')} />
      </Field>
      <Field label="Signature date">
        <input type="date" {...bind('signatureDate')} />
      </Field>
    </div>
    <button className="link-btn" onClick={() => onOpenSettings('business')}>
      Change the defaults in Settings →
    </button>
  </Card>
);

export default BusinessSection;
