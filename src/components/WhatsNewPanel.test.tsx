// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WhatsNewPanel from './WhatsNewPanel';
import { releases } from '../whatsNew';
import { stubBrowser } from '../testBrowser';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WhatsNewPanel', () => {
  test('lists every release with its changes, newest first', () => {
    stubBrowser();
    render(<WhatsNewPanel onBack={() => {}} />);

    const headings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
    expect(headings).toEqual(releases.map((release) => `Version ${release.version}`));
    expect(screen.getByText(releases[0].changes[0])).toBeTruthy();
  });

  test('goes back to the rules', async () => {
    stubBrowser();
    const onBack = vi.fn();
    render(<WhatsNewPanel onBack={onBack} />);

    await userEvent.click(screen.getByRole('button', { name: 'Back to rules' }));

    expect(onBack).toHaveBeenCalledOnce();
  });

  test('asks for a review under the notes when running in Firefox', () => {
    stubBrowser({ firefox: true });

    render(<WhatsNewPanel onBack={() => {}} />);

    expect(screen.getByRole('link', { name: 'Leave a review' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeTruthy();
  });

  test('does not ask for a review in other browsers', () => {
    stubBrowser({ firefox: false });

    render(<WhatsNewPanel onBack={() => {}} />);

    expect(screen.queryByRole('link', { name: 'Leave a review' })).toBeNull();
  });

  test('clears the NEW badge as soon as the release notes are opened, however they were reached', async () => {
    const state = stubBrowser({ version: '2.0.0' });
    state.badge = 'NEW';

    render(<WhatsNewPanel onBack={() => {}} />);

    expect(state.badge).toBe('');
    expect(state.stored.seenVersion).toBe('2.0.0');
  });
});
