import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { loadSampleData } from '../../db/sampleData';
import type { DatabaseAdapter } from '../../../types/DatabaseAdapter';
import { getAllInvoices } from '../invoices';
import { createTestDatabase } from './testDb';

describe('loadSampleData', () => {
  let db: DatabaseAdapter;

  beforeEach(async () => {
    db = await createTestDatabase();
  });

  afterEach(async () => {
    await db.close();
  });

  const count = async (table: string) =>
    Number((await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))?.n ?? 0);

  it('loads a witchy business, clients, items, invoices and quotes across statuses', async () => {
    await expect(loadSampleData(db)).resolves.toBe(true);

    const business = await db.get<{ name: string }>('SELECT "name" FROM businesses');
    expect(business?.name).toBe("Grimalkin's Spellworks");
    expect(await count('clients')).toBe(3);
    expect(await count('items')).toBe(7);

    const invoices = await db.all<{ status: string }>(`SELECT "status" FROM invoices WHERE "invoiceType" = 'invoice'`);
    const quotes = await db.all<{ status: string }>(`SELECT "status" FROM invoices WHERE "invoiceType" = 'quotation'`);
    expect(invoices.length).toBeGreaterThanOrEqual(4);
    expect(quotes.length).toBeGreaterThanOrEqual(2);
    expect(new Set(invoices.map(i => i.status))).toEqual(new Set(['paid', 'unpaid', 'partially', 'closed']));
    expect(new Set(quotes.map(q => q.status))).toEqual(new Set(['open', 'closed']));

    const names = await db.all<{ itemName: string }>('SELECT "itemName" FROM invoice_item_snapshots');
    expect(names.map(n => n.itemName)).toContain('Eye of newt');

    // Listed through the normal invoice query, which joins the snapshots.
    const listed = await getAllInvoices(db, 'invoice');
    expect(listed.data?.length).toBe(invoices.length);
    expect(listed.data?.every(inv => inv.invoiceLayoutSnapshot?.layoutSchema)).toBe(true);
  });

  it('does not load twice or into a database that already has records', async () => {
    await loadSampleData(db);
    const before = await count('invoices');
    await expect(loadSampleData(db)).resolves.toBe(false);
    expect(await count('invoices')).toBe(before);

    const other = await createTestDatabase();
    await other.run(`INSERT INTO clients ("name", "shortName") VALUES ('Real client', 'RC')`);
    await expect(loadSampleData(other)).resolves.toBe(false);
    expect(Number((await other.get<{ n: number }>('SELECT COUNT(*) AS n FROM businesses'))?.n)).toBe(0);
    await other.close();
  });

  it('leaves a fresh database untouched when nothing asks for sample data', async () => {
    expect(await count('businesses')).toBe(0);
    expect(await count('clients')).toBe(0);
    expect(await count('invoices')).toBe(0);
  });
});
