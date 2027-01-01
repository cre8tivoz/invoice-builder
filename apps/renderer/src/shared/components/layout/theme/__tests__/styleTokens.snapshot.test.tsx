import { createHash } from 'node:crypto';
import { describe, beforeAll, afterAll, it, expect, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import i18n from '../../../../../i18n';
import { store } from '../../../../../state/configureStore';
import { setSettings } from '../../../../../state/pageSlice';
import { lightTheme, darkTheme } from '../../../../../shared/components/layout/theme/theme';
import { AmountFormat, DateFormat, InvoiceType, Language, InvoiceStatus } from '@invoice-builder/contracts';
import { GenericList } from '../../../../../shared/components/lists/genericList/GenericList';
import { List } from '../../../../../pages/invoices/List';
import { MoreActionDropdown } from '../../../../../pages/invoices/Form/Dropdowns/MoreActionDropdown';
import { NewActionDropdown } from '../../../../../pages/invoices/Dropdowns/NewActionDropdown';
import { LanguageDropdown } from '../../../../../pages/invoices/Form/Dropdowns/LanguageDropdown';
import { InvoiceInformationSelector } from '../../../../../pages/invoices/Form/InvoiceInformationSelector';
import { SignatureSelector } from '../../../../../pages/invoices/Form/SignatureSelector';
import { NotesSelector } from '../../../../../pages/invoices/Form/NotesSelector';
import { AttachmentsList } from '../../../../../pages/invoices/Form/AttachmentsList';
import { CRUDPageRTK } from '../../../../../shared/components/layout/crudPage/CRUDPageRTK';
import { SettingsPage } from '../../../../../pages/settings/index';
import { getApi } from '../../../../../shared/api/restApi';
vi.mock('react-signature-canvas', () => ({ default: () => <div data-testid="signature-canvas-stub" /> }));

vi.mock('../../../../../shared/api/restApi', () => ({ getApi: vi.fn(), isWebMode: () => true }));

let desktop = true;
// The invoice list shows how many days are left until the due date, counted from
// today, so pin the clock to keep the recorded digests the same on any day.
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 5, 12));
});
afterAll(() => {
  vi.useRealTimers();
});
beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('min-width') ? desktop : !desktop,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  })) as never;
});

const settings = (dark: boolean) => ({
  id: 1,
  language: Language.en,
  amountFormat: AmountFormat.enUS,
  dateFormat: DateFormat.MMddyyyy,
  isDarkMode: dark,
  shouldIncludeYear: false,
  shouldIncludeMonth: false,
  shouldIncludeBusinessName: false,
  quotesON: true,
  styleProfilesON: false,
  ublON: true,
  xrechnungON: true,
  receiptPrintingOn: true,
  presetsON: false,
  reportsON: false,
  createdAt: '',
  updatedAt: ''
});

const wrap = (dark: boolean, children: ReactNode) => (
  <Provider store={store}>
    <ThemeProvider theme={dark ? darkTheme : lightTheme}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>{children}</MemoryRouter>
      </I18nextProvider>
    </ThemeProvider>
  </Provider>
);

const snapshot = (name: string, container: HTMLElement, base: HTMLElement) => {
  const styles = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');
  const portals = [...document.body.children]
    .filter(c => c !== base && c.tagName !== 'STYLE')
    .map(c => c.outerHTML)
    .join('\n');
  // Hash the markup, any portalled drawers and every emitted CSS rule. Emotion class
  // names are hashes of their declarations, so any style change alters this digest.
  const digest = createHash('sha256')
    .update(container.innerHTML + '\n<!--PORTALS-->\n' + portals + '\n<!--STYLES-->\n' + styles)
    .digest('hex');
  expect({ surface: name, sha256: digest }).toMatchSnapshot(name);
};

const invoice = (over: Record<string, unknown> = {}) =>
  ({
    id: 1,
    invoiceNumber: 'INV-0001',
    invoiceFullNumber: 'INV-0001',
    invoiceType: InvoiceType.invoice,
    status: InvoiceStatus.unpaid,
    taxRate: 0,
    invoiceItems: [],
    discountAmountCents: '0',
    shippingFeeCents: '0',
    surchargeAmountCents: '0',
    invoicePayments: [],
    issuedAt: '2026-12-01',
    dueDate: '2026-12-10',
    invoiceClientSnapshot: { clientName: 'Carlos the Client' },
    invoiceCurrencySnapshot: { currencySubunit: 100, currencySymbol: '$', currencyCode: 'USD' },
    currencyFormat: 'symbol',
    ...over
  }) as never;

const noop = () => {};

/**
 * Style snapshot per migrated surface for #19. Each surface is rendered in light and
 * dark mode, on desktop and mobile where it matters, and the rendered markup plus the
 * generated CSS are hashed. The digests were first recorded on main before the token
 * swap, so a mismatch means the swap changed how something renders.
 */
describe('style tokens render identically', () => {
  for (const dark of [false, true]) {
    const m = dark ? 'dark' : 'light';
    for (const mob of [false, true]) {
      const v = mob ? 'mobile' : 'desktop';
      const tag = m + '-' + v;
      const setup = () => {
        desktop = !mob;
        store.dispatch(setSettings(settings(dark) as never));
      };

      it('generic ' + tag, () => {
        setup();
        for (const selected of [true, false]) {
          const item = { id: 3, name: 'Acme Ltd', archived: selected };
          const { container, baseElement } = render(
            wrap(
              dark,
              <GenericList
                item={item}
                selectedItem={selected ? item : { id: 9, name: 'x', archived: false }}
                onEdit={noop}
                onDelete={noop}
                onExport={noop}
                getShortName={() => 'AL'}
                getName={(x: { name: string }) => x.name}
                getAdditional={() => 'Preferred'}
                getEmail={() => 'a@b.c'}
                getPhone={() => '123'}
                getInvoiceCount={() => 2}
                getQuotesCount={() => 1}
                getIsArchived={(x: { archived: boolean }) => x.archived}
              />
            )
          );
          snapshot('generic-' + (selected ? 'selected' : 'plain') + '-' + tag, container, baseElement);
          cleanup();
        }
      });

      it('invoice list ' + tag, () => {
        setup();
        const cases: [string, Record<string, unknown>, boolean][] = [
          ['unpaid', {}, false],
          ['selected', {}, true],
          ['paid', { status: InvoiceStatus.paid, invoicePayments: [{ paidAt: '2026-12-05' }] }, false],
          ['partial', { status: InvoiceStatus.partiallyPaid, invoicePayments: [{ paidAt: '2026-12-05' }] }, false],
          ['archived', { isArchived: true, status: InvoiceStatus.open }, false],
          ['quote', { invoiceType: InvoiceType.quotation, status: InvoiceStatus.closed }, false]
        ];
        for (const [n, over, sel] of cases) {
          const { container, baseElement } = render(
            wrap(dark, <List item={invoice(over)} isSelected={sel} onEdit={noop} />)
          );
          snapshot('invoicelist-' + n + '-' + tag, container, baseElement);
          cleanup();
        }
      });

      it('dialogs ' + tag, () => {
        setup();
        let r = render(
          wrap(
            dark,
            <MoreActionDropdown type={InvoiceType.invoice} isOpen isPDFReady showDelete showDuplicate showMakeInvoice />
          )
        );
        snapshot('moreactions-' + tag, r.container, r.baseElement);
        cleanup();
        r = render(wrap(dark, <NewActionDropdown isOpen />));
        snapshot('newaction-' + tag, r.container, r.baseElement);
        cleanup();
        r = render(wrap(dark, <LanguageDropdown isOpen />));
        snapshot('language-' + tag, r.container, r.baseElement);
        cleanup();
      });

      it('selectors ' + tag, () => {
        setup();
        const data = {
          invoiceType: InvoiceType.invoice,
          status: InvoiceStatus.unpaid,
          taxRate: 0,
          invoiceItems: [],
          invoicePayments: [],
          discountAmountCents: '0',
          shippingFeeCents: '0',
          issuedAt: '2026-12-01',
          dueDate: '2026-12-10',
          invoiceNumber: '1'
        } as never;
        let r = render(
          wrap(dark, <InvoiceInformationSelector type={InvoiceType.invoice} invoiceForm={data} onEdit={noop} />)
        );
        snapshot('invoiceinfo-' + tag, r.container, r.baseElement);
        cleanup();
        r = render(wrap(dark, <SignatureSelector onEdit={noop} />));
        snapshot('signature-' + tag, r.container, r.baseElement);
        cleanup();
        r = render(
          wrap(
            dark,
            <NotesSelector
              data={{
                customerNotes: 'Thanks for your custom',
                thanksNotes: 'Cheers',
                termsConditionNotes: 'Pay in 14 days'
              }}
              onCustomerNotesChanged={noop}
              onThanksNotesChanged={noop}
              onTermsConditionsNotesChanged={noop}
            />
          )
        );
        snapshot('notes-' + tag, r.container, r.baseElement);
        cleanup();
        r = render(
          wrap(dark, <AttachmentsList invoiceForm={{ attachments: [] } as never} onAttach={noop} onClear={noop} />)
        );
        snapshot('attachments-' + tag, r.container, r.baseElement);
        cleanup();
      });
    }
  }

  it('crud and settings', async () => {
    desktop = true;
    store.dispatch(setSettings(settings(false) as never));
    const api = new Proxy({}, { get: () => vi.fn().mockResolvedValue({ success: true, data: [] }) });
    vi.mocked(getApi).mockReturnValue(api as never);
    let r = render(wrap(false, <SettingsPage />));
    await new Promise(res => setTimeout(res, 300));
    snapshot('settings-light-desktop', r.container, r.baseElement);
    cleanup();
    r = render(
      wrap(
        false,
        <CRUDPageRTK
          componentId="style-tokens-crud"
          searchField="name"
          sortOptions={[{ label: 'Name', value: 'name' }]}
          noItemText="No entities yet"
          noItemButtonText="Add entity"
          leftTitle="Clients"
          validateAndNormalize={async (data: unknown) => data as { id: number; name: string }}
          form={() => <div />}
          useRetrieve={() => ({
            data: [
              { id: 1, name: 'Item 1', archived: false },
              { id: 2, name: 'Item 2', archived: true }
            ],
            isLoading: false,
            isFetching: false,
            isError: undefined,
            refetch: vi.fn()
          })}
          renderListItem={(item: { id: number; name: string; archived: boolean }, selected) => (
            <GenericList
              key={item.id}
              item={item}
              selectedItem={selected}
              onEdit={noop}
              onDelete={noop}
              getName={x => x.name}
              getIsArchived={x => x.archived}
            />
          )}
        />
      )
    );
    await new Promise(res => setTimeout(res, 300));
    snapshot('crud-clients-light-desktop', r.container, r.baseElement);
    cleanup();
  });
});
