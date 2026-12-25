import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from 'cn';
import i18n from '../../../i18n/i18n';
import { DESIGN_IDS } from '../../../preview/designs/catalog.mjs';
import { InvoiceTemplate } from '../../../preview/templates';
import ErrorBoundary from '../shared/ErrorBoundary';

const PAPER_WIDTH = 794;
const PAPER_HEIGHT = 1123;

// The A4 sheets of the invoice, scaled down to fit the width of their container.
export default function InvoicePaper({
  invoice,
  configs,
  profile,
  UILang,
  resetKey,
}) {
  const { t } = useTranslation();
  const containerRef = useRef(null);
  const paperRef = useRef(null);
  const [width, setWidth] = useState(PAPER_WIDTH);
  const [height, setHeight] = useState(PAPER_HEIGHT);
  const [overflow, setOverflow] = useState(false);
  const isDesign = DESIGN_IDS.has(configs?.template);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(entries => {
      setWidth(entries[0]?.contentRect?.width ?? PAPER_WIDTH);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const paper = paperRef.current;
    if (!paper) return undefined;
    // A design breaks into sheets, so the height follows them. Minimal and Business show one sheet and a hint.
    const check = () => {
      setHeight(paper.offsetHeight || PAPER_HEIGHT);
      setOverflow(!isDesign && paper.scrollHeight > paper.clientHeight + 1);
    };
    const observer = new ResizeObserver(check);
    observer.observe(paper);
    const content = paper.querySelector('.paper > *');
    if (content) observer.observe(content);
    check();
    return () => observer.disconnect();
  }, [invoice, configs, profile, isDesign]);

  const scale = Math.max(0.01, Math.min(1, (width - 32) / PAPER_WIDTH));

  return (
    <div ref={containerRef} className="p-4">
      <div
        className={cn(
          'relative mx-auto overflow-hidden',
          !isDesign && 'shadow-md'
        )}
        style={{ width: PAPER_WIDTH * scale, height: height * scale }}
      >
        <div
          ref={paperRef}
          className="origin-top-left"
          style={{ width: PAPER_WIDTH, transform: `scale(${scale})` }}
        >
          <ErrorBoundary
            resetKey={resetKey}
            fallback={
              <div className="paper">
                <p className="p-4 text-sm">{t('form:preview:error')}</p>
              </div>
            }
          >
            <InvoiceTemplate
              invoice={invoice}
              profile={profile}
              configs={configs}
              t={i18n.t.bind(i18n)}
              UILang={UILang}
            />
          </ErrorBoundary>
        </div>
      </div>
      {overflow ? (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {t('form:preview:overflow')}
        </p>
      ) : null}
    </div>
  );
}
