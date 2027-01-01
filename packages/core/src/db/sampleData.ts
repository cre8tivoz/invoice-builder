import {
  InvoiceStatus,
  InvoiceType,
  Language,
  PaymentType,
  type InvoiceAdd,
  type InvoiceItem
} from '@invoice-builder/contracts';

import { addBusiness } from '../services/businesses';
import { addClient } from '../services/clients';
import { addInvoice } from '../services/invoices';
import { addItem } from '../services/items';
import type { DatabaseAdapter } from '../types/DatabaseAdapter';

/**
 * Playful witchy sample data offered (opt-in only) when a new database is created.
 * Lets a new user explore invoices, quotes, reports and layouts straight away.
 */

const business = {
  name: "Grimalkin's Spellworks",
  shortName: 'GS',
  address: '13 Crooked Lane, Moonhollow',
  role: 'Spellcaster and potion brewer',
  email: 'spells@grimalkins.example',
  phone: '+61 3 5550 1313',
  website: 'https://grimalkins.example',
  paymentInformation: "Pay by moonlight transfer to Grimalkin's Spellworks, Moonhollow Vault, account 1313-0666.",
  description: 'Sample business. Spells, potions and charms brewed fresh under the full moon.'
};

const clients = [
  {
    key: 'coven',
    name: 'The Midnight Coven',
    shortName: 'MC',
    address: '1 Whispering Wood, Moonhollow',
    email: 'circle@midnightcoven.example',
    description: 'Sample client. A coven that books a ritual every full moon.'
  },
  {
    key: 'apothecary',
    name: 'Owl Post Apothecary',
    shortName: 'OP',
    address: '7 Lantern Alley, Toadstool Market',
    email: 'orders@owlpost.example',
    description: 'Sample client. An apothecary that buys potions and ingredients.'
  },
  {
    key: 'bumblewick',
    name: 'Sir Bumblewick of the Wandering Tower',
    shortName: 'SB',
    address: 'The Wandering Tower, Somewhere in the Mist',
    email: 'bumblewick@wanderingtower.example',
    description: 'Sample client. A wizard who keeps misplacing his tower.'
  }
] as const;

type ClientKey = (typeof clients)[number]['key'];

const items = [
  { key: 'spell', name: 'Spell casting', amount: '80.00', unit: 'hrs', description: 'One spell, cast with care.' },
  { key: 'potion', name: 'Potion brewing', amount: '45.00', unit: 'pcs', description: 'A freshly brewed potion.' },
  { key: 'newt', name: 'Eye of newt', amount: '12.00', unit: 'pcs', description: 'Premium grade, ethically sourced.' },
  {
    key: 'charm',
    name: 'Charm of safe travels',
    amount: '35.00',
    unit: 'pcs',
    description: 'Keeps the road friendly.'
  },
  { key: 'hex', name: 'Hex removal', amount: '120.00', unit: 'hrs', description: 'Stubborn hexes cost extra.' },
  {
    key: 'crystal',
    name: 'Crystal ball reading',
    amount: '60.00',
    unit: 'hrs',
    description: 'A glimpse of what is coming.'
  },
  {
    key: 'moonwater',
    name: 'Moonwater blessing',
    amount: '25.00',
    unit: 'ls',
    description: 'Bottled under a full moon.'
  }
] as const;

type ItemKey = (typeof items)[number]['key'];

interface SampleLine {
  item: ItemKey;
  quantity: string;
}

interface SampleDocument {
  type: InvoiceType;
  client: ClientKey;
  number: string;
  status: InvoiceStatus;
  issuedDaysAgo: number;
  dueInDays: number;
  layout: string;
  lines: SampleLine[];
  /** Partial payment as a fraction of the rough total, for partially paid invoices. */
  partialPaymentCents?: string;
  convertedFrom?: string;
}

const documents: SampleDocument[] = [
  {
    type: InvoiceType.invoice,
    client: 'coven',
    number: '1',
    status: InvoiceStatus.paid,
    issuedDaysAgo: 75,
    dueInDays: 14,
    layout: 'WDL Signature',
    lines: [
      { item: 'spell', quantity: '2' },
      { item: 'newt', quantity: '6' }
    ]
  },
  {
    type: InvoiceType.invoice,
    client: 'apothecary',
    number: '2',
    status: InvoiceStatus.unpaid,
    issuedDaysAgo: 40,
    dueInDays: 14,
    layout: 'Classic',
    lines: [
      { item: 'potion', quantity: '4' },
      { item: 'moonwater', quantity: '3' }
    ]
  },
  {
    type: InvoiceType.invoice,
    client: 'bumblewick',
    number: '3',
    status: InvoiceStatus.partiallyPaid,
    issuedDaysAgo: 25,
    dueInDays: 14,
    layout: 'Modern',
    lines: [{ item: 'hex', quantity: '1.5' }],
    partialPaymentCents: '6000'
  },
  {
    type: InvoiceType.invoice,
    client: 'coven',
    number: '4',
    status: InvoiceStatus.closed,
    issuedDaysAgo: 15,
    dueInDays: 14,
    layout: 'Compact',
    lines: [{ item: 'charm', quantity: '5' }]
  },
  {
    type: InvoiceType.invoice,
    client: 'apothecary',
    number: '5',
    status: InvoiceStatus.unpaid,
    issuedDaysAgo: 50,
    dueInDays: 14,
    layout: 'WDL Signature',
    lines: [{ item: 'crystal', quantity: '2' }]
  },
  {
    type: InvoiceType.invoice,
    client: 'bumblewick',
    number: '6',
    status: InvoiceStatus.paid,
    issuedDaysAgo: 5,
    dueInDays: 14,
    layout: 'Classic',
    lines: [
      { item: 'crystal', quantity: '1' },
      { item: 'potion', quantity: '2' }
    ]
  },
  {
    type: InvoiceType.quotation,
    client: 'coven',
    number: '1',
    status: InvoiceStatus.open,
    issuedDaysAgo: 6,
    dueInDays: 30,
    layout: 'WDL Signature',
    lines: [{ item: 'moonwater', quantity: '10' }]
  },
  {
    type: InvoiceType.quotation,
    client: 'bumblewick',
    number: '2',
    status: InvoiceStatus.closed,
    issuedDaysAgo: 20,
    dueInDays: 30,
    layout: 'Modern',
    lines: [{ item: 'spell', quantity: '3' }]
  },
  {
    type: InvoiceType.quotation,
    client: 'apothecary',
    number: '3',
    status: InvoiceStatus.open,
    issuedDaysAgo: 2,
    dueInDays: 30,
    layout: 'Compact',
    lines: [
      { item: 'potion', quantity: '12' },
      { item: 'newt', quantity: '20' }
    ]
  }
];

const dayMs = 24 * 60 * 60 * 1000;
const isoDaysFromNow = (days: number) => new Date(Date.now() + days * dayMs).toISOString();

const layoutName = (schema: string): string | undefined => {
  try {
    return (JSON.parse(schema) as { meta?: { name?: string } }).meta?.name;
  } catch {
    return undefined;
  }
};

const count = async (db: DatabaseAdapter, table: string): Promise<number> => {
  const row = await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`);
  return Number(row?.n ?? 0);
};

/**
 * Loads the sample data, but only into a database that has no businesses, clients,
 * items or invoices yet, so it never mixes with real records.
 * Returns true when the sample data was loaded.
 */
export const loadSampleData = async (db: DatabaseAdapter): Promise<boolean> => {
  for (const table of ['businesses', 'clients', 'items', 'invoices']) {
    if ((await count(db, table)) > 0) return false;
  }

  const currency = await db.get<{ id: number; code: string; symbol: string; subunit: number }>(
    `SELECT "id", "code", "symbol", "subunit" FROM currencies WHERE "code" = 'AUD'`
  );
  if (!currency) throw new Error('error.failedToSave');

  const unitRows = await db.all<{ id: number; name: string }>('SELECT "id", "name" FROM units');
  const services = await db.get<{ id: number }>(`SELECT "id" FROM categories WHERE "name" = 'Services'`);
  const layoutRows = await db.all<{ id: number; schema: string }>('SELECT "id", "schema" FROM layouts');
  const layouts = new Map<string, { id: number; schema: string }>();
  for (const row of layoutRows) {
    const name = layoutName(row.schema);
    if (name && !layouts.has(name)) layouts.set(name, row);
  }

  const businessResult = await addBusiness(db, { ...business, isArchived: false });
  const businessId = businessResult.data?.id;
  if (!businessResult.success || businessId == undefined) throw new Error(businessResult.key ?? 'error.failedToSave');

  const clientIds = new Map<ClientKey, { id: number; client: (typeof clients)[number] }>();
  for (const client of clients) {
    const { key, ...data } = client;
    const result = await addClient(db, { ...data, isArchived: false });
    if (!result.success || result.data?.id == undefined) throw new Error(result.key ?? 'error.failedToSave');
    clientIds.set(key, { id: result.data.id, client });
  }

  const itemIds = new Map<ItemKey, { id: number; item: (typeof items)[number]; unitId?: number }>();
  for (const item of items) {
    const unitId = unitRows.find(u => u.name === item.unit)?.id;
    const result = await addItem(db, {
      name: item.name,
      amount: item.amount,
      unitId,
      categoryId: services?.id,
      description: item.description,
      isArchived: false
    });
    if (!result.success || result.data?.id == undefined) throw new Error(result.key ?? 'error.failedToSave');
    itemIds.set(item.key, { id: result.data.id, item, unitId });
  }

  const subunit = Number(currency.subunit) || 100;

  for (const doc of documents) {
    const clientEntry = clientIds.get(doc.client);
    if (!clientEntry) continue;
    const layout = layouts.get(doc.layout) ?? layouts.get('WDL Signature');
    const issuedAt = isoDaysFromNow(-doc.issuedDaysAgo);

    const invoiceItems: InvoiceItem[] = doc.lines.map(line => {
      const entry = itemIds.get(line.item)!;
      const unitPriceCents = Math.round(Number(entry.item.amount) * subunit).toString();
      return {
        itemId: entry.id,
        quantity: line.quantity,
        taxRate: 0,
        invoiceItemSnapshot: {
          parentInvoiceItemId: 0,
          itemName: entry.item.name,
          itemDescription: entry.item.description,
          unitName: entry.item.unit,
          unitPriceCents
        }
      };
    });

    const payments: NonNullable<InvoiceAdd['invoicePayments']> = [];
    if (doc.type === InvoiceType.invoice && doc.status === InvoiceStatus.paid) {
      const totalCents = invoiceItems.reduce(
        (sum, it) => sum + Number(it.invoiceItemSnapshot.unitPriceCents) * Number(it.quantity),
        0
      );
      payments.push({
        amountCents: Math.round(totalCents).toString(),
        paidAt: isoDaysFromNow(-Math.max(doc.issuedDaysAgo - 3, 0)),
        paymentMethod: PaymentType.bank,
        notes: ''
      });
    } else if (doc.type === InvoiceType.invoice && doc.partialPaymentCents) {
      payments.push({
        amountCents: doc.partialPaymentCents,
        paidAt: isoDaysFromNow(-Math.max(doc.issuedDaysAgo - 3, 0)),
        paymentMethod: PaymentType.bank,
        notes: ''
      });
    }

    const payload: InvoiceAdd = {
      invoiceType: doc.type,
      businessId,
      clientId: clientEntry.id,
      currencyId: currency.id,
      layoutId: layout?.id,
      issuedAt,
      dueDate: isoDaysFromNow(-doc.issuedDaysAgo + doc.dueInDays),
      invoiceNumber: doc.number,
      isArchived: false,
      status: doc.status,
      discountAmountCents: '0',
      discountPercent: 0,
      shippingFeeCents: '0',
      surchargeAmountCents: '0',
      surchargePercent: 0,
      taxRate: 0,
      language: Language.en,
      invoiceItems,
      invoicePayments: payments,
      invoiceBusinessSnapshot: {
        businessName: business.name,
        businessShortName: business.shortName,
        businessAddress: business.address,
        businessRole: business.role,
        businessEmail: business.email,
        businessPhone: business.phone,
        businessPaymentInformation: business.paymentInformation
      },
      invoiceClientSnapshot: {
        clientName: clientEntry.client.name,
        clientAddress: clientEntry.client.address,
        clientEmail: clientEntry.client.email
      },
      invoiceCurrencySnapshot: {
        currencyCode: currency.code,
        currencySymbol: currency.symbol,
        currencySubunit: subunit
      },
      invoiceLayoutSnapshot: layout ? { layoutSchema: JSON.parse(layout.schema) } : undefined,
      invoiceCustomization: {
        color: '#006400',
        logoSize: 'medium',
        fontSize: 'medium',
        fontFamily: 'Roboto',
        tableHeaderStyle: 'light',
        tableRowStyle: 'classic',
        pageFormat: 'A4',
        labelUpperCase: false,
        showQuantity: true,
        showUnit: true,
        showRowNo: true,
        showItemDescriptions: true,
        fieldSortOrders: { no: 0, item: 1, unit: 2, quantity: 3, unitCost: 4, total: 5 }
      }
    } as InvoiceAdd;

    const result = await addInvoice(db, payload);
    if (!result.success) throw new Error(result.key ?? result.message ?? 'error.failedToSave');
  }

  return true;
};
