import { releases } from './releases.js';

/**
 * Decides whether there is anything to tell the user after an install or update.
 * The popup shows the announcement to anyone whose `seenVersion` is not current.
 */
export async function handleInstalled(api, { reason }, notes = releases, now = Date.now()) {
  const { version } = api.runtime.getManifest();

  if (reason === 'install' || reason === 'update') {
    // The popup asks for a review a week after this. It is only set once, so
    // that someone updating from version 1 gets a week with the new version
    // first, and later updates do not push the moment back.
    const { usingSince } = await api.storage.local.get('usingSince');
    if (usingSince === undefined) {
      await api.storage.local.set({ usingSince: now });
    }
  }

  if (reason === 'install') {
    // Nothing is new to someone who has only just installed.
    await api.storage.local.set({ seenVersion: version });
  } else if (reason === 'update') {
    // Show the badge only when the popup will show its update notice, which is
    // what clears it. Reloading a version that has been seen is also reported
    // as an update, and must not leave a badge nothing can remove.
    const { seenVersion } = await api.storage.local.get('seenVersion');
    const hasNews = seenVersion !== version && notes.some((release) => release.version === version);
    await api.action.setBadgeText({ text: hasNews ? 'NEW' : '' });
  }
}
