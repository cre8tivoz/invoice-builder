import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../../../i18n';
import { InvoiceFormMode } from '../../../shared/enums/invoiceFormMode';

import { store } from '../../../state/configureStore';
import { Form } from '../Form';
import { INLINE_PREVIEW_DEBOUNCE_MS } from '../LayoutEditorPreviewPane';

vi.mock('monaco-editor', () => ({ editor: {} }));

vi.mock('@monaco-editor/react', () => ({
  default: ({ value }: { value?: string }) => <textarea data-testid="json-editor" readOnly value={value ?? ''} />,
  loader: { config: vi.fn() }
}));

vi.mock('../LayoutBuilder', () => ({
  LayoutBuilder: ({ onSchemaChange }: { onSchemaChange: (value: string) => void }) => (
    <div data-testid="layout-builder">
      <button
        type="button"
        onClick={() =>
          onSchemaChange(
            JSON.stringify({
              schemaVersion: 2,
              meta: { name: 'Changed visually' },
              regions: [{ id: 'main', width: '100%', direction: 'column', children: [] }]
            })
          )
        }
      >
        change visually
      </button>
      <button
        type="button"
        onClick={() =>
          onSchemaChange(
            JSON.stringify({
              schemaVersion: 2,
              meta: { name: 'Changed again' },
              regions: [{ id: 'main', width: '100%', direction: 'column', children: [] }]
            })
          )
        }
      >
        change visually again
      </button>
      <button type="button" onClick={() => onSchemaChange('{ not json')}>
        break schema
      </button>
    </div>
  )
}));

vi.mock('../LayoutBuilderPreview', () => ({
  LayoutBuilderPreview: ({ schema }: { schema: { meta?: { name?: string } } }) => (
    <div data-testid="layout-preview">{schema.meta?.name}</div>
  )
}));

const renderForm = (mode = InvoiceFormMode.edit) =>
  render(
    <Provider store={store}>
      <I18nextProvider i18n={i18n}>
        <Form handleChange={vi.fn()} mode={mode} />
      </I18nextProvider>
    </Provider>
  );

// jsdom has no matchMedia, so MUI falls back to "not matching" unless a test provides one.
const originalMatchMedia = window.matchMedia;
const setViewport = (wide: boolean) => {
  window.matchMedia = ((query: string) =>
    ({
      matches: wide,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    }) as unknown as MediaQueryList) as unknown as typeof window.matchMedia;
};

const settle = () =>
  act(() => {
    vi.advanceTimersByTime(INLINE_PREVIEW_DEBOUNCE_MS);
  });

describe('Layout form inline preview pane (#18)', () => {
  beforeEach(() => {
    setViewport(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = originalMatchMedia;
  });

  it('shows the sample preview beside the editor on wide screens', () => {
    renderForm();

    expect(screen.getByTestId('layout-builder')).toBeInTheDocument();
    const pane = screen.getByRole('complementary', { name: 'Preview' });
    expect(pane).toContainElement(screen.getByTestId('layout-preview'));
    expect(screen.getByRole('button', { name: 'Hide preview' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('updates the preview after the schema changes and editing pauses', () => {
    vi.useFakeTimers();
    renderForm();
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('New layout');

    fireEvent.click(screen.getByRole('button', { name: 'change visually' }));
    // still showing the previous render until the debounce window passes
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('New layout');

    settle();
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('Changed visually');
  });

  it('renders once for a burst of changes', () => {
    vi.useFakeTimers();
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'change visually' }));
    act(() => {
      vi.advanceTimersByTime(INLINE_PREVIEW_DEBOUNCE_MS / 2);
    });
    fireEvent.click(screen.getByRole('button', { name: 'change visually again' }));
    act(() => {
      vi.advanceTimersByTime(INLINE_PREVIEW_DEBOUNCE_MS / 2);
    });
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('New layout');

    settle();
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('Changed again');
  });

  it('keeps the last valid render and says so while the schema is invalid', () => {
    vi.useFakeTimers();
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'break schema' }));
    settle();

    expect(screen.getByTestId('layout-preview')).toHaveTextContent('New layout');
    expect(screen.getByText('Showing the last valid version of this layout.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'change visually' }));
    settle();
    expect(screen.getByTestId('layout-preview')).toHaveTextContent('Changed visually');
    expect(screen.queryByText('Showing the last valid version of this layout.')).not.toBeInTheDocument();
  });

  it('can be collapsed and reopened', async () => {
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Hide preview' }));
    await waitFor(() => expect(screen.queryByTestId('layout-preview')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Show preview' })).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Show preview' }));
    expect(screen.getByTestId('layout-preview')).toBeInTheDocument();
  });

  it('starts collapsed on narrow screens and expands on request', () => {
    setViewport(false);
    renderForm();

    expect(screen.getByRole('complementary', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.queryByTestId('layout-preview')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show preview' }));
    expect(screen.getByTestId('layout-preview')).toBeInTheDocument();
  });

  it('leaves the separate Preview tab showing only the full preview', () => {
    renderForm(InvoiceFormMode.preview);

    expect(screen.getByTestId('layout-preview')).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Preview' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('layout-builder')).not.toBeInTheDocument();
  });
});
