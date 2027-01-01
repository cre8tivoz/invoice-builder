import type { Theme } from '@mui/material/styles';
import { darken, lighten } from '@mui/material/styles';
import { Themes } from '../../../enums/themes';

/**
 * Shared style tokens for the renderer (#19).
 *
 * These are the spacing, radius, colour and text recipes that were repeated as
 * inline `sx` objects across the list pages, form dialogs, settings and the
 * invoice form. Each token holds exactly the values the inline objects had, so
 * swapping one in does not change how anything looks. Change a recipe here and
 * every surface that uses it follows.
 *
 * The invoice form's selector padding (fieldButtonSx) and label (FieldLabel) live in
 * pages/invoices/Form/fieldStyles.tsx. FieldLabel now reads fieldLabelSx from here.
 */

// Text ---------------------------------------------------------------------

/** Cut off long text with an ellipsis. */
export const ellipsisSx = { overflow: 'hidden', textOverflow: 'ellipsis' } as const;

/** Cut off long text with an ellipsis and keep it on one line. */
export const singleLineEllipsisSx = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
} as const;

/** Small single-line text, used for due-date and payment notes in the invoice list. */
export const smallSingleLineEllipsisSx = { fontSize: 'small', ...singleLineEllipsisSx } as const;

/** Semi-bold (600) text that truncates, used for list item names and dialog actions. */
export const semiboldEllipsisSx = { fontWeight: 600, ...ellipsisSx } as const;

/** Medium (500) text that truncates, used for the secondary line of form fields. */
export const mediumEllipsisSx = { fontWeight: 500, ...ellipsisSx } as const;

/** The uppercase primary-coloured label of an invoice form field. */
export const fieldLabelSx = { fontWeight: 600, color: 'primary.main', ...ellipsisSx } as const;

/** Section headings (list titles, settings title) use the secondary colour. */
export const sectionTitleSx = { color: 'secondary.main' } as const;

// Spacing and layout -------------------------------------------------------

/** Remove ListItemText's default margin. */
export const noMarginSx = { m: 0 } as const;

/** Remove ListItem's default padding. */
export const noPaddingSx = { p: 0 } as const;

/** Push the following flex siblings to the end of the row. */
export const flexGrowSx = { flexGrow: 1 } as const;

/** Space above each field in a form dialog. */
export const dialogFieldSx = { mb: 2 } as const;

/** Vertical stack with a small gap (invoice list card content). */
export const columnStackSx = { display: 'flex', flexDirection: 'column', gap: 1 } as const;

/** Horizontal row with a small gap, ends pushed apart (invoice list card rows). */
export const spaceBetweenRowSx = {
  display: 'flex',
  flexDirection: 'row',
  gap: 1,
  justifyContent: 'space-between'
} as const;

/** Horizontal row with a small gap and centred items. */
export const centredRowSx = { display: 'flex', flexDirection: 'row', gap: 1, alignItems: 'center' } as const;

/** Full-height page grid that stretches its columns (CRUD pages and settings). */
export const fullHeightPageSx = { height: '100%', justifyContent: 'center', alignItems: 'stretch' } as const;

/** Vertical stack with a large gap, used by the settings content pages. */
export const settingsSectionSx = { display: 'flex', flexDirection: 'column', gap: 3 } as const;

/** Floating action button pinned to the bottom-right corner of a list. */
export const cornerFabSx = { position: 'absolute', bottom: 20, right: 20, zIndex: 1000 } as const;

/** Narrowest a form dialog gets. */
export const dialogContentSx = { minWidth: '300px' } as const;

// Rows and buttons ---------------------------------------------------------

/** Full-width padded selector row with stacked content (invoice form rows, list rows). */
export const fieldRowColumnSx = {
  pt: 2,
  pb: 2,
  pl: 2,
  pr: 2,
  width: '100%',
  borderRadius: 1,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'start',
  flexDirection: 'column'
} as const;

/** Action row in a menu dialog (More actions, New, Language). */
export const menuActionRowSx = {
  width: '100%',
  borderRadius: 1,
  display: 'flex',
  justifyContent: 'start',
  alignItems: 'start',
  flexDirection: 'column'
} as const;

/** Icon slot in a menu action row. */
export const menuActionIconSx = { minWidth: 'auto', mr: 1 } as const;

// Colours ------------------------------------------------------------------

/** Fade background changes on list cards. */
export const listItemTransition = 'background-color 150ms ease';

/** Background of a list card: a faint primary tint when selected, paper otherwise. */
export const listItemBackground = (theme: Theme, isSelected: boolean): string =>
  isSelected
    ? theme.palette.mode === Themes.dark
      ? darken(theme.palette.primary.main, 0.9)
      : lighten(theme.palette.primary.main, 0.9)
    : theme.palette.background.paper;

/** Grey chip colours for an archived entry, by theme mode. */
export const archivedChipColours = (theme: Theme): { color: string; bgcolor: string } => ({
  color: theme.palette.mode === Themes.dark ? theme.palette.common.white : theme.palette.common.black,
  bgcolor: theme.palette.mode === Themes.dark ? theme.palette.grey[700] : theme.palette.grey[200]
});
