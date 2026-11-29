import React from 'react';
import { CheckCircle2, Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react';
import './CloudCard.css';

const SYNC_TEXT = {
  synced: 'Synced to cloud',
  pending: 'Saving to cloud…',
  connecting: 'Connecting…',
  offline: 'Offline — will sync when online',
  error: 'Cloud error — saved on this device',
  local: 'Saved on this device only',
};

/** Cloud database status / sign-in card. */
const CloudCard = ({ cloud, sync, compact }) => {
  if (cloud.demo) {
    return (
      <div className="cloud-card is-off">
        <CloudOff size={18} />
        <div>
          <strong>Demo mode</strong>
          <span>Sample data saved in this browser only. Open the app without “?demo” to use your own data.</span>
        </div>
      </div>
    );
  }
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

export default CloudCard;
