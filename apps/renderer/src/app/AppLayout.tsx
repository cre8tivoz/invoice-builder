import { Box } from '@mui/material';
import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router-dom';
import { FirstInvoiceChecklist } from './FirstInvoiceChecklist';
import { Sidebar } from './Sidebar';
import { Updater } from './Updater';

export const AppLayout: FC = () => {
  const { t } = useTranslation();

  return (
    <>
      <Updater />
      <Box sx={{ display: 'flex', height: '100vh' }}>
        <a
          className="skip-link"
          href="#main-content"
          onClick={e => {
            // Hash-router mode (Electron) would treat '#main-content' as a route,
            // so move focus without touching the URL fragment.
            e.preventDefault();
            document.getElementById('main-content')?.focus();
          }}
        >
          {t('app.skipToContent')}
        </a>
        <Sidebar />
        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{ flexGrow: 1, p: 2, overflow: 'auto', ':focus': { outline: 'none' } }}
        >
          <FirstInvoiceChecklist />
          <Outlet />
        </Box>
      </Box>
    </>
  );
};
