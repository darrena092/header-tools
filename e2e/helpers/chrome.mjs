import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

/** Starts Chrome (or another Chromium browser) with the extension loaded. */
export async function startChrome({ executablePath, extensionDir }) {
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'headertools-chrome-')),
    ignoreDefaultArgs: ['--disable-extensions'],
    args: [
      `--load-extension=${extensionDir}`,
      `--disable-extensions-except=${extensionDir}`,
      '--no-first-run',
      // GitHub's Linux runners do not allow Chrome's own sandbox.
      ...(process.env.CI ? ['--no-sandbox'] : []),
    ],
  });

  const worker = await browser.waitForTarget((target) => target.type() === 'service_worker', { timeout: 20000 });
  const popupUrl = `chrome-extension://${new URL(worker.url()).host}/build/index.html`;
  const page = await browser.newPage();

  return {
    async openPopup(hash = '') {
      await page.goto('about:blank');
      await page.goto(popupUrl + hash);
    },
    navigate: (url) => page.goto(url),
    /** Runs an async function body in the page; `args` are available as arguments. */
    run: (body, ...args) => page.evaluate(`(async function () { ${body} }).apply(null, ${JSON.stringify(args)})`),
    async chooseFile(filePath) {
      await (await page.$('input[type=file]')).uploadFile(filePath);
    },
    close: () => browser.close(),
  };
}
