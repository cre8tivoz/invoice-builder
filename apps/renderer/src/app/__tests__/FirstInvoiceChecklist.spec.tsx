import { describe, beforeEach, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../../i18n';
import { FirstInvoiceChecklist } from '../FirstInvoiceChecklist';

const mocks = vi.hoisted(() => ({
  invoices: { data: [] as unknown[], isSuccess: true },
  businesses: { data: [] as unknown[] },
  clients: { data: [] as unknown[] }
}));

vi.mock('../../shared/api/invoicesApi', () => ({ useGetInvoicesQuery: () => mocks.invoices }));
vi.mock('../../shared/api/businessesApi', () => ({ useGetBusinessesQuery: () => mocks.businesses }));
vi.mock('../../shared/api/clientsApi', () => ({ useGetClientsQuery: () => mocks.clients }));

const renderChecklist = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={['/reports']}>
        <FirstInvoiceChecklist />
      </MemoryRouter>
    </I18nextProvider>
  );

describe('FirstInvoiceChecklist', () => {
  beforeEach(() => {
    mocks.invoices = { data: [], isSuccess: true };
    mocks.businesses = { data: [] };
    mocks.clients = { data: [] };
  });

  it('shows the three steps when there are no invoices yet', () => {
    renderChecklist();
    expect(screen.getByText(i18n.t('onboarding.checklistTitle'))).toBeInTheDocument();
    expect(screen.getByRole('list').querySelectorAll('li')).toHaveLength(3);
    expect(screen.getAllByRole('link', { name: i18n.t('onboarding.go') })).toHaveLength(3);
  });

  it('marks the business and client steps done once they exist', () => {
    mocks.businesses = { data: [{ id: 1 }] };
    renderChecklist();
    expect(screen.getAllByLabelText(i18n.t('onboarding.stepDone'))).toHaveLength(1);
    expect(screen.getAllByLabelText(i18n.t('onboarding.stepTodo'))).toHaveLength(2);
  });

  it('dismisses itself once the first invoice is saved', () => {
    mocks.invoices = { data: [{ id: 1 }], isSuccess: true };
    renderChecklist();
    expect(screen.queryByTestId('first-invoice-checklist')).not.toBeInTheDocument();
  });

  it('stays hidden while invoices are still loading', () => {
    mocks.invoices = { data: [], isSuccess: false };
    renderChecklist();
    expect(screen.queryByTestId('first-invoice-checklist')).not.toBeInTheDocument();
  });
});
