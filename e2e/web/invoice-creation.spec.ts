import { expect, type APIResponse, test } from '@playwright/test';

/**
 * Safety-net spec: invoice creation + automatic numbering through the renderer UI.
 * The core money journey: create an invoice for a client with an item and
 * a layout, verify it persists with number 1, then create a second invoice
 * and verify the app auto-suggests and persists the incremented number 2.
 * Reference data (business, client, item) is seeded through the API first.
 */

const apiBaseUrl = 'http://127.0.0.1:3013';

/** These APIs return HTTP 200 with {"success": false} on validation errors,
 *  so checking .ok() alone can pass a failed seed. Assert success in the body. */
const expectSuccess = async (response: APIResponse) => {
  expect(response.ok(), `HTTP failure: ${response.status()} ${await response.text()}`).toBe(true);
  const body = await response.json();
  expect(body.success, `API rejected payload: ${JSON.stringify(body)}`).toBe(true);
  return body;
};

test('invoice can be created through the UI with sequential numbering', async ({ page, request }) => {
  const stamp = Date.now();
  const databaseName = `e2e-invoice-${stamp}.sqlite`;
  const databaseKey = `e2e-invoice-${stamp}`;
  const headers = { 'x-database-key': databaseKey, 'x-workspace-id': databaseKey };

  await expectSuccess(
    await request.post(`${apiBaseUrl}/api/databases`, {
      data: { fullPath: databaseName, mode: 'create', dbType: 'SQLite', databaseKey, workspaceId: databaseKey }
    })
  );

  // Seed reference data BEFORE opening any UI drawer: RTK Query caches
  // drawer lists on first open, so late seeds don't show up.
  // NB: businesses.shortName and items.amount are NOT NULL — required payload fields.
  await expectSuccess(
    await request.post(`${apiBaseUrl}/api/businesses`, {
      headers,
      data: { name: 'Witch Daddy Labs', shortName: 'WD', isArchived: false }
    })
  );
  await expectSuccess(
    await request.post(`${apiBaseUrl}/api/clients`, {
      headers,
      data: { name: 'Carlos the Client', shortName: 'CC', isArchived: false }
    })
  );
  await expectSuccess(
    await request.post(`${apiBaseUrl}/api/items`, {
      headers,
      data: { name: 'Design consultation', amount: '150.00', isArchived: false }
    })
  );

  // Bootstrap the browser onto the database via the chooser.
  await page.goto('/invoices');
  await page.evaluate(database => localStorage.setItem('databases', JSON.stringify([database])), databaseName);
  await page.reload();
  await page.getByText(databaseName, { exact: true }).last().click();
  await page
    .getByRole('button', { name: 'Close' })
    .first()
    .click()
    .catch(() => {});

  // MUI drawers animate open; row clicks fired mid-animation can get eaten,
  // so each selection retries: click the row, check the trigger shows the
  // value, and re-click the row if it didn't register.
  const settle = (ms = 400) => page.waitForTimeout(ms);

  const selectRow = async (triggerName: RegExp, rowText: string, valueName: string) => {
    const valueButton = page.getByRole('button', { name: valueName });
    // Only one drawer is visible at a time (MUI keeps the others mounted-hidden).
    const drawer = page.locator('.MuiDrawer-paper:visible');
    for (let attempt = 0; attempt < 3; attempt++) {
      // Entity names also appear in the form tiles, so always open the drawer
      // explicitly and scope the row lookup to the drawer itself.
      await page
        .getByRole('button', { name: triggerName })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await expect(drawer)
        .toBeVisible({ timeout: 5_000 })
        .catch(() => {});
      await settle();
      const row = drawer.getByText(rowText).first();
      // Bound each row click: a mid-animation click can hang on an element
      // that is detaching — the loop retries on the next pass.
      await row.click({ timeout: 5_000 }).catch(() => {});
      if (await valueButton.isVisible().catch(() => false)) return;
    }
    await expect(valueButton).toBeVisible({ timeout: 10_000 });
  };

  /**
   * Fill one invoice through the UI and save it.
   * `invoiceNumber`: value to type into the Invoice number field, or undefined
   * to leave it empty and wait `expectedSuggestion` for the auto-suggested
   * number (InvoiceInformationDropdown fetches the next sequence for the
   * business+client pair once history exists).
   */
  const createInvoice = async (invoiceNumber: string | undefined, expectedSuggestion: string): Promise<void> => {
    // Start a new invoice from the list. With an empty list the empty-state
    // "Add invoice" button is present; otherwise use the Add FAB.
    const addButton = page.getByRole('button', { name: 'Add invoice' });
    if (await addButton.isVisible().catch(() => false)) {
      await addButton.click();
    } else {
      await page.getByRole('button', { name: 'Add', exact: true }).click();
    }
    await page.getByText('Create new', { exact: true }).click();

    // The required set (see Form.tsx checkFormValid): currency, business, client,
    // item, layout, issuedAt, invoiceNumber, language.
    await selectRow(/^CURRENCY \*/, 'United States Dollar', 'CURRENCY * USD / $');
    await selectRow(/^BUSINESS \*/, 'Witch Daddy Labs', 'BUSINESS * Witch Daddy Labs');
    await selectRow(/^BILL TO \*/, 'Carlos the Client', 'BILL TO * Carlos the Client');

    await page.getByRole('button', { name: 'ADD ITEM *' }).click();
    await settle();
    const itemRow = page.getByText('Design consultation').first();
    await expect(itemRow).toBeVisible();
    await itemRow.click();
    // Selecting an item opens the Item Metadata Setter modal
    // (Quantity/Amount prefilled) — confirm it with the modal's Save.
    const itemModal = page.getByRole('dialog');
    await itemModal.getByRole('button', { name: 'Save' }).click();
    // The item must land in the invoice before continuing.
    await expect(page.getByText('Design consultation').first()).toBeVisible();

    // Invoice number (required). NB: after adding an item, the top-row
    // buttons lose their accessible names; match the visible text instead
    // (the click bubbles to the button).
    await expect(page.getByText('INVOICE INFORMATION *')).toBeVisible();
    await page.getByText('INVOICE INFORMATION *').click();
    // Accessible name is "Invoice number" — the * is an aria-hidden marker.
    const numberField = page.getByRole('textbox', { name: 'Invoice number', exact: true });
    await expect(numberField).toBeVisible();
    if (invoiceNumber !== undefined) {
      // First invoice: no history yet, so nothing is suggested — set the
      // starting number manually.
      await numberField.fill(invoiceNumber);
    } else {
      // Later invoices: the app auto-suggests the next sequence. Wait for the
      // async sequence fetch to fill the field (this is the numbering logic
      // a regression would break).
      await expect(numberField).toHaveValue(expectedSuggestion, { timeout: 15_000 });
    }
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();

    // Layout (required): switch to Preview, open Customize, pick Classic, switch back.
    await page.getByRole('button', { name: 'Preview' }).click();
    await page.getByRole('button', { name: 'Customize' }).click();
    await page.getByRole('combobox', { name: 'Layout' }).fill('Cl');
    await page.getByRole('option', { name: 'Classic' }).click();
    await page.getByRole('button', { name: 'Return back' }).click();
    await page.getByRole('button', { name: 'Edit' }).click();

    // Save the invoice: the main Save button in the header must now be enabled.
    const saveButton = page.locator('main').getByRole('button', { name: 'Save' });
    await expect(saveButton).toBeEnabled();
    // Capture the save POST's own response — the authoritative persistence signal.
    const saveResponsePromise = page.waitForResponse(
      response => response.url().includes('/api/invoices') && response.request().method() === 'POST'
    );
    await saveButton.click();
    const saveResponse = await saveResponsePromise;
    expect(saveResponse.ok(), `Save failed: ${await saveResponse.text()}`).toBe(true);
    const saved = await saveResponse.json();
    expect(saved.success, `API rejected invoice: ${JSON.stringify(saved)}`).toBe(true);
  };

  // First invoice: manual starting number 1 (no history to suggest from).
  await createInvoice('1', '');

  // Second invoice: the suggested-number logic must propose and persist 2.
  await createInvoice(undefined, '2');

  // Verify both invoices persisted with sequential numbers through the API.
  const listResponse = await request.get(`${apiBaseUrl}/api/invoices?type=invoice`, { headers });
  const listBody = await expectSuccess(listResponse);
  // The list is newest-first; sort for the assertion.
  const numbers = listBody.data.map((i: { invoiceNumber: string }) => i.invoiceNumber).sort();
  expect(numbers).toEqual(['1', '2']);

  // No application error anywhere in the journey.
  await expect(page.locator('body')).not.toContainText('Application error');
});
