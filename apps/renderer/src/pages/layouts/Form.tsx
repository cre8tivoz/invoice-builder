import Editor, { loader } from '@monaco-editor/react';
import { Box, Button, FormControlLabel, Grid, Stack, Switch, Tab, Tabs, Typography, useTheme } from '@mui/material';
import * as monaco from 'monaco-editor';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InvoiceFormMode } from '../../shared/enums/invoiceFormMode';
import { useForm } from '../../shared/hooks/form/useForm';
import { useFormDirtyCheck } from '../../shared/hooks/form/useFormDirtyCheck';
import type { Layout, LayoutAdd, LayoutFormData, LayoutSchemaAny } from '@invoice-builder/contracts';
import { parseLayoutSchema } from '@invoice-builder/contracts';

import '../../shared/utils/monacoEnvironment';
import { LayoutBuilder } from './LayoutBuilder';
import { upgradeLayoutToV2 } from '../../shared/utils/visualBuilderV2';
import { LayoutBuilderPreview } from './LayoutBuilderPreview';
import { LayoutEditorPreviewPane } from './LayoutEditorPreviewPane';

loader.config({ monaco });

const createEmptyLayoutSchema = (): LayoutSchemaAny => ({
  // New layouts start on the V2 builder; the legacy V1 editor stays
  // available for editing existing schemaVersion-1 layouts only.
  schemaVersion: 2,
  meta: { name: 'New layout' },
  regions: [{ id: 'main', width: '100%', direction: 'column', children: [] }]
});

const formatSchema = (schema?: Layout['schema']) => JSON.stringify(schema ?? createEmptyLayoutSchema(), null, 2);

// Legacy v1 layouts are upgraded the moment they enter the form, so the
// builder only ever sees v2. The upgrade preserves every section in order.
const upgradeIfLegacy = (schema: string): string => {
  if (schema.trim() === '') return schema;
  const { schema: parsed } = parseLayoutSchema(schema);
  if (!parsed || parsed.schemaVersion !== 1) return schema;
  return JSON.stringify(upgradeLayoutToV2(parsed), null, 2);
};

export const Form = ({
  item,
  handleChange,
  mode = InvoiceFormMode.edit
}: {
  item?: Layout;
  handleChange: (value: { layout: LayoutAdd; isFormValid: boolean; description: string }) => void;
  mode?: InvoiceFormMode;
}) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const handleChangeRef = useRef(handleChange);
  const translateRef = useRef(t);
  const initialFormRef = useRef<LayoutFormData | undefined>(undefined);
  const schemaInputRef = useRef<HTMLInputElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  // The JSON editor's own column: it changes width when the inline preview is
  // shown or hidden, without the header or the window changing size.
  const editorColumnRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<'visual' | 'json'>('visual');
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [builderValid, setBuilderValid] = useState(true);
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor>();
  const { form, setForm, update } = useForm<LayoutFormData>({
    id: item?.id,
    schema: upgradeIfLegacy(formatSchema(item?.schema)),
    isArchived: item?.isArchived ?? false
  });
  const schemaResult = parseLayoutSchema(form.schema);
  const hasSchemaInput = form.schema.trim() !== '';

  useEffect(() => {
    handleChangeRef.current = handleChange;
    translateRef.current = t;
  }, [handleChange, t]);

  useFormDirtyCheck(form, initialFormRef);

  useEffect(() => {
    const initial = {
      id: item?.id,
      schema: upgradeIfLegacy(formatSchema(item?.schema)),
      isArchived: item?.isArchived ?? false
    };
    initialFormRef.current = initial;
    setUploadErrors([]);
    setForm(initial);
  }, [item, setForm]);

  useEffect(() => {
    const result = parseLayoutSchema(form.schema);
    const valid = form.schema.trim() !== '' && result.errors.length === 0;
    handleChangeRef.current({
      layout: {
        ...(item?.id !== undefined ? { id: item.id } : {}),
        isArchived: form.isArchived,
        schema: (result.schema as LayoutSchemaAny | undefined) ?? createEmptyLayoutSchema()
      },
      isFormValid: valid && builderValid,
      description:
        (hasSchemaInput
          ? result.errors
              .map(error => `${error.path}: ${translateRef.current(error.message, error.params)}`)
              .join(' | ')
          : '') || translateRef.current('common.invalidForm')
    });
  }, [builderValid, form, hasSchemaInput, item?.id]);

  useEffect(() => {
    if (!editor) return;
    const container = editorContainerRef.current;
    if (!container) return;
    const layoutEditor = () => editor.layout();
    const resizeObserver = new ResizeObserver(layoutEditor);
    resizeObserver.observe(container);
    if (editorColumnRef.current) resizeObserver.observe(editorColumnRef.current);
    window.addEventListener('resize', layoutEditor);
    const frame = requestAnimationFrame(layoutEditor);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', layoutEditor);
      cancelAnimationFrame(frame);
    };
  }, [editor]);

  if (mode === InvoiceFormMode.preview) {
    return schemaResult.schema ? <LayoutBuilderPreview schema={schemaResult.schema} /> : null;
  }

  return (
    <Grid container spacing={2}>
      <Grid ref={editorContainerRef} size={12}>
        <input
          ref={schemaInputRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async event => {
            const file = event.target.files?.[0];
            if (file) {
              const result = parseLayoutSchema(await file.text());
              if (result.errors.length) {
                setUploadErrors(result.errors.map(error => `${error.path}: ${t(error.message, error.params)}`));
              } else {
                setUploadErrors([]);
                update('schema', JSON.stringify(result.schema, null, 2));
              }
            }
            event.target.value = '';
          }}
        />
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Tabs value={tab} onChange={(_, nextTab) => setTab(nextTab)}>
            <Tab label={t('layouts.visualTab')} value="visual" />
            <Tab label={t('layouts.jsonTab')} value="json" />
          </Tabs>
          <Button variant="outlined" onClick={() => schemaInputRef.current?.click()}>
            {t('layouts.uploadSchema')}
          </Button>
        </Stack>
      </Grid>
      {uploadErrors.map(error => (
        <Grid size={12} key={error}>
          <Typography color="error" variant="caption">
            {error}
          </Typography>
        </Grid>
      ))}
      <Grid size={12}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', lg: 'row' },
            gap: 2,
            alignItems: 'flex-start'
          }}
        >
          <Grid container spacing={2} sx={{ flex: '1 1 0', minWidth: 0, width: '100%' }}>
            {tab === 'visual' ? (
              <Grid size={12}>
                <LayoutBuilder
                  schema={form.schema}
                  onSchemaChange={schema => update('schema', schema)}
                  onValidityChange={setBuilderValid}
                  t={t}
                />
              </Grid>
            ) : (
              <Grid size={12}>
                <Editor
                  wrapperProps={{ ref: editorColumnRef }}
                  onMount={setEditor}
                  height="600px"
                  defaultLanguage="json"
                  theme={theme.palette.mode === 'dark' ? 'vs-dark' : 'vs'}
                  value={form.schema}
                  onChange={value => update('schema', value ?? '')}
                  options={{
                    automaticLayout: false,
                    fontSize: 14,
                    minimap: { enabled: false },
                    readOnly: true,
                    readOnlyMessage: { value: t('layouts.readOnlySchema') },
                    scrollBeyondLastLine: false,
                    tabSize: 2
                  }}
                />
                {hasSchemaInput &&
                  schemaResult.errors.map(error => (
                    <Typography
                      key={`${error.path}-${error.message}`}
                      color="error"
                      variant="caption"
                      sx={{ display: 'block' }}
                    >
                      {error.path}: {t(error.message, error.params)}
                    </Typography>
                  ))}
              </Grid>
            )}
          </Grid>
          <LayoutEditorPreviewPane
            schema={
              hasSchemaInput && schemaResult.errors.length === 0
                ? (schemaResult.schema as LayoutSchemaAny | undefined)
                : undefined
            }
          />
        </Box>
      </Grid>
      <Grid size={12}>
        <FormControlLabel
          control={<Switch checked={form.isArchived} onChange={event => update('isArchived', event.target.checked)} />}
          label={t('common.archived')}
        />
      </Grid>
    </Grid>
  );
};
