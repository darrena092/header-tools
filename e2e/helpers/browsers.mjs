import path from 'node:path';
import { getInstalledBrowsers } from '@puppeteer/browsers';

const cacheDir = path.resolve(import.meta.dirname, '../../.browsers');

/**
 * Finds the browser to test with: the HT_CHROME or HT_FIREFOX environment
 * variable if set, otherwise the copy downloaded by `npm run e2e:install`.
 * @param {'chrome' | 'firefox'} name
 */
export async function findBrowser(name) {
  const fromEnvironment = process.env[`HT_${name.toUpperCase()}`];
  if (fromEnvironment) {
    return fromEnvironment;
  }

  const installed = await getInstalledBrowsers({ cacheDir });
  const match = installed.find((browser) => browser.browser === name);
  if (!match) {
    throw new Error(`No ${name} to test with. Run "npm run e2e:install", or set HT_${name.toUpperCase()} to a browser executable.`);
  }
  return match.executablePath;
}
