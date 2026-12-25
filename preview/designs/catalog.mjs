// All invoice templates in the order of the template picker. The group names are in i18n: preview:templates:groups.
// Minimal and Business are React (preview/templates). All others are designs of this folder.
export const TEMPLATE_GROUPS = [
  {
    key: 'basic',
    templates: [
      {
        id: 'minimal',
        name: 'Minimal',
      },
      {
        id: 'business',
        name: 'Business',
      },
    ],
  },
  {
    key: 'clear',
    templates: [
      {
        id: 'pelagic',
        name: 'Pelagic',
      },
      {
        id: 'counter',
        name: 'Counter',
      },
      {
        id: 'letter',
        name: 'Letter',
      },
      {
        id: 'grid',
        name: 'Grid',
      },
      {
        id: 'sentence',
        name: 'Sentence',
      },
      {
        id: 'steps',
        name: 'Steps',
      },
      {
        id: 'questions',
        name: 'Questions',
      },
      {
        id: 'panels',
        name: 'Panels',
      },
      {
        id: 'horizon',
        name: 'Horizon',
      },
      {
        id: 'flow',
        name: 'Flow',
      },
      {
        id: 'credits',
        name: 'Credits',
      },
      {
        id: 'bilingual',
        name: 'Bilingual',
      },
      {
        id: 'largeprint',
        name: 'Large print',
      },
    ],
  },
  {
    key: 'figures',
    templates: [
      {
        id: 'calendar',
        name: 'Calendar',
      },
      {
        id: 'route',
        name: 'Route',
      },
      {
        id: 'bars',
        name: 'Bars',
      },
      {
        id: 'sum',
        name: 'Sum',
      },
      {
        id: 'ruler',
        name: 'Ruler',
      },
    ],
  },
  {
    key: 'bold',
    templates: [
      {
        id: 'blocks',
        name: 'Blocks',
      },
      {
        id: 'poster',
        name: 'Poster',
      },
      {
        id: 'spine',
        name: 'Spine',
      },
      {
        id: 'playbill',
        name: 'Playbill',
      },
      {
        id: 'tiles',
        name: 'Tiles',
      },
      {
        id: 'tide',
        name: 'Tide',
      },
      {
        id: 'deco',
        name: 'Deco',
      },
      {
        id: 'crate',
        name: 'Crate',
      },
      {
        id: 'desktop',
        name: 'Desktop',
      },
      {
        id: 'swatch',
        name: 'Swatch',
      },
    ],
  },
  {
    key: 'classic',
    templates: [
      {
        id: 'folio',
        name: 'Folio',
      },
      {
        id: 'atelier',
        name: 'Atelier',
      },
      {
        id: 'broadsheet',
        name: 'Broadsheet',
      },
      {
        id: 'monogram',
        name: 'Monogram',
      },
      {
        id: 'bond',
        name: 'Bond',
      },
      {
        id: 'catalogue',
        name: 'Catalogue',
      },
      {
        id: 'recipe',
        name: 'Recipe',
      },
    ],
  },
  {
    key: 'form',
    templates: [
      {
        id: 'carbon',
        name: 'Carbon',
      },
      {
        id: 'slip',
        name: 'Slip',
      },
      {
        id: 'ledger',
        name: 'Ledger',
      },
      {
        id: 'drawing',
        name: 'Drawing',
      },
      {
        id: 'facts',
        name: 'Facts',
      },
      {
        id: 'till',
        name: 'Till',
      },
      {
        id: 'plaintext',
        name: 'Plain text',
      },
      {
        id: 'folder',
        name: 'Folder',
      },
      {
        id: 'ticket',
        name: 'Ticket',
      },
      {
        id: 'timetable',
        name: 'Timetable',
      },
      {
        id: 'checklist',
        name: 'Checklist',
      },
      {
        id: 'airmail',
        name: 'Airmail',
      },
      {
        id: 'notepad',
        name: 'Notepad',
      },
    ],
  },
];

export const TEMPLATES = TEMPLATE_GROUPS.flatMap(g => g.templates);
export const DESIGN_IDS = new Set(
  TEMPLATE_GROUPS.filter(g => g.key !== 'basic').flatMap(g =>
    g.templates.map(t => t.id)
  )
);
