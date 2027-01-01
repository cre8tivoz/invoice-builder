import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Collapse, IconButton, Stack, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useMemo, useState, type FC } from 'react';
import { useTranslation } from 'react-i18next';
import type { LayoutSchemaAny } from '@invoice-builder/contracts';

import { LayoutBuilderPreview } from './LayoutBuilderPreview';

// PDF rendering is comparatively expensive, so the inline preview waits for a
// short pause in editing before it re-renders. Rapid changes (dragging,
// repeated moves) therefore only trigger one render once things settle.
export const INLINE_PREVIEW_DEBOUNCE_MS = 400;

const useDebouncedSchema = (schema: LayoutSchemaAny | undefined) => {
  // Compare by content: parsing gives a new object on every render.
  const key = schema ? JSON.stringify(schema) : undefined;
  const [debouncedKey, setDebouncedKey] = useState(key);

  useEffect(() => {
    // An invalid schema keeps the last valid render on screen.
    if (!key) return;
    const timer = window.setTimeout(() => setDebouncedKey(key), INLINE_PREVIEW_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [key]);

  return {
    debounced: useMemo(
      () => (debouncedKey ? (JSON.parse(debouncedKey) as LayoutSchemaAny) : undefined),
      [debouncedKey]
    ),
    stale: !key
  };
};

export const LayoutEditorPreviewPane: FC<{ schema: LayoutSchemaAny | undefined }> = ({ schema }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  // Wide screens show the pane beside the editor; narrower ones stack it
  // underneath and start collapsed so the editing tree keeps the space.
  const wide = useMediaQuery(theme.breakpoints.up('lg'));
  const [choice, setChoice] = useState<boolean>();
  const open = choice ?? wide;
  const { debounced: debouncedSchema, stale } = useDebouncedSchema(schema);
  const toggleLabel = open ? t('layouts.hidePreview') : t('layouts.showPreview');
  const ToggleIcon = wide ? (open ? ChevronRightIcon : ChevronLeftIcon) : open ? ExpandLessIcon : ExpandMoreIcon;

  return (
    <Box
      component="aside"
      aria-label={t('layouts.inlinePreview')}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        p: 1,
        width: { xs: '100%', lg: open ? '25%' : 'auto' },
        flexShrink: 0,
        position: { lg: 'sticky' },
        top: { lg: 0 }
      }}
    >
      <Stack
        direction={wide && !open ? 'column' : 'row'}
        spacing={0.5}
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, px: 0.5 }}>
          {t('layouts.inlinePreview')}
        </Typography>
        <Tooltip title={toggleLabel}>
          <IconButton
            size="small"
            aria-label={toggleLabel}
            aria-expanded={open}
            aria-controls="layout-inline-preview"
            onClick={() => setChoice(!open)}
          >
            <ToggleIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
      <Collapse id="layout-inline-preview" in={open} unmountOnExit>
        <Box sx={{ height: '75vh', minHeight: 320, mt: 1 }}>
          {debouncedSchema ? (
            <LayoutBuilderPreview schema={debouncedSchema} />
          ) : (
            <Typography color="text.secondary" variant="body2" sx={{ p: 1 }}>
              {t('layouts.invalidSchema')}
            </Typography>
          )}
        </Box>
        {stale && debouncedSchema && (
          <Typography color="text.secondary" variant="caption" sx={{ display: 'block', mt: 0.5, px: 0.5 }}>
            {t('layouts.previewOutOfDate')}
          </Typography>
        )}
      </Collapse>
    </Box>
  );
};
