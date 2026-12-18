// End-to-end tests in Chrome. Run with `npm run e2e` after `npm run package`.
import { after, before, test } from 'node:test';
import { findBrowser } from './helpers/browsers.mjs';
import { startChrome } from './helpers/chrome.mjs';
import { unpackExtension } from './helpers/extension.mjs';
import { startSite } from './helpers/site.mjs';
import { defineSharedTests } from './shared.mjs';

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
