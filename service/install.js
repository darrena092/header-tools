import { releases } from './releases.js';

/**
 * Decides whether there is anything to tell the user after an install or update.
 * The popup shows the announcement to anyone whose `seenVersion` is not current.
 */
export async function handleInstalled(api, { reason }, notes = releases) {
  const { version } = api.runtime.getManifest();

  if (reason === 'install') {
    // Nothing is new to someone who has only just installed.
    await api.storage.local.set({ seenVersion: version });
  } else if (reason === 'update' && notes.some((release) => release.version === version)) {
    await api.action.setBadgeText({ text: 'NEW' });
  }
}
