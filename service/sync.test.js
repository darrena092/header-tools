import { describe, expect, test } from 'vitest';
import { createRuleSync } from './sync.js';

const savedRule = (pattern, headerValue = 'one') => ({
  id: 1,
  title: 'Rule',
  domains: [pattern],
  headers: [{ name: 'x-test', value: headerValue }],
});

// A stand-in for the browser API that behaves like the real one where it matters:
// updates are all-or-nothing, and duplicate rule ids are rejected.
function fakeBrowser({ rules, paused, installed = [], unsupported = [], rejected = [], resourceTypes = true }) {
  const state = { rules, paused, installed: [...installed], regexChecks: [] };

  const api = {
    storage: {
      local: {
        get: async () => ({
          ...(state.rules === undefined ? {} : { rules: state.rules }),
          ...(state.paused === undefined ? {} : { paused: state.paused }),
        }),
      },
    },
    declarativeNetRequest: {
      isRegexSupported: async ({ regex }) => {
        state.regexChecks.push(regex);
        return { isSupported: !unsupported.includes(regex) };
      },
      getDynamicRules: async () => [...state.installed],
      updateDynamicRules: async ({ removeRuleIds = [], addRules = [] }) => {
        const remaining = state.installed.filter((rule) => !removeRuleIds.includes(rule.id));
        const ids = new Set(remaining.map((rule) => rule.id));
        for (const rule of addRules) {
          if (ids.has(rule.id) || rejected.includes(rule.condition.regexFilter)) {
            throw new Error(`Rule ${rule.id} was rejected`);
          }
          ids.add(rule.id);
        }
        state.installed = [...remaining, ...addRules];
      },
    },
  };

  if (resourceTypes) {
    api.declarativeNetRequest.ResourceType = { MAIN_FRAME: 'main_frame', SCRIPT: 'script' };
  }

  return { api, state };
}

const installedPatterns = (state) => state.installed.map((rule) => rule.condition.regexFilter);

describe('createRuleSync', () => {
  test('installs the saved rules so they apply without the popup being opened', async () => {
    const { api, state } = fakeBrowser({ rules: [savedRule('a\\.com')] });

    await createRuleSync(api)();

    expect(state.installed).toHaveLength(1);
    expect(state.installed[0].condition.regexFilter).toBe('a\\.com');
    expect(state.installed[0].action.requestHeaders).toEqual([
      { header: 'x-test', operation: 'set', value: 'one' },
    ]);
  });

  test('replaces rules installed by an earlier sync', async () => {
    const stale = { id: 7, condition: { regexFilter: 'old\\.com' } };
    const { api, state } = fakeBrowser({ rules: [savedRule('a\\.com')], installed: [stale] });

    await createRuleSync(api)();

    expect(installedPatterns(state)).toEqual(['a\\.com']);
  });

  test('removes every installed rule when nothing is saved', async () => {
    const stale = { id: 7, condition: { regexFilter: 'old\\.com' } };
    const { api, state } = fakeBrowser({ rules: undefined, installed: [stale] });

    await createRuleSync(api)();

    expect(state.installed).toEqual([]);
  });

  test('leaves out patterns the browser says it cannot use', async () => {
    const rules = [{ ...savedRule('a\\.com'), domains: ['(?=x)', 'a\\.com'] }];
    const { api, state } = fakeBrowser({ rules, unsupported: ['(?=x)'] });

    await createRuleSync(api)();

    expect(installedPatterns(state)).toEqual(['a\\.com']);
  });

  test('matches every resource type the browser knows about', async () => {
    const { api, state } = fakeBrowser({ rules: [savedRule('a\\.com')] });

    await createRuleSync(api)();

    expect(state.installed[0].condition.resourceTypes).toEqual(['main_frame', 'script']);
  });

  test('still matches page loads when the browser does not list its resource types', async () => {
    const { api, state } = fakeBrowser({ rules: [savedRule('a\\.com')], resourceTypes: false });

    await createRuleSync(api)();

    expect(state.installed[0].condition.resourceTypes).toContain('main_frame');
    expect(state.installed[0].condition.resourceTypes).toContain('xmlhttprequest');
  });

  test('keeps the good rules when the browser rejects one of them', async () => {
    const rules = [savedRule('bad\\.com'), savedRule('good\\.com')];
    const { api, state } = fakeBrowser({ rules, rejected: ['bad\\.com'] });

    await createRuleSync(api)();

    expect(installedPatterns(state)).toEqual(['good\\.com']);
  });

  test('ends with the latest saved rules when changes arrive in quick succession', async () => {
    const { api, state } = fakeBrowser({ rules: [savedRule('first\\.com')] });
    const sync = createRuleSync(api);

    const first = sync();
    state.rules = [savedRule('second\\.com'), savedRule('third\\.com')];
    const second = sync();
    await Promise.all([first, second]);

    expect(installedPatterns(state)).toEqual(['second\\.com', 'third\\.com']);
  });

  test('removes every installed rule while paused, and keeps the saved rules for later', async () => {
    const stale = { id: 7, condition: { regexFilter: 'old\\.com' } };
    const { api, state } = fakeBrowser({ rules: [savedRule('a\\.com')], paused: true, installed: [stale] });

    await createRuleSync(api)();

    expect(state.installed).toEqual([]);
    expect(state.rules).toHaveLength(1);
  });

  test('installs a domain rule without treating its domains as regular expressions', async () => {
    const rules = [{ ...savedRule('example.com'), matchType: 'domain' }];
    const { api, state } = fakeBrowser({ rules, unsupported: ['example.com'] });

    await createRuleSync(api)();

    expect(state.installed[0].condition.requestDomains).toEqual(['example.com']);
    expect(state.regexChecks).toEqual([]);
  });
});
