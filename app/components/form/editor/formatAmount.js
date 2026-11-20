import { formatNumber } from '../../../../helpers/formatNumber';
import { normalizeFraction } from '../../../../helpers/money.js';

export const safeCurrencyFraction = normalizeFraction;

export function formatAmount(value, currency = {}) {
  const amount = Number(value);
  return formatNumber(
    Number.isFinite(amount) ? amount : 0,
    safeCurrencyFraction(currency.fraction),
    currency.separator
  );
}
