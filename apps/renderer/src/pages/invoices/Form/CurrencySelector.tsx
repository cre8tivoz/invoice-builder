import { Box, ListItemButton, ListItemText, Typography } from '@mui/material';
import { memo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { fieldButtonSx, FieldLabel } from './fieldStyles';

interface Props {
  data?: {
    currencyCode?: string;
    currencySymbol?: string;
  };
  isRequired?: boolean;
  onEdit: () => void;
}

const CurrencySelectorComponent: FC<Props> = ({ data, onEdit, isRequired = true }) => {
  const { currencyCode, currencySymbol } = data ?? {};

  const { t } = useTranslation();

  return (
    <Box sx={{ width: 'fit-content' }}>
      <ListItemButton onClick={onEdit} sx={fieldButtonSx}>
        <ListItemText
          primary={<FieldLabel isRequired={isRequired}>{t('common.currency').toUpperCase()}</FieldLabel>}
          secondary={
            currencyCode &&
            currencySymbol && (
              <Typography
                component="div"
                variant="body2"
                sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}
              >
                {currencyCode}&nbsp;/&nbsp;
                {currencySymbol}
              </Typography>
            )
          }
          disableTypography
          sx={{ m: 0 }}
          slotProps={{ primary: { sx: { fontWeight: 500, m: 0 } } }}
        />
      </ListItemButton>
    </Box>
  );
};
export const CurrencySelector = memo(CurrencySelectorComponent);
