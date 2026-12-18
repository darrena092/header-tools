import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '../..');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

/** The ID the Mozilla store assigned to the add-on; also set in manifest.json. */
export const GECKO_ID = '{cf91c81a-285c-41ff-bb41-58cb538e68ff}';

/** Version 1.0 as published, for the upgrade test. */
export const VERSION_1_DIR = path.join(root, 'e2e/fixtures/v1');

/**
 * Unpacks the zip made by `npm run package` into a fresh temporary folder, so
 * the tests load exactly what would be uploaded to the stores.
 */
export function unpackExtension() {
  const zip = path.join(root, 'dist', `headertools-${version}.zip`);
  if (!fs.existsSync(zip)) {
    throw new Error(`${zip} is missing. Run "npm run package" first.`);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'headertools-extension-'));
  execFileSync('unzip', ['-q', zip, '-d', dir]);
  return dir;
}
