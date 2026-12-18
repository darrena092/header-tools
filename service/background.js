import { handleInstalled } from './install.js';
import { createRuleSync } from './sync.js';

// Firefox exposes the promise-based API as `browser`; Chrome's `chrome` is
// promise-based under Manifest V3.
const api = globalThis.browser ?? globalThis.chrome;

const syncRules = createRuleSync(api);

// The browser applies the installed rules itself, so this script only needs to
// run when the saved rules may have changed.
api.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && (changes.rules || changes.paused)) {
    syncRules();
  }
});

// On install and, importantly, on update: this is what carries the rules of
// people upgrading from version 1 over to the new mechanism.
api.runtime.onInstalled.addListener((details) => {
  syncRules();
  handleInstalled(api, details);
});

// A browser update can change which patterns are supported.
api.runtime.onStartup.addListener(() => syncRules());
