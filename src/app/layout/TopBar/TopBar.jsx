import React from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FileText,
  FolderOpen,
  PencilLine,
  Plus,
  Printer,
  Save,
  Settings as SettingsIcon,
  Users,
} from 'lucide-react';
import { formatCurrency } from 'features/invoices/lib/invoice';
import StatusPill from './StatusPill';
import './TopBar.css';

/** Desktop header: current invoice, totals, navigation and main actions. On phones it shows a compact version. */
const TopBar = ({
  invoice,
  total,
  stats,
  isSaved,
  isDirty,
  page,
  invoiceCount,
  cloud,
  sync,
  showScan,
  onNavigate,
  onOpenClients,
  onOpenSettings,
  onScan,
  onPrint,
  onExport,
  onNew,
  onSave,
}) => {
  const signedIn = Boolean(cloud.user);
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="logo" aria-hidden="true">
          <FileText size={18} strokeWidth={2.2} />
        </div>
        <div className="doc-title">
          <div className="doc-title-row">
            <h1>{invoice.invoiceNumber || 'Untitled invoice'}</h1>
            <StatusPill isSaved={isSaved} isDirty={isDirty} />
          </div>
          <div className="doc-sub">
            {invoice.clientName || 'No client selected'}
            <span className="sep">·</span>
            <span className="tnum">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      <div className="topbar-stats">
        <div className="stat">
          <span>This month</span>
          <strong className="tnum">{formatCurrency(stats.monthTotal)}</strong>
        </div>
        <div className="stat">
          <span>Unpaid ({stats.unpaidCount})</span>
          <strong className="tnum">{formatCurrency(stats.unpaidTotal)}</strong>
        </div>
      </div>

      <nav className="topbar-actions" aria-label="Actions">
        <div className="nav-tabs hide-mobile" role="tablist">
          <button
            role="tab"
            aria-selected={page === 'editor'}
            className={page === 'editor' ? 'active' : ''}
            onClick={() => onNavigate('editor')}
          >
            <PencilLine />
            Editor
          </button>
          <button
            role="tab"
            aria-selected={page === 'invoices'}
            className={page === 'invoices' ? 'active' : ''}
            onClick={() => onNavigate('invoices')}
          >
            <FolderOpen />
            Invoices{invoiceCount > 0 && <span className="count">{invoiceCount}</span>}
          </button>
        </div>
        <button
          type="button"
          className={`sync-dot hide-mobile sync-${signedIn ? sync : 'local'}`}
          title={signedIn ? `Cloud: ${sync}` : 'Saved on this device only'}
          aria-label="Cloud sync status"
          onClick={() => onNavigate('invoices')}
        >
          {signedIn && sync !== 'error' ? <Cloud size={16} /> : <CloudOff size={16} />}
        </button>
        <button className="btn btn-ghost hide-mobile" onClick={onOpenClients}>
          <Users />
          Clients
        </button>
        <button
          className="btn btn-ghost btn-icon hide-mobile"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <SettingsIcon />
        </button>
        <span className="divider hide-mobile" />
        {showScan && (
          <button className="btn btn-light hide-mobile" onClick={onScan}>
            📷 Scan
          </button>
        )}
        <button className="btn btn-light hide-mobile" onClick={onPrint} title="Print, or choose 'Save as PDF'">
          <Printer />
          Print
        </button>
        <button className="btn btn-light hide-mobile" onClick={onExport} title="Download as an HTML file">
          <Download />
          Export
        </button>
        <button className="btn btn-light btn-icon-mobile" onClick={onNew} title="New invoice" aria-label="New invoice">
          <Plus />
          <span className="hide-mobile">New</span>
        </button>
        <button className="btn hide-mobile" onClick={onSave} title="Save (Ctrl+S)">
          <Save />
          Save<span className="kbd">Ctrl S</span>
        </button>
      </nav>
    </header>
  );
};

export default TopBar;
