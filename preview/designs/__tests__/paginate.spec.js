import { paginate } from '../paginate.mjs';

/** Sheets with a fixed room: `full` lines, or `last` lines above the totals. */
const room = (full, last) => (from, count, isLast) =>
  count <= (isLast ? last : full);

describe('paginate', () => {
  it('keeps a short document on one sheet', () => {
    expect(paginate(3, room(10, 6))).toEqual([3]);
  });

  it('fills each sheet and keeps every line', () => {
    expect(paginate(25, room(10, 6))).toEqual([10, 10, 5]);
  });

  it('leaves a line for the sheet with the totals', () => {
    expect(paginate(10, room(10, 6))).toEqual([9, 1]);
  });

  it('gives a line that is taller than a sheet its own sheet', () => {
    const fits = (from, count, isLast) => from > 0 && count <= (isLast ? 6 : 9);
    expect(paginate(3, fits)).toEqual([1, 2]);
  });

  it('puts the totals on a sheet without lines when nothing fits beside them', () => {
    expect(paginate(1, () => false)).toEqual([1, 0]);
  });

  it('makes one sheet for a document without lines', () => {
    expect(paginate(0, () => false)).toEqual([0]);
  });
});
