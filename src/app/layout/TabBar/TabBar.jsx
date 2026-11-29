import React from 'react';
import { Eye, FolderOpen, MoreHorizontal, PencilLine, Users } from 'lucide-react';
import './TabBar.css';

/** Bottom navigation on phones. `view` is 'edit' | 'preview' | 'invoices'. */
const TabBar = ({ view, invoiceCount, onChange, onOpenClients, onOpenMore }) => (
  <nav className="tabbar" aria-label="Main">
    <button className={view === 'edit' ? 'active' : ''} onClick={() => onChange('edit')}>
      <PencilLine />
      <span>Edit</span>
    </button>
    <button className={view === 'preview' ? 'active' : ''} onClick={() => onChange('preview')}>
      <Eye />
      <span>Preview</span>
    </button>
    <button className={view === 'invoices' ? 'active' : ''} onClick={() => onChange('invoices')}>
      <FolderOpen />
      <span>Invoices</span>
      {invoiceCount > 0 && <i className="tab-badge">{invoiceCount}</i>}
    </button>
    <button onClick={onOpenClients}>
      <Users />
      <span>Clients</span>
    </button>
    <button onClick={onOpenMore}>
      <MoreHorizontal />
      <span>More</span>
    </button>
  </nav>
);

export default TabBar;
