// End-to-end tests in Firefox. Run with `npm run e2e` after `npm run package`.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { findBrowser } from './helpers/browsers.mjs';
import { unpackExtension } from './helpers/extension.mjs';
import { startFirefox } from './helpers/firefox.mjs';
import { startSite } from './helpers/site.mjs';
import { clickText, defineSharedTests, newToken, openPopupAWeekIn, pageSays, saveRules, visit, waitFor } from './shared.mjs';

const ctx = {};
const options = { timeout: 60_000 };

before(async () => {
  ctx.site = await startSite();
  ctx.browser = await startFirefox({ executablePath: await findBrowser('firefox') });
  await ctx.browser.install(unpackExtension());
});

after(async () => {
  await ctx.browser?.close();
  ctx.site?.close();
});

defineSharedTests(test, ctx);

test('accepts a lookahead in a pattern, which Chrome would not', options, async () => {
  const token = newToken();
  await saveRules(ctx, [{
    id: 1,
    title: 'Lookahead',
    domains: [`localhost:(?=${ctx.site.port})`],
    headers: [{ name: 'x-header-tools', value: token }],
  }], { expectToken: token });

  assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], token);
});

test('without access to websites nothing is changed, and the popup offers to fix it', options, async () => {
  const token = newToken();
  await saveRules(ctx, [{
    id: 1,
    title: 'Needs access',
    matchType: 'domain',
    domains: ['localhost'],
    headers: [{ name: 'x-header-tools', value: token }],
  }], { expectToken: token });

  await ctx.browser.run("await browser.permissions.remove({ origins: ['<all_urls>'] });");
  assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], undefined);

  await ctx.browser.openPopup();
  await pageSays(ctx, 'HeaderTools needs access to websites before it can add headers.');
  await ctx.browser.clickLikeAPerson('Grant access');
  await waitFor(ctx, "return !document.body.innerText.includes('needs access to websites');");

  assert.equal((await visit(ctx, ctx.site.matching)).onPageLoad['x-header-tools'], token);
});

test('asks for a review once, a week in, and links to the Mozilla store', options, async () => {
  await openPopupAWeekIn(ctx);
  await pageSays(ctx, 'Finding HeaderTools useful?');

  const links = await ctx.browser.run(`return {
    review: [...document.querySelectorAll('main a')].map((link) => link.href),
    footer: [...document.querySelectorAll('footer a')].map((link) => link.href),
  };`);
  assert.deepEqual(links.review, ['https://addons.mozilla.org/firefox/addon/headertools/reviews/']);
  assert.ok(links.footer.includes('https://addons.mozilla.org/firefox/addon/headertools/reviews/'), 'the footer has a Rate link');

  await ctx.browser.run("document.querySelector('main button[aria-label=Dismiss]').click();");
  await ctx.browser.openPopup();
  await pageSays(ctx, 'Test rule');

  assert.equal(await ctx.browser.run("return document.body.innerText.includes('Finding HeaderTools useful?');"), false);
});

test('offers the same review links under the release notes', options, async () => {
  await ctx.browser.openPopup();
  await clickText(ctx, "What's new");
  await pageSays(ctx, 'Version 2.0.0');

  const hrefs = await ctx.browser.run("return [...document.querySelectorAll('main a')].map((link) => link.href);");

  assert.deepEqual(hrefs, ['https://addons.mozilla.org/firefox/addon/headertools/reviews/']);
});
