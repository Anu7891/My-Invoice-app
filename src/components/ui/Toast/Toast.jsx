import React from 'react';
import { Check } from 'lucide-react';
import './Toast.css';

/** Small confirmation message at the bottom of the screen. */
const Toast = ({ message }) =>
  message ? (
    <div className="toast" key={message} role="status">
      <span className="toast-icon">
        <Check size={14} strokeWidth={3} />
      </span>
      {message}
    </div>
  ) : null;

export default Toast;
