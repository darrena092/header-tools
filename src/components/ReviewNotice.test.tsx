// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReviewNotice from './ReviewNotice';
import { stubBrowser } from '../testBrowser';

const DAY = 24 * 60 * 60 * 1000;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const readyToAsk = () => ({
  usingSince: Date.now() - 8 * DAY,
  seenVersion: '2.0.0',
  rules: [{ id: 1, title: 'Rule', domains: ['example.com'], headers: [{ name: 'x', value: 'y' }] }],
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ReviewNotice', () => {
  test('asks for a review after a week of use', async () => {
    stubBrowser({ firefox: true, stored: readyToAsk() });

    render(<ReviewNotice />);

    expect(await screen.findByText('Finding HeaderTools useful?')).toBeTruthy();
  });

  test('stays quiet in the first week', async () => {
    stubBrowser({ firefox: true, stored: { ...readyToAsk(), usingSince: Date.now() - DAY } });

    render(<ReviewNotice />);

    await settle();
    expect(screen.queryByText('Finding HeaderTools useful?')).toBeNull();
  });

  test('starts counting from now if nothing recorded when the extension was installed', async () => {
    const stored: Record<string, unknown> = readyToAsk();
    delete stored.usingSince;
    const state = stubBrowser({ firefox: true, stored });
    const before = Date.now();

    render(<ReviewNotice />);

    await settle();
    expect(screen.queryByText('Finding HeaderTools useful?')).toBeNull();
    expect(state.stored.usingSince).toBeGreaterThanOrEqual(before);
  });

  test('links to the review page on Mozilla Add-ons', async () => {
    stubBrowser({ firefox: true, stored: readyToAsk() });

    render(<ReviewNotice />);

    const link = await screen.findByRole('link', { name: 'Leave a review' });
    expect(link.getAttribute('href')).toBe('https://addons.mozilla.org/firefox/addon/headertools/reviews/');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  test('does not ask again once the review page has been opened', async () => {
    const state = stubBrowser({ firefox: true, stored: readyToAsk() });
    render(<ReviewNotice />);

    await userEvent.click(await screen.findByRole('link', { name: 'Leave a review' }));

    expect(state.stored.reviewAskDone).toBe(true);
  });

  test('copies the listing link for sharing, confirms it, and does not ask again', async () => {
    const state = stubBrowser({ firefox: true, stored: readyToAsk() });
    const user = userEvent.setup();
    render(<ReviewNotice />);

    await user.click(await screen.findByRole('button', { name: 'Copy link' }));

    expect(await navigator.clipboard.readText()).toBe('https://addons.mozilla.org/firefox/addon/headertools/');
    expect(await screen.findByText('Link copied')).toBeTruthy();
    expect(state.stored.reviewAskDone).toBe(true);
  });

  test('can be dismissed for good', async () => {
    const state = stubBrowser({ firefox: true, stored: readyToAsk() });
    render(<ReviewNotice />);

    await userEvent.click(await screen.findByRole('button', { name: 'Dismiss' }));

    expect(screen.queryByText('Finding HeaderTools useful?')).toBeNull();
    expect(state.stored.reviewAskDone).toBe(true);
  });
});
