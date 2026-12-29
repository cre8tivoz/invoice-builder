import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Divider,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { type FC, type ReactNode } from 'react';

interface Props {
  title: string;
  defaultExpanded?: boolean;
  children: ReactNode;
}

/**
 * On desktop the form renders unchanged (fragment + dividers). Below md the
 * rows collapse into titled accordion groups, so the invoice form reads as
 * three sections instead of a wall of fields.
 */
export const FormSection: FC<Props> = ({ title, defaultExpanded = false, children }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));

  if (isDesktop) return <>{children}</>;

  return (
    <Accordion defaultExpanded={defaultExpanded} disableGutters square elevation={0}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-label={title}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ display: 'flex', flexDirection: 'column', gap: 2, px: 0 }}>{children}</AccordionDetails>
    </Accordion>
  );
};

/** Desktop-only divider, so mobile accordions get their separation from the accordion chrome. */
export const FormSectionDivider: FC = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  if (!isDesktop) return null;
  return <Divider flexItem />;
};
