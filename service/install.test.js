import { describe, expect, test } from 'vitest';
import { handleInstalled } from './install.js';

function fakeBrowser(version = '2.0.0') {
  const state = { stored: {}, badge: undefined };
  const api = {
    runtime: { getManifest: () => ({ version }) },
    storage: { local: { set: async (values) => Object.assign(state.stored, values) } },
    action: { setBadgeText: async ({ text }) => { state.badge = text; } },
  };
  return { api, state };
}

describe('handleInstalled', () => {
  test('a new install has nothing to announce, so the current version counts as seen', async () => {
    const { api, state } = fakeBrowser('2.0.0');

    await handleInstalled(api, { reason: 'install' });

    expect(state.stored).toEqual({ seenVersion: '2.0.0' });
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

    expect(state.stored).toEqual({});
  });

  test('an update to a version with no release notes shows no badge', async () => {
    const { api, state } = fakeBrowser('2.0.1');

    await handleInstalled(api, { reason: 'update' }, [{ version: '2.0.0', changes: ['Something'] }]);

    expect(state.badge).toBeUndefined();
  });

  test('a browser update announces nothing', async () => {
    const { api, state } = fakeBrowser();

    await handleInstalled(api, { reason: 'browser_update' });

    expect(state).toEqual({ stored: {}, badge: undefined });
  });
});
