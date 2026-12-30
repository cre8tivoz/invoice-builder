import type { DatabaseAdapter } from '../types/DatabaseAdapter';

const legacySchema = (name: string) => JSON.stringify({ schemaVersion: 1, meta: { name } });

const layoutDescription = (name: string) =>
  name.startsWith('Legacy')
    ? 'Pre-created legacy layout preserved for existing documents that use business payment information. Do not use for new invoices or quotes.'
    : name === 'WDL Signature'
      ? 'WDL-designed default: display title over business details on the left, invoice summary boxed on the right, client block below.'
      : 'Pre-created layout using bank payment information for new invoices and quotes.';

const headerBlocks = (name: string) => {
  const title = { type: 'title' };
  const logo = { type: 'logo' };
  const business = { type: 'businessInfo' };
  const client = { type: 'clientInfo' };
  const meta = (options = {}) => ({ type: 'invoiceMeta', ...options });
  const legacyPayment = { type: 'paymentInfo', paymentSource: 'legacyBusiness', width: '60%' };
  const row = (children: object[], options = {}) => ({
    type: 'row',
    children,
    align: 'start',
    justify: 'between',
    ...options
  });

  switch (name) {
    case 'Modern':
      return [
        row([title, logo], { paddingBottom: 20 }),
        row([business, meta({ boxed: true, showInvoiceLabel: true })]),
        row([client], { paddingTop: 20 })
      ];
    case 'Compact':
      return [
        { type: 'column', children: [title], align: 'center', paddingBottom: 20 },
        row(
          [
            { type: 'column', children: [business], width: '40%' },
            { type: 'column', children: [client], width: '40%' },
            { type: 'column', children: [meta({ showInvoiceLabel: true })], width: '20%' }
          ],
          { gap: 10 }
        )
      ];
    case 'Legacy Classic':
      return [
        row([
          {
            type: 'column',
            width: '50%',
            children: [row([logo, { ...business, width: '50%' }], { gap: 5, justify: undefined })]
          },
          { type: 'column', width: '50%', children: [meta({ showTitle: true })] }
        ]),
        row(
          [
            { type: 'column', width: '50%', children: [client] },
            { type: 'column', width: '50%', align: 'end', children: [legacyPayment] }
          ],
          { paddingTop: 20 }
        )
      ];
    case 'Legacy Modern':
      return [
        row([title, logo], { paddingBottom: 20 }),
        row([
          { type: 'column', width: '50%', children: [business] },
          { type: 'column', width: '50%', children: [meta({ showInvoiceLabel: true, boxed: true })] }
        ]),
        row(
          [
            { type: 'column', width: '50%', children: [client] },
            { type: 'column', width: '50%', align: 'end', children: [legacyPayment] }
          ],
          { paddingTop: 20 }
        )
      ];
    case 'Legacy Compact':
      return [
        { type: 'column', children: [title], align: 'center', paddingBottom: 20 },
        row(
          [
            { type: 'column', children: [business], width: '40%' },
            { type: 'column', children: [client], width: '40%' },
            { type: 'column', children: [meta({ showInvoiceLabel: true })], width: '20%' }
          ],
          { gap: 10 }
        )
      ];
    case 'WDL Signature':
      return [
        row(
          [
            {
              type: 'column',
              width: '60%',
              gap: 10,
              children: [title, { ...business, width: '50%' }]
            },
            { type: 'column', width: '40%', align: 'end', children: [meta({ boxed: true, showInvoiceLabel: true })] }
          ],
          { gap: 10 }
        ),
        row([client], { paddingTop: 20 })
      ];
    case 'Classic':
      return [
        row([
          {
            type: 'column',
            width: '50%',
            children: [row([logo, { ...business, width: '50%' }], { gap: 5, justify: undefined })]
          },
          { type: 'column', width: '50%', children: [meta({ showTitle: true })] }
        ]),
        row([client], { paddingTop: 20 })
      ];
    default:
      return [
        row([row([logo, { ...business, width: '50%' }], { gap: 5, justify: undefined }), meta({ showTitle: true })]),
        row([client], { paddingTop: 20 })
      ];
  }
};

const v2FromSections = (name: string, sections: object[]) =>
  JSON.stringify({
    schemaVersion: 2,
    meta: { name, description: layoutDescription(name) },
    regions: [
      { id: 'main', width: '100%', direction: 'column', children: sections.map(s => ({ type: 'section', section: s })) }
    ]
  });
const v1DeclarativeSchema = (name: string, includePaymentInfo = false) => {
  const legacyCompactTotals = {
    type: 'totalsRow',
    visible: true,
    totalsBlocks: [
      { type: 'paymentInfo', paymentSource: 'legacyBusiness' },
      { type: 'spacer' },
      { type: 'financialTotals' }
    ]
  };
  const sections = [
    { type: 'watermark', visible: 'auto', watermarkOrder: 'paidFirst' },
    { type: 'header', visible: true, blocks: headerBlocks(name) },
    { type: 'itemsTable', visible: true, ...(name.startsWith('Legacy') ? { columnSizing: 'proportional' } : {}) },
    ...(name === 'Legacy Compact'
      ? [legacyCompactTotals]
      : [
          { type: 'financialTotals', visible: true },
          ...(includePaymentInfo ? [{ type: 'paymentInfo', visible: 'auto' }] : [])
        ]),
    { type: 'notes', visible: 'auto' },
    { type: 'signature', visible: 'auto' },
    { type: 'pageCounter', visible: true }
  ];

  return JSON.stringify({ schemaVersion: 1, meta: { name, description: layoutDescription(name) }, sections });
};

const declarativeSchema = (name: string, includePaymentInfo = false) => {
  const v1 = JSON.parse(v1DeclarativeSchema(name, includePaymentInfo)) as { sections: object[] };
  return v2FromSections(name, v1.sections);
};
/**
 * Install-or-migrate one preset row: if the target schema already exists just
 * refresh its archived flag; otherwise convert the first matching historical
 * row in place; only insert when no history matched. This keeps existing
 * installations at one row per preset instead of growing duplicates.
 */
const seed = async (db: DatabaseAdapter, schema: string, isArchived: boolean, previousSchemas: string[] = []) => {
  const existing = await db.get<{ id: number }>('SELECT "id" FROM layouts WHERE "schema" = ? LIMIT 1', [schema]);
  if (existing) {
    await db.run('UPDATE layouts SET "isArchived" = ? WHERE "schema" = ?', [isArchived, schema]);
    return;
  }
  for (const previous of previousSchemas) {
    const previousRow = await db.get<{ id: number }>('SELECT "id" FROM layouts WHERE "schema" = ? LIMIT 1', [previous]);
    if (previousRow) {
      await db.run('UPDATE layouts SET "schema" = ?, "isArchived" = ? WHERE "id" = ?', [
        schema,
        isArchived,
        previousRow.id
      ]);
      return;
    }
  }
  await db.run('INSERT INTO layouts ("schema", "isArchived") VALUES (?, ?)', [schema, isArchived]);
};

/** The v1 preset strings a previous release seeded; used for tests. */
export const v1PresetSchemas = (): string[] => [
  v1DeclarativeSchema('WDL Signature', true),
  v1DeclarativeSchema('Classic', true),
  v1DeclarativeSchema('Modern', true),
  v1DeclarativeSchema('Compact'),
  v1DeclarativeSchema('Legacy Classic', false),
  v1DeclarativeSchema('Legacy Modern', false),
  v1DeclarativeSchema('Legacy Compact', false)
];

export const seedDefaultLayouts = async (db: DatabaseAdapter): Promise<void> => {
  // Historical v1 preset strings are passed as migration inputs so
  // existing installations convert to the v2 presets in place instead of
  // growing duplicate rows.
  const v1 = (name: string, includePaymentInfo = false) => v1DeclarativeSchema(name, includePaymentInfo);

  await seed(db, declarativeSchema('WDL Signature', true), false, [v1('WDL Signature', true)]);

  await seed(db, declarativeSchema('Classic', true), false, [
    legacySchema('Classic'),
    v1('Classic'),
    v1('Classic', true)
  ]);
  await seed(db, declarativeSchema('Legacy Classic', false), true, [
    legacySchema('Legacy Classic'),
    v1('Legacy Classic')
  ]);

  await seed(db, declarativeSchema('Modern', true), false, [legacySchema('Modern'), v1('Modern'), v1('Modern', true)]);
  await seed(db, declarativeSchema('Legacy Modern', false), true, [legacySchema('Legacy Modern'), v1('Legacy Modern')]);

  await seed(db, declarativeSchema('Compact'), false, [legacySchema('Compact'), v1('Compact')]);
  await seed(db, declarativeSchema('Legacy Compact', false), true, [
    legacySchema('Legacy Compact'),
    v1('Legacy Compact')
  ]);
};
