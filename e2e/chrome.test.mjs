// End-to-end tests in Chrome. Run with `npm run e2e` after `npm run package`.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { findBrowser } from './helpers/browsers.mjs';
import { startChrome } from './helpers/chrome.mjs';
import { unpackExtension } from './helpers/extension.mjs';
import { startSite } from './helpers/site.mjs';
import { defineSharedTests, openPopupAWeekIn } from './shared.mjs';

const ctx = {};

before(async () => {
  ctx.site = await startSite();
  ctx.browser = await startChrome({
    executablePath: await findBrowser('chrome'),
    extensionDir: unpackExtension(),
  });
});

after(async () => {
  await ctx.browser?.close();
  ctx.site?.close();
});

defineSharedTests(test, ctx);

test('never asks for a review, because there is no Chrome store listing to send people to', { timeout: 60_000 }, async () => {
  await openPopupAWeekIn(ctx);

  const state = await ctx.browser.run(`return {
    ask: document.body.innerText.includes('Finding HeaderTools useful?'),
    reviewLinks: [...document.querySelectorAll('a')].filter((link) => link.href.includes('addons.mozilla.org')).length,
  };`);

  assert.deepEqual(state, { ask: false, reviewLinks: 0 });
});
