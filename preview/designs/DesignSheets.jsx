import React, { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { designOf } from './index.js';
import { fromInvoice } from './fromInvoice';
import { measured } from './measure.mjs';
import { sheets } from './sheets.mjs';

let pending = Promise.resolve();
/** Resolves when the page breaks of the design on the screen are final. The PDF window waits for it. */
export const sheetsSettled = () => pending;

// jsdom has no layout, so there is nothing to measure.
const canMeasure = () => Boolean(Range.prototype.getClientRects);

/** An invoice in one of the designs of this folder: one <article class="paper"> for each sheet. */
export default function DesignSheets({ invoice, configs, profile, UILang }) {
  const name = configs.template;
  const id = invoice._id;
  const doc = useMemo(() => {
    const m = fromInvoice(invoice, configs, profile, {
      uiLanguage: UILang,
    });
    // The first view, before the page breaks are known: all lines on one sheet.
    return { name, m, html: sheets(name, designOf(name), m, [m.rows.length]) };
  }, [name, invoice, configs, profile, UILang]);
  const [settled, setSettled] = useState(null);

  useEffect(() => {
    if (!canMeasure()) return undefined;
    let current = true;
    const { m } = doc;
    const design = designOf(name);
    const run = async () => {
      const { html } = await measured(name, design, m);
      if (current) flushSync(() => setSettled({ name, id, html }));
    };
    pending = run().catch(error => {
      console.error('Page breaks failed', error);
      if (current) setSettled(null);
    });
    return () => {
      current = false;
    };
  }, [doc, name, id]);

  // While a change is measured, the last good sheets stay, so the preview does not jump.
  const html =
    settled?.name === name && settled.id === id ? settled.html : doc.html;
  return (
    <div
      className="design-sheets"
      dangerouslySetInnerHTML={{ __html: html.join('') }}
    />
  );
}
