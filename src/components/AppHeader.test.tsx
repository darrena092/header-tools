// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppHeader from './AppHeader';
import { stubBrowser } from '../testBrowser';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AppHeader', () => {
  test('is on unless it has been paused', async () => {
    stubBrowser();

    render(<AppHeader />);

    const toggle = await screen.findByRole('switch', { name: 'Apply rules' });
    expect((toggle as HTMLInputElement).checked).toBe(true);
  });

  test('pauses every rule from one switch', async () => {
    const state = stubBrowser();
    render(<AppHeader />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Apply rules' }));

    expect(state.stored.paused).toBe(true);
    expect(screen.getByText('Paused')).toBeTruthy();
  });

  test('remembers that it was paused', async () => {
    stubBrowser({ stored: { paused: true } });

    render(<AppHeader />);

    expect(await screen.findByText('Paused')).toBeTruthy();
    expect((screen.getByRole('switch', { name: 'Apply rules' }) as HTMLInputElement).checked).toBe(false);
  });

  test('resumes when switched back on', async () => {
    const state = stubBrowser({ stored: { paused: true } });
    render(<AppHeader />);
    await screen.findByText('Paused');

    await userEvent.click(screen.getByRole('switch', { name: 'Apply rules' }));

    expect(state.stored.paused).toBe(false);
  });
});
