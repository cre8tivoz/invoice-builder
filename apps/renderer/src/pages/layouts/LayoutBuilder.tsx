import RedoIcon from '@mui/icons-material/Redo';
import UndoIcon from '@mui/icons-material/Undo';
import { Alert, Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useMemo, useState, type DragEvent as ReactDragEvent, type ReactNode } from 'react';
import type { LayoutNode, LayoutSchemaAny, LayoutSchemaV2, LayoutSectionType } from '@invoice-builder/contracts';
import { parseLayoutSchema, validV2ContainerNodeTypes } from '@invoice-builder/contracts';

import {
  addLayoutBuilderV2Node,
  addLayoutBuilderV2Region,
  canContainLayoutBuilderV2Node,
  createLayoutBuilderV2State,
  moveLayoutBuilderV2Node,
  moveLayoutBuilderV2Region,
  removeLayoutBuilderV2Node,
  removeLayoutBuilderV2Region,
  renameLayoutBuilderV2Region,
  reparentLayoutBuilderV2Node,
  reparentLayoutBuilderV2NodeToRegion,
  setLayoutBuilderV2Orientation,
  updateLayoutBuilderV2Node,
  updateLayoutBuilderV2Region,
  upgradeLayoutToV2,
  type LayoutBuilderV2AddNodeType,
  type LayoutBuilderV2Node
} from './../../shared/utils/visualBuilderV2';
import { V2LayoutBuilder } from './V2LayoutBuilder';

const MAX_HISTORY_ENTRIES = 50;

/**
 * The visual layout builder is v2-only. Legacy v1 schemas are upgraded
 * automatically on open through `upgradeLayoutToV2`: the sections are
 * preserved and wrapped in the main region, so the rendered invoice is
 * identical before and after. Existing v1 snapshots keep rendering through
 * the PDF renderer, which still understands the v1 format.
 */
export const LayoutBuilder = ({
  schema,
  onSchemaChange,
  onValidityChange,
  t
}: {
  schema: string;
  onSchemaChange: (schema: string) => void;
  onValidityChange?: (valid: boolean) => void;
  t: (key: string) => string;
}) => {
  const [regionNameDrafts, setRegionNameDrafts] = useState<Record<string, string>>({});
  const [draggedNode, setDraggedNode] = useState<{ kind: 'v2Region' | 'v2Node'; id: string }>();
  const [dragOverNode, setDragOverNode] = useState<string>();
  const [historyState, setHistoryState] = useState({ value: schema, past: [] as string[], future: [] as string[] });
  const [pendingSchema, setPendingSchema] = useState<string>();
  const [upgradedFromV1, setUpgradedFromV1] = useState(false);

  // Legacy v1 schemas are upgraded the moment the builder opens them. The
  // upgrade keeps every section in order, so the invoice looks the same.
  const parsedForUpgrade = useMemo(() => {
    if (pendingSchema !== undefined) return undefined;
    const parsed = parseLayoutSchema(schema);
    if (parsed.errors.length || !parsed.schema || parsed.schema.schemaVersion !== 1) return undefined;
    return parsed.schema;
  }, [pendingSchema, schema]);
  useEffect(() => {
    if (!parsedForUpgrade) return;
    const upgraded = upgradeLayoutToV2(parsedForUpgrade);
    const next = JSON.stringify(upgraded, null, 2);
    setHistoryState({ value: schema, past: [], future: [] });
    setUpgradedFromV1(true);
    setPendingSchema(next);
    onSchemaChange(next);
  }, [onSchemaChange, parsedForUpgrade, schema]);

  useEffect(() => {
    if (pendingSchema !== undefined) {
      if (pendingSchema === schema) setPendingSchema(undefined);
      return;
    }
    if (historyState.value === schema) return;
    setHistoryState({ value: schema, past: [], future: [] });
  }, [historyState, pendingSchema, schema]);
  const commitSchema = (nextSchema: string) => {
    if (nextSchema === historyState.value) return;
    setHistoryState({
      value: nextSchema,
      past: [...historyState.past, historyState.value].slice(-MAX_HISTORY_ENTRIES),
      future: []
    });
    setPendingSchema(nextSchema);
    onSchemaChange(nextSchema);
  };
  const undo = useCallback(() => {
    const previous = historyState.past.at(-1);
    if (!previous) return;
    setHistoryState({
      value: previous,
      past: historyState.past.slice(0, -1),
      future: [historyState.value, ...historyState.future].slice(-MAX_HISTORY_ENTRIES)
    });
    setPendingSchema(previous);
    onSchemaChange(previous);
  }, [historyState, onSchemaChange]);
  const redo = useCallback(() => {
    const next = historyState.future[0];
    if (!next) return;
    setHistoryState({
      value: next,
      past: [...historyState.past, historyState.value].slice(-MAX_HISTORY_ENTRIES),
      future: historyState.future.slice(1)
    });
    setPendingSchema(next);
    onSchemaChange(next);
  }, [historyState, onSchemaChange]);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((!event.ctrlKey && !event.metaKey) || event.altKey || event.key.toLowerCase() !== 'z') return;
      const canUndo = historyState.past.length > 0;
      const canRedo = historyState.future.length > 0;
      if (event.shiftKey ? canRedo : canUndo) {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyState, redo, undo]);

  const parsedSchema = useMemo(() => parseLayoutSchema(schema), [schema]);
  const builderV2State = useMemo(
    () => (parsedSchema.schema?.schemaVersion === 2 ? createLayoutBuilderV2State(parsedSchema.schema) : undefined),
    [parsedSchema]
  );
  const regionNamesValid = useMemo(() => {
    if (!builderV2State) return true;
    const names = builderV2State.regions.map(region => regionNameDrafts[region.id] ?? region.id);
    return names.every(name => name.trim().length > 0) && new Set(names.map(name => name.trim())).size === names.length;
  }, [builderV2State, regionNameDrafts]);
  useEffect(() => {
    onValidityChange?.(regionNamesValid);
    return () => onValidityChange?.(true);
  }, [onValidityChange, regionNamesValid]);

  const update = (next: LayoutSchemaAny) => commitSchema(JSON.stringify(next, null, 2));
  const updateV2 = (next: LayoutSchemaV2) => update(next);
  const v2Actions = {
    orientation: (value: LayoutSchemaV2['orientation']) =>
      updateV2(setLayoutBuilderV2Orientation(parsedSchema.schema as LayoutSchemaV2, value)),
    addRegion: () => updateV2(addLayoutBuilderV2Region(parsedSchema.schema as LayoutSchemaV2)),
    removeRegion: (id: string) => updateV2(removeLayoutBuilderV2Region(parsedSchema.schema as LayoutSchemaV2, id)),
    renameRegion: (id: string, nextId: string) =>
      updateV2(renameLayoutBuilderV2Region(parsedSchema.schema as LayoutSchemaV2, id, nextId)),
    moveRegion: (from: number, to: number) =>
      updateV2(moveLayoutBuilderV2Region(parsedSchema.schema as LayoutSchemaV2, from, to)),
    updateRegion: (
      id: string,
      value: Partial<Pick<LayoutSchemaV2['regions'][number], 'width' | 'direction' | 'gap' | 'overflow'>>
    ) => updateV2(updateLayoutBuilderV2Region(parsedSchema.schema as LayoutSchemaV2, id, value)),
    addNode: (
      regionId: string,
      parentId: string | undefined,
      type: LayoutBuilderV2AddNodeType,
      sectionType?: LayoutSectionType
    ) => updateV2(addLayoutBuilderV2Node(parsedSchema.schema as LayoutSchemaV2, regionId, parentId, type, sectionType)),
    removeNode: (id: string) => updateV2(removeLayoutBuilderV2Node(parsedSchema.schema as LayoutSchemaV2, id)),
    moveNode: (from: string, target: string) =>
      updateV2(moveLayoutBuilderV2Node(parsedSchema.schema as LayoutSchemaV2, from, target)),
    reparentNode: (from: string, target: string) =>
      updateV2(reparentLayoutBuilderV2Node(parsedSchema.schema as LayoutSchemaV2, from, target)),
    reparentNodeToRegion: (from: string, regionId: string) =>
      updateV2(reparentLayoutBuilderV2NodeToRegion(parsedSchema.schema as LayoutSchemaV2, from, regionId)),
    updateNode: (id: string, update: (node: LayoutNode) => LayoutNode) =>
      updateV2(updateLayoutBuilderV2Node(parsedSchema.schema as LayoutSchemaV2, id, update))
  };

  const findV2Node = (id: string): LayoutBuilderV2Node | undefined => {
    const visit = (nodes: LayoutBuilderV2Node[]): LayoutBuilderV2Node | undefined => {
      for (const node of nodes) {
        if (node.id === id) return node;
        const nested = visit(node.children);
        if (nested) return nested;
      }
      return undefined;
    };
    return builderV2State?.regions.flatMap(region => region.children).length
      ? visit(builderV2State.regions.flatMap(region => region.children))
      : undefined;
  };
  const findV2Parent = (id: string): LayoutBuilderV2Node[] | undefined => {
    const visit = (nodes: LayoutBuilderV2Node[], parent: LayoutBuilderV2Node[]): LayoutBuilderV2Node[] | undefined => {
      for (const node of nodes) {
        if (node.id === id) return parent;
        const nested = visit(node.children, node.children);
        if (nested) return nested;
      }
      return undefined;
    };
    for (const region of builderV2State?.regions ?? []) {
      const parent = visit(region.children, region.children);
      if (parent) return parent;
    }
    return undefined;
  };
  const v2NodeContains = (node: LayoutBuilderV2Node, id: string): boolean =>
    node.id === id || node.children.some(child => v2NodeContains(child, id));
  const isV2Container = (node: LayoutBuilderV2Node) =>
    validV2ContainerNodeTypes.includes(node.node.type as never) ||
    (node.node.type === 'section' && node.node.section.type === 'header') ||
    (node.node.type === 'block' && (node.node.block.type === 'row' || node.node.block.type === 'column'));
  const canDropV2 = (
    active: { kind: 'v2Region' | 'v2Node'; id: string },
    target: { kind: 'v2Region' | 'v2Node'; id: string }
  ) => {
    if (!builderV2State || active.id === target.id) return false;
    if (active.kind === 'v2Region' || target.kind === 'v2Region') {
      return active.kind === 'v2Region' && target.kind === 'v2Region';
    }
    const activeNode = findV2Node(active.id);
    const targetNode = findV2Node(target.id);
    if (!activeNode || !targetNode || v2NodeContains(activeNode, target.id)) return false;
    if (isV2Container(targetNode)) return canContainLayoutBuilderV2Node(targetNode.node, activeNode.node);
    return findV2Parent(active.id) === findV2Parent(target.id);
  };
  type DragData = {
    kind: 'v2Region' | 'v2Node';
    id: string;
  };
  const readDragData = (event: ReactDragEvent<HTMLElement>): DragData | undefined => {
    try {
      return JSON.parse(event.dataTransfer.getData('text/plain')) as DragData;
    } catch {
      return undefined;
    }
  };
  const handleDragStart = (event: ReactDragEvent<HTMLElement>, kind: DragData['kind'], id: string) => {
    event.stopPropagation();
    const data = { kind, id };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', JSON.stringify(data));
    setDraggedNode(data);
  };
  const handleDragOver = (event: ReactDragEvent<HTMLElement>, kind: DragData['kind'], id: string) => {
    event.stopPropagation();
    const active = readDragData(event) ?? draggedNode;
    if (!active) return;
    if (!canDropV2(active, { kind, id })) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverNode(`${kind}:${id}`);
  };
  const handleDrop = (event: ReactDragEvent<HTMLElement>, kind: DragData['kind'], id: string) => {
    event.stopPropagation();
    event.preventDefault();
    const active = readDragData(event) ?? draggedNode;
    if (!active) return;
    // A drop is only valid where dragOver accepted it; re-check so a drop
    // fired directly onto a rejected target cannot move the node.
    if (!canDropV2(active, { kind, id })) return;
    if (active.kind === 'v2Region') {
      const fromIndex = builderV2State?.regions.findIndex(region => region.id === active.id) ?? -1;
      const toIndex = builderV2State?.regions.findIndex(region => region.id === id) ?? -1;
      v2Actions.moveRegion(fromIndex, toIndex);
    } else if (kind === 'v2Region') {
      v2Actions.reparentNodeToRegion(active.id, id);
    } else {
      const targetNode = findV2Node(id);
      const activeParent = findV2Parent(active.id);
      const targetParent = findV2Parent(id);
      const targetIsContainer = targetNode && isV2Container(targetNode);
      if (targetIsContainer && activeParent !== targetParent) v2Actions.reparentNode(active.id, id);
      else if (targetIsContainer && activeParent === targetParent) {
        const fromIndex = activeParent?.findIndex(node => node.id === active.id) ?? -1;
        const toIndex = targetParent?.findIndex(node => node.id === id) ?? -1;
        v2Actions.moveNode(fromIndex < toIndex ? id : active.id, fromIndex < toIndex ? active.id : id);
      } else v2Actions.moveNode(active.id, id);
    }
    setDraggedNode(undefined);
    setDragOverNode(undefined);
  };
  const clearDragState = () => {
    setDraggedNode(undefined);
    setDragOverNode(undefined);
  };
  const icon = (label: string, onClick: () => void, disabled = false, child: ReactNode) => (
    <Tooltip title={label}>
      <span>
        <IconButton size="small" aria-label={label} disabled={disabled} onClick={onClick}>
          {child}
        </IconButton>
      </span>
    </Tooltip>
  );
  return (
    <Box sx={{ p: { xs: 1, sm: 2 }, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
          {icon(t('layouts.undo'), undo, historyState.past.length === 0, <UndoIcon fontSize="small" />)}
          {icon(t('layouts.redo'), redo, historyState.future.length === 0, <RedoIcon fontSize="small" />)}
        </Stack>
        {upgradedFromV1 && (
          <Alert severity="info" onClose={() => setUpgradedFromV1(false)}>
            <Typography component="div">{t('layouts.upgradedToV2')}</Typography>
            <Typography component="div" variant="body2">
              {t('layouts.upgradedToV2Details')}
            </Typography>
          </Alert>
        )}
        {builderV2State ? (
          <V2LayoutBuilder
            schema={parsedSchema.schema as LayoutSchemaV2}
            state={builderV2State}
            actions={v2Actions}
            regionNameDrafts={regionNameDrafts}
            setRegionNameDrafts={setRegionNameDrafts}
            regionNamesValid={regionNamesValid}
            dragOverNode={dragOverNode}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnd={clearDragState}
            icon={icon}
            t={t}
          />
        ) : (
          <Typography color="text.secondary">{t('layouts.invalidSchema')}</Typography>
        )}
      </Stack>
    </Box>
  );
};
