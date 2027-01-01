import { Checkbox, FormControlLabel, FormGroup, FormHelperText } from '@mui/material';
import { type FC } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Opt-in checkbox shown when a new database is created. Unchecked by default. */
export const SampleDataOption: FC<Props> = ({ checked, onChange }) => {
  const { t } = useTranslation();

  return (
    <FormGroup sx={{ mt: 2 }}>
      <FormControlLabel
        control={<Checkbox checked={checked} onChange={(_e, value) => onChange(value)} />}
        label={t('databaseChooser.loadSampleData')}
      />
      <FormHelperText sx={{ ml: 4 }}>{t('databaseChooser.loadSampleDataHelp')}</FormHelperText>
    </FormGroup>
  );
};
