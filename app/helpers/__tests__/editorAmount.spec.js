import { describe, it, expect } from 'vitest';
import { formatAmount } from '../../components/form/editor/formatAmount';
describe('editor amount display', () => {
  it('formats valid fractions and safely falls back for invalid fractions', () => {
    expect(formatAmount(12.5, { fraction: 2, separator: 'commaDot' })).toBe(
      '12.50'
    );
    expect(formatAmount(12.5, { fraction: -1, separator: 'commaDot' })).toBe(
      '12.50'
    );
    expect(formatAmount(12.5, { fraction: 101, separator: 'commaDot' })).toBe(
      '12.50'
    );
    expect(formatAmount(Infinity, { fraction: 2, separator: 'commaDot' })).toBe(
      '0.00'
    );
  });
});

it.each([
  [0, '0'],
  [2, '0.12'],
  [8, '0.12345678'],
  [9, '0.12'],
  [20, '0.12'],
  [-1, '0.12'],
  [2.5, '0.12'],
  [undefined, '0.12'],
  [null, '0.12'],
])('editor uses arithmetic precision for %s', (fraction, expected) => {
  expect(formatAmount(0.12345678, { fraction, separator: 'commaDot' })).toBe(
    expected
  );
});
