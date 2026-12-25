import React from 'react';

// The paper is left to right in every language. An Urdu label next to a bare
// value reorders the value ("123-456-789" prints as "789-456-123", and "10%"
// loses its % sign). The outer isolate reads in the direction of the label,
// and the inner one keeps the value together.
function Isolated({ label, value }) {
  return (
    <bdi>
      {label}
      <bdi>{value}</bdi>
    </bdi>
  );
}

// "Label: value" with the colon style of the PDF language
// (for example "Date d’émission : …" in French, "创建日期：…" in Chinese).
// The value is last in every language (i18n/__tests__/locales.spec.js).
export function labelled(t, lng, key, value) {
  const label = t('preview:common:labelled', {
    lng,
    label: t(key, { lng }),
    value: '',
  });
  return <Isolated label={label} value={value} />;
}

export function withRate(label, rate) {
  return <Isolated label={`${label} `} value={`${rate}%`} />;
}

// The label of category Z already contains its rate ("VAT 0 %").
export function taxLabel(t, lng, { category, rate }) {
  const label = t(`preview:tax:category:${category}`, { lng });
  return category === 'Z' ? label : withRate(label, rate);
}

export function bankLine(t, lng, { iban, bic, accountName }) {
  const value = [iban, bic && `/ ${bic}`, accountName && `(${accountName})`]
    .filter(Boolean)
    .join(' ');
  return labelled(t, lng, 'preview:einvoice:bank', value);
}
