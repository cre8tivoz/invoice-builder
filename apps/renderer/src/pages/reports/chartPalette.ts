import { useTheme } from '@mui/material';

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
