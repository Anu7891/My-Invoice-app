import React, { useState } from 'react';
import { Building2, Pencil, Save, UserPlus } from 'lucide-react';
import Card from 'components/ui/Card';
import Field from 'components/ui/Field';
import './BillToSection.css';

const sameAsSaved = (client, invoice) =>
  client.name === invoice.clientName &&
  client.address === invoice.clientAddress &&
  client.gstNumber === invoice.gstNumber &&
  client.phone === invoice.clientPhone &&
  client.email === invoice.clientEmail;

/** Pick a saved client (shown as a summary) or type a new one. */
const BillToSection = ({ invoice, bind, clients, onSelectClient, onManageClients, onSaveClient }) => {
  const [editing, setEditing] = useState(false);
  const linked = clients.find((c) => c.id === invoice.clientId);
  const showFields = editing || !linked;
  const changed = linked && !sameAsSaved(linked, invoice);

  return (
    <Card
      icon={Building2}
      title="Bill to"
      subtitle={linked ? 'Saved client' : 'New client'}
      actions={
        <button className="btn btn-ghost btn-sm" onClick={onManageClients}>
          Manage
        </button>
      }
    >
      <Field label="Client">
        <select
          value={invoice.clientId || ''}
          onChange={(e) => {
            onSelectClient(e.target.value);
            setEditing(false);
          }}
        >
          <option value="">+ New client (type details)</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      {linked && !editing && (
        <div className="client-summary">
          <div className="client-avatar">{(invoice.clientName || '?').trim().charAt(0).toUpperCase()}</div>
          <div className="client-info">
            <strong>{invoice.clientName}</strong>
            <span className="pre">{invoice.clientAddress}</span>
            <span className="client-meta">
              {[invoice.gstNumber, invoice.clientPhone, invoice.clientEmail].filter(Boolean).join(' · ')}
            </span>
            {linked.defaultFrom && <span className="badge badge-brand">Trips from {linked.defaultFrom}</span>}
          </div>
          <button className="btn btn-light btn-sm" onClick={() => setEditing(true)}>
            <Pencil />
            Edit
          </button>
        </div>
      )}

      {showFields && (
        <div className="client-fields">
          <Field label="Client name">
            <input type="text" {...bind('clientName')} placeholder="Company name" />
          </Field>
          <Field label="Address">
            <textarea rows="3" {...bind('clientAddress')} />
          </Field>
          <div className="grid-2">
            <Field label="GST number">
              <input type="text" {...bind('gstNumber')} />
            </Field>
            <Field label="Phone">
              <input type="text" inputMode="tel" {...bind('clientPhone')} />
            </Field>
          </div>
          <Field label="Email">
            <input type="email" {...bind('clientEmail')} />
          </Field>
          <div className="row-end">
            {linked && (
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>
                Done
              </button>
            )}
            {changed && (
              <button className="btn btn-light btn-sm" onClick={() => onSaveClient(true)}>
                <Save />
                Update saved client
              </button>
            )}
            {!linked && invoice.clientName.trim() && (
              <button className="btn btn-light btn-sm" onClick={() => onSaveClient(false)}>
                <UserPlus />
                Save to clients
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
};

export default BillToSection;
