// What an existing Firefox user goes through: version 1.0 with saved rules,
// then an update to the current version.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { findBrowser } from './helpers/browsers.mjs';
import { unpackExtension, VERSION_1_DIR } from './helpers/extension.mjs';
import { startFirefox } from './helpers/firefox.mjs';
import { startSite } from './helpers/site.mjs';
import { clickText, pageSays, visit } from './shared.mjs';

const ctx = {};
const options = { timeout: 60_000 };

before(async () => {
  ctx.site = await startSite();
  ctx.browser = await startFirefox({ executablePath: await findBrowser('firefox') });
});

after(async () => {
  await ctx.browser?.close();
  ctx.site?.close();
});

const eventually = async (read, wanted) => {
  let value;
  for (let attempt = 0; attempt < 25; attempt++) {
    value = await read();
    if (value === wanted) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return value;
};

test('version 1.0 applies rules saved in its own format', options, async () => {
  await ctx.browser.install(VERSION_1_DIR);
  await ctx.browser.openExtensionPage('seed.html');
  const version = await ctx.browser.run(`
    await browser.storage.local.set({ rules: [
      { id: 1, title: 'Saved in v1', domains: ['localhost:(?=' + arguments[0] + ')'], headers: [{ name: 'x-old-user', value: 'kept' }, { name: 'x-shared', value: 'first' }] },
      { id: 2, title: 'Later rule', domains: ['localhost:' + arguments[0]], headers: [{ name: 'x-shared', value: 'second' }] },
    ] });
    return browser.runtime.getManifest().version;`, ctx.site.port);
  assert.equal(version, '1.0');

  assert.equal(await eventually(async () => (await visit(ctx, ctx.site.matching)).onPageLoad['x-old-user'], 'kept'), 'kept');
  assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-shared'], 'second');
});

test('after the update the saved rules apply before the popup is ever opened', options, async () => {
  await ctx.browser.install(unpackExtension());

  assert.equal(await eventually(async () => (await visit(ctx, ctx.site.matching)).onPageLoad['x-old-user'], 'kept'), 'kept');
  assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-shared'], 'second', 'a later rule still wins a shared header');
});

test('after the update the popup lists the old rules, keeps site access and announces the update', options, async () => {
  await ctx.browser.openPopup();
  await pageSays(ctx, 'Saved in v1');

  const state = await ctx.browser.run(`return {
    manifestVersion: browser.runtime.getManifest().manifest_version,
    hasAccess: await browser.permissions.contains({ origins: ['<all_urls>'] }),
    accessWarning: document.body.innerText.includes('needs access to websites'),
    notice: document.body.innerText.includes('HeaderTools was updated to'),
    badge: await browser.action.getBadgeText({}),
    enabled: [...document.querySelectorAll('input[aria-label="Rule enabled"]')].map((input) => input.checked),
    reviewAsk: document.body.innerText.includes('Finding HeaderTools useful?'),
    reviewClockStarted: typeof (await browser.storage.local.get('usingSince')).usingSince === 'number',
  };`);

  assert.deepEqual(state, {
    manifestVersion: 3,
    hasAccess: true,
    accessWarning: false,
    notice: true,
    badge: 'NEW',
    enabled: [true, true],
    reviewAsk: false,
    reviewClockStarted: true,
  });
});

test('reading the release notes clears the notice and the badge for good', options, async () => {
  await clickText(ctx, "See what's new");
  await pageSays(ctx, 'Version 2.0.0');
  await clickText(ctx, 'Back to rules');
  await pageSays(ctx, 'Saved in v1');

  const state = await ctx.browser.run(`return {
    notice: document.body.innerText.includes('was updated to'),
    badge: await browser.action.getBadgeText({}),
  };`);

  assert.deepEqual(state, { notice: false, badge: '' });
});

test('reloading the same version afterwards brings back neither the badge nor the notice', options, async () => {
  await ctx.browser.install(unpackExtension());
  await ctx.browser.openPopup();
  await pageSays(ctx, 'Saved in v1');

  const state = await ctx.browser.run(`return {
    notice: document.body.innerText.includes('was updated to'),
    badge: await browser.action.getBadgeText({}),
  };`);

  assert.deepEqual(state, { notice: false, badge: '' });
});
