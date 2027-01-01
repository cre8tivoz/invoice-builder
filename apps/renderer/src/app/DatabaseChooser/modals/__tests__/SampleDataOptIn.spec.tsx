import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../../../i18n';
import { NameSetter } from '../NameSetter';
import { SampleDataPrompt } from '../SampleDataPrompt';

vi.mock('../../../../state/configureStore', () => ({ useAppDispatch: () => vi.fn() }));

vi.mock('../../../../shared/components/layout/modalAppBar/ModalAppBar', () => ({
  ModalAppBar: ({
    isFormValid,
    formData,
    onSave
  }: {
    isFormValid: boolean;
    formData: unknown;
    onClose: () => void;
    onSave: (data: unknown) => void;
    renderCustomButtons?: () => ReactNode;
  }) => (
    <button disabled={!isFormValid} onClick={() => onSave(formData)}>
      Save
    </button>
  )
}));

const wrap = (node: React.ReactElement) => render(<I18nextProvider i18n={i18n}>{node}</I18nextProvider>);

describe('sample data opt-in', () => {
  it('creates a web database without sample data unless the box is ticked', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    wrap(<NameSetter isOpen onSave={onSave} />);

    const box = screen.getByRole('checkbox', { name: i18n.t('databaseChooser.loadSampleData') });
    expect(box).not.toBeChecked();
    await user.type(screen.getByLabelText(new RegExp(i18n.t('common.dbName'))), 'plain');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenLastCalledWith('plain', false);

    await user.click(box);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenLastCalledWith('plain', true);
  });

  it('offers sample data on desktop, unticked by default', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    wrap(<SampleDataPrompt isOpen onConfirm={onConfirm} />);

    const box = screen.getByRole('checkbox', { name: i18n.t('databaseChooser.loadSampleData') });
    expect(box).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: i18n.t('databaseChooser.createDatabase') }));
    expect(onConfirm).toHaveBeenLastCalledWith(false);

    await user.click(box);
    await user.click(screen.getByRole('button', { name: i18n.t('databaseChooser.createDatabase') }));
    expect(onConfirm).toHaveBeenLastCalledWith(true);
  });
});
