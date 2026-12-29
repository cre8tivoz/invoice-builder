import { Box, ListItemButton, ListItemText, Typography } from '@mui/material';
import { memo, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { Language } from '@invoice-builder/contracts';
import { LANGUAGE_ITEMS } from '../../../state/constant';
import { fieldButtonSx, FieldLabel } from './fieldStyles';

interface Props {
  language?: Language;
  isRequired?: boolean;
  onEdit: () => void;
}

const LanguageSelectorComponent: FC<Props> = ({ onEdit, isRequired = true, language }) => {
  const { t } = useTranslation();

  return (
    <Box sx={{ width: 'fit-content' }}>
      <ListItemButton onClick={onEdit} sx={fieldButtonSx}>
        <ListItemText
          primary={<FieldLabel isRequired={isRequired}>{t('languageFormat.language').toUpperCase()}</FieldLabel>}
          secondary={
            <Typography
              component="div"
              variant="body2"
              sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {language && LANGUAGE_ITEMS[language].label}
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
export const LanguageSelector = memo(LanguageSelectorComponent);
