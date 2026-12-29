import { Box, Typography, useTheme } from '@mui/material';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate } from '@invoice-builder/pdf/formatFunctions';
import { useAppSelector } from '../../state/configureStore';
import { selectSettings } from '../../state/pageSlice';
import { CustomTooltip } from './CustomTooltip';
import { formatAxisAmount } from './chartPalette';

interface Props {
  data: { date: string; total: number }[];
}
const TrendChartComponent: React.FC<Props> = ({ data }) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const storeSettings = useAppSelector(selectSettings);

  // A trend needs at least two points; a single point rendered a huge empty
  // plot that read as broken, so it gets an honest not-enough-data state.
  if (data.length < 2) {
    return (
      <Box sx={{ mt: 1 }}>
        <Typography variant="h6" color={theme.palette.text.primary}>
          {t('reports.salesTrending')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: 160,
            mt: 2,
            border: `1px dashed ${theme.palette.divider}`,
            borderRadius: 2
          }}
        >
          <Typography color={theme.palette.text.secondary}>{t('reports.notEnoughData')}</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" color={theme.palette.text.primary}>
          {t('reports.salesTrending')}
        </Typography>
      </Box>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
          <XAxis
            dataKey="date"
            stroke={theme.palette.text.secondary}
            tick={{ fill: theme.palette.text.secondary }}
            tickFormatter={value => (storeSettings ? formatDate(value, storeSettings.dateFormat) : value)}
          />
          <YAxis
            stroke={theme.palette.text.secondary}
            tick={{ fill: theme.palette.text.secondary }}
            width={72}
            tickFormatter={value =>
              storeSettings ? formatAxisAmount(value, storeSettings.amountFormat) : String(value)
            }
          />
          <Tooltip content={props => <CustomTooltip {...props} />} />
          <Line type="monotone" dataKey="total" stroke={theme.palette.primary.main} strokeWidth={3} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
};
export const TrendChart = memo(TrendChartComponent);
