# Designs

Every design of Manta: the app of today, the features that are planned, and three directions that were not chosen. They are mockups in code, not product code, and the app does not ship them. Start the design lab to look at them:

```sh
npm run design        # http://127.0.0.1:8097/lab/
```

| Folder | What is in it |
|---|---|
| `looks/` | The whole product in 4 looks: Current, Carbon, Pelagic and Counter. Each look has the same 133 pages: app, planned features, website, email, social images, brand sheets, installers and stores |
| `documents/` | The printed documents in 6 templates: Minimal and Business (built), and 4 new ones. Each template has the same 11 documents |
| `shared/` | The sample data, the parts (buttons, fields, tables, menus) and the fonts that every design uses |
| `lab/` | The tool only |
| `archive/` | Saved versions of designs. `lab/version.mjs` makes this folder when you save the first one |

Read next:

- [`looks/DIRECTIONS.md`](looks/DIRECTIONS.md): the decision to keep the Current look, and the three directions side by side.
- [`looks/PAGES.md`](looks/PAGES.md): every page, its sizes, and the product file it copies.
- [`looks/SKINS.md`](looks/SKINS.md): how to write the stylesheet of a look.
- [`IDEAS.md`](IDEAS.md): ideas for the lab that wait for a decision.

## Use the lab

The start page shows all designs. Open one to see all its pages on a board, then click a page. The dropdowns at the top change the page, the screen width (390 to 1920 px), light or dark, and the window (macOS, Windows, Linux). Links in a page work, so you can click through the app. **Compare** puts designs side by side.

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
- **A document template:** add a row in `documents/collection.mjs` and a file in `documents/templates/`.
- **A new kind of design:** make a folder with a `collection.mjs`. `documents/collection.mjs` is a short example of the fields.

## Check and take pictures

| Command | What it does |
|---|---|
| `npm run design:check` | Opens every page at several widths, light and dark. Reports failed requests, script errors, outside requests, sideways scroll and text under the WCAG AA contrast. Add names to check less: `npm run design:check -- carbon:mail` |
| `npm run design:thumbs` | Makes the pictures on the start page again. Needs `cwebp` |
| `npm run design:product` | Takes a picture of each screen of the real app with the sample data, in `/tmp/manta-product`. Run `npm run build` first. It uses a temporary profile, never your own data |
| `node design/lab/shot.mjs pelagic dashboard,invoices@dark 1440,390` | Takes pictures of design pages, in `/tmp/lab-shots` |

The check does not list the low contrast of the Minimal and Business documents one by one, because they copy the product. It prints one count for each.
