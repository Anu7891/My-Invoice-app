import * as Items from './items';

const settings = { defaultTruckNo: 'GJ21T5475' };
const a = { id: 'a', title: 'Transport', fromLocation: 'Ichchapore', toLocation: 'Vapi', truckNo: 'GJ21T5475' };
const b = { id: 'b', title: 'Weighing Bill' };
const c = { id: 'c', title: 'Loading' };

describe('items', () => {
  it('copies route and truck from the previous trip when adding', () => {
    const list = Items.addBlank([a], settings, '');
    expect(list).toHaveLength(2);
    expect(list[1]).toMatchObject({ fromLocation: 'Ichchapore', toLocation: 'Vapi', truckNo: 'GJ21T5475' });
  });

  it("uses the client's default From for the first trip", () => {
    const [first] = Items.addFromTemplate([], { title: 'Transport', price: 600 }, settings, 'Ichchapore');
    expect(first).toMatchObject({ title: 'Transport', price: 600, fromLocation: 'Ichchapore' });
  });

  it('keeps quantity in sync with weight', () => {
    const list = Items.updateField([{ ...a, qtyFromWeight: true }], 'a', 'weight', '29065kg');
    expect(list[0].quantity).toBe(29.065);
  });

  it('duplicates right after the original with a new id', () => {
    const list = Items.duplicate([a, b], 'a');
    expect(list.map((i) => i.title)).toEqual(['Transport', 'Transport', 'Weighing Bill']);
    expect(list[1].id).not.toBe('a');
  });

  it('moves and reorders', () => {
    expect(Items.move([a, b, c], 'c', -1).map((i) => i.id)).toEqual(['a', 'c', 'b']);
    expect(Items.move([a, b, c], 'a', -1).map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(Items.reorder([a, b, c], 'a', 'c', true).map((i) => i.id)).toEqual(['b', 'c', 'a']);
    expect(Items.reorder([a, b, c], 'c', 'a', false).map((i) => i.id)).toEqual(['c', 'a', 'b']);
  });

  it('manages custom detail lines', () => {
    let list = Items.addDetail([a], 'a');
    const detailId = list[0].extraDetails[0].id;
    list = Items.updateDetail(list, 'a', detailId, 'label', 'Challan No');
    expect(list[0].extraDetails[0].label).toBe('Challan No');
    expect(Items.removeDetail(list, 'a', detailId)[0].extraDetails).toEqual([]);
  });
});
