import { Box, ListItemButton, ListItemText, Typography } from '@mui/material';
import { memo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { fieldButtonSx, FieldLabel } from './fieldStyles';

interface Props {
  clientName?: string;
  isRequired?: boolean;
  onEdit: () => void;
}

const ClientSelectorComponent: FC<Props> = ({ clientName, onEdit, isRequired = true }) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ width: 'fit-content' }}>
      <ListItemButton
        onClick={onEdit}
        sx={{
          ...fieldButtonSx,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'start',
          flexDirection: 'column'
        }}
      >
        <ListItemText
          primary={<FieldLabel isRequired={isRequired}>{t('invoices.billTo').toUpperCase()}</FieldLabel>}
          secondary={
            <Typography
              component="div"
              variant="body2"
              sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {clientName}
            </Typography>
          }
          disableTypography
          sx={{ m: 0 }}
          slotProps={{ primary: { sx: { fontWeight: 500, m: 0 } } }}
        />
      </ListItemButton>
    </Box>
  );
};
export const ClientSelector = memo(ClientSelectorComponent);
