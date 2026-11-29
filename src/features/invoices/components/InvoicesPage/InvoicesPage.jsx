import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  FileText,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import './InvoicesPage.css';
import { calcTotals, formatCurrency, formatDate, todayISO } from 'features/invoices/lib/invoice';

const SYNC_TEXT = {
  synced: 'Synced to cloud',
  pending: 'Saving to cloud…',
  connecting: 'Connecting…',
  offline: 'Offline — will sync when online',
  error: 'Cloud error — saved on this device',
  local: 'Saved on this device only',
};

/** Cloud database status / sign-in card. */
export const CloudCard = ({ cloud, sync, compact }) => {
  if (!cloud.configured) {
    return (
      <div className="cloud-card is-off">
        <CloudOff size={18} />
        <div>
          <strong>Saved on this device only</strong>
          <span>
            Connect the free cloud database (Firebase) to see your invoices on phone &amp; computer — see README →
            "Cloud database".
          </span>
        </div>
      </div>
    );
  }
  if (!cloud.user) {
    return (
      <div className="cloud-card">
        <Cloud size={18} />
        <div>
          <strong>Sign in to save invoices in the cloud</strong>
          <span>Free · private to your Google account · same data on phone and computer.</span>
          {cloud.error && <span className="cloud-error">{cloud.error}</span>}
        </div>
        <button className="btn" onClick={cloud.signIn} disabled={!cloud.ready}>
          Sign in with Google
        </button>
      </div>
    );
  }
  return (
    <div className={`cloud-card is-on ${compact ? 'compact' : ''}`}>
      {sync === 'synced' ? (
        <CheckCircle2 size={18} />
      ) : sync === 'error' ? (
        <CloudOff size={18} />
      ) : (
        <RefreshCw size={18} className={sync === 'pending' || sync === 'connecting' ? 'spin' : ''} />
      )}
      <div>
        <strong>{SYNC_TEXT[sync] || 'Cloud'}</strong>
        <span>{cloud.user.email}</span>
      </div>
      <button className="btn btn-ghost btn-sm" onClick={cloud.signOut}>
        <LogOut />
        Sign out
      </button>
    </div>
  );
};

const InvoicesPage = ({ invoices, currentId, onEdit, onDuplicate, onDelete, onTogglePaid, onNew, cloud, sync }) => {
  const [q, setQ] = useState('');
  const [client, setClient] = useState('');
  const [status, setStatus] = useState('all');

  const rows = useMemo(() => invoices.map((inv) => ({ inv, total: calcTotals(inv).total })), [invoices]);

  const clientNames = useMemo(
    () => Array.from(new Set(invoices.map((i) => i.clientName).filter(Boolean))).sort(),
    [invoices]
  );

  const month = todayISO().slice(0, 7);
  const stats = useMemo(() => {
    const sum = (list) => list.reduce((s, r) => s + r.total, 0);
    const unpaid = rows.filter((r) => r.inv.status !== 'paid');
    const thisMonth = rows.filter((r) => (r.inv.invoiceDate || '').startsWith(month));
    return {
      all: sum(rows),
      unpaid: sum(unpaid),
      unpaidCount: unpaid.length,
      month: sum(thisMonth),
      monthCount: thisMonth.length,
    };
  }, [rows, month]);

  const needle = q.trim().toLowerCase();
  const shown = rows
    .filter(({ inv }) => !client || inv.clientName === client)
    .filter(({ inv }) => status === 'all' || (status === 'paid' ? inv.status === 'paid' : inv.status !== 'paid'))
    .filter(({ inv }) => {
      if (!needle) return true;
      return [
        inv.invoiceNumber,
        inv.clientName,
        ...inv.items.map((i) => `${i.title} ${i.truckNo} ${i.fromLocation} ${i.toLocation}`),
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    })
    .sort(
      (a, b) =>
        (b.inv.invoiceDate || '').localeCompare(a.inv.invoiceDate || '') ||
        (b.inv.invoiceNumber || '').localeCompare(a.inv.invoiceNumber || '')
    );

  const confirmDelete = (inv) => {
    if (window.confirm(`Delete invoice ${inv.invoiceNumber}? This cannot be undone.`)) onDelete(inv);
  };

  const StatusBadge = ({ inv }) => (
    <button
      className={`status-toggle ${inv.status === 'paid' ? 'is-paid' : 'is-unpaid'}`}
      onClick={() => onTogglePaid(inv)}
      title={`Mark as ${inv.status === 'paid' ? 'unpaid' : 'paid'}`}
    >
      <span className="dot" />
      {inv.status === 'paid' ? 'Paid' : 'Unpaid'}
    </button>
  );

  return (
    <div className="inv-page">
      <div className="inv-header">
        <div>
          <h2>Invoices</h2>
          <p>{invoices.length} saved · click an invoice to edit it</p>
        </div>
        <button className="btn" onClick={onNew}>
          <Plus />
          New invoice
        </button>
      </div>

      <CloudCard cloud={cloud} sync={sync} />

      <div className="inv-stats">
        <div className="inv-stat">
          <span>Total billed</span>
          <strong className="tnum">{formatCurrency(stats.all)}</strong>
          <small>
            {invoices.length} invoice{invoices.length === 1 ? '' : 's'}
          </small>
        </div>
        <div className="inv-stat">
          <span>This month</span>
          <strong className="tnum">{formatCurrency(stats.month)}</strong>
          <small>
            {stats.monthCount} invoice{stats.monthCount === 1 ? '' : 's'}
          </small>
        </div>
        <div className="inv-stat is-warning">
          <span>Unpaid</span>
          <strong className="tnum">{formatCurrency(stats.unpaid)}</strong>
          <small>
            {stats.unpaidCount} invoice{stats.unpaidCount === 1 ? '' : 's'}
          </small>
        </div>
      </div>

      <div className="inv-panel">
        <div className="inv-filters">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search number, client, truck, place…"
            />
          </div>
          <select value={client} onChange={(e) => setClient(e.target.value)} aria-label="Client">
            <option value="">All clients</option>
            {clientNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <div className="segmented" role="tablist">
            {[
              ['all', 'All'],
              ['unpaid', 'Unpaid'],
              ['paid', 'Paid'],
            ].map(([k, label]) => (
              <button key={k} className={status === k ? 'active' : ''} onClick={() => setStatus(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="inv-empty">
            <div className="empty-icon">
              <FileText size={22} />
            </div>
            <strong>No saved invoices yet</strong>
            <span>
              Create an invoice and press <b>Save</b> — it will appear here.
            </span>
            <button className="btn" onClick={onNew}>
              <Plus />
              New invoice
            </button>
          </div>
        ) : shown.length === 0 ? (
          <div className="inv-empty">
            <strong>No invoices match</strong>
            <span>Try a different search or filter.</span>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Client</th>
                  <th>Date</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th className="actions-col" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {shown.map(({ inv, total }) => (
                  <tr key={inv.id} className={inv.id === currentId ? 'is-current' : ''} onClick={() => onEdit(inv)}>
                    <td>
                      <div className="cell-main">{inv.invoiceNumber}</div>
                      <div className="cell-sub">
                        {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
                        {inv.id === currentId ? ' · open in editor' : ''}
                      </div>
                    </td>
                    <td>
                      <div className="cell-main ellipsis">{inv.clientName || '—'}</div>
                      <div className="cell-sub ellipsis">
                        {Array.from(new Set(inv.items.map((i) => i.toLocation).filter(Boolean))).join(', ') || ' '}
                      </div>
                    </td>
                    <td>
                      <div className="cell-main">{formatDate(inv.invoiceDate)}</div>
                      <div className="cell-sub">Due {formatDate(inv.dueDate)}</div>
                    </td>
                    <td className="num">
                      <span className="cell-main tnum">{formatCurrency(total)}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <StatusBadge inv={inv} />
                    </td>
                    <td className="actions-col" onClick={(e) => e.stopPropagation()}>
                      <div className="row-actions">
                        <button className="btn btn-light btn-sm" onClick={() => onEdit(inv)}>
                          <Pencil />
                          Edit
                        </button>
                        <button
                          className="tool"
                          onClick={() => onDuplicate(inv)}
                          title="Duplicate as a new invoice"
                          aria-label="Duplicate"
                        >
                          <Copy size={16} />
                        </button>
                        <button
                          className="tool tool-danger"
                          onClick={() => confirmDelete(inv)}
                          title="Delete"
                          aria-label="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Phone cards */}
            <ul className="inv-cards">
              {shown.map(({ inv, total }) => (
                <li key={inv.id} className={`inv-card ${inv.id === currentId ? 'is-current' : ''}`}>
                  <button className="inv-card-main" onClick={() => onEdit(inv)}>
                    <div className="inv-card-top">
                      <strong>{inv.invoiceNumber}</strong>
                      <span className="tnum amount">{formatCurrency(total)}</span>
                    </div>
                    <div className="inv-card-client">{inv.clientName || 'No client'}</div>
                    <div className="inv-card-meta">
                      {formatDate(inv.invoiceDate)} · {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
                    </div>
                  </button>
                  <div className="inv-card-actions">
                    <StatusBadge inv={inv} />
                    <div className="row-actions">
                      <button className="tool" onClick={() => onDuplicate(inv)} aria-label="Duplicate">
                        <Copy size={18} />
                      </button>
                      <button className="tool tool-danger" onClick={() => confirmDelete(inv)} aria-label="Delete">
                        <Trash2 size={18} />
                      </button>
                      <button className="btn btn-light btn-sm" onClick={() => onEdit(inv)}>
                        <Pencil />
                        Edit
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default InvoicesPage;
