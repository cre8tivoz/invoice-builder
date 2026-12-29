import { describe, beforeAll, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { ThemeProvider } from '@mui/material/styles';
import i18n from '../../../../../i18n';
import { lightTheme } from '../../theme/theme';
import { PageHeader } from '../PageHeader';

vi.mock('../../../../state/configureStore', () => ({
  useAppSelector: () => ({ dateFormat: 'yyyy-MM-dd' })
}));

const renderHeader = (props: Partial<React.ComponentProps<typeof PageHeader>>) =>
  render(
    <ThemeProvider theme={lightTheme}>
      <I18nextProvider i18n={i18n}>
        <PageHeader showSave {...props} />
      </I18nextProvider>
    </ThemeProvider>
  );

describe('PageHeader Save feedback', () => {
  beforeAll(() => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }));
  });

  it('shows the form description on the disabled Save button', async () => {
    const user = userEvent.setup();
    renderHeader({ isFormValid: false, description: 'Pick a layout first' });

    const save = screen.getByRole('button', { name: i18n.t('common.save') });
    expect(save).toBeDisabled();

    await user.hover(save);
    expect(await screen.findByText('Pick a layout first')).toBeVisible();
  });

  it('falls back to the fill-required reason when the form gives no description', async () => {
    const user = userEvent.setup();
    renderHeader({ isFormValid: false });

    const save = screen.getByRole('button', { name: i18n.t('common.save') });
    expect(save).toBeDisabled();

    await user.hover(save);
    expect(await screen.findByText(i18n.t('common.fillRequired'))).toBeVisible();
  });

  it('shows no tooltip once the form is valid', async () => {
    const user = userEvent.setup();
    renderHeader({ isFormValid: true, description: 'Pick a layout first', onSave: vi.fn() });

    const save = screen.getByRole('button', { name: i18n.t('common.save') });
    expect(save).toBeEnabled();

    await user.hover(save);
    expect(screen.queryByText('Pick a layout first')).not.toBeInTheDocument();
  });
});
