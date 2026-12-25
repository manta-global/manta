// The lab shows this collection as "Looks": the whole product in each look. Looks: looks.mjs. Pages: pages/. Styles: skins/.
import { LOOKS, lookOf } from './looks.mjs';
import { GROUPS, render } from './render.mjs';

export default {
  key: 'looks',
  order: 1,
  title: 'Looks',
  sections: [
    { key: 'today', title: 'Today' },
    { key: 'next', title: 'Directions' },
  ],
  groups: GROUPS.map(({ key, label, board, dark, os, pages }) => ({
    key,
    label,
    board,
    dark,
    os,
    pages: pages.map(
      ({ key: page, label: name, frame = 'page', board: own }) => ({
        key: page,
        label: name,
        frame,
        board: own,
      })
    ),
  })),
  thumbs: {
    home: ['dashboard', 1440, 900, 640],
    list: ['invoice-detail', 1440, 900, 480],
    phone: ['invoices', 390, 844, 300],
  },
  items: () =>
    LOOKS.map(look => ({
      ...look,
      docs: [
        ['Directions', '/looks/DIRECTIONS.md'],
        ['Pages and sizes', '/looks/PAGES.md'],
      ],
      peer: { key: 'manta', label: 'Manta' },
    })),
  urlOf: (id, page) => `/lab/d/${id}/${page}.html`,
  render: (id, page, opt) => render(lookOf(id), page, opt),
};
