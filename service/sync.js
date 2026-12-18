import { toDnrRules } from './rules.js';

// Used only if the browser does not expose its own list. Every value here is
// accepted by both Firefox and Chrome.
const COMMON_RESOURCE_TYPES = [
  'main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object',
  'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket', 'other',
];

/**
 * Returns a function that makes the browser's header rules match the rules
 * saved by the popup. Calls are queued so that rapid changes (the popup saves
 * on every keystroke) cannot overlap and leave stale rules behind.
 */
export function createRuleSync(api) {
  let queue = Promise.resolve();

  return function sync() {
    queue = queue.then(() => syncOnce(api)).catch((error) => {
      console.error('HeaderTools: could not apply rules', error);
    });
    return queue;
  };
}

async function syncOnce(api) {
  const dnr = api.declarativeNetRequest;
  const { rules: savedRules = [], paused = false } = await api.storage.local.get(['rules', 'paused']);

  const supported = await supportedPatterns(dnr, savedRules);
  const addRules = toDnrRules(savedRules, {
    resourceTypes: dnr.ResourceType ? Object.values(dnr.ResourceType) : COMMON_RESOURCE_TYPES,
    isPatternSupported: (pattern) => supported.has(pattern),
    paused,
  });
  const removeRuleIds = (await dnr.getDynamicRules()).map((rule) => rule.id);

  try {
    await dnr.updateDynamicRules({ removeRuleIds, addRules });
  } catch (error) {
    // The browser applies an update all-or-nothing, so one rule it dislikes
    // would otherwise switch off every rule. Add them one at a time instead.
    console.warn('HeaderTools: applying rules one at a time', error);
    await dnr.updateDynamicRules({ removeRuleIds });
    for (const rule of addRules) {
      try {
        await dnr.updateDynamicRules({ addRules: [rule] });
      } catch (ruleError) {
        console.warn(`HeaderTools: skipped pattern ${rule.condition.regexFilter}`, ruleError);
      }
    }
  }
}

async function supportedPatterns(dnr, savedRules) {
  // Rules that match by plain domain have no regular expressions to check.
  const regexRules = savedRules.filter((rule) => rule.matchType !== 'domain');
  const patterns = new Set(regexRules.flatMap((rule) => rule.domains ?? []));
  const supported = new Set();

  await Promise.all([...patterns].map(async (pattern) => {
    try {
      const { isSupported } = await dnr.isRegexSupported({ regex: pattern, isCaseSensitive: true });
      if (isSupported) {
        supported.add(pattern);
      }
    } catch {
      // Treated as unsupported.
    }
  }));

  return supported;
}
