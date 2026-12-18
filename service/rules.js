// Converts the rules saved by the popup into declarativeNetRequest rules.

// Characters allowed in an HTTP header name (RFC 9110 "token").
const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

const HOSTNAME = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/;

const METHODS = ['connect', 'delete', 'get', 'head', 'options', 'patch', 'post', 'put'];

/**
 * @typedef {object} SavedHeader
 * @property {string} name
 * @property {string} value
 * @property {'set' | 'remove'} [operation] Defaults to 'set'.
 * @property {'request' | 'response'} [target] Defaults to 'request'.
 *
 * @typedef {object} SavedRule
 * @property {string[]} [domains] Regular expressions, or plain domains when matchType is 'domain'.
 * @property {SavedHeader[]} [headers]
 * @property {boolean} [enabled] Defaults to true.
 * @property {'regex' | 'domain'} [matchType] Defaults to 'regex', which is all version 1 had.
 * @property {string[]} [resourceTypes] Empty or missing means every request type.
 * @property {string[]} [methods] Empty or missing means every method.
 */

/**
 * @param {SavedRule[]} savedRules
 * @param {{resourceTypes: string[], isPatternSupported: (pattern: string) => boolean, paused?: boolean}} options
 */
export function toDnrRules(savedRules, { resourceTypes, isPatternSupported, paused = false }) {
  if (paused) {
    return [];
  }

  const dnrRules = [];

  savedRules.forEach((savedRule, index) => {
    if (savedRule.enabled === false) {
      return;
    }

    const action = toAction(savedRule.headers ?? []);
    const limits = toLimits(savedRule, resourceTypes);
    if (!action || !limits) {
      return;
    }

    for (const match of toMatches(savedRule, isPatternSupported)) {
      dnrRules.push({
        id: dnrRules.length + 1,
        // When two rules set the same header the higher priority wins. The old
        // listener let the later rule win, so later rules get higher priority.
        priority: index + 1,
        condition: { ...match, ...limits },
        action,
      });
    }
  });

  return dnrRules;
}

/**
 * Reads what someone typed as a domain: tolerates a scheme, path, port, a
 * leading "*." and capitals. Returns null for anything that is not a domain,
 * including regular expressions.
 * @param {string} input
 * @returns {string | null}
 */
export function normalizeDomain(input) {
  let host = input.trim().toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^\*\./, '')
    .replace(/\.$/, '');

  if (/[^\x00-\x7f]/.test(host)) {
    try {
      // Converts an internationalised name to the ASCII form browsers match on.
      host = new URL(`http://${host}`).hostname;
    } catch {
      return null;
    }
  }

  return HOSTNAME.test(host) ? host : null;
}

/** The URL part of a rule's condition: one entry per browser rule to create. */
function toMatches(savedRule, isPatternSupported) {
  const entries = savedRule.domains ?? [];

  if (savedRule.matchType === 'domain') {
    const requestDomains = [...new Set(entries.map(normalizeDomain).filter(Boolean))];
    return requestDomains.length > 0 ? [{ requestDomains }] : [];
  }

  return entries
    .filter((pattern) => pattern.trim() !== '' && isPatternSupported(pattern))
    .map((pattern) => ({ regexFilter: pattern, isUrlFilterCaseSensitive: true }));
}

/** Request types and methods. Returns null when the rule can match nothing here. */
function toLimits(savedRule, browserResourceTypes) {
  const chosenTypes = savedRule.resourceTypes ?? [];
  // Without an explicit list, top-level page loads are not matched.
  const resourceTypes = chosenTypes.length > 0
    ? browserResourceTypes.filter((type) => chosenTypes.includes(type))
    : browserResourceTypes;
  if (resourceTypes.length === 0) {
    return null;
  }

  const requestMethods = (savedRule.methods ?? [])
    .map((method) => method.toLowerCase())
    .filter((method) => METHODS.includes(method));

  return requestMethods.length > 0 ? { resourceTypes, requestMethods } : { resourceTypes };
}

function toAction(headers) {
  const requestHeaders = toHeaderChanges(headers.filter((header) => header.target !== 'response'));
  const responseHeaders = toHeaderChanges(headers.filter((header) => header.target === 'response'));

  if (requestHeaders.length === 0 && responseHeaders.length === 0) {
    return null;
  }

  return {
    type: 'modifyHeaders',
    ...(requestHeaders.length > 0 && { requestHeaders }),
    ...(responseHeaders.length > 0 && { responseHeaders }),
  };
}

function toHeaderChanges(headers) {
  const byName = new Map();

  for (const { name, value, operation } of headers) {
    if (HEADER_NAME.test(name)) {
      byName.set(name.toLowerCase(), operation === 'remove'
        ? { header: name, operation: 'remove' }
        : { header: name, operation: 'set', value });
    }
  }

  return [...byName.values()];
}
