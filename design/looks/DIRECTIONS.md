# Directions

**Decision (2026-12-24): Manta keeps the Current look.** Carbon, Pelagic and Counter are not chosen. They stay here as a record, and as a source of ideas.

Three ways to take Manta further. Each one has all 133 pages, in light and dark, so you can judge the same screen in each. The full idea of each direction is in [`directions/`](directions/).

| | Current | 1. Carbon | 2. Pelagic | 3. Counter |
|---|---|---|---|---|
| Idea | Neutral desktop app | A pad of carbon copies: the color of the sheet is the state | The violet of the manta becomes the product color | A workshop counter: big figures, big buttons |
| Navigation | Sidebar | Tabs across the top | Narrow icon rail | Dock at the bottom |
| An open document | A drawer over the list | A drawer in the color of its state | A third pane. The list stays in view | A slip in the middle |
| Invoice rows at 1440 x 900 | 12 | 11 | 11 | 6 |
| Type | System font | Libre Franklin, Martian Mono | Rethink Sans | Gabarito, Atkinson Hyperlegible Next |
| Good for | Everyone, no surprise | Long lists, quick checks of what is overdue | Many documents in one session | Tablets, phones, occasional use |
| Main risk | Nothing says "Manta" | A list of paid invoices is a wall of green | It needs 1100 px for three panes | Fewer rows, and the dock takes height |
| Cost to build | None | Medium: tokens, table rows, navigation | Medium: tokens, navigation, drawer to pane | High: navigation, all sizes, lists as blocks |

## The recommendation before the decision: Pelagic

- **It solves a real problem.** The logo is violet and the app accent is blue (`#469fe5`). Pelagic uses the two colors of the logo everywhere.
- **It saves work.** The most common task is to look at one invoice after the other. The drawer of today covers the list. The pane does not.
- **It is the smallest step.** The page structure stays. The changes are tokens, the sidebar and the drawer.

Take one thing from each of the other two:

- From **Carbon**: the overdue row. Tint only the overdue rows, not all of them.
- From **Counter**: the sizes on a phone and a tablet (44 px targets, larger figures).

## A safe order to build it, if the decision changes

1. Colors in `ui/styles/globals.css`. This alone makes the app, the logo and the website agree.
2. The icon rail in the sidebar.
3. The open document as a pane from 1101 px. Below that, the drawer stays.
4. The Pelagic document template as a third choice next to Minimal and Business. Do not change those two: customers use them.

The status of each look is in `looks.mjs`. If the decision changes, set the new direction to `chosen` and the others to `not-chosen`.
