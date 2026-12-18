import { describe, expect, test } from 'vitest';
import { handleInstalled } from './install.js';

function fakeBrowser(version = '2.0.0', stored = {}) {
  const state = { stored: { ...stored }, badge: undefined };
  const api = {
    runtime: { getManifest: () => ({ version }) },
    storage: {
      local: {
        get: async () => ({ ...state.stored }),
        set: async (values) => Object.assign(state.stored, values),
      },
    },
    action: { setBadgeText: async ({ text }) => { state.badge = text; } },
  };
  return { api, state };
}

describe('handleInstalled', () => {
  test('a new install has nothing to announce, so the current version counts as seen', async () => {
    const { api, state } = fakeBrowser('2.0.0');

    await handleInstalled(api, { reason: 'install' });

    expect(state.stored.seenVersion).toBe('2.0.0');
    expect(state.badge).toBeUndefined();
  });

  test('an update puts a NEW badge on the toolbar button', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'update' });

    expect(state.badge).toBe('NEW');
  });

  test('an update leaves the version unseen so the popup can announce it', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'update' });

    expect(state.stored.seenVersion).toBeUndefined();
  });

  test('an update to a version with no release notes shows no badge', async () => {
    const { api, state } = fakeBrowser('2.0.1');

    await handleInstalled(api, { reason: 'update' }, [{ version: '2.0.0', changes: ['Something'] }]);

    expect(state.badge).not.toBe('NEW');
  });

  test('a browser update announces nothing', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'browser_update' });

    expect(state).toEqual({ stored: {}, badge: undefined });
  });

  test('notes when a new install began, so a review is not asked for too soon', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'install' }, undefined, 5000);

    expect(state.stored.usingSince).toBe(5000);
  });

  test('starts the same clock at the update for someone coming from version 1', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'update' }, undefined, 5000);

    expect(state.stored.usingSince).toBe(5000);
  });

  test('does not restart that clock on later updates', async () => {
    const { api, state } = fakeBrowser('2.0.0', { usingSince: 1000 });

    await handleInstalled(api, { reason: 'update' }, undefined, 5000);

    expect(state.stored.usingSince).toBe(1000);
  });

  test('reloading a version that has already been seen shows no badge, since the popup will announce nothing', async () => {
    const { api, state } = fakeBrowser('2.0.0', { seenVersion: '2.0.0' });

    await handleInstalled(api, { reason: 'update' });

    expect(state.badge).not.toBe('NEW');
  });

  test('reloading a version that has already been seen clears a badge left over from before', async () => {
    const { api, state } = fakeBrowser('2.0.0', { seenVersion: '2.0.0' });
    state.badge = 'NEW';

    await handleInstalled(api, { reason: 'update' });

    expect(state.badge).toBe('');
  });
});
