import { useTheme } from '@mui/material';
import { AmountFormat } from '@invoice-builder/contracts';
import { getFormattingMeta } from '@invoice-builder/pdf/formatFunctions';

/**
 * Axis ticks get compact, cent-less amounts: full amounts like "100,000.00"
 * overflow recharts' Y-axis allocation and add noise an axis doesn't need.
 * The tooltip keeps the full formatAmount treatment.
 */
export const formatAxisAmount = (value: number, amountFormat: AmountFormat) => {
  const { baseLocale } = getFormattingMeta(amountFormat);
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${new Intl.NumberFormat(baseLocale).format(value / 1_000_000)}M`;
  if (abs >= 10_000) return `${new Intl.NumberFormat(baseLocale).format(Math.round(value / 1_000))}K`;
  return new Intl.NumberFormat(baseLocale, { maximumFractionDigits: 0 }).format(value);
};

/**
 * Deterministic chart palette stepped off the primary hue with the golden
 * angle, so series colours are stable across renders, reloads and data
 * refreshes. The previous random-hsl generator re-rolled on every data
 * change and never matched the brand.
 */
export const seriesColor = (index: number, mode: 'light' | 'dark') => {
  const hue = (267 + index * 137.508) % 360;
  const lightness = mode === 'dark' ? 62 : 52;
  return `hsl(${hue.toFixed(1)}, 58%, ${lightness}%)`;
};

export const useChartPalette = () => {
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  return (index: number) => seriesColor(index, mode);
};
