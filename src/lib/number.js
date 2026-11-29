/** Parses user-typed numbers like "1,250.50" safely. Returns 0 for anything invalid. */
export const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};
