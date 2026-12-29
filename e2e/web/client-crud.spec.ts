import { expect, test } from '@playwright/test';

/**
 * Safety-net spec: client CRUD through the renderer UI.
 * Covers the add/list/edit journey that a design rework is most likely to touch.
 * Follows the bootstrap pattern from v2-layout.spec.ts: create a database via the
 * API, open it in the browser through the database chooser, then drive the UI.
 */

test('client can be created, listed, and edited through the UI', async ({ page, request }) => {
  const databaseName = `e2e-client-crud-${Date.now()}.sqlite`;
  const databaseKey = `e2e-client-crud-${Date.now()}`;

  const databaseResponse = await request.post('http://127.0.0.1:3013/api/databases', {
    data: { fullPath: databaseName, mode: 'create', dbType: 'SQLite', databaseKey, workspaceId: databaseKey }
  });
  expect(databaseResponse.ok()).toBe(true);

  // Bootstrap the browser onto the database via the chooser, like a real user.
  // The chooser stores a plain array of full paths in localStorage.
  await page.goto('/clients');
  await page.evaluate(database => localStorage.setItem('databases', JSON.stringify([database])), databaseName);
  await page.reload();
  await page.getByText(databaseName, { exact: true }).last().click();

  // First-visit announcement dialog (survey/Pro notice) overlays the app — dismiss it.
  await page
    .getByRole('button', { name: 'Close' })
    .first()
    .click()
    .catch(() => {});

  // Empty state first.
  await expect(page.getByText('Selected a client to view details.')).toBeVisible();

  // Create a client through the empty-state Add client button.
  await page.getByRole('button', { name: 'Add client' }).click();
  const dialog = page.getByRole('dialog');
  // NB: accessible names are plain ("Name"), the visible label shows "Name *".
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Witch Daddy Labs');
  await dialog.getByRole('textbox', { name: 'Short name', exact: true }).fill('WDL');
  await dialog.getByRole('textbox', { name: 'Email', exact: true }).fill('hello@witchdaddylabs.com');
  await dialog.getByRole('button', { name: 'Save' }).click();

  // The new client appears in the list.
  await expect(page.getByText('Witch Daddy Labs').first()).toBeVisible();

  // Select it in the list to edit, then rename.
  await page.getByText('Witch Daddy Labs').first().click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Witch Daddy Labs Pty Ltd');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Witch Daddy Labs Pty Ltd').first()).toBeVisible();

  // No application error anywhere in the journey.
  await expect(page.locator('body')).not.toContainText('Application error');
});
