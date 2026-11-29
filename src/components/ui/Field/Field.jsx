import React from 'react';
import './Field.css';

/** Label + control + optional hint. */
const Field = ({ label, hint, children, className = '' }) => (
  <div className={`form-group ${className}`}>
    <label>{label}</label>
    {children}
    {hint && <div className="field-hint">{hint}</div>}
  </div>
);

export default Field;
