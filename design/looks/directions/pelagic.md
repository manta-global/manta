# Pelagic

## The idea
Today the logo is violet and the app is grey with a blue accent. Pelagic takes the manta seriously: the open sea where it lives. The deep rail is the water, the work area is the light above it, and orchid is the one thing that glows.

## Colour
- Deep indigo, `#17124f` to `#3023ae`: rail, title bar, primary buttons, strong grounds.
- Orchid, `#c86dd7`: the active nav item, the round New button, focus. Never as text on white.
- Work area: cool light `#f5f6fb`, white cards, pale violet `#e7e0fb` for the selected row.
- Dark mode is a night dive: grounds from `#080620` (rail) to `#1d1a58` (menus), orchid becomes the primary with dark text on it.
- Flat colour only. The logo is the one gradient.

## Type
Rethink Sans, 400 to 800, tabular numbers everywhere. Titles 800 and tight (-0.03em), section heads 700, body 400.

## Shell
- 1101 px and up: a 72 px rail with icons and small labels, the list, and the open document as a third pane (`.win[data-sheet]`). The list never gets covered. `.sheet.wide` (PDF preview) takes more room than the list.
- The list hides its less important columns: `.low` when a pane is open, and every column without a phone slot when its pane is under 680 px (container query).
- 641 to 1100 px: the rail stays (72, then 60 px under 900). The sheet lies over the list with a shade.
- Phone: bottom tabs on indigo, orchid for the active tab and New.
- Dialogs stay in the middle, over a shade.
- Corners 10 to 14 px. Pills only for status badges and the round buttons.

## Website, emails, images, installers
Deep indigo ground, white type, `--art-font` 800 and tight. The picture is one large flat orchid manta, cropped by the edge. No glow, no glass, no gradient.

## Rules
- No gradients, no blur, no soft glows. Depth comes from colour steps and one line.
- Orchid sits on indigo, or fills a small shape with indigo text on it.
- One orchid thing per area.

## Risks
- Needs 1100 px for three panes. Below that the sheet covers the list.
- The rail carries icons with 10.5 px labels. Translations that are long need a shorter word.
- A pane for every document makes narrow lists lose columns, so the phone mapping (`data-on`) must stay good.
- Orchid on indigo is strong. If the rail grows busy, it tires the eye.
