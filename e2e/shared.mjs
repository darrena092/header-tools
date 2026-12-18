// Tests that must pass in every browser. Each browser's test file starts the
// browser, then calls defineSharedTests with a context holding:
//   ctx.browser  a driver with openPopup(hash), navigate(url), run(body, ...args),
//                chooseFile(path) and close()
//   ctx.site     the local website from helpers/site.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const API = "const api = typeof browser !== 'undefined' ? browser : chrome;";
const options = { timeout: 60_000 };

let tokens = 0;
/** A value unique to one test, so a test can tell when its own rules are in force. */
export const newToken = () => `token-${++tokens}`;

export async function waitFor(ctx, body, ...args) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await ctx.browser.run(body, ...args)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for: ${body}`);
}

/**
 * Saves rules the way the popup does and waits until the browser has applied
 * them. `expectToken` is text that must appear in the browser's rules, or null
 * when no rule should be in force.
 */
export async function saveRules(ctx, rules, { paused = false, expectToken }) {
  await ctx.browser.openPopup();
  await ctx.browser.run(`${API} await api.storage.local.set({ rules: arguments[0], paused: arguments[1] });`, rules, paused);
  await rulesInForce(ctx, expectToken);
}

/** Waits until the browser's own rules contain `token`, or are empty when it is null. */
export const rulesInForce = (ctx, token) => waitFor(ctx, `${API}
  const installed = JSON.stringify(await api.declarativeNetRequest.getDynamicRules());
  return arguments[0] === null ? installed === '[]' : installed.includes(arguments[0]);`, token);

/** Loads a page of the test site, then fetches from it, and reports the headers seen. */
export async function visit(ctx, url, method = 'GET') {
  await ctx.browser.navigate(url);
  const onPageLoad = JSON.parse(await ctx.browser.run('return document.body.innerText;'));
  const fetched = await ctx.browser.run(`
    const response = await fetch('/probe', { method: arguments[0] });
    return { request: await response.json(), response: Object.fromEntries(response.headers) };`, method);
  return { onPageLoad, onFetch: fetched.request, response: fetched.response };
}

export async function clickText(ctx, text) {
  await ctx.browser.run(`
    const element = [...document.querySelectorAll('button, a, p, span, [role=button]')]
      .find((candidate) => candidate.textContent.trim() === arguments[0]);
    if (!element) throw new Error('Nothing on the page says: ' + arguments[0]);
    element.click();`, text);
}

export const pageSays = (ctx, text) =>
  waitFor(ctx, 'return document.body.innerText.includes(arguments[0]);', text);

const rule = (ctx, overrides) => ({
  id: 1,
  title: 'Test rule',
  matchType: 'domain',
  domains: ['localhost'],
  headers: [],
  ...overrides,
});

/**
 * Puts the extension in the state of someone a week in with a working rule,
 * which is when a review may be asked for, and opens the popup.
 */
export async function openPopupAWeekIn(ctx) {
  await saveRules(ctx, [rule(ctx, { headers: [{ name: 'x-in-use', value: 'yes' }] })], { expectToken: 'x-in-use' });
  await ctx.browser.run(`${API}
    await api.storage.local.remove('reviewAskDone');
    await api.storage.local.set({ usingSince: Date.now() - 8 * 24 * 60 * 60 * 1000 });`);
  await ctx.browser.openPopup();
  await pageSays(ctx, 'Test rule');
}

export function defineSharedTests(test, ctx) {
  test('a new install opens on the rules with no update notice or badge', options, async () => {
    await ctx.browser.openPopup();
    await pageSays(ctx, 'No rules yet');

    const state = await ctx.browser.run(`${API} return {
      notice: document.body.innerText.includes('was updated to'),
      badge: await api.action.getBadgeText({}),
      reviewAsk: document.body.innerText.includes('Finding HeaderTools useful?'),
      kofi: [...document.querySelectorAll('footer a')].some((link) => link.href === 'https://ko-fi.com/darrena092'),
    };`);

    assert.deepEqual(state, { notice: false, badge: '', reviewAsk: false, kofi: true });
  });

  test('sets request headers on page loads and fetches, replacing an existing header', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, {
      matchType: 'regex',
      domains: [`localhost:${ctx.site.port}`],
      headers: [{ name: 'x-header-tools', value: token }, { name: 'User-Agent', value: 'HeaderTools-Test' }],
    })], { expectToken: token });

    const seen = await visit(ctx, ctx.site.matching);

    assert.equal(seen.onPageLoad['x-header-tools'], token);
    assert.equal(seen.onFetch['x-header-tools'], token);
    assert.equal(seen.onPageLoad['user-agent'], 'HeaderTools-Test');
    assert.equal(seen.onFetch['user-agent'], 'HeaderTools-Test');
  });

  test('leaves sites that no rule matches alone', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, {
      matchType: 'regex',
      domains: [`localhost:${ctx.site.port}`],
      headers: [{ name: 'x-header-tools', value: token }],
    })], { expectToken: token });

    const seen = await visit(ctx, ctx.site.other);

    assert.equal(seen.onPageLoad['x-header-tools'], undefined);
    assert.equal(seen.onFetch['x-header-tools'], undefined);
  });

  test('matches a rule by plain domain', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, { headers: [{ name: 'x-header-tools', value: token }] })], { expectToken: token });

    assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], token);
    assert.equal((await visit(ctx, ctx.site.other)).onPageLoad['x-header-tools'], undefined);
  });

  test('a rule that is switched off does nothing', options, async () => {
    await saveRules(ctx, [rule(ctx, { enabled: false, headers: [{ name: 'x-header-tools', value: 'off' }] })], { expectToken: null });

    assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], undefined);
  });

  test('pausing stops every rule, and resuming brings them back', options, async () => {
    const token = newToken();
    const rules = [rule(ctx, { headers: [{ name: 'x-header-tools', value: token }] })];

    await saveRules(ctx, rules, { paused: true, expectToken: null });
    assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], undefined);

    await saveRules(ctx, rules, { paused: false, expectToken: token });
    assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], token);
  });

  test('removes a request header', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, {
      headers: [{ name: 'x-marker', value: token }, { name: 'Accept-Language', value: '', operation: 'remove' }],
    })], { expectToken: token });

    const matching = await visit(ctx, ctx.site.matching);
    const other = await visit(ctx, ctx.site.other);

    assert.equal(matching.onPageLoad['accept-language'], undefined);
    assert.equal(matching.onFetch['accept-language'], undefined);
    assert.notEqual(other.onPageLoad['accept-language'], undefined, 'the browser normally sends this header');
  });

  test('sets and removes response headers', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, {
      headers: [
        { name: 'x-added', value: token, target: 'response' },
        { name: 'x-powered-by', value: '', operation: 'remove', target: 'response' },
      ],
    })], { expectToken: token });

    const matching = await visit(ctx, ctx.site.matching);
    const other = await visit(ctx, ctx.site.other);

    assert.equal(matching.response['x-added'], token);
    assert.equal(matching.response['x-powered-by'], undefined);
    assert.equal(other.response['x-powered-by'], 'e2e', 'the site sends this header');
  });

  test('limits a rule to the chosen methods', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, { methods: ['POST'], headers: [{ name: 'x-header-tools', value: token }] })], { expectToken: token });

    assert.equal((await visit(ctx, ctx.site.matching, 'GET')).onFetch['x-header-tools'], undefined);
    assert.equal((await visit(ctx, ctx.site.matching, 'POST')).onFetch['x-header-tools'], token);
  });

  test('limits a rule to the chosen request types', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, { resourceTypes: ['xmlhttprequest'], headers: [{ name: 'x-header-tools', value: token }] })], { expectToken: token });

    const seen = await visit(ctx, ctx.site.matching);

    assert.equal(seen.onPageLoad['x-header-tools'], undefined);
    assert.equal(seen.onFetch['x-header-tools'], token);
  });

  test('the New rule button creates a rule and opens it for editing', options, async () => {
    await saveRules(ctx, [], { expectToken: null });
    await ctx.browser.openPopup();
    await pageSays(ctx, 'No rules yet');

    await clickText(ctx, 'New rule');

    await pageSays(ctx, 'Add domain');
    const saved = await ctx.browser.run(`${API} return (await api.storage.local.get('rules')).rules;`);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].matchType, 'domain');
  });

  test('marks a pattern the browser cannot use, and keeps the rule\'s other patterns working', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, {
      title: 'Half broken',
      matchType: 'regex',
      domains: ['(unclosed', `localhost:${ctx.site.port}`],
      headers: [{ name: 'x-header-tools', value: token }],
    })], { expectToken: token });

    await ctx.browser.openPopup();
    await pageSays(ctx, 'Half broken');
    await clickText(ctx, 'Half broken');
    await pageSays(ctx, 'This browser cannot use this pattern, so it is ignored.');

    assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], token);
  });

  test('imports rules from a file in the import and export tab', options, async () => {
    const token = newToken();
    await saveRules(ctx, [rule(ctx, { title: 'Already here', headers: [{ name: 'x-existing', value: 'yes' }] })], { expectToken: 'x-existing' });
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'headertools-import-')), 'rules.json');
    fs.writeFileSync(file, JSON.stringify({
      app: 'HeaderTools',
      formatVersion: 1,
      rules: [rule(ctx, { title: 'From a file', headers: [{ name: 'x-header-tools', value: token }] })],
    }));

    await ctx.browser.openPopup('#backup');
    await pageSays(ctx, 'Export 1 rule');
    await ctx.browser.chooseFile(file);
    await pageSays(ctx, 'rules.json contains 1 rule.');
    await clickText(ctx, 'Add to my rules');
    await pageSays(ctx, 'Added 1 rule.');
    await rulesInForce(ctx, token);

    const seen = await visit(ctx, ctx.site.matching);
    assert.equal(seen.onPageLoad['x-header-tools'], token, 'the imported rule applies');
    assert.equal(seen.onPageLoad['x-existing'], 'yes', 'the existing rule is kept');
  });

  test('the NEW badge goes as soon as the release notes are opened, even from the footer', options, async () => {
    await ctx.browser.openPopup();
    await ctx.browser.run(`${API}
      await api.storage.local.remove('seenVersion');
      await api.action.setBadgeText({ text: 'NEW' });`);
    await ctx.browser.openPopup();
    await pageSays(ctx, 'HeaderTools was updated to');

    await clickText(ctx, "What's new");
    await pageSays(ctx, 'Version 2.0.0');

    assert.equal(await ctx.browser.run(`${API} return api.action.getBadgeText({});`), '');
  });

  test('a NEW badge with no update notice behind it is cleared when the popup opens', options, async () => {
    await ctx.browser.openPopup();
    await ctx.browser.run(`${API}
      await api.storage.local.set({ seenVersion: api.runtime.getManifest().version });
      await api.action.setBadgeText({ text: 'NEW' });`);

    await ctx.browser.openPopup();

    await waitFor(ctx, `${API} return (await api.action.getBadgeText({})) === '';`);
  });
}
