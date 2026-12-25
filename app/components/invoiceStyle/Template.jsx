import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import {
  TEMPLATES,
  TEMPLATE_GROUPS,
} from '../../../preview/designs/catalog.mjs';

const pictures = import.meta.glob('../../../static/imgs/templates/*.webp', {
  eager: true,
  import: 'default',
});

function Picture({ id, className }) {
  return (
    <img
      src={pictures[`../../../static/imgs/templates/${id}.webp`]}
      alt=""
      loading="lazy"
      className={cn(
        'aspect-[210/297] rounded-sm border bg-white object-cover object-top',
        className
      )}
    />
  );
}

// Older installs store 'default'; it renders as Minimal.
const currentOf = template =>
  TEMPLATES.find(x => x.id === template) ?? TEMPLATES[0];

// The template of the document. `onOpen` shows the TemplateList.
export default function Template({ t, UILang, template, onOpen, autoFocus }) {
  const current = currentOf(template);
  return (
    <Field>
      <FieldLabel htmlFor="template-picker">
        {t('preview:sidebar:template', { lng: UILang })}
      </FieldLabel>
      <Button
        type="button"
        id="template-picker"
        variant="outline"
        className="h-auto w-full justify-start gap-3 rounded-lg p-2"
        autoFocus={autoFocus}
        onClick={onOpen}
      >
        <Picture id={current.id} className="w-10" />
        {current.name}
        <ChevronRight className="ms-auto text-muted-foreground rtl:rotate-180" />
      </Button>
    </Field>
  );
}

// All templates in groups, as pictures. The names are not translated.
export function TemplateList({ t, UILang, template, onChoose, className }) {
  const current = currentOf(template);
  return TEMPLATE_GROUPS.map(group => (
    <section key={group.key} aria-labelledby={`tpl-${group.key}`}>
      <h3
        id={`tpl-${group.key}`}
        className="mb-2 text-xs font-medium text-muted-foreground"
      >
        {t(`preview:templates:groups:${group.key}`, { lng: UILang })}
      </h3>
      <div className={cn('grid grid-cols-2 gap-3', className)}>
        {group.templates.map(({ id, name }) => {
          const selected = id === current.id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              // Starts at the current template, also for the keyboard.
              autoFocus={selected}
              onClick={() => onChoose(id)}
              className="group scroll-my-8 rounded-md text-center text-xs outline-none"
            >
              <Picture
                id={id}
                className={cn(
                  'mb-1.5 w-full ring-offset-2 ring-offset-popover group-focus-visible:ring-2 group-focus-visible:ring-ring',
                  selected
                    ? 'ring-2 ring-primary'
                    : 'group-hover:ring-2 group-hover:ring-ring/50'
                )}
              />
              <span className={cn(selected && 'font-medium')}>{name}</span>
            </button>
          );
        })}
      </div>
    </section>
  ));
}
