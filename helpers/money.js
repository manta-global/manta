const MAX_CURRENCY_FRACTION = 8;

function isSupportedFraction(fraction) {
  return (
    Number.isInteger(fraction) &&
    fraction >= 0 &&
    fraction <= MAX_CURRENCY_FRACTION
  );
}

function normalizeFraction(fraction) {
  const n =
    typeof fraction === 'string' && fraction.trim() !== ''
      ? Number(fraction)
      : fraction;
  return isSupportedFraction(n) ? n : 2;
}

function roundMoney(value, fraction = 2) {
  const f = normalizeFraction(fraction);
  if (!Number.isFinite(value)) {
    return 0;
  }
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const scaled = Math.round(Number((abs * 10 ** f).toPrecision(15))) / 10 ** f;
  const result = sign * scaled;
  return Object.is(result, -0) ? 0 : result;
}

export {
  MAX_CURRENCY_FRACTION,
  isSupportedFraction,
  normalizeFraction,
  roundMoney,
};
