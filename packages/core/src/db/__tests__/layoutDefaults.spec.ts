import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseLayoutSchema } from '@invoice-builder/contracts';
import { seedDefaultLayouts } from '../layoutDefaults';

const memoryDb = () => {
  const inserts: Array<{ schema: string; isArchived: boolean }> = [];
  const run = vi.fn(async (sql: string, params?: unknown[]) => {
    if (!sql.startsWith('INSERT') || !params || params.length < 2) return;
    const [schema, isArchived] = params as [string, boolean];
    const exists = inserts.some(entry => entry.schema === schema);
    if (!exists) inserts.push({ schema, isArchived });
  });
  const get = vi.fn(async (sql: string, params?: unknown[]) => {
    if (!params || params.length < 1) return undefined;
    const [schema] = params as [string];
    const hit = inserts.find(entry => entry.schema === schema);
    return hit ? { id: inserts.indexOf(hit) + 1 } : undefined;
  });
  return { run, get, inserts };
};

describe('seedDefaultLayouts', () => {
  let db: ReturnType<typeof memoryDb>;

  beforeEach(() => {
    db = memoryDb();
  });

  it('seeds the WDL Signature layout unarchived and schema-valid', async () => {
    await seedDefaultLayouts(db as never);

    const unarchived = db.inserts.filter(entry => entry.isArchived === false);
    expect(unarchived.length).toBeGreaterThan(0);

    for (const entry of unarchived) {
      const parsed = parseLayoutSchema(entry.schema);
      expect(parsed.errors, `schema errors for ${entry.schema.slice(0, 80)}`).toEqual([]);
      expect(parsed.schema).toBeDefined();
    }

    const wdl = unarchived.find(entry => {
      const parsed = parseLayoutSchema(entry.schema);
      return parsed.schema?.meta?.name === 'WDL Signature';
    });
    expect(wdl).toBeDefined();

    const wdlParsed = parseLayoutSchema(wdl!.schema);
    expect(wdlParsed.schema?.meta?.description).toContain('WDL-designed default');
  });
});
