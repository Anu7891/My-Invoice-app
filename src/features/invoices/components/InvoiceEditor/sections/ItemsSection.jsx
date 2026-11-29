import React, { useState } from 'react';
import { Package, Plus, Settings2 } from 'lucide-react';
import Card from 'components/ui/Card';
import * as Items from 'features/invoices/lib/items';
import { priceOptions } from 'features/invoices/lib/invoice';
import ItemCard from './ItemCard';
import useItemDrag from './useItemDrag';
import './ItemsSection.css';

/** The list of items/trips with quick-add buttons. */
const ItemsSection = ({
  items,
  setItems,
  settings,
  itemTemplates,
  defaultFrom,
  onSaveTemplate,
  onOpenSettings,
  onOpenScan,
}) => {
  const [collapsed, setCollapsed] = useState({});
  const drag = useItemDrag((from, over, after) => setItems((list) => Items.reorder(list, from, over, after)));

  const prices = priceOptions(settings);
  const locations = Array.isArray(settings.locations) ? settings.locations : [];
  const templateTitles = new Set(itemTemplates.map((t) => t.title.toLowerCase()));

  const allCollapsed = items.length > 0 && items.every((it) => collapsed[it.id]);
  const toggleAll = () => setCollapsed(allCollapsed ? {} : Object.fromEntries(items.map((it) => [it.id, true])));

  const on = {
    change: (id, field, value) => setItems((list) => Items.updateField(list, id, field, value)),
    move: (id, dir) => setItems((list) => Items.move(list, id, dir)),
    duplicate: (id) => setItems((list) => Items.duplicate(list, id)),
    remove: (id) => setItems((list) => Items.remove(list, id)),
    toggle: (id) => setCollapsed((c) => ({ ...c, [id]: !c[id] })),
    addDetail: (id) => setItems((list) => Items.addDetail(list, id)),
    updateDetail: (id, detailId, key, value) => setItems((list) => Items.updateDetail(list, id, detailId, key, value)),
    removeDetail: (id, detailId) => setItems((list) => Items.removeDetail(list, id, detailId)),
    saveTemplate: onSaveTemplate,
  };

  return (
    <Card
      icon={Package}
      title="Items"
      subtitle={`${items.length} item${items.length === 1 ? '' : 's'}`}
      className="card-items"
      actions={
        items.length > 1 && (
          <button className="btn btn-ghost btn-sm" onClick={toggleAll}>
            {allCollapsed ? 'Expand all' : 'Collapse all'}
          </button>
        )
      }
    >
      {items.length === 0 && (
        <div className="empty">
          <div className="empty-icon">
            <Package size={22} />
          </div>
          <strong>No items yet</strong>
          <span>Add a trip with one of the buttons below{onOpenScan ? ', or scan a slip' : ''}.</span>
        </div>
      )}

      <div className="item-list">
        {items.map((item, index) => (
          <ItemCard
            key={item.id}
            item={item}
            index={index}
            count={items.length}
            collapsed={!!collapsed[item.id]}
            isDragging={drag.draggingId === item.id}
            dropPosition={drag.dropPosition(item.id)}
            locations={locations}
            prices={prices}
            canSaveTemplate={Boolean(item.title.trim()) && !templateTitles.has(item.title.trim().toLowerCase())}
            drag={drag}
            on={on}
          />
        ))}
      </div>

      <div className="add-bar">
        <span className="add-label">Add</span>
        {onOpenScan && (
          <button className="btn btn-light btn-sm" onClick={onOpenScan}>
            📷 From photo
          </button>
        )}
        {itemTemplates.map((t) => (
          <button
            key={t.id}
            className="btn btn-light btn-sm"
            onClick={() => setItems((list) => Items.addFromTemplate(list, t, settings, defaultFrom))}
            title={`₹${t.price}${t.isFixedPrice ? ' fixed' : ' per unit'}`}
          >
            <Plus />
            {t.title}
          </button>
        ))}
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setItems((list) => Items.addBlank(list, settings, defaultFrom))}
        >
          <Plus />
          Blank
        </button>
        <button
          className="btn btn-ghost btn-sm btn-icon"
          onClick={() => onOpenSettings('items')}
          title="Edit quick-add buttons"
          aria-label="Edit quick-add buttons"
        >
          <Settings2 />
        </button>
      </div>
    </Card>
  );
};

export default ItemsSection;
