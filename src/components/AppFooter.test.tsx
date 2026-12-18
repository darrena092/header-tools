// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppFooter from './AppFooter';
import { stubBrowser } from '../testBrowser';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AppFooter', () => {
  test('links to the Ko-fi page in a new tab', () => {
    stubBrowser();

    render(<AppFooter onWhatsNew={() => {}} onBackup={() => {}} />);

    const link = screen.getByRole('link', { name: 'Support on Ko-fi' });
    expect(link.getAttribute('href')).toBe('https://ko-fi.com/darrena092');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  test('shows the installed version', () => {
    stubBrowser({ version: '2.0.0' });

    render(<AppFooter onWhatsNew={() => {}} onBackup={() => {}} />);

    expect(screen.getByText('v2.0.0')).toBeTruthy();
  });

  test('opens the release notes', async () => {
    stubBrowser();
    const onWhatsNew = vi.fn();
    render(<AppFooter onWhatsNew={onWhatsNew} onBackup={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: "What's new" }));

    expect(onWhatsNew).toHaveBeenCalledOnce();
  });

  test('opens import and export', async () => {
    stubBrowser();
    const onBackup = vi.fn();
    render(<AppFooter onWhatsNew={() => {}} onBackup={onBackup} />);

    await userEvent.click(screen.getByRole('button', { name: 'Import / export' }));

    expect(onBackup).toHaveBeenCalledOnce();
  });
});
