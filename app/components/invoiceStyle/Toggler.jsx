import React from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { DESIGN_IDS } from '../../../preview/designs/catalog.mjs';

// [config key, label key] for the on/off style options.
const STYLE_TOGGLES = [
  ['showLogo', 'preview:sidebar:toggle:logo'],
  ['useSymbol', 'preview:sidebar:toggle:symbol'],
  ['showRecipient', 'preview:sidebar:toggle:recipient'],
  ['customAccentColor', 'preview:sidebar:accentColor:name'],
];

// A design has its own colors, letter sizes and layout. Only Minimal and Business can change them.
export const hasFreeStyle = template => !DESIGN_IDS.has(template);
export const togglesOf = template =>
  STYLE_TOGGLES.filter(
    ([name]) => name !== 'customAccentColor' || hasFreeStyle(template)
  );

export default function Toggler({ t, configs, update, UILang }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">
        {t('preview:sidebar:toggle:name', { lng: UILang })}
      </p>
      {togglesOf(configs.template).map(([name, key]) => (
        <Field
          key={name}
          orientation="horizontal"
          className="items-center justify-between"
        >
          <FieldLabel htmlFor={`preview-${name}`}>
            {t(key, { lng: UILang })}
          </FieldLabel>
          <Switch
            id={`preview-${name}`}
            checked={Boolean(configs[name])}
            onCheckedChange={checked => update(name, checked)}
          />
        </Field>
      ))}
    </div>
  );
}
