import { vi } from 'vitest';

/**
 * Stubs the parts of the extension API the popup uses. Storage behaves like the
 * real thing (values persist across get/set) so tests can assert on outcomes.
 */
export function stubBrowser(
  { stored = {}, version = '2.0.0', firefox = false }: { stored?: Record<string, unknown>; version?: string; firefox?: boolean } = {},
) {
  const state = { stored: { ...stored }, badge: undefined as string | undefined, openedTabs: [] as string[] };

  vi.stubGlobal('chrome', {
    runtime: {
      getManifest: () => ({ version }),
      getURL: (file: string) => `${firefox ? 'moz-extension' : 'chrome-extension'}://test-id/${file}`,
    },
    storage: {
      local: {
        get: (_keys: unknown, callback?: (result: Record<string, unknown>) => void) => {
          const result = { ...state.stored };
          callback?.(result);
          return Promise.resolve(result);
        },
        set: (values: Record<string, unknown>) => {
          Object.assign(state.stored, values);
          return Promise.resolve();
        },
      },
    },
    action: {
      setBadgeText: ({ text }: { text: string }) => {
        state.badge = text;
        return Promise.resolve();
      },
    },
    tabs: {
      create: ({ url }: { url: string }) => {
        state.openedTabs.push(url);
        return Promise.resolve({});
      },
    },
    permissions: { contains: async () => true, request: async () => true },
    declarativeNetRequest: { isRegexSupported: async () => ({ isSupported: true }) },
  });

  return state;
}
