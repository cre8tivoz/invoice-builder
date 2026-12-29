import { Accordion, AccordionDetails, AccordionSummary, Typography, useMediaQuery, useTheme } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { type FC, type ReactNode } from 'react';

interface Props {
  title: string;
  defaultExpanded?: boolean;
  children: ReactNode;
}

/**
 * On desktop the form renders as a plain fragment. Below md the same children
 * mount inside titled accordion groups, so the invoice form reads as three
 * sections instead of a wall of fields.
 *
 * The children render exactly once in both layouts: React reconciles by
 * position across the breakpoint switch, so resizing (rotating a tablet)
 * keeps unsaved input state alive instead of remounting the subtree.
 */
export const FormSection: FC<Props> = ({ title, defaultExpanded = false, children }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const content = <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{children}</div>;

  if (isDesktop) return <>{content}</>;

  return (
    <Accordion defaultExpanded={defaultExpanded} disableGutters square elevation={0}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />} aria-label={title}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 0, py: 0 }}>{content}</AccordionDetails>
    </Accordion>
  );
};
