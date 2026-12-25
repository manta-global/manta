import React from 'react';
import Template from './Template';
import Language from './Language';
import DateFormat from './DateFormat';
import Alignment from './Alignment';
import FontSize from './FontSize';
import LogoSize from './LogoSize';
import Toggler, { hasFreeStyle } from './Toggler';
import AccentColor from './AccentColor';

// Style controls for the printed document in the preview drawer.
export default function InvoiceStyleFields({
  t,
  UILang,
  configs,
  update,
  onPickTemplate,
  focusTemplate,
}) {
  const props = { t, UILang, update };
  const free = hasFreeStyle(configs.template);
  return (
    <div className="flex flex-col gap-6">
      <Template
        {...props}
        template={configs.template}
        onOpen={onPickTemplate}
        autoFocus={focusTemplate}
      />
      <Language {...props} language={configs.language} />
      <DateFormat
        {...props}
        language={configs.language}
        dateFormat={configs.dateFormat}
      />
      {free ? (
        <>
          <Alignment {...props} alignItems={configs.alignItems} />
          <FontSize {...props} fontSize={configs.fontSize} />
        </>
      ) : null}
      {free && configs.showLogo ? (
        <LogoSize {...props} logoSize={configs.logoSize} />
      ) : null}
      <Toggler {...props} configs={configs} />
      {free && configs.customAccentColor ? (
        <AccentColor {...props} accentColor={configs.accentColor} />
      ) : null}
    </div>
  );
}
