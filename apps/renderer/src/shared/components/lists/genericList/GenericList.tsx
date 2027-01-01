import DeleteIcon from '@mui/icons-material/Delete';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import {
  Box,
  Chip,
  Divider,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '../../../../state/configureStore';
import { selectSettings } from '../../../../state/pageSlice';
import { Themes } from '../../../enums/themes';
import {
  archivedChipColours,
  ellipsisSx,
  fieldRowColumnSx,
  flexGrowSx,
  listItemBackground,
  listItemTransition,
  noMarginSx,
  semiboldEllipsisSx
} from '../../layout/theme/styleTokens';

interface GenericListProps<T extends { id: number }> {
  item: T;
  selectedItem?: T;
  showDeleteButton?: boolean;
  onEdit: (item: T) => void;
  onDelete: (id: number) => void;
  onExport?: () => void;
  getShortName?: (item: T) => string;
  getName: (item: T) => string;
  getEmail?: (item: T) => string | undefined;
  getPhone?: (item: T) => string | undefined;
  getAdditional?: (item: T) => string | undefined;
  getInvoiceCount?: (item: T) => number;
  getQuotesCount?: (item: T) => number;
  getIsArchived?: (item: T) => boolean;
}
export const GenericList = <T extends { id: number }>({
  item,
  selectedItem,
  showDeleteButton = true,
  onEdit,
  onDelete,
  onExport,
  getShortName,
  getName,
  getEmail,
  getPhone,
  getInvoiceCount,
  getQuotesCount,
  getAdditional,
  getIsArchived
}: GenericListProps<T>) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const storeSettings = useAppSelector(selectSettings);
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const shortName = getShortName?.(item);
  const name = getName(item);
  const email = getEmail?.(item);
  const phone = getPhone?.(item);
  const invoiceCount = getInvoiceCount?.(item);
  const quotesCount = getQuotesCount?.(item);
  const additional = getAdditional?.(item);
  const isArchived = getIsArchived?.(item);

  return (
    <Paper
      elevation={2}
      sx={{
        borderRadius: 1,
        bgcolor: listItemBackground(theme, item.id === selectedItem?.id),
        color: theme.palette.text.primary,
        transition: listItemTransition,
        minWidth: '250px'
      }}
    >
      <ListItemButton onClick={() => onEdit(item)} sx={fieldRowColumnSx}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'start',
            alignItems: 'center',
            width: '100%',
            gap: 2
          }}
        >
          {isArchived && (
            <Chip
              label={t('common.archived').toUpperCase()}
              variant="outlined"
              size="small"
              clickable={false}
              sx={{
                pointerEvents: 'none',
                width: '100%',
                bgcolor: archivedChipColours(theme).bgcolor,
                '.MuiChip-icon': {
                  marginLeft: '4px'
                }
              }}
            />
          )}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              justifyContent: 'start',
              alignItems: 'center',
              width: '100%'
            }}
          >
            {shortName && (
              <ListItemIcon sx={{ minWidth: 40 }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor:
                      theme.palette.mode === Themes.dark ? theme.palette.secondary.dark : theme.palette.secondary.light,
                    color: theme.palette.text.primary,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 600,
                    fontSize: 14
                  }}
                >
                  {shortName}
                </Box>
              </ListItemIcon>
            )}

            <ListItemText
              primary={
                <Typography component="div" variant="body1" sx={semiboldEllipsisSx}>
                  {name}
                </Typography>
              }
              disableTypography
              secondary={
                <>
                  {additional && (
                    <Typography component="div" variant="body2" color="text.secondary" sx={semiboldEllipsisSx}>
                      {additional}
                    </Typography>
                  )}
                  {email && (
                    <Typography component="div" variant="body2" color="text.secondary" sx={semiboldEllipsisSx}>
                      {email}
                    </Typography>
                  )}
                  {phone && (
                    <Typography component="div" variant="body2" color="text.secondary" sx={semiboldEllipsisSx}>
                      {phone}
                    </Typography>
                  )}
                </>
              }
              sx={noMarginSx}
              slotProps={{ primary: { sx: { fontWeight: 600, m: 0 } } }}
            />

            <Box sx={flexGrowSx} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 2 }}>
              {!isMobile && (invoiceCount !== undefined || (storeSettings?.quotesON && quotesCount !== undefined)) && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'end', whiteSpace: 'nowrap' }}>
                  {invoiceCount !== undefined && (
                    <Typography variant="body2" sx={ellipsisSx}>
                      {invoiceCount} {invoiceCount > 1 ? t('common.invoices') : t('common.invoice')}
                    </Typography>
                  )}
                  {storeSettings?.quotesON && quotesCount !== undefined && (
                    <Typography variant="body2" sx={ellipsisSx}>
                      {quotesCount} {quotesCount > 1 ? t('common.quotes') : t('common.quote')}
                    </Typography>
                  )}
                </Box>
              )}

              {(onExport || showDeleteButton) && (
                <>
                  <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {onExport && (
                      <Tooltip title={t('common.export')}>
                        <IconButton
                          size="small"
                          onClick={e => {
                            e.stopPropagation();
                            onExport();
                          }}
                        >
                          <FileDownloadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {showDeleteButton && (
                      <Tooltip title={t('ariaLabel.delete')}>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={e => {
                            e.stopPropagation();
                            onDelete(item.id);
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </>
              )}
            </Box>
          </Box>
        </Box>

        {isMobile && (invoiceCount !== undefined || (storeSettings?.quotesON && quotesCount !== undefined)) && (
          <Box sx={{ display: 'flex', flexDirection: 'row', gap: 0.5, whiteSpace: 'nowrap', mt: 2 }}>
            {invoiceCount !== undefined && (
              <Typography variant="body2" sx={ellipsisSx}>
                {invoiceCount} {invoiceCount > 1 ? t('common.invoices') : t('common.invoice')}
              </Typography>
            )}
            {storeSettings?.quotesON && quotesCount !== undefined && (
              <>
                <Typography variant="body2" sx={ellipsisSx}>
                  {t('common.and')}
                </Typography>
                <Typography variant="body2" sx={ellipsisSx}>
                  {quotesCount} {quotesCount > 1 ? t('common.quotes') : t('common.quote')}
                </Typography>
              </>
            )}
          </Box>
        )}
      </ListItemButton>
    </Paper>
  );
};
