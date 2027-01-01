import { expect, test } from '@playwright/test';

/**
 * Onboarding (issue #16): creating a new database offers sample data behind an
 * explicit opt-in. With the opt-in, the witchy sample invoices show up and the
 * first-invoice checklist stays hidden. Without it, the database starts empty
 * and the checklist shows its three steps.
 */

test('new database loads sample data only when opted in', async ({ page }) => {
  const stamp = Date.now();
  const withSample = 'e2e-sample-' + stamp;
  const withoutSample = 'e2e-plain-' + stamp;

  await page.goto('/');
  await page.getByRole('button', { name: 'Create new database' }).click();
  const dialog = page.getByRole('dialog');
  const optIn = dialog.getByRole('checkbox', { name: 'Load sample data' });
  await expect(optIn).not.toBeChecked();
  await dialog.getByLabel('Database name').fill(withSample);
  await optIn.check();
  await dialog.getByRole('button', { name: 'Save' }).click();

  await page
    .getByRole('button', { name: 'Close' })
    .first()
    .click()
    .catch(() => {});

  // The invoice list shows the client on each sample invoice.
  await expect(page.getByText('The Midnight Coven').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Owl Post Apothecary').first()).toBeVisible();
  await expect(page.getByTestId('first-invoice-checklist')).toHaveCount(0);

  // Start again with a fresh browser state and skip the opt-in.
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await page.getByRole('button', { name: 'Create new database' }).click();
  const plainDialog = page.getByRole('dialog');
  await expect(plainDialog.getByRole('checkbox', { name: 'Load sample data' })).not.toBeChecked();
  await plainDialog.getByLabel('Database name').fill(withoutSample);
  await plainDialog.getByRole('button', { name: 'Save' }).click();

  await page
    .getByRole('button', { name: 'Close' })
    .first()
    .click()
    .catch(() => {});
  const checklist = page.getByTestId('first-invoice-checklist');
  await expect(checklist).toBeVisible({ timeout: 20_000 });
  await expect(checklist.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('The Midnight Coven')).toHaveCount(0);
});
