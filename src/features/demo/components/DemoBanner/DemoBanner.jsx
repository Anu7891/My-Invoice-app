import React from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { clearAllData } from 'services/storage';
import './DemoBanner.css';

const exitDemo = () => {
  window.location.href = window.location.pathname;
};

const resetDemo = () => {
  clearAllData();
  window.location.reload();
};

/** Shown at the top in demo mode (`?demo`). */
const DemoBanner = () => (
  <div className="demo-banner" role="note">
    <Sparkles size={16} />
    <span>
      <strong>Demo mode</strong> — sample data for a fictional transport company. Changes stay in this browser only.
    </span>
    <div className="demo-actions">
      <button className="btn btn-sm btn-ghost" onClick={resetDemo}>
        <RotateCcw />
        Reset
      </button>
      <button className="btn btn-sm btn-light" onClick={exitDemo}>
        <X />
        Exit demo
      </button>
    </div>
  </div>
);

export default DemoBanner;
