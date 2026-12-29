import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import i18n from '../../../i18n';
import { lightTheme } from '../../../shared/components/layout/theme/theme';
import { store } from '../../../state/configureStore';
import { TrendChart } from '../TrendChart';
import { seriesColor, formatAxisAmount } from '../chartPalette';
import { AmountFormat } from '@invoice-builder/contracts';

describe('TrendChart sparse data', () => {
  it('shows the not-enough-data state for a single data point instead of an empty plot', () => {
    render(
      <Provider store={store}>
        <ThemeProvider theme={lightTheme}>
          <I18nextProvider i18n={i18n}>
            <TrendChart data={[{ date: '2026-01-01', total: 150 }]} />
          </I18nextProvider>
        </ThemeProvider>
      </Provider>
    );

    expect(screen.getByText(i18n.t('reports.salesTrending'))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('reports.notEnoughData'))).toBeInTheDocument();
  });
});

describe('chart palette', () => {
  it('is deterministic: the same index always yields the same colour', () => {
    expect(seriesColor(0, 'light')).toBe(seriesColor(0, 'light'));
    expect(seriesColor(3, 'light')).toBe(seriesColor(3, 'light'));
    expect(seriesColor(0, 'light')).not.toBe(seriesColor(1, 'light'));
  });
});

describe('axis amount formatting', () => {
  it('compacts large values and strips cents', () => {
    expect(formatAxisAmount(150, AmountFormat.enUS)).toBe('150');
    expect(formatAxisAmount(1234.56, AmountFormat.enUS)).toBe('1,235');
    expect(formatAxisAmount(25000, AmountFormat.enUS)).toBe('25K');
    expect(formatAxisAmount(2500000, AmountFormat.enUS)).toBe('2.5M');
    // A tick like "100,000.00" overflowed the Y-axis allocation.
    expect(formatAxisAmount(100000, AmountFormat.enUS)).toBe('100K');
  });
});
