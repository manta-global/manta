# Designs

Every design of Manta: the app of today, the features that are planned, and three directions that were not chosen. They are mockups in code, not product code. The one exception is the invoices: the app ships them, and the lab shows the files of the app. Start the design lab to look at them:

```sh
npm run design        # http://127.0.0.1:8097/lab/
```

| Folder | What is in it |
|---|---|
| `looks/` | The whole product in 4 looks: Current, Carbon, Pelagic and Counter. Each look has the same 135 pages: app, planned features, website, email, social images, brand sheets, installers and stores |
| `documents/` | The invoices in the 50 templates of the app: Minimal and Business (React in `preview/templates/`), and 48 designs (`preview/designs/`) in five families (`doc-clear`, `doc-figures`, `doc-bold`, `doc-classic`, `doc-form`). Each template has the same 11 documents: invoices, estimate, credit note, and the planned reminder, statement and receipt |
| `shared/` | The sample data, the parts (buttons, fields, tables, menus) that every design uses. The fonts are in `static/fonts/designs/` |
| `lab/` | The tool only |
| `archive/` | Saved versions of designs. `lab/version.mjs` makes this folder when you save the first one |

Read next:

- [`looks/DIRECTIONS.md`](looks/DIRECTIONS.md): the decision to keep the Current look, and the three directions side by side.
- [`looks/PAGES.md`](looks/PAGES.md): every page, its sizes, and the product file it copies.
- [`looks/SKINS.md`](looks/SKINS.md): how to write the stylesheet of a look.
- [`IDEAS.md`](IDEAS.md): ideas for the lab that wait for a decision.

## Use the lab

The start page has one tab for the looks of the product and one tab for the invoices, and a tab for your shortlist (the stars). Open a design to see all its pages on a board, then click a page. The dropdowns at the top change the page, the screen width (390 to 1920 px), light or dark, and the window (macOS, Windows, Linux). Links in a page work, so you can click through the app. **Compare** puts looks or invoices side by side.

Restart the lab after you change an `.mjs` file. A change in a CSS file only needs a reload.

## Rules

- **One HTML for all looks.** A page is drawn once. A look is one file in `looks/skins/`. Do not write HTML for one look.
- **The Current look follows the app.** Its colors come from [`ui/styles/globals.css`](../ui/styles/globals.css) each time a page is drawn. When you change a screen of the app, change its page here too.
- **Planned features say so.** Their pages have a "Planned, not in the app yet" note with the plan number.
- **One set of facts.** Names, amounts and dates come from `shared/data.mjs`. Do not type an amount into a page.
- **No outside requests.** Fonts and pictures are files in this folder or in `static/`.

## Save a version before you change a design

```sh
node design/lab/version.mjs carbon "Before the new buttons"
node design/lab/version.mjs looks "All looks as approved"
node design/lab/version.mjs list
```

This saves every page as plain HTML in `archive/<collection>/<design>/v1`, then `v2`, and so on. The lab shows the versions and compares them. If nothing changed, it saves nothing. Never edit files in `archive/`. One version of a look is about 5 MB.

## Add designs

- **A page:** add it to a group in `looks/pages/<group>.mjs`. It appears in all looks. Styles that only this group needs go in `looks/css/`.
- **A group of pages:** add a file in `looks/pages/`. The lab finds it when it starts.
- **A look:** add a row in `looks/looks.mjs`, a stylesheet in `looks/skins/`, and its idea in `looks/directions/`.
- **An invoice template:** it is product code. Add `preview/designs/templates/<name>.mjs`, `preview/designs/css/<name>.css` (with a line in `css/index.css`), a row in `preview/designs/catalog.mjs` and a row in `documents/items.mjs`. The texts come from `i18n/<language>/document.json`. Parts that several templates share are in `preview/designs/common.mjs`; `headline(m)` there says what amount and date the reader needs first. The app measures how many lines fit on a sheet. The lab uses the `caps` in the file: `solo` (one sheet with the totals), `first`, `mid` and `last` (the sheet with the totals), and `capsLetter` for US Letter. Measure them with `npm run design:lengths -- <template>`. Then run `npm run design:stress -- <template>` and `npm run design:thumbs -- doc-<template>`, which also makes the picture for the template picker.
- **A new kind of design:** make a folder with a `collection.mjs`. `documents/collection.mjs` is a short example of the fields.

## Check and take pictures

| Command | What it does |
|---|---|
| `npm run design:check` | Opens every page at several widths, light and dark. Reports failed requests, script errors, outside requests, sideways scroll and text under the WCAG AA contrast. On an invoice it also reports text that the paper cuts off or that covers other text. Add names to check less: `npm run design:check -- carbon:mail` |
| `npm run design:lengths` | Prints invoices of 1 to 45 lines (A4 and US Letter, English and German, with and without a discount and a part payment). Reports text that the paper cuts off or that covers other text, and the largest safe `caps`. Add names to check less: `npm run design:lengths -- grid,slip` |
| `npm run design:stress` | Prints 60 difficult documents in each design with the code of the app: long names, 60 items, 8 decimals, missing facts, all languages. Reports text that is cut off or covered, facts that are missing and labels without a value. Add names, cases and a folder for pictures: `npm run design:stress -- slip,grid huge,vi /tmp/shots` |
| `npm run design:thumbs` | Makes the pictures on the start page again, and the pictures of the template picker in the app. Needs `cwebp` |
| `npm run design:product` | Takes a picture of each screen of the real app with the sample data, in `/tmp/manta-product`. Run `npm run build` first. It uses a temporary profile, never your own data |
| `node design/lab/shot.mjs pelagic dashboard,invoices@dark 1440,390` | Takes pictures of design pages, in `/tmp/lab-shots` |

The check does not list the low contrast of the Minimal and Business documents one by one, because they copy the product. It prints one count for each.
