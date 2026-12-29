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

const declarativeSchema = (name: string, includePaymentInfo = false) => {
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

  return JSON.stringify({
    schemaVersion: 2,
    meta: { name, description: layoutDescription(name) },
    regions: [
      { id: 'main', width: '100%', direction: 'column', children: sections.map(s => ({ type: 'section', section: s })) }
    ]
  });
};

const seed = async (db: DatabaseAdapter, schema: string, isArchived: boolean, previousSchema?: string) => {
  if (previousSchema) {
    await db.run('UPDATE layouts SET "schema" = ?, "isArchived" = ? WHERE "schema" = ?', [
      schema,
      isArchived,
      previousSchema
    ]);
  }

  await db.run(
    'INSERT INTO layouts ("schema", "isArchived") SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM layouts WHERE "schema" = ?)',
    [schema, isArchived, schema]
  );

  await db.run('UPDATE layouts SET "isArchived" = ? WHERE "schema" = ?', [isArchived, schema]);
};

export const seedDefaultLayouts = async (db: DatabaseAdapter): Promise<void> => {
  const wdlSchema = declarativeSchema('WDL Signature', true);
  await seed(db, wdlSchema, false);

  const currentClassicSchema = declarativeSchema('Classic');
  const classicSchema = declarativeSchema('Classic', true);
  const legacyClassicSchema = declarativeSchema('Legacy Classic', false);

  await seed(db, classicSchema, false, legacySchema('Classic'));
  await seed(db, classicSchema, false, currentClassicSchema);
  await seed(db, legacyClassicSchema, true, legacySchema('Legacy Classic'));

  const currentModernSchema = declarativeSchema('Modern');
  const modernSchema = declarativeSchema('Modern', true);
  const legacyModernSchema = declarativeSchema('Legacy Modern', false);
  await seed(db, modernSchema, false, legacySchema('Modern'));
  await seed(db, modernSchema, false, currentModernSchema);
  await seed(db, legacyModernSchema, true, legacySchema('Legacy Modern'));

  const currentCompactSchema = declarativeSchema('Compact');
  const legacyCompactSchema = declarativeSchema('Legacy Compact', false);
  await seed(db, currentCompactSchema, false, legacySchema('Compact'));
  await seed(db, legacyCompactSchema, true, legacySchema('Legacy Compact'));
};
