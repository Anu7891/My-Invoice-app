import { itemFromTemplate, makeItem, newId, weightToTons } from './invoice';

// Pure helpers for the list of items on an invoice. Every function returns a new array.

/** Fields a new trip copies from the previous one (usually the same route & truck). */
const carriedOver = (prev) =>
  prev
    ? {
        deliveredTo: prev.deliveredTo,
        deliveryDate: prev.deliveryDate,
        fromLocation: prev.fromLocation,
        toLocation: prev.toLocation,
        truckNo: prev.truckNo,
      }
    : {};

/** Applies the client's default "From" place when the item has none. */
const withDefaultFrom = (item, defaultFrom) =>
  item.fromLocation || !defaultFrom ? item : { ...item, fromLocation: defaultFrom };

export const addFromTemplate = (items, template, settings, defaultFrom) => [
  ...items,
  withDefaultFrom(itemFromTemplate(template, settings, items[items.length - 1]), defaultFrom),
];

export const addBlank = (items, settings, defaultFrom) => [
  ...items,
  withDefaultFrom(makeItem(carriedOver(items[items.length - 1]), settings), defaultFrom),
];

/** Updates one field; keeps quantity in sync with the weight when "quantity from weight" is on. */
export const updateField = (items, id, field, value) =>
  items.map((it) => {
    if (it.id !== id) return it;
    const next = { ...it, [field]: value };
    if ((field === 'weight' || field === 'qtyFromWeight') && next.qtyFromWeight) {
      const tons = weightToTons(next.weight);
      if (tons !== null) next.quantity = tons;
    }
    return next;
  });

export const remove = (items, id) => items.filter((it) => it.id !== id);

export const duplicate = (items, id) => {
  const i = items.findIndex((it) => it.id === id);
  if (i < 0) return items;
  const copy = {
    ...items[i],
    id: newId(),
    extraDetails: (items[i].extraDetails || []).map((d) => ({ ...d, id: newId() })),
  };
  return [...items.slice(0, i + 1), copy, ...items.slice(i + 1)];
};

/** Moves an item one step up (-1) or down (+1). */
export const move = (items, id, dir) => {
  const i = items.findIndex((it) => it.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return items;
  const next = [...items];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

/** Drag & drop: puts `fromId` before (or after) `overId`. */
export const reorder = (items, fromId, overId, after) => {
  if (fromId === overId) return items;
  const fromIdx = items.findIndex((it) => it.id === fromId);
  if (fromIdx < 0 || !items.some((it) => it.id === overId)) return items;
  const next = [...items];
  const [moved] = next.splice(fromIdx, 1);
  const toIdx = next.findIndex((it) => it.id === overId) + (after ? 1 : 0);
  next.splice(toIdx, 0, moved);
  return next;
};

// ---- custom detail lines ("Challan No: 123") ----
const mapDetails = (items, id, fn) =>
  items.map((it) => (it.id === id ? { ...it, extraDetails: fn(it.extraDetails || []) } : it));

export const addDetail = (items, id) => mapDetails(items, id, (d) => [...d, { id: newId(), label: '', value: '' }]);

export const updateDetail = (items, id, detailId, key, value) =>
  mapDetails(items, id, (d) => d.map((x) => (x.id === detailId ? { ...x, [key]: value } : x)));

export const removeDetail = (items, id, detailId) => mapDetails(items, id, (d) => d.filter((x) => x.id !== detailId));
