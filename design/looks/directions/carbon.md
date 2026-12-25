# Carbon

## The idea
Manta as a pad of carbonless forms. An invoice pad has a white, a yellow and a pink sheet. In Carbon the colour of the sheet is the state of the document, so you see the state before you read a word.

- White: draft.
- Canary yellow: open (pending, partly paid, sent).
- Pink: overdue or expired.
- Green: paid or accepted.
- Grey: closed (cancelled, declined). A refund is pale blue.

A list row carries its tint across the whole row. A detail panel or card takes the tint of its document.

## Colours
- Ink: blue-black `#14203a`, like carbon copy ink. Never pure black.
- Ink blue `#1b3aa8` for actions, links and focus. The only other colour besides the tints.
- Form red `#b0152a` for pad numbers (invoice numbers) and the overdue count.
- Desk (title bar and tab row): grey-blue `#c9cfdc`. Sheet: near white.
- Tints: yellow `#fff2a0`, pink `#ffd1db`, green `#cdeed3`, grey `#dde0e7`.
- Dark mode is the pad on a dark desk, not inverted paper: desk `#080c1a`, sheet `#131b33`, tints as deep tones (brown-yellow, plum, forest) with light text.
- The manta logo is one ink colour, running from dark ink to a lighter ink blue.

## Type
- Libre Franklin for text. Titles at weight 800.
- Martian Mono for numbers and amounts, like a stamped pad number.
- Column heads are small and bold, set in a boxed band with a heavy ink rule under them.

## Shell
- No sidebar. The navigation is a row of index tabs under the title bar (901 px and up). The active tab has no bottom edge and joins the sheet below it.
- Dashboard to Items are tabs. Settings and Help are plain items at the end. New Invoice is a blue button at the right end.
- At 900 px and below the tabs scroll sideways in the same row, so every item stays reachable. New Invoice comes first there.
- Phone: the tab bar stays at the bottom, rows become tinted cards.
- The main panel is the sheet. Its edge shows a yellow and a pink copy underneath, 1 px and 2 px offset. No other shadows.

## Rules
- Corners 2 to 4 px.
- Fields are boxes with the label small, in the top corner inside the frame.
- Perforation, a dotted line, separates a list from its totals and a page from its footer. A double rule sits under each title.
- Status badges are stamps: a thin outline in the text colour.
- Website, emails, images, brand sheets and installers: canary yellow ground, ink text, Libre Franklin at weight 900, form rules as the only ornament.

## Risks
- A long list of paid invoices is a wall of green. It is loud on a busy account.
- Tint plus a badge says the state twice. That is on purpose, but colour alone never carries it: every row keeps its text badge.
- Yellow ground on the website is strong. It must stay a printed form, not an editorial page.
- Martian Mono is wide. Long amounts need room in narrow columns.
