import React from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Copy, GripVertical, Plus, Trash2, Truck, X } from 'lucide-react';
import Field from 'components/ui/Field';
import SelectOrCustom from 'components/ui/SelectOrCustom';
import { formatCurrency, formatDate, itemAmount } from 'features/invoices/lib/invoice';
import './ItemCard.css';

/** One line on the invoice (usually a trip). All changes go through `on.*` callbacks. */
const ItemCard = ({
  item,
  index,
  count,
  collapsed,
  dropPosition,
  isDragging,
  locations,
  prices,
  canSaveTemplate,
  drag,
  on,
}) => {
  const meta = [
    item.truckNo,
    item.deliveryDate && formatDate(item.deliveryDate),
    [item.fromLocation, item.toLocation].filter(Boolean).join(' → '),
  ]
    .filter(Boolean)
    .join(' · ');
  const set = (field) => (value) => on.change(item.id, field, value);
  const setFromInput =
    (field, transform = (v) => v) =>
    (e) =>
      on.change(item.id, field, transform(e.target.value));

  return (
    <article
      className={`item${collapsed ? ' is-collapsed' : ''}${isDragging ? ' is-dragging' : ''}${dropPosition ? ` drop-${dropPosition}` : ''}`}
      {...drag.targetProps(item.id)}
    >
      <header className="item-head">
        <span className="drag-handle" title="Drag to reorder" {...drag.handleProps(item.id)}>
          <GripVertical size={16} />
        </span>
        <span className="item-index">{index + 1}</span>
        <button type="button" className="item-summary" onClick={() => on.toggle(item.id)} aria-expanded={!collapsed}>
          <span className="item-name">{item.title || 'Untitled item'}</span>
          {meta && <span className="item-meta">{meta}</span>}
        </button>
        <span className="item-amount tnum">{formatCurrency(itemAmount(item))}</span>
        <div className="item-tools">
          <button
            className="tool"
            onClick={() => on.move(item.id, -1)}
            disabled={index === 0}
            title="Move up"
            aria-label="Move up"
          >
            <ArrowUp size={16} />
          </button>
          <button
            className="tool"
            onClick={() => on.move(item.id, 1)}
            disabled={index === count - 1}
            title="Move down"
            aria-label="Move down"
          >
            <ArrowDown size={16} />
          </button>
          <button className="tool" onClick={() => on.duplicate(item.id)} title="Duplicate" aria-label="Duplicate">
            <Copy size={16} />
          </button>
          <button className="tool tool-danger" onClick={() => on.remove(item.id)} title="Remove" aria-label="Remove">
            <Trash2 size={16} />
          </button>
          <button
            className="tool"
            onClick={() => on.toggle(item.id)}
            title={collapsed ? 'Expand' : 'Collapse'}
            aria-label="Toggle details"
          >
            <ChevronDown size={18} className={`chev ${collapsed ? '' : 'up'}`} />
          </button>
        </div>
      </header>

      {!collapsed && (
        <div className="item-body">
          <Field label="Item">
            <input
              type="text"
              list="dl-titles"
              value={item.title}
              onChange={setFromInput('title')}
              placeholder="e.g. Transport, Weighing Bill"
            />
          </Field>

          <div className="subsection">
            <div className="subsection-title">
              <Truck size={14} />
              Trip details <span>· blank fields are hidden on the invoice</span>
            </div>
            <div className="grid-2">
              <Field label="From">
                <SelectOrCustom
                  value={item.fromLocation}
                  options={locations}
                  emptyLabel="Select place"
                  placeholder="Type a place"
                  onChange={set('fromLocation')}
                />
              </Field>
              <Field label="To">
                <SelectOrCustom
                  value={item.toLocation}
                  options={locations}
                  emptyLabel="Select place"
                  placeholder="Type a place"
                  onChange={set('toLocation')}
                />
              </Field>
              <Field label="Delivered to">
                <input
                  type="text"
                  list="dl-delivered"
                  value={item.deliveredTo}
                  onChange={setFromInput('deliveredTo')}
                  placeholder="e.g. Saturn Godown"
                />
              </Field>
              <Field label="Delivery date">
                <input type="date" value={item.deliveryDate} onChange={setFromInput('deliveryDate')} />
              </Field>
              <Field label="Truck no.">
                <input
                  type="text"
                  list="dl-trucks"
                  value={item.truckNo}
                  onChange={setFromInput('truckNo', (v) => v.toUpperCase())}
                />
              </Field>
              <Field label="Weight">
                <input type="text" value={item.weight} onChange={setFromInput('weight')} placeholder="e.g. 29065kg" />
              </Field>
            </div>

            {(item.extraDetails || []).map((d) => (
              <div key={d.id} className="extra-row">
                <input
                  type="text"
                  list="dl-labels"
                  value={d.label}
                  onChange={(e) => on.updateDetail(item.id, d.id, 'label', e.target.value)}
                  placeholder="Label (e.g. Challan No)"
                  aria-label="Detail label"
                />
                <input
                  type="text"
                  value={d.value}
                  onChange={(e) => on.updateDetail(item.id, d.id, 'value', e.target.value)}
                  placeholder="Value"
                  aria-label="Detail value"
                />
                <button
                  className="tool tool-danger"
                  onClick={() => on.removeDetail(item.id, d.id)}
                  title="Remove line"
                  aria-label="Remove line"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
            <button className="btn btn-ghost btn-sm add-detail" onClick={() => on.addDetail(item.id)}>
              <Plus />
              Add detail
            </button>
          </div>

          <div className="pricing">
            <div className="pricing-switches">
              <label className="switch">
                <input
                  type="checkbox"
                  checked={!!item.qtyFromWeight}
                  onChange={(e) => on.change(item.id, 'qtyFromWeight', e.target.checked)}
                />
                <span className="track" />
                Quantity from weight (tons)
              </label>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={!!item.isFixedPrice}
                  onChange={(e) => on.change(item.id, 'isFixedPrice', e.target.checked)}
                />
                <span className="track" />
                Fixed price
              </label>
            </div>
            <div className="pricing-grid">
              <Field label="Quantity">
                <input
                  type="text"
                  inputMode="decimal"
                  value={item.quantity}
                  onChange={setFromInput('quantity')}
                  placeholder={item.isFixedPrice ? 'Reference only' : '0'}
                />
              </Field>
              <Field label={item.isFixedPrice ? 'Fixed price' : 'Rate (₹)'}>
                <SelectOrCustom
                  numeric
                  value={item.price}
                  options={prices}
                  format={(o) => `₹${o}`}
                  emptyLabel="Select rate"
                  onChange={set('price')}
                  placeholder={item.isFixedPrice ? 'Amount' : 'Type rate'}
                />
              </Field>
              <div className="form-group amount-cell">
                <label>Amount</label>
                <div className="amount-value tnum">{formatCurrency(itemAmount(item))}</div>
              </div>
            </div>
          </div>

          {canSaveTemplate && (
            <div className="row-end">
              <button className="btn btn-ghost btn-sm" onClick={() => on.saveTemplate(item)}>
                <Plus />
                Save as quick-add
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
};

export default ItemCard;
