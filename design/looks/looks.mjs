// The looks: the product of today, and directions for the future. One stylesheet for each in skins/.
export const LOOKS = [
  {
    id: 'current',
    name: 'Current',
    section: 'today',
    status: 'built',
    summary:
      'The product of today: neutral greys, a white panel in a grey window, one blue for links.',
    facts: [
      ['Decision', 'This look stays (2026-12-24).'],
      [
        'App',
        'Built. The colours come from ui/styles/globals.css when the lab draws a page.',
      ],
      [
        'Planned features, website, emails and images',
        'Not built. They show how the look of today goes on.',
      ],
    ],
  },
  {
    id: 'carbon',
    name: '1. Carbon',
    section: 'next',
    status: 'not-chosen',
    summary:
      'A pad of carbon copies. White, yellow and pink sheets show the state of an invoice before you read it.',
    facts: [
      ['Shell', 'Index tabs across the top. No sidebar.'],
      [
        'Colour',
        'The colour of a sheet is the state: white draft, yellow open, pink overdue, green paid.',
      ],
      [
        'Type',
        'Libre Franklin, as on printed forms. Martian Mono for numbers.',
      ],
      ['Good for', 'People who think in paper forms and want dense lists.'],
      ['Risk', 'The state colours must stay readable in dark mode.'],
    ],
  },
  {
    id: 'pelagic',
    name: '2. Pelagic',
    section: 'next',
    status: 'not-chosen',
    summary:
      'The violet of the manta becomes the product colour. A deep rail, the list, and the open document side by side.',
    facts: [
      [
        'Shell',
        'Icon rail, list, and a detail pane that stays open. Nothing covers the list.',
      ],
      ['Colour', 'Deep indigo and orchid, both taken from the logo.'],
      ['Type', 'Rethink Sans.'],
      ['Good for', 'Many documents in one session: less opening and closing.'],
      [
        'Risk',
        'It needs 1100 px for three panes. Below that, the detail covers the list.',
      ],
    ],
  },
  {
    id: 'counter',
    name: '3. Counter',
    section: 'next',
    status: 'not-chosen',
    summary:
      'Big figures and big buttons on a pale green ground. Made to use standing up, at a counter or on a tablet.',
    facts: [
      ['Shell', 'One centred column and a dock at the bottom.'],
      ['Colour', 'Pale green ground, pine ink, one coral for the action.'],
      ['Type', 'Gabarito for figures, Atkinson Hyperlegible Next for text.'],
      ['Good for', 'Tablets, phones and people who invoice twice a month.'],
      ['Risk', 'Fewer rows on a screen.'],
    ],
  },
];
export const lookOf = id => LOOKS.find(l => l.id === id);
