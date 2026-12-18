// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { stubBrowser } from './testBrowser';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.location.hash = '';
});

describe('App', () => {
  test('opens import and export in a tab, because a popup closes when a file is chosen', async () => {
    const state = stubBrowser({ stored: { seenVersion: '2.0.0' } });
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: 'Import / export' }));

    expect(state.openedTabs).toHaveLength(1);
    expect(state.openedTabs[0]).toMatch(/#backup$/);
  });

  test('shows import and export when opened in that tab', async () => {
    stubBrowser({ stored: { seenVersion: '2.0.0' } });
    window.location.hash = '#backup';

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Import and export' })).toBeTruthy();
  });

  test('shows the rules otherwise', async () => {
    stubBrowser({ stored: { seenVersion: '2.0.0' } });

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Rules' })).toBeTruthy();
  });
});
