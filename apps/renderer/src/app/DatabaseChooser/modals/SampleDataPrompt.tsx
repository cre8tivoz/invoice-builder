import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { useEffect, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { SampleDataOption } from '../SampleDataOption';

interface Props {
  isOpen: boolean;
  onCancel?: () => void;
  onConfirm?: (loadSampleData: boolean) => void;
}

/** Desktop asks where to save the new database file first, so the sample-data opt-in follows in this dialog. */
export const SampleDataPrompt: FC<Props> = ({ isOpen, onCancel = () => {}, onConfirm = () => {} }) => {
  const { t } = useTranslation();
  const [loadSampleData, setLoadSampleData] = useState(false);

  useEffect(() => {
    if (isOpen) setLoadSampleData(false);
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onClose={onCancel} aria-labelledby="sample-data-prompt-title">
      <DialogTitle id="sample-data-prompt-title">{t('databaseChooser.sampleDataTitle')}</DialogTitle>
      <DialogContent sx={{ minWidth: '300px' }}>
        <DialogContentText>{t('databaseChooser.sampleDataPrompt')}</DialogContentText>
        <SampleDataOption checked={loadSampleData} onChange={setLoadSampleData} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={() => onConfirm(loadSampleData)} autoFocus>
          {t('databaseChooser.createDatabase')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
