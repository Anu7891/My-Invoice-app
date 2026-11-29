import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import './Card.css';

/**
 * Section card with an icon header.
 * `collapsible` makes the header a toggle button; `defaultOpen={false}` starts it closed.
 */
const Card = ({
  icon: Icon,
  title,
  subtitle,
  actions,
  children,
  collapsible = false,
  defaultOpen = true,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const isOpen = !collapsible || open;
  const Head = collapsible ? 'button' : 'div';
  const headProps = collapsible ? { type: 'button', onClick: () => setOpen((o) => !o), 'aria-expanded': open } : {};

  return (
    <section className={`card ${className} ${isOpen ? '' : 'is-closed'}`}>
      <Head className="card-head" {...headProps}>
        {Icon && (
          <span className="card-icon">
            <Icon size={16} />
          </span>
        )}
        <span className="card-titles">
          <span className="card-title">{title}</span>
          {subtitle && <span className="card-subtitle">{subtitle}</span>}
        </span>
        {actions && (
          <span className="card-actions" onClick={(e) => e.stopPropagation()}>
            {actions}
          </span>
        )}
        {collapsible && <ChevronDown className={`chev ${open ? 'up' : ''}`} size={18} />}
      </Head>
      {isOpen && <div className="card-body">{children}</div>}
    </section>
  );
};

export default Card;
