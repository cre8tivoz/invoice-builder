import { expect, test } from '@playwright/test';

/**
 * A11y floor spec: keyboard skip link and 44px touch targets.
 * Follows the bootstrap pattern from client-crud.spec.ts: create a database via
 * the API, open it through the chooser, then drive the UI.
 */

test.beforeEach(async ({ page, request }) => {
  const databaseKey = `e2e-a11y-${Date.now()}`;
  const databaseResponse = await request.post('http://127.0.0.1:3013/api/databases', {
    data: {
      fullPath: `${databaseKey}.sqlite`,
      mode: 'create',
      dbType: 'SQLite',
      databaseKey,
      workspaceId: databaseKey
    }
  });
  expect(databaseResponse.ok()).toBe(true);

  await page.goto('/invoices');
  await page.evaluate(
    database => localStorage.setItem('databases', JSON.stringify([database])),
    `${databaseKey}.sqlite`
  );
  await page.reload();
  await page.getByText(`${databaseKey}.sqlite`, { exact: true }).last().click();

  // First-visit announcement dialog overlays the app — dismiss it.
  await page
    .getByRole('button', { name: 'Close' })
    .first()
    .click()
    .catch(() => {});
});

test.describe('accessibility floor', () => {
  test('skip link is hidden until keyboard focus and then jumps to main content', async ({ page }) => {
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skipLink).toBeAttached();

    // Hidden via clip-path while unfocused (Playwright's visibility check ignores clip).
    expect(await skipLink.evaluate(el => getComputedStyle(el).clipPath)).toBe('inset(100%)');

    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    expect(await skipLink.evaluate(el => getComputedStyle(el).clipPath)).toBe('inset(0%)');

    await skipLink.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test('interactive targets clear the 44px touch floor on the invoices screen', async ({ page }) => {
    await expect(page.getByText('No data based on search criteria')).toBeVisible();

    const boxes = await page.locator('button').evaluateAll(els =>
      els
        .map(el => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return {
            h: rect.height,
            label: el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 30),
            display: style.display,
            visibility: style.visibility
          };
        })
        .filter(b => b.display !== 'none' && b.visibility !== 'hidden')
    );

    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      // The floating action button is intentionally larger; nothing may be smaller.
      expect(box.h, `button "${box.label}" too small`).toBeGreaterThanOrEqual(44);
    }
  });
});
