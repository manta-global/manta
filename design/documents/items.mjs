// The invoice templates: what each one is, and when to use it. All of them are in the app. The drawing is in preview/designs/templates/<name>.mjs (Minimal and Business: a copy in templates/).
export const ITEMS = [
  {
    id: 'doc-minimal',
    name: 'Minimal',
    section: 'doc-built',
    status: 'built',
    summary:
      'The template of today. Lora lines on a pale grey block, small Montserrat labels, the title in the accent colour.',
    facts: [
      [
        'Built',
        'preview/templates/minimal. Invoice, estimate and credit note; the pages of today are drawn exactly.',
      ],
      [
        'Planned pages',
        'Reminder, statement, receipt and the second sheet show how the template goes on. They are not built.',
      ],
      ['Fonts', 'Lora and Montserrat, the files of static/fonts.'],
      [
        'Accent',
        '#006EB0, the default of a new profile. Older profiles keep #2CCCE4.',
      ],
    ],
  },
  {
    id: 'doc-business',
    name: 'Business',
    section: 'doc-built',
    status: 'built',
    summary:
      'The template of today with the logo on top, the sender and the client in two columns and a ruled table.',
    facts: [
      [
        'Built',
        'preview/templates/business. Invoice, estimate and credit note; the pages of today are drawn exactly.',
      ],
      [
        'Planned pages',
        'Reminder, statement, receipt and the second sheet show how the template goes on. They are not built.',
      ],
      ['Fonts', 'Montserrat only.'],
      [
        'Accent',
        '#006EB0, the default of a new profile. Older profiles keep #2CCCE4.',
      ],
    ],
  },
  {
    id: 'doc-carbon',
    name: '1. Carbon',
    section: 'doc-form',
    status: 'built',
    summary:
      'A printed form pad. Ruled boxes, a tinted copy line, and the number in red, in the style of a form.',
    facts: [
      [
        'Layout',
        'Boxes for the parties and the dates, a ruled table that runs to the foot, a box for the receiver to sign.',
      ],
      ['Type', 'Libre Franklin, Martian Mono for numbers.'],
      [
        'Ink',
        'One dark blue ink, one printer red for the number, a pale yellow tint for the totals.',
      ],
      ['Good for', 'Workshops that hand a printed sheet over at the door.'],
      ['Risk', 'Many lines. It needs more height than the other templates.'],
    ],
  },
  {
    id: 'doc-pelagic',
    name: '2. Pelagic',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Deep indigo from the logo. A wide margin column holds the facts, the lines have the room to the right.',
    facts: [
      [
        'Layout',
        'Margin column for the sender, the client, the dates and the bank. The main column has the table and the total.',
      ],
      ['Type', 'Rethink Sans.'],
      [
        'Ink',
        'Indigo for the title and rules. The total is the only block of ink.',
      ],
      [
        'Good for',
        'Studios that send documents by email as PDF and want a clear line of reading.',
      ],
      ['Risk', 'The table is 20 percent narrower than in Business.'],
    ],
  },
  {
    id: 'doc-counter',
    name: '3. Counter',
    section: 'doc-clear',
    status: 'built',
    summary:
      'The total and the due date first, very large, on a pale green block. The lines follow, plainly.',
    facts: [
      [
        'Layout',
        'Pale green panel with the amount and the due date, then the client, the lines and the bank.',
      ],
      ['Type', 'Gabarito for figures, Atkinson Hyperlegible Next for text.'],
      [
        'Ink',
        'Pine green on pale green, 7 to 1 contrast. The block prints light.',
      ],
      ['Good for', 'Clients who only look for the amount and the date.'],
      ['Risk', 'A pale panel uses more toner than a line of text.'],
    ],
  },
  {
    id: 'doc-letter',
    name: '4. Letter',
    section: 'doc-clear',
    status: 'built',
    summary:
      'A quiet business letter. The address sits in the window of a DIN 5008 envelope. Black on white, no colour.',
    facts: [
      [
        'Layout',
        'Address field 45 mm from the top, information block at 125 mm, fold marks at 105 and 210 mm, footer in three columns.',
      ],
      ['Type', 'Onest.'],
      ['Ink', 'Black and two greys. No colour.'],
      [
        'Good for',
        'Public clients, clients that read e-invoices, and letters that go in a window envelope.',
      ],
      ['Risk', 'Little character. The words carry it.'],
    ],
  },
  {
    id: 'doc-grid',
    name: '5. Grid',
    section: 'doc-clear',
    status: 'built',
    summary:
      'A poster of the Swiss school. Everything hangs from one strict column grid, in black, with one red line.',
    facts: [
      [
        'Layout',
        'Four columns. Labels stay in the first one, facts and lines start on the second. No boxes, only white space and thin rules.',
      ],
      ['Type', 'Familjen Grotesk in two sizes: very large and small.'],
      ['Ink', 'Black, and one red rule above the amount to pay.'],
      ['Good for', 'Studios, architects and anyone with a short item list.'],
      [
        'Risk',
        'White space is the design. A long item list takes a second sheet sooner.',
      ],
    ],
  },
  {
    id: 'doc-slip',
    name: '6. Slip',
    section: 'doc-form',
    status: 'built',
    summary:
      'The invoice on top, a payment slip to tear off at the foot. The slip has all that a bank transfer needs.',
    facts: [
      [
        'Layout',
        'The invoice on top, a payment slip of 90 mm below a dotted cut line. An estimate gets a part to sign. Credit notes and receipts have no slip.',
      ],
      ['Type', 'Instrument Sans.'],
      ['Ink', 'Black, with pale blue fields in the slip.'],
      ['Good for', 'Clients who pay by hand from a printed page.'],
      [
        'Risk',
        'The slip takes 90 mm of the last sheet, so a middle-sized invoice needs a second sheet.',
      ],
    ],
  },
  {
    id: 'doc-calendar',
    name: '7. Calendar',
    section: 'doc-figures',
    status: 'built',
    summary:
      'A calendar of the month, with the day of issue and the day to pay marked in it.',
    facts: [
      [
        'Layout',
        'The amount at the top left, the month at the top right with both days marked. Two months stand side by side when the days need them.',
      ],
      ['Type', 'Albert Sans.'],
      [
        'Ink',
        'Black and one deep teal. Marked days are filled or ringed, so they work without colour.',
      ],
      ['Good for', 'Clients who pay late because they forget the date.'],
      [
        'Risk',
        'With two months the calendar takes more attention than the client.',
      ],
    ],
  },
  {
    id: 'doc-route',
    name: '8. Route',
    section: 'doc-figures',
    status: 'built',
    summary:
      'A line on a transit map. The stops are the steps of the invoice, from issued to paid.',
    facts: [
      [
        'Layout',
        'One thick line runs down the sheet. Its stops are the dates, the items and the total. A payment is an interchange. A sign at the top right repeats the amount and the date.',
      ],
      ['Type', 'Overpass, made after road signs.'],
      [
        'Ink',
        'One line colour, black text. Stops are rings, so a black and white print stays clear.',
      ],
      [
        'Good for',
        'Jobs with stages, part payments and clients who ask where things stand.',
      ],
      ['Risk', 'Very long item lists make a long line.'],
    ],
  },
  {
    id: 'doc-blocks',
    name: '9. Blocks',
    section: 'doc-bold',
    status: 'built',
    summary:
      'Circle, square and quarter circle in three plain colours, in the spirit of the Bauhaus workshops.',
    facts: [
      [
        'Layout',
        'A band of shapes across the top. Each block of facts sits under one shape. The amount to pay stands in a yellow square beside the bank details and the sums.',
      ],
      ['Type', 'Jost, after the geometric sans serifs of the 1920s.'],
      [
        'Ink',
        'Red, blue and yellow in small areas. Text is always black on white or on yellow.',
      ],
      ['Good for', 'Design studios, schools and children’s brands.'],
      ['Risk', 'Needs a colour printer to look right.'],
    ],
  },
  {
    id: 'doc-poster',
    name: '10. Poster',
    section: 'doc-bold',
    status: 'built',
    summary:
      'The amount as a headline across the whole sheet, in heavy condensed letters.',
    facts: [
      [
        'Layout',
        'Top third: the amount, as wide as the paper. Below: three columns of facts and a compact table.',
      ],
      ['Type', 'Big Shoulders for the headline, Libre Franklin for the rest.'],
      ['Ink', 'Black only. The weight of the type does the work.'],
      ['Good for', 'Events, print shops, bands and clubs.'],
      ['Risk', 'It is loud. Not for a first contact with a public office.'],
    ],
  },
  {
    id: 'doc-folio',
    name: '11. Folio',
    section: 'doc-classic',
    status: 'built',
    summary:
      'A page of a well made book. A narrow text block, wide margins, old style figures, and footnotes for the bank and tax facts.',
    facts: [
      [
        'Layout',
        'Classic book margins with a running head. Terms, tax numbers and bank details are numbered footnotes under a short rule.',
      ],
      ['Type', 'EB Garamond with its italic.'],
      [
        'Ink',
        'Black, a mid grey for small text, and a dark red for the note numbers.',
      ],
      ['Good for', 'Writers, translators, lawyers and publishers.'],
      ['Risk', 'Small table: the text block is 125 mm wide. There is no logo.'],
    ],
  },
  {
    id: 'doc-atelier',
    name: '12. Atelier',
    section: 'doc-classic',
    status: 'built',
    summary:
      'Engraved stationery. Centred, light and formal, inside a double hairline frame.',
    facts: [
      [
        'Layout',
        'All centred on one axis: name, title, client, lines and total. The frame runs around the whole sheet.',
      ],
      [
        'Type',
        'Bodoni Moda for titles and figures, Albert Sans for small text.',
      ],
      ['Ink', 'Black and a warm dark grey.'],
      ['Good for', 'Fashion, jewellery, weddings and galleries.'],
      ['Risk', 'Hairlines need a good printer.'],
    ],
  },
  {
    id: 'doc-broadsheet',
    name: '13. Broadsheet',
    section: 'doc-classic',
    status: 'built',
    summary:
      'The front page of a newspaper. The company is the masthead and the amount to pay is the headline.',
    facts: [
      [
        'Layout',
        'Masthead with the logo and the contact on its sides, a dateline between two rules, a headline, then three columns with thin lines between them.',
      ],
      ['Type', 'Gloock for masthead and headline, Newsreader for text.'],
      ['Ink', 'Black only.'],
      ['Good for', 'Journalists, agencies and small publishers.'],
      [
        'Risk',
        'The headline is a sentence, so a very long company name wraps.',
      ],
    ],
  },
  {
    id: 'doc-ledger',
    name: '14. Ledger',
    section: 'doc-form',
    status: 'built',
    summary:
      'A page from an account book. Pale blue lines, a red double line at the margin, and separate columns for units and cents.',
    facts: [
      [
        'Layout',
        'Ruled lines over the whole sheet, and every text sits on one. Amounts split at the decimal mark. The currency is in the column heading.',
      ],
      ['Type', 'Old Standard TT, regular, italic and bold.'],
      ['Ink', 'Black on pale blue rules, with a red margin line.'],
      ['Good for', 'Bookkeepers, antique dealers and family firms.'],
      ['Risk', 'The ruling makes it busy at small sizes.'],
    ],
  },
  {
    id: 'doc-drawing',
    name: '15. Drawing',
    section: 'doc-form',
    status: 'built',
    summary:
      'A technical drawing. The frame has zone letters at its edge and the invoice facts are in the title block.',
    facts: [
      [
        'Layout',
        'Drawing frame with zones A to F and 1 to 4, a parts list for the items, and a title block at the bottom right.',
      ],
      ['Type', 'B612 Mono, made for aircraft screens.'],
      ['Ink', 'Dark blue ink on white.'],
      ['Good for', 'Joiners, engineers, architects and machine shops.'],
      ['Risk', 'The number and the date are at the bottom, not at the top.'],
    ],
  },
  {
    id: 'doc-facts',
    name: '16. Facts',
    section: 'doc-form',
    status: 'built',
    summary:
      'The label on the back of a food packet, for an invoice. Thick and thin bars put the numbers in order.',
    facts: [
      [
        'Layout',
        'One tall framed label with bars of three weights. The heading, the parties, the dates, the big amount, the lines and the sums follow in that order.',
      ],
      ['Type', 'Libre Franklin, regular to black.'],
      ['Ink', 'Black only.'],
      [
        'Good for',
        'Food makers, cafés, and clients who only look for the amount.',
      ],
      [
        'Risk',
        'The big amount stands above the lines, so a client meets it before the items.',
      ],
    ],
  },
  {
    id: 'doc-till',
    name: '17. Till',
    section: 'doc-form',
    status: 'built',
    summary:
      'A till receipt on a full sheet. Dotted leaders lead from each item to its price.',
    facts: [
      [
        'Layout',
        'A slip of 85 mm with a cut edge, down the left side, for the lines and the sums. The address, the bank and the terms stand to the right of it.',
      ],
      ['Type', 'Martian Mono.'],
      ['Ink', 'Black only.'],
      ['Good for', 'Shops, market stalls and repair desks.'],
      ['Risk', 'Long item names wrap in the narrow slip.'],
    ],
  },
  {
    id: 'doc-plaintext',
    name: '18. Plain text',
    section: 'doc-form',
    status: 'built',
    summary:
      'An invoice as a text file. Every letter sits on the same grid, and lines are made of characters.',
    facts: [
      [
        'Layout',
        '80 characters wide. Headings are underlined with characters, amounts line up at the decimal mark. The bank details stand beside the dates.',
      ],
      ['Type', 'Spline Sans Mono in one size.'],
      ['Ink', 'Black only.'],
      ['Good for', 'Developers, and clients who copy text out of the PDF.'],
      ['Risk', 'No hierarchy by size, so the total depends on its place.'],
    ],
  },
  {
    id: 'doc-sentence',
    name: '19. Sentence',
    section: 'doc-clear',
    status: 'built',
    summary:
      'The invoice as one large sentence: who pays whom, how much, for what and by when.',
    facts: [
      [
        'Layout',
        'The top half is one sentence in very large type. A marker bar lies under the names, the amount and the date in it. The lines, the sums and the bank details follow below in small type.',
      ],
      ['Type', 'Bricolage Grotesque.'],
      [
        'Ink',
        'Black, with a yellow marker behind the foot of the letters of the four key facts.',
      ],
      ['Good for', 'Clients who never read past the first line.'],
      [
        'Risk',
        'The sentence changes with each kind of document, so every language needs its own.',
      ],
    ],
  },
  {
    id: 'doc-steps',
    name: '20. Steps',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Three numbered steps: what you bought, what it costs, how to pay.',
    facts: [
      [
        'Layout',
        'The amount and the date stand in a strip at the top, with the parties in small type below. Then three bands, each with a very large numeral at the left: 1 the lines, 2 the sums, 3 the bank details and the date.',
      ],
      ['Type', 'Hanken Grotesk.'],
      ['Ink', 'Black, with cobalt blue numerals.'],
      ['Good for', 'New clients who pay you for the first time.'],
      ['Risk', 'The seller and the client stand in small type.'],
    ],
  },
  {
    id: 'doc-questions',
    name: '21. Questions',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Plain questions in large type, each with its answer in the same line: how much, by when, from whom, for whom, for what, how to pay.',
    facts: [
      [
        'Layout',
        'One column from top to bottom. The questions are light, the answers are heavy, and the small print stands under each answer. How much comes first and is the largest.',
      ],
      ['Type', 'Schibsted Grotesk.'],
      ['Ink', 'Black answers, plum questions.'],
      ['Good for', 'Private clients who seldom get an invoice.'],
      ['Risk', 'More words than any other template.'],
    ],
  },
  {
    id: 'doc-panels',
    name: '22. Panels',
    section: 'doc-clear',
    status: 'built',
    summary:
      'A wall of flat panels in different sizes. The larger the panel, the more important the fact.',
    facts: [
      [
        'Layout',
        'Square panels with narrow white gaps fill the sheet: a large one for the amount, small ones for the date, the parties and the bank, and a wide one for the lines that grows with them. The sums and the note stand under it.',
      ],
      ['Type', 'Outfit.'],
      [
        'Ink',
        'Black text on five pale tints that also differ in a grey print. The panel of the amount is the darkest.',
      ],
      ['Good for', 'Clients who scan and do not read.'],
      ['Risk', 'The tints use more toner than white paper.'],
    ],
  },
  {
    id: 'doc-horizon',
    name: '23. Horizon',
    section: 'doc-clear',
    status: 'built',
    summary:
      'One dark band across the sheet holds the amount, the date and the IBAN. All else is above or below it.',
    facts: [
      [
        'Layout',
        'The parties stand above the band and the lines below it. The band runs from edge to edge and has three columns.',
      ],
      ['Type', 'Sora.'],
      ['Ink', 'Black, and one deep navy band with white text.'],
      ['Good for', 'Email attachments: the band is visible in every preview.'],
      ['Risk', 'A printer without edge-to-edge print leaves a white border.'],
    ],
  },
  {
    id: 'doc-flow',
    name: '24. Flow',
    section: 'doc-clear',
    status: 'built',
    summary:
      'A drawing of the payment: an arrow leads from the client to the seller and carries the amount.',
    facts: [
      [
        'Layout',
        'At the top, the client on the left and the seller with the IBAN on the right. A thick arrow between them carries the amount and the date. It turns around on a credit note and is a dashed outline on an estimate. The lines follow below.',
      ],
      ['Type', 'Manrope.'],
      ['Ink', 'Black, with a violet arrow.'],
      [
        'Good for',
        'Clients in other languages, because the drawing explains itself.',
      ],
      ['Risk', 'The usual order is turned around: the client comes first.'],
    ],
  },
  {
    id: 'doc-credits',
    name: '25. Credits',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Set like the end titles of a film. Every label ends at one vertical line and every value starts there.',
    facts: [
      [
        'Layout',
        'One vertical axis, not drawn, runs down the sheet a little left of the middle. Labels stand right-aligned on its left, values left-aligned on its right.',
      ],
      ['Type', 'Oswald for values, Source Sans 3 for labels.'],
      ['Ink', 'Black and a mid grey.'],
      ['Good for', 'Film, music and photo work.'],
      [
        'Risk',
        'Only the amount of each line has a column of its own, so the eye must cross to the right edge there.',
      ],
    ],
  },
  {
    id: 'doc-bilingual',
    name: '26. Bilingual',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Every label in two languages. The values stand in the middle and both sides read the same facts.',
    facts: [
      [
        'Layout',
        'Three columns: labels in the language of the document at the left, values in the middle, labels in the second language at the right.',
      ],
      ['Type', 'IBM Plex Sans, the second language in italic.'],
      ['Ink', 'Black, with the second language in teal.'],
      [
        'Good for',
        'Clients abroad, and tax offices that read only one of the languages.',
      ],
      [
        'Risk',
        'Longer than a template with one language. The lab shows English and German.',
      ],
    ],
  },
  {
    id: 'doc-largeprint',
    name: '27. Large print',
    section: 'doc-clear',
    status: 'built',
    summary:
      'Large letters, short lines and strong contrast. Made for people who see less well.',
    facts: [
      [
        'Layout',
        'One column from top to bottom. The text is 17 px and nothing is smaller than 15 px, with thick rules between the parts.',
      ],
      ['Type', 'Atkinson Hyperlegible Next.'],
      ['Ink', 'Black only.'],
      ['Good for', 'Older clients and care services.'],
      ['Risk', 'Needs more sheets for the same number of lines.'],
    ],
  },
  {
    id: 'doc-bars',
    name: '28. Bars',
    section: 'doc-figures',
    status: 'built',
    summary:
      'A bar next to each line shows its part of the total, so the largest item is clear at once.',
    facts: [
      [
        'Layout',
        'Each line has its name, a horizontal bar with its share of the subtotal, and its amount. All bars share one scale and one start line. The sums use the same scale.',
      ],
      ['Type', 'Public Sans.'],
      ['Ink', 'Black, with bars in one mid blue.'],
      ['Good for', 'Projects where the client asks what the money was for.'],
      ['Risk', 'One very large item makes the other bars short.'],
    ],
  },
  {
    id: 'doc-sum',
    name: '29. Sum',
    section: 'doc-figures',
    status: 'built',
    summary:
      'The invoice as a sum on paper: a column of large figures, a plus, a line and the result.',
    facts: [
      [
        'Layout',
        'The amounts stand in one column of larger figures, and the plus and minus signs have a column of their own. The currency stands once, in the head of the column. A double line stands above the result, which is the largest figure.',
      ],
      ['Type', 'Red Hat Mono.'],
      ['Ink', 'Black, with a brick red result.'],
      ['Good for', 'Clients who check every amount.'],
      ['Risk', 'Large figures take height, so fewer lines fit on a sheet.'],
    ],
  },
  {
    id: 'doc-ruler',
    name: '30. Ruler',
    section: 'doc-figures',
    status: 'built',
    summary:
      'A measuring rule across the top. Each mark is one day from the issue date to the due date.',
    facts: [
      [
        'Layout',
        'The rule spans the width of the sheet, with a pointer at the issue date and one at the due date. The amount hangs from the due date. The blocks below start at marks of the rule. A receipt or a credit note has a plain rule with one pointer.',
      ],
      ['Type', 'Afacad.'],
      ['Ink', 'Black, with orange pointers.'],
      ['Good for', 'Trades that measure: joiners, tailors, surveyors.'],
      ['Risk', 'With a term above 35 days the marks are weeks.'],
    ],
  },
  {
    id: 'doc-spine',
    name: '31. Spine',
    section: 'doc-bold',
    status: 'built',
    summary:
      'The title runs up the left edge in huge letters, like the spine of a book.',
    facts: [
      [
        'Layout',
        'A column of 150 px at the left holds the turned title and the number. Everything else stands to the right of it.',
      ],
      ['Type', 'Archivo in its widest and narrowest cuts.'],
      ['Ink', 'Black, with the spine in vermilion.'],
      [
        'Good for',
        'Paper files: the title is visible when you leaf through them.',
      ],
      ['Risk', 'The table is narrower than usual.'],
    ],
  },
  {
    id: 'doc-playbill',
    name: '32. Playbill',
    section: 'doc-bold',
    status: 'built',
    summary:
      'A theatre poster of the 19th century. Every line of the head has its own size and fills the width.',
    facts: [
      [
        'Layout',
        'The head is a stack of centred lines, each one set to the full width, with ornament rules between them. The lines and the sums follow in a plain table.',
      ],
      [
        'Type',
        'Alfa Slab One and League Gothic for the head, Bitter for text.',
      ],
      ['Ink', 'Black only.'],
      ['Good for', 'Bands, theatres, bars and fairs.'],
      [
        'Risk',
        'A long company name gets small, because it must fit the width.',
      ],
    ],
  },
  {
    id: 'doc-tiles',
    name: '33. Tiles',
    section: 'doc-bold',
    status: 'built',
    summary:
      'A row of glazed wall tiles across the top and a thin row at the foot.',
    facts: [
      [
        'Layout',
        'Seven line-drawn tiles stand across the top, with the seller on the plain tile in the middle, and a thin row of small tiles at the foot. Between them, two columns: facts at the left, lines at the right.',
      ],
      ['Type', 'Alegreya.'],
      ['Ink', 'Black text, tiles in one cobalt blue.'],
      ['Good for', 'Kitchens, bathrooms, tilers and restaurants.'],
      ['Risk', 'The band uses more ink than a plain head.'],
    ],
  },
  {
    id: 'doc-tide',
    name: '34. Tide',
    section: 'doc-bold',
    status: 'built',
    summary:
      'Wave lines rise at the foot of the sheet, after the sea of the manta.',
    facts: [
      [
        'Layout',
        'White space and the text at the top, a field of thin wave lines at the foot. The bank details stand in a clear band between a few calm lines and the swell.',
      ],
      ['Type', 'Commissioner.'],
      ['Ink', 'Deep sea green lines, black text.'],
      ['Good for', 'Diving, boats, travel and anyone near water.'],
      ['Risk', 'The waves take about 260 px, so fewer lines fit on a sheet.'],
    ],
  },
  {
    id: 'doc-deco',
    name: '35. Deco',
    section: 'doc-bold',
    status: 'built',
    summary: 'A sunburst and stepped lines, after the cinemas of the 1930s.',
    facts: [
      [
        'Layout',
        'A half sun with rays stands on a ground line at the top, with the title under it. Two stepped lines frame the amount due. The head of the table has a rule of three lines.',
      ],
      ['Type', 'Limelight for the title and the total, Josefin Sans for text.'],
      ['Ink', 'Black and a dark bronze.'],
      ['Good for', 'Hotels, bars, hairdressers and cinemas.'],
      [
        'Risk',
        'Show letters are hard to read when small, so only the title and the total have them.',
      ],
    ],
  },
  {
    id: 'doc-crate',
    name: '36. Crate',
    section: 'doc-bold',
    status: 'built',
    summary:
      'Marks on a shipping crate: stencil letters, corner angles and a large number.',
    facts: [
      [
        'Layout',
        'Heavy corner angles frame the head. The number is stencilled in very large letters, with From and To under it. The amount and the date stand in a ruled band below the head. The lines look like a packing list.',
      ],
      ['Type', 'Saira Stencil One for marks, Saira for text.'],
      ['Ink', 'Black, with one rust red mark.'],
      ['Good for', 'Carriers, movers, makers of large things.'],
      ['Risk', 'The number is larger than the amount.'],
    ],
  },
  {
    id: 'doc-desktop',
    name: '37. Desktop',
    section: 'doc-bold',
    status: 'built',
    summary:
      'The windows of an early computer screen. Each part of the invoice is one window with a title bar.',
    facts: [
      [
        'Layout',
        'Windows with square corners and striped title bars overlap nothing and stand in two columns; the window with the lines takes the full width.',
      ],
      [
        'Type',
        'Pixelify Sans for the title bars and the label of the total, Work Sans for text and all figures.',
      ],
      [
        'Ink',
        'Black and white, with a fine dot pattern behind the windows. The total is white on black.',
      ],
      ['Good for', 'Game makers, developers and repair shops.'],
      [
        'Risk',
        'A joke of a certain age. Text stays in a plain face so that it reads well.',
      ],
    ],
  },
  {
    id: 'doc-swatch',
    name: '38. Swatch',
    section: 'doc-bold',
    status: 'built',
    summary:
      'A paint chart. Each line has its own colour chip with the line number on it.',
    facts: [
      [
        'Layout',
        'A column of chips runs down the left side, one for each line, and each chip is as tall as its line. The total has the largest chip.',
      ],
      ['Type', 'Epilogue.'],
      [
        'Ink',
        'Black text, chips in a fixed series of soft colours. The numbers on the chips work without colour.',
      ],
      ['Good for', 'Painters, printers, florists and interior work.'],
      ['Risk', 'Needs a colour printer to look its best.'],
    ],
  },
  {
    id: 'doc-monogram',
    name: '39. Monogram',
    section: 'doc-classic',
    status: 'built',
    summary:
      'The first letter of the company as a very large ornament, with the text set around it.',
    facts: [
      [
        'Layout',
        'The letter takes about a third of the width and a quarter of the height at the top left. The title, the amount, the seller and the client stand to its right. The lines start below its foot.',
      ],
      [
        'Type',
        'Abril Fatface for the letter and the title, Crimson Pro for text.',
      ],
      ['Ink', 'Black, with the letter in a dark wine red.'],
      ['Good for', 'Family firms and personal names.'],
      [
        'Risk',
        'The letter comes from the company name, so the logo stays small.',
      ],
    ],
  },
  {
    id: 'doc-bond',
    name: '40. Bond',
    section: 'doc-classic',
    status: 'built',
    summary:
      'A share certificate: an engraved border of fine curves and a rosette behind the amount.',
    facts: [
      [
        'Layout',
        'A border of interlaced curves runs around the sheet. A round rosette stands at the top right with the amount in its clear centre. The text is left-aligned.',
      ],
      ['Type', 'Libre Caslon Display for titles, Libre Caslon Text for text.'],
      ['Ink', 'Dark green lines, black text.'],
      ['Good for', 'Consultants, trustees and dealers in fine goods.'],
      ['Risk', 'Fine lines need a printer with 600 dpi.'],
    ],
  },
  {
    id: 'doc-catalogue',
    name: '41. Catalogue',
    section: 'doc-classic',
    status: 'built',
    summary:
      'A museum catalogue. Each line is an entry with a large number, its name, a description and the price.',
    facts: [
      [
        'Layout',
        'The entries stand in two columns, read down the first and then the second. One to three entries stand in one wide column. The title and the parties take a narrow head, the sums one strip across the foot.',
      ],
      ['Type', 'Literata with its italic.'],
      ['Ink', 'Black, with ochre numbers.'],
      ['Good for', 'Galleries, antiques, and goods with a story.'],
      ['Risk', 'Entries in two columns take a moment longer to add up.'],
    ],
  },
  {
    id: 'doc-recipe',
    name: '42. Recipe',
    section: 'doc-classic',
    status: 'built',
    summary:
      'Set like a recipe: the quantity first and in bold, then the name, then the price.',
    facts: [
      [
        'Layout',
        'A large title with a row of facts under it. The lines form the list of ingredients in the left two thirds. The amount, the sums and the payment stand in the right third.',
      ],
      ['Type', 'Young Serif for the title and quantities, Figtree for text.'],
      ['Ink', 'Black, with dark herb green.'],
      ['Good for', 'Caterers, bakers, cafés and farm shops.'],
      ['Risk', 'Quantities without a unit look bare.'],
    ],
  },
  {
    id: 'doc-folder',
    name: '43. Folder',
    section: 'doc-form',
    status: 'built',
    summary:
      'A file folder with its tab at the top. The number is on the tab and the invoice is inside.',
    facts: [
      [
        'Layout',
        'An outlined folder fills the sheet. Its front tab at the top left holds the number and the client, and the two tabs behind it hold the date and the amount.',
      ],
      ['Type', 'Karla.'],
      ['Ink', 'Black, with a buff tint on the front tab.'],
      ['Good for', 'Offices that still keep paper files.'],
      ['Risk', 'The outline takes 20 px on each side.'],
    ],
  },
  {
    id: 'doc-ticket',
    name: '44. Ticket',
    section: 'doc-form',
    status: 'built',
    summary:
      'A travel ticket at the top of the sheet: the facts on the main part, the amount on the stub.',
    facts: [
      [
        'Layout',
        'The ticket is a wide box with a notch at the tear line. The left part has From and To in large type with the dates, the stub at the right has the amount, the date and the number. The lines follow below.',
      ],
      ['Type', 'Chivo.'],
      ['Ink', 'Black, with a sky blue stub. The main part is almost white.'],
      ['Good for', 'Travel, events and transport.'],
      ['Risk', 'The ticket is only a picture. Nothing must be torn off.'],
    ],
  },
  {
    id: 'doc-timetable',
    name: '45. Timetable',
    section: 'doc-form',
    status: 'built',
    summary:
      'A dense timetable for long invoices. Two columns of lines with bands, and all sums in one row at the foot.',
    facts: [
      [
        'Layout',
        'A thin head with all facts in one table row. Up to 14 lines stand in one column, longer invoices in two, with a band on every second line, in small but clear type.',
      ],
      ['Type', 'Sofia Sans Semi Condensed.'],
      [
        'Ink',
        'Black, with pale grey bands and one signal red mark at the total.',
      ],
      ['Good for', 'Invoices with 30 to 80 lines.'],
      [
        'Risk',
        'In two columns each line shows its name only, without the description.',
      ],
    ],
  },
  {
    id: 'doc-checklist',
    name: '46. Checklist',
    section: 'doc-form',
    status: 'built',
    summary:
      'A box to tick in front of each line, so the client can check what arrived.',
    facts: [
      [
        'Layout',
        'The parties, the dates and the bank stand in a narrow left column. Each line starts with an empty square and a large quantity. A row at the end has a line for the name of the person who checked and the date.',
      ],
      ['Type', 'Lexend.'],
      ['Ink', 'Black, with leaf green boxes.'],
      ['Good for', 'Deliveries, rentals and site work.'],
      ['Risk', 'The boxes make no sense for services without parts.'],
    ],
  },
  {
    id: 'doc-airmail',
    name: '47. Airmail',
    section: 'doc-form',
    status: 'built',
    summary:
      'An airmail envelope: a striped edge, the address in the middle and the amount where the stamp goes.',
    facts: [
      [
        'Layout',
        'A border of slanted stripes frames every sheet. The seller stands small at the top left, the stamp with the amount and the date at the top right, the client large in the middle, the lines below.',
      ],
      ['Type', 'Courier Prime.'],
      ['Ink', 'Black, with red and blue stripes.'],
      ['Good for', 'Clients abroad and online shops.'],
      ['Risk', 'The stripes are at the edge and some printers cut them.'],
    ],
  },
  {
    id: 'doc-notepad',
    name: '48. Notepad',
    section: 'doc-form',
    status: 'built',
    summary:
      'A page from a dotted notepad, with headings and the total written by hand.',
    facts: [
      [
        'Layout',
        'A pale dot grid covers the sheet and every line of text sits between its dots. Two holes at the top. The amount due at the top right has a pen ring around it, and the total is in the same hand.',
      ],
      ['Type', 'Kalam for headings and the total, Nunito Sans for text.'],
      ['Ink', 'Black text, headings in ink blue.'],
      ['Good for', 'Tutors, gardeners, sitters and one-person firms.'],
      ['Risk', 'Looks informal. Not for a public office.'],
    ],
  },
];
