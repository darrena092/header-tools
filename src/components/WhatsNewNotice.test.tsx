// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WhatsNewNotice from './WhatsNewNotice';
import { stubBrowser } from '../testBrowser';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WhatsNewNotice', () => {
  test('says nothing when this version has already been seen', async () => {
    stubBrowser({ stored: { seenVersion: '2.0.0' }, version: '2.0.0' });

    render(<WhatsNewNotice onOpen={() => {}} />);

    await settle();
    expect(screen.queryByText(/updated to/i)).toBeNull();
  });

  test('announces the update to someone coming from an older version', async () => {
    stubBrowser({ stored: {}, version: '2.0.0' });

    render(<WhatsNewNotice onOpen={() => {}} />);

    expect(await screen.findByText('HeaderTools was updated to 2.0.0.')).toBeTruthy();
  });

  test('says nothing for a version that has no release notes', async () => {
    stubBrowser({ stored: { seenVersion: '2.0.0' }, version: '99.0.0' });

    render(<WhatsNewNotice onOpen={() => {}} />);

    await settle();
    expect(screen.queryByText(/updated to/i)).toBeNull();
  });

  test('opens the release notes when asked', async () => {
    stubBrowser({ stored: {} });
    const onOpen = vi.fn();
    render(<WhatsNewNotice onOpen={onOpen} />);

    await userEvent.click(await screen.findByRole('button', { name: "See what's new" }));

    expect(onOpen).toHaveBeenCalledOnce();
  });

  test('does not come back once the release notes have been opened', async () => {
    const state = stubBrowser({ stored: {}, version: '2.0.0' });
    render(<WhatsNewNotice onOpen={() => {}} />);

    await userEvent.click(await screen.findByRole('button', { name: "See what's new" }));

    expect(state.stored.seenVersion).toBe('2.0.0');
    expect(screen.queryByText(/updated to/i)).toBeNull();
  });

  test('can be dismissed, which also clears the NEW badge', async () => {
    const state = stubBrowser({ stored: {}, version: '2.0.0' });
    state.badge = 'NEW';
    render(<WhatsNewNotice onOpen={() => {}} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Dismiss' }));

    expect(screen.queryByText(/updated to/i)).toBeNull();
    expect(state.stored.seenVersion).toBe('2.0.0');
    expect(state.badge).toBe('');
  });

  test('clears the NEW badge the moment the release notes are opened from it', async () => {
    const state = stubBrowser({ stored: {}, version: '2.0.0' });
    state.badge = 'NEW';
    render(<WhatsNewNotice onOpen={() => {}} />);

    await userEvent.click(await screen.findByRole('button', { name: "See what's new" }));

    expect(state.badge).toBe('');
  });

  test('clears a NEW badge that has nothing to announce behind it', async () => {
    const state = stubBrowser({ stored: { seenVersion: '2.0.0' }, version: '2.0.0' });
    state.badge = 'NEW';

    render(<WhatsNewNotice onOpen={() => {}} />);

    await settle();
    expect(state.badge).toBe('');
  });
});
