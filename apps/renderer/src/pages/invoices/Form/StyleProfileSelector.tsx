import { Box, ListItemButton, ListItemText, Typography } from '@mui/material';
import { memo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { fieldButtonSx, FieldLabel } from './fieldStyles';

interface Props {
  name?: string;
  onEdit: () => void;
}

const StyleProfileSelectorComponent: FC<Props> = ({ name, onEdit }) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ width: 'fit-content' }}>
      <ListItemButton onClick={onEdit} sx={fieldButtonSx}>
        <ListItemText
          primary={<FieldLabel isRequired={false}>{t('styleProfiles.title').toUpperCase()}</FieldLabel>}
          secondary={
            name && (
              <Typography
                component="div"
                variant="body2"
                sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}
              >
                {name}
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
export const StyleProfileSelector = memo(StyleProfileSelectorComponent);
