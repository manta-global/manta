// Documents that test the limits of a design. Each case: { invoice, configs, profile, has: texts that must show, not: texts that must not show, tall: a sheet may grow }.
const day = (y, m, d) => Date.UTC(y, m - 1, d, 12);
const svg = (w, h) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#1f5f8b"/><circle cx="${h / 2}" cy="${h / 2}" r="${h / 3}" fill="#fff"/></svg>`).toString('base64')}`;

const PROFILE = {
  company: 'Riverbend Studio GmbH',
  fullname: 'Mara Lindqvist',
  email: 'billing@riverbend.example',
  phone: '+49 30 5550 1420',
  website: 'riverbend.example',
  postalAddress: {
    street: 'Lindenufer 14',
    additional: '',
    postcode: '10179',
    city: 'Berlin',
    region: '',
    countryCode: 'DE',
  },
  bank: {
    iban: 'DE89370400440532013000',
    bic: 'COBADEFFXXX',
    accountName: 'Riverbend Studio GmbH',
  },
  logo: svg(244, 198),
};
const CLIENT = {
  company: 'Northpine Coffee Roasters',
  fullname: 'Tomas Okafor',
  email: 'accounts@northpine.example',
  phone: '+49 40 5550 881',
  taxId: 'DE301882746',
  buyerReference: '04011000-12345-39',
  postalAddress: {
    street: 'Speicherstrasse 8',
    postcode: '20457',
    city: 'Hamburg',
    countryCode: 'DE',
  },
};
const EUR = {
  code: 'EUR',
  placement: 'after',
  fraction: 2,
  separator: 'dotComma',
};
const USD = {
  code: 'USD',
  placement: 'before',
  fraction: 2,
  separator: 'commaDot',
};
const CONFIGS = {
  language: 'en',
  dateFormat: 'MM/DD/YYYY',
  showLogo: true,
  useSymbol: true,
  showRecipient: true,
  showBuyerReference: true,
};
const WORK = [
  'Brand identity and logo system',
  'Packaging design for three blends',
  'Product photography, half day',
  'Website design and prototype',
  'Print supervision',
  'Copywriting for the product pages',
  'Workshop with the sales team',
];
const row = (description, quantity, price, more = {}) => ({
  id: description,
  description,
  quantity,
  price,
  subtotal: quantity * price,
  unitCode: 'HUR',
  taxRate: 19,
  taxCategory: 'S',
  ...more,
});
const rowsOf = n =>
  Array.from({ length: n }, (_, i) =>
    row(
      n > WORK.length ? `${WORK[i % WORK.length]} ${i + 1}` : WORK[i],
      (i % 4) + 1,
      120 + i * 35
    )
  );
const totalOf = rows => {
  const by = new Map();
  for (const r of rows)
    by.set(r.taxRate, (by.get(r.taxRate) ?? 0) + r.subtotal);
  return [...by].reduce(
    (sum, [rate, net]) => sum + net + Math.round(net * rate) / 100,
    0
  );
};
const base = ({ rows = rowsOf(4), ...more } = {}) => ({
  _id: 'a1b2c3d4-0000',
  docType: 'invoice',
  invoiceID: 'INV-2048',
  status: 'pending',
  issuedAt: day(2026, 12, 7),
  created_at: day(2026, 12, 7),
  dueDate: { useCustom: false, paymentTerm: 'net30' },
  taxMode: 'line',
  rows,
  subtotal: rows.reduce((sum, r) => sum + r.subtotal, 0),
  currency: USD,
  recipient: CLIENT,
  seller: { taxId: '37/204/51842', vatId: 'DE298417305' },
  payments: [],
  note: 'Thank you. Please write the invoice number on the transfer.',
  ...more,
});
const make = (invoice = {}, { configs, profile, has = [], not } = {}) => {
  const doc = base(invoice);
  const seller = profile ?? PROFILE;
  return {
    invoice: doc,
    configs: { ...CONFIGS, ...configs },
    profile: seller,
    has: [
      seller.company || seller.fullname,
      ...(configs?.showRecipient === false
        ? []
        : [doc.recipient.company || doc.recipient.fullname]),
      ...(doc.invoiceID ? [doc.invoiceID] : []),
      ...doc.rows.map(r => r.description),
      ...(doc.note ? [doc.note] : []),
      ...has,
    ],
    not,
  };
};
const pay = (id, amount, date, method = 'bank') => ({
  id,
  amount,
  date,
  method,
});
const LONG =
  'Concept, design and production of the seasonal campaign with all formats for print, web and social media, two rounds of changes, licences for the photographs and the delivery of the open files to the printing house';
const LONG_NAME =
  'Gesellschaft für nachhaltige Wasserwirtschaft und Umwelttechnik Norddeutschland mbH & Co. KG';
const NOTE = Array.from(
  { length: 6 },
  (_, i) =>
    `${i + 1}. The goods stay the property of the seller until the client has paid the full amount. The client can report defects in writing in fourteen days after the delivery.`
).join('\n');
const LANGUAGES = ['de', 'fr', 'id', 'it', 'sk', 'ur-PK', 'vi', 'zh-CN'];
const estimate = {
  docType: 'estimate',
  status: 'draft',
  invoiceID: 'EST-311',
  validUntil: day(2027, 1, 20),
  dueDate: undefined,
};
const credit = {
  docType: 'creditNote',
  status: 'issued',
  invoiceID: 'CN-27',
  dueDate: undefined,
  creditedInvoice: { invoiceID: 'INV-1990', issuedAt: day(2026, 11, 2) },
};

export const CASES = {
  plain: make(
    {},
    {
      has: [
        '01/06/2027',
        '12/07/2026',
        'DE89 3704 0044 0532 0130 00',
        'COBADEFFXXX',
        '37/204/51842',
        'DE298417305',
        '04011000-12345-39',
        'DE301882746',
      ],
    }
  ),
  estimate: make(estimate, { has: ['01/20/2027'], not: ['DE89 3704'] }),
  credit: make(credit, { has: ['INV-1990'], not: ['DE89 3704'] }),
  creditBare: make({ ...credit, creditedInvoice: undefined }),
  paid: make(
    {
      status: 'paid',
      payments: [pay('p1', totalOf(rowsOf(4)), day(2026, 12, 19))],
    },
    { has: ['12/19/2026'] }
  ),
  marked: make(
    { status: 'paid', payments: undefined, paidAt: day(2026, 12, 21) },
    { has: ['12/21/2026'] }
  ),
  part: make(
    {
      payments: [
        pay('p1', 200, day(2026, 12, 10)),
        pay('p2', 150.5, day(2026, 12, 14), 'card'),
        pay('p3', 99, day(2026, 12, 18), 'cash'),
      ],
      discount: { type: 'percentage', amount: 10 },
    },
    { has: ['449.50', '1,585.40'] }
  ),
  one: make({ rows: rowsOf(1), note: '' }),
  many: make({ rows: rowsOf(23) }),
  sixty: make({ rows: rowsOf(60), discount: { type: 'flat', amount: 250 } }),
  longText: make({
    rows: [
      row(LONG, 12, 95),
      row(`${LONG}. ${LONG}`, 1.25, 1840),
      ...rowsOf(5),
    ],
    note: NOTE,
  }),
  longNames: make(
    {
      recipient: {
        ...CLIENT,
        company: LONG_NAME,
        fullname: 'Prof. Dr. Maximiliane von Hohenlohe-Waldenburg',
        email: 'accounting.department@wasserwirtschaft-norddeutschland.example',
        postalAddress: {
          ...CLIENT.postalAddress,
          street: 'Bürgermeister-Schwartzenberger-Straße 118 b',
          additional: 'Hinterhaus, 4. Obergeschoss',
          city: 'Neustadt an der Weinstraße',
          region: 'Rheinland-Pfalz',
        },
      },
      invoiceID: 'RE-2026-12-000048-B',
    },
    {
      profile: {
        ...PROFILE,
        company: `Werkstatt ${LONG_NAME}`,
        website: 'www.werkstatt-fuer-nachhaltige-wasserwirtschaft.example',
        postalAddress: {
          ...PROFILE.postalAddress,
          additional: 'Aufgang C, Loft 12',
          region: 'Berlin',
        },
      },
    }
  ),
  word: make({
    rows: [
      row(
        'Donaudampfschifffahrtsgesellschaftskapitaenskajuetenschluesselbundanhaenger',
        3,
        12
      ),
      row(
        'https://files.example/projects/2026/northpine/packaging/final/v12/export.zip',
        1,
        40
      ),
      ...rowsOf(2),
    ],
  }),
  hugeNote: {
    tall: true,
    ...make({
      rows: rowsOf(6),
      note: `${NOTE}\n${NOTE}\n${NOTE}\n${NOTE}\n${NOTE}`,
    }),
  },
  coins: make(
    {
      rows: [
        row('Mining share', 0.12345678, 1.00000001),
        row('Network fee', 3, 0.00001234),
      ],
      currency: {
        code: 'USD',
        placement: 'before',
        fraction: 8,
        separator: 'spaceDot',
      },
    },
    { configs: { useSymbol: false } }
  ),
  huge: make(
    {
      rows: [
        row('Construction of the harbour, first section', 125, 98765432.1),
        ...rowsOf(3),
      ],
      currency: { ...EUR, code: 'IDR' },
    },
    { configs: { useSymbol: false } }
  ),
  yen: make({
    currency: {
      code: 'JPY',
      placement: 'before',
      fraction: 0,
      separator: 'commaDot',
    },
  }),
  taxes: make(
    {
      rows: [
        row('Design work', 10, 90),
        row('Printed books', 40, 12, { taxRate: 7 }),
        row('Insurance', 1, 180, {
          taxRate: 0,
          taxCategory: 'E',
          taxExemptionReason: 'Exempt under section 4 no. 11 of the VAT act',
        }),
        row('Export goods', 2, 300, { taxRate: 0, taxCategory: 'Z' }),
      ],
    },
    { has: ['Exempt under section 4'] }
  ),
  reverse: make(
    {
      taxMode: 'invoice',
      tax: { tin: '91-1144442', amount: 20, method: 'reverse' },
      seller: undefined,
    },
    { has: ['91-1144442'] }
  ),
  noTax: make({
    taxMode: 'invoice',
    rows: rowsOf(4).map(r => ({
      ...r,
      taxRate: undefined,
      taxCategory: undefined,
    })),
    seller: undefined,
  }),
  noDates: make({
    invoiceID: '',
    status: 'draft',
    dueDate: undefined,
    note: '',
  }),
  bare: make(
    {
      seller: undefined,
      recipient: { fullname: 'Ana Ruiz', email: 'ana@example.com' },
      note: '',
    },
    {
      profile: { fullname: 'Jo Marsh', email: 'jo@marsh.example' },
      configs: { showLogo: true, showBuyerReference: false },
    }
  ),
  oldAddress: make(
    {
      recipient: {
        company: 'Harbour Books',
        fullname: 'Lee Tran',
        email: 'lee@example.com',
        address: '12 Quay Street\nFloor 2\nBristol BS1 4DJ',
      },
    },
    {
      profile: {
        company: 'Old Mill Print',
        fullname: 'Kit Doyle',
        email: 'kit@mill.example',
        phone: '555 0100',
        website: '',
        address: '4 Mill Lane, Leeds',
        bank: { iban: '1234-5678-90', bic: '', accountName: '' },
      },
      has: ['1234-5678-90', 'Bristol'],
    }
  ),
  hidden: make(
    {},
    {
      configs: {
        showRecipient: false,
        showLogo: false,
        showBuyerReference: false,
      },
      not: ['Northpine', 'Okafor', '04011000', 'DE301882746', 'Speicher'],
    }
  ),
  wideLogo: make({}, { profile: { ...PROFILE, logo: svg(900, 180) } }),
  tallLogo: make(
    { rows: rowsOf(9) },
    { profile: { ...PROFILE, logo: svg(160, 420) } }
  ),
  html: make(
    {
      rows: [row('<img data-evil src=x> "quoted" & <b>bold</b>', 1, 5)],
      note: '<i data-evil>note</i> & more',
    },
    { has: ['<b>bold</b>', '& more'] }
  ),
  longDate: make(
    {},
    {
      configs: { dateFormat: 'dddd, MMMM Do, YYYY' },
      has: ['Wednesday, January 6th, 2027'],
    }
  ),
  ...Object.fromEntries(
    LANGUAGES.flatMap(language => [
      [
        language,
        make(
          { currency: EUR },
          { configs: { language, dateFormat: 'dddd, DD MMMM YYYY' } }
        ),
      ],
      [
        `${language}Estimate`,
        make(
          { ...estimate, currency: EUR },
          { configs: { language, dateFormat: 'DD/MM/YYYY' } }
        ),
      ],
      [
        `${language}Credit`,
        make(
          { ...credit, currency: EUR },
          { configs: { language, dateFormat: 'DD/MMMM/YYYY' } }
        ),
      ],
      [
        `${language}Paid`,
        make(
          {
            currency: EUR,
            status: 'paid',
            payments: undefined,
            paidAt: day(2026, 12, 21),
          },
          { configs: { language, dateFormat: 'DD/MM/YYYY' } }
        ),
      ],
    ])
  ),
};
