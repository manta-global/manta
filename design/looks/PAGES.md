# Pages and sizes

Each look has these 135 pages. The key is the last part of the address: `/lab/d/<look>/<key>.html`. "Product file" is the part of the app that the page copies: when you change that file, change the page.

## Sizes

| Width | Device | Real today? |
|---|---|---|
| 1920, 1440, 1280 | Desktop window | Yes |
| 1180, 820 | Tablet, or a narrow window | The app has no tablet version. The website uses these widths |
| 800 x 560 | The smallest window of the app | Yes (`app.js`) |
| 390 | Phone | No. Manta is a desktop app. These pages show how each look goes to a phone |

Every app, website, email and brand page has a light and a dark version. The app pages also have a macOS, a Windows and a Linux window. Images have one fixed size.

## The app of today

| Pages | Keys | Product file |
|---|---|---|
| Dashboard: with data, with checklist, first start | `dashboard`, `dashboard-checklist`, `dashboard-empty` | `app/containers/Dashboard.jsx`, `app/components/dashboard/` |
| Invoices: list, selection, row menu, no results, empty, deleted | `invoices`, `invoices-selected`, `invoice-menu`, `invoices-no-results`, `invoices-empty`, `undo-toast` | `app/containers/Invoices.jsx`, `app/components/invoices/`, `app/components/table/DataTable.jsx` |
| Invoice: open, record payment | `invoice-detail`, `record-payment` | `InvoiceDetailSheet.jsx`, `RecordPaymentDialog.jsx` in `app/components/invoices/` |
| Credit notes: list, open | `credit-notes`, `credit-note-detail` | `CreditNoteDetailSheet.jsx`, `creditNoteColumns.jsx` in `app/components/invoices/` |
| Estimates: list, row menu, empty | `estimates`, `estimate-menu`, `estimates-empty` | `app/containers/Estimates.jsx`, `app/components/estimates/` |
| Recurring: list, open, edit, empty | `recurring`, `recurring-detail`, `recurring-edit`, `recurring-empty` | `app/containers/Recurring.jsx`, `app/components/recurring/` |
| Editor: new, edit, end of the form, fields menu, suggestions, errors, new estimate, unsaved changes | `new-invoice`, `edit-invoice`, `edit-invoice-end`, `customize-fields`, `client-suggestions`, `invoice-errors`, `new-estimate`, `unsaved-changes` | `app/containers/Form.jsx`, `app/components/form/editor/` |
| Preview: Minimal, Business, template list, estimate | `preview`, `preview-business`, `preview-templates`, `preview-estimate` | `app/components/preview/InvoicePreviewSheet.jsx`, `app/components/invoiceStyle/`, `preview/templates/` |
| E-invoice: problems, ready | `einvoice`, `einvoice-ok` | `app/components/preview/EInvoiceExport.jsx`, `app/components/einvoice/EInvoiceChecklist.jsx` |
| Email address needed | `email-address` | `app/components/email/EmailAddressDialog.jsx` |
| Clients: list, empty, open, edit, new | `clients`, `clients-empty`, `client-detail`, `client-edit`, `client-new` | `app/containers/Contacts.jsx`, `app/components/contacts/` |
| Items: list, empty, archived, open, edit | `items`, `items-empty`, `items-archived`, `item-detail`, `item-edit` | `app/containers/Items.jsx`, `app/components/items/` |
| Settings: 7 sections, tax rate, e-invoice consent, template list, import | `settings-profile`, `settings-invoice`, `settings-appearance`, `settings-language`, `settings-export`, `settings-sounds`, `settings-updates`, `settings-tax-dialog`, `settings-einvoice-consent`, `settings-templates`, `settings-import` | `app/containers/Settings.jsx`, `app/components/settings/` |
| Search and commands, shortcuts, collapsed sidebar | `search`, `search-commands`, `shortcuts`, `sidebar-collapsed` | `CommandPalette.jsx`, `ShortcutsDialog.jsx`, `AppSidebar.jsx` in `app/components/layout/` |
| Update available, update ready | `update-available`, `update-ready` | `app/components/layout/UpdateProvider.jsx` |
| Crash page, loading | `app-error`, `loading` | `app/components/shared/ErrorBoundary.jsx` |

Only for a phone, not in the app: `more` (the rest of the navigation) and `settings-menu` (the list of settings sections).

## Planned features

None of these is built. Each page follows the Result section of its plan.

| Page | Key | Plan |
|---|---|---|
| Received invoices, receive an e-invoice | `received-invoices`, `receive-einvoice` | [048](../../plans/048-spike-einvoice-receive.md) |
| Aging, client statement | `aging`, `client-statement` | [049](../../plans/049-spike-aging-and-statements.md) |
| Review of recurring drafts | `recurring-review` | [050](../../plans/050-spike-recurring-review-queue.md) |
| CSV files for the accountant | `export-accountant` | [051](../../plans/051-spike-estimate-and-tax-csv.md) |
| A currency for each item price | `item-prices` | [063](../../plans/063-spike-currency-aware-catalog.md) |

## Website, email, images, brand

| Group | Pages | State today |
|---|---|---|
| Website | `site-home`, `site-features`, `site-einvoices`, `site-data`, `site-download`, `site-guide`, `site-changelog`, `site-404` | Manta has no website, only the README |
| Email, today | `mail-invoice-draft`, `mail-reminder-draft`: the plain text that opens in the mail app | Built (`app/components/email/`) |
| Email, planned | `mail-invoice`, `mail-reminder`, `mail-estimate`, `mail-credit-note`, `mail-receipt`, `mail-statement`, `mail-release`, `mail-signature` | Manta sends no email itself |
| Social images | 25 images at exact sizes: Open Graph, GitHub, X, LinkedIn, Instagram, Facebook, Mastodon and Bluesky, YouTube, Product Hunt, profile picture, a carousel of 4 | None used |
| Brand | `brand-logo`, `brand-icon`, `brand-color`, `brand-type`, `brand-components`, `brand-voice` | The logo and the icon exist |
| Installers and stores | Mac disk image, Windows installer sidebar and header, splash, Linux store picture, Mac App Store and Microsoft Store pictures | The installers use the default pictures |

The sizes of social and store images change. Check the current size of a platform before you upload.

## Documents

The collection `documents/` has 50 templates with 11 documents each: invoice, discount and paid, part payment, a long invoice, estimate, credit note, US Letter, German, reminder letter, statement and receipt. The last three are planned. A4 is 794 x 1123 px, US Letter 816 x 1056 px.
