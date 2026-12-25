# Counter

## The idea
A workshop counter. Someone stands there with dusty hands and invoices twice a month, on a tablet beside the till or on a phone. So the figures are big, the buttons are 48 px, the page shows one thing at a time and keeps few lines.

## Colour
- Ground: clear pale green, #dcebdf. Ink: deep pine, #0f3b2c. Cards and sheets: white. White on green is enough, so cards have no shadow.
- One coral, #ff6b4a, with dark ink (#240d06) on it. It marks the main action of a page and nothing else. Text accents in images use a deeper coral (#b23a1d) because coral text on green is too pale.
- Status is a word in a colour (amber, red, green, violet), not a filled badge, inside lists.
- Dark mode is evening in the workshop: deep pine grounds in steps (#0a261d, #11382b, #164232), pale green text, the same coral.
- Logo: both ends of the manta are pine. In dark mode both are pale green.

## Type
- Gabarito 600 to 800 for titles and figures. Page title 44 px (36 px on a phone). Balance figures 44 px. Amounts in a list 20 px.
- Atkinson Hyperlegible Next for text, 17 px. Labels 16 px.

## Shell
- No sidebar. One centred column, 1040 px of content. Editors and the PDF preview get 1336 px.
- A small title bar in the ground colour, with the search pill.
- The navigation is a dock: a pine bar with round corners that floats at the bottom centre. Icons with labels, the coral New Invoice button in the middle, Settings and Help as icons at the end. Between 641 and 1060 px the labels go and the dock keeps its icons. The page has 104 px of space at its bottom, so the dock never covers content, the page footer, the toast or the selection bar.
- Phone: a pine tab bar with a round coral button that stands out of it.
- Sheets are slips of paper: centred, up to 640 px, they rise from the bottom. The wide sheet is almost full width.

## Rules
- Each list row is its own white block, 68 px or more, with fully round corners (24 px).
- Fields are 52 px high. Buttons are pills, 48 px. Small buttons are 44 px.
- No shadows on cards. Only sheets, dialogs, the dock and menus have one.
- The page header button for New Invoice is hidden above 640 px, because the dock holds it.

## Risks
- Fewer rows fit on a screen. A user with 200 invoices scrolls more.
- The dock takes 104 px of height on a short window.
- Coral on the pale green ground fails 3:1 as text, so coral is only a fill with dark ink on it.
- Ten items in the dock is the limit. A new top-level page needs a second row or a More item.
