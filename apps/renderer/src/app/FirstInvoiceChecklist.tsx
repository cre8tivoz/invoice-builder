import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Box, Button, Paper, Typography } from '@mui/material';
import { type FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { InvoiceType } from '@invoice-builder/contracts';

import { useGetBusinessesQuery } from '../shared/api/businessesApi';
import { useGetClientsQuery } from '../shared/api/clientsApi';
import { useGetInvoicesQuery } from '../shared/api/invoicesApi';

/**
 * Three-step checklist for raising the first real invoice.
 * It hides itself as soon as the database has an invoice (sample invoices count too).
 */
export const FirstInvoiceChecklist: FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { data: invoices, isSuccess: invoicesLoaded } = useGetInvoicesQuery({ invoiceType: InvoiceType.invoice });
  const hasInvoice = (invoices?.length ?? 0) > 0;
  const skip = !invoicesLoaded || hasInvoice;
  const { data: businesses } = useGetBusinessesQuery(undefined, { skip });
  const { data: clients } = useGetClientsQuery(undefined, { skip });

  if (skip) return null;

  const steps = [
    { key: 'business', label: t('onboarding.stepBusiness'), done: (businesses?.length ?? 0) > 0, to: '/businesses' },
    { key: 'client', label: t('onboarding.stepClient'), done: (clients?.length ?? 0) > 0, to: '/clients' },
    { key: 'invoice', label: t('onboarding.stepInvoice'), done: false, to: '/invoices' }
  ];

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby="first-invoice-checklist-title"
      sx={{ p: 2, mb: 2 }}
      data-testid="first-invoice-checklist"
    >
      <Typography id="first-invoice-checklist-title" variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
        {t('onboarding.checklistTitle')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {t('onboarding.checklistIntro')}
      </Typography>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {steps.map((step, index) => (
          <Box component="li" key={step.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {step.done ? (
              <CheckCircleIcon color="success" fontSize="small" aria-label={t('onboarding.stepDone')} />
            ) : (
              <RadioButtonUncheckedIcon color="disabled" fontSize="small" aria-label={t('onboarding.stepTodo')} />
            )}
            <Typography variant="body2" sx={{ flexGrow: 1, textDecoration: step.done ? 'line-through' : 'none' }}>
              {index + 1}. {step.label}
            </Typography>
            {!step.done && location.pathname !== step.to && (
              <Button component={RouterLink} to={step.to} size="small">
                {t('onboarding.go')}
              </Button>
            )}
          </Box>
        ))}
      </Box>
    </Paper>
  );
};
