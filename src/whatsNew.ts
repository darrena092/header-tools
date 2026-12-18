export { releases } from '../service/releases.js';

/**
 * Records that the current version's release notes have been seen, which stops
 * the update notice and removes the NEW badge from the toolbar button.
 */
export function markVersionSeen() {
  chrome.storage.local.set({ seenVersion: chrome.runtime.getManifest().version });
  chrome.action.setBadgeText({ text: '' });
}
