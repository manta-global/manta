# Using Manta

[Back to the README](../README.md)

## Create your first invoice

1. Open **Settings → Profile**. Enter your business name and contact details. Choose a PNG, JPG or SVG logo up to 2 MiB.
2. In **Settings → Invoices**, check the next invoice number, currency and tax settings. Under **Invoice Style**, choose the default template.
3. Select **New Invoice**. Choose a saved client or enter the client's details. Use **Customize Fields** to add a due date, discount or note.
4. Enter a description, unit price and quantity. Reuse items from the catalog or add a new line. Check the total before you continue.
5. Choose **Save Draft** to finish later or **Save & Preview** to review the document.

![Invoice editor with eight units at 125 USD each and a total of 1,000 USD](images/editor.png)

## Change one document

In the preview, select the picture under **Template**. A list of the 50 templates opens next to the document, and the document changes with each choice. Use the back arrow to return to the other controls. Adjust the language and the date format, and turn the logo or the recipient on or off. **Minimal** and **Business** also let you change the alignment, font size, logo size and accent color. The other templates have a fixed look, and they start a new page when the items do not fit. Choose **Save Style** to keep these settings for this document. Choose **Use Default Style** to follow the settings again.

![Business template in the dark interface with the style controls open](images/business.png)

## Send an invoice

- **Export PDF** saves a file you can print. Choose the export folder in **Settings → Exports**.
- **Email Invoice** opens your mail app and selects the PDF in its folder. **Attach the PDF yourself** and check the recipient before you send. If the message is cut short, use **Copy full message** and paste it into the email.
- Edit invoice and reminder text in **Settings → Invoices → Email Templates**. Use the balance placeholder in reminders to show the amount still due.

For electronic invoices, open **Settings → Invoices → E-invoice**. Enable export, read the notice and complete the checklist. Finalize the invoice and use the preview to export XRechnung (UBL XML) or Factur-X (EN 16931 PDF with embedded XML). Validate the file against the recipient's requirements before sending it.

## Track payments and credits

Select a currency on the **Dashboard** to review outstanding and overdue amounts, payments this month and the six-month payment chart.

Open an invoice and choose **Record Payment**. Enter the date and amount or choose **Pay Full Balance**. The amount cannot exceed the balance due. A draft must be saved as an invoice before you can record a payment.

Use **Create Credit Note** to credit an invoice. Open the linked credit note from the invoice details or follow the link back to the original invoice.

## Reuse work

- Convert an estimate to an invoice when the client accepts it.
- Use **Recurring → New Recurring Invoice** for repeat work. Manta creates drafts when it runs. Review and send each one yourself. A monthly schedule for the 31st uses the last day of shorter months and returns to the 31st when possible.

## Back up or move your data

1. In **Settings → Exports**, select **Export Backup**. Store the JSON file securely. It contains business records and settings. The invoices CSV is for spreadsheets and cannot restore your data.
2. On the destination computer, open **Settings → Exports** and select **Import**. Choose the JSON file and review the record counts and warnings.
3. For matching records, select **Keep My Version** or **Use the Backup Version**. Select **Import Settings** only if you want the saved preferences too.
4. Complete the import and check the counts of added, replaced and skipped records. Manta makes a safety backup before import. Use **Show Safety Backup** to locate it.
