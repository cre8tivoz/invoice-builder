import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { parseLayoutSchema } from '@invoice-builder/contracts';

import { LayoutBuilder } from '../LayoutBuilder';

describe('LayoutBuilder v2-only editing', () => {
  it('upgrades a v1 schema to v2 on open, preserving every section in order', () => {
    const onSchemaChange = vi.fn();
    render(
      <LayoutBuilder
        schema={JSON.stringify({
          schemaVersion: 1,
          meta: { name: 'Legacy layout' },
          sections: [
            { type: 'watermark', visible: 'auto', watermarkOrder: 'paidFirst' },
            { type: 'header', visible: true, blocks: [{ type: 'row', children: [{ type: 'title' }] }] },
            { type: 'itemsTable', visible: true },
            { type: 'financialTotals', visible: true },
            { type: 'notes', visible: 'auto' },
            { type: 'signature', visible: 'auto' },
            { type: 'pageCounter', visible: true }
          ]
        })}
        onSchemaChange={onSchemaChange}
        t={key => key}
      />
    );

    const upgraded = parseLayoutSchema(onSchemaChange.mock.lastCall?.[0] as string).schema;
    expect(upgraded?.schemaVersion).toBe(2);
    if (upgraded?.schemaVersion === 2) {
      expect(upgraded.regions[0].id).toBe('main');
      expect(upgraded.regions[0].direction).toBe('column');
      expect(upgraded.regions[0].children.map(child => ('section' in child ? child.section.type : child.type))).toEqual(
        ['watermark', 'header', 'itemsTable', 'financialTotals', 'notes', 'signature', 'pageCounter']
      );
    }
  });

  it('shows the upgrade notice while editing an upgraded layout', () => {
    const onSchemaChange = vi.fn();
    render(
      <LayoutBuilder
        schema={JSON.stringify({ schemaVersion: 1, meta: { name: 'Notice' }, sections: [] })}
        onSchemaChange={onSchemaChange}
        t={key => key}
      />
    );

    expect(screen.getByText('layouts.upgradedToV2')).toBeInTheDocument();
    expect(screen.getByText('layouts.upgradedToV2Details')).toBeInTheDocument();
  });

  it('does not upgrade an already-v2 schema', () => {
    const onSchemaChange = vi.fn();
    render(
      <LayoutBuilder
        schema={JSON.stringify({
          schemaVersion: 2,
          meta: { name: 'Already v2' },
          regions: [{ id: 'main', width: '100%', direction: 'column', children: [] }]
        })}
        onSchemaChange={onSchemaChange}
        t={key => key}
      />
    );

    expect(onSchemaChange).not.toHaveBeenCalled();
    expect(screen.queryByText('layouts.upgradedToV2')).not.toBeInTheDocument();
  });

  it('reports an unreadable schema instead of crashing', () => {
    render(<LayoutBuilder schema="not json at all" onSchemaChange={vi.fn()} t={key => key} />);

    expect(screen.getByText('layouts.invalidSchema')).toBeInTheDocument();
  });

  it('undoes and redoes a v2 mutation with keyboard shortcuts', () => {
    const onSchemaChange = vi.fn();
    const schema = {
      schemaVersion: 2 as const,
      meta: { name: 'v2 history' },
      regions: [
        {
          id: 'main',
          width: '100%' as const,
          direction: 'column' as const,
          children: [{ type: 'section' as const, section: { type: 'notes', visible: 'auto' } }]
        }
      ]
    };
    render(<LayoutBuilder schema={JSON.stringify(schema)} onSchemaChange={onSchemaChange} t={key => key} />);

    const orientationControl = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(orientationControl);
    fireEvent.click(screen.getByRole('option', { name: 'landscape' }));
    expect(onSchemaChange).toHaveBeenCalled();

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(onSchemaChange).toHaveBeenLastCalledWith(JSON.stringify(schema));
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true, shiftKey: true });
    const redone = parseLayoutSchema(onSchemaChange.mock.lastCall?.[0] as string).schema;
    expect(redone?.schemaVersion === 2 ? redone.orientation : undefined).toBe('landscape');
  });
});
