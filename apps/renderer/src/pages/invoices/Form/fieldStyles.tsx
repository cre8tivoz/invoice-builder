import { Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import type { FC, ReactNode } from 'react';

/**
 * Shared styling for the invoice form's selector rows. These values were
 * repeated inline in ten selector components (audit finding #8); they now
 * live in one place so the form's field chrome can change in one edit.
 */
export const fieldButtonSx: SxProps<Theme> = {
  pt: 2,
  pb: 2,
  pl: 2,
  pr: 2,
  borderRadius: 1
};

interface FieldLabelProps {
  children: ReactNode;
  isRequired?: boolean;
}

/** The uppercase field label used by the form's selector rows. */
export const FieldLabel: FC<FieldLabelProps> = ({ children, isRequired = true }) => (
  <Typography
    component="div"
    variant="body1"
    sx={{ fontWeight: 600, color: 'primary.main', overflow: 'hidden', textOverflow: 'ellipsis' }}
  >
    {children} {isRequired ? '*' : ''}
  </Typography>
);
