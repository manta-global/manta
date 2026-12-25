# Looks: one stylesheet for each

`skins/<look>.css` gives all pages of one look their colours, type, shapes and shell. The pages (`pages/`) and the structure (`css/app.css` and one file for each area) are the same for every look. Loaded in this order:

`css/fonts.css`, the tokens of `ui/styles/globals.css` (light and dark), `css/app.css`, `css/<area>.css`, `skins/<look>.css`.

`html` carries `data-look`, `data-area` (`app`, `site`, `mail`, `social`, `brand`, `install`), `data-page`, `data-os` (`mac`, `win`, `linux`) and `data-mode="dark"`.

## Tokens

1. **The tokens of the product:** `--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--muted`, `--accent`, `--border`, `--input`, `--ring`, `--sidebar`, `--brand`, `--link`, `--chart-1` to `--chart-5`, `--status-<state>` and `--status-<state>-bg`, each with its `-foreground`. The names are the same as in `ui/styles/globals.css`, so a chosen look can move into the product. A skin sets each one in `:root` and again in `:root[data-mode='dark']`.
2. **Shape and type** (`css/app.css`): `--font`, `--font-title`, `--font-num`, `--title-size`, `--title-weight`, `--title-track`, `--r-control`, `--r-input`, `--r-card`, `--r-panel`, `--r-badge`, `--h-control`, `--row`, `--pad`, `--nav-w`, `--shadow-control`, `--panel-shadow`, `--shadow-over`, `--scrim`.
3. **The logo:** `--mark-1` (dark end) and `--mark-2` (light end) of the manta.
4. **Website, emails, images:** `--art-bg`, `--art-ink`, `--art-dim`, `--art-accent`, `--art-accent-ink` for the strong ground of a hero, an image or an installer, and `--art-font`, `--art-weight`, `--art-track` for its headline. The defaults are in `css/app.css`.

## Rules

- Text contrast 4.5:1, large text 3:1, in light and dark. Tap targets 44 px at 640 px and below. No sideways scroll at 360 px.
- No thick coloured border on one side only. No gradient text. No emoji. No outside requests.
- The skin may move the shell with CSS grid. It must not hide a function: each navigation item stays reachable at each width.
- App pages stay calm. The website, the images and the empty pages can be bold.
