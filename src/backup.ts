import type { Header, RuleData } from './types';

const NOT_JSON = 'This file is not valid JSON.';
const NO_RULES = 'This file does not contain any HeaderTools rules.';

export function exportBackup(rules: RuleData[]): string {
  return JSON.stringify({ app: 'HeaderTools', formatVersion: 1, rules }, null, 2);
}

/**
 * Reads a backup file, or a bare list of rules written by hand. The file comes
 * from outside, so only fields of the expected type are kept.
 * Throws an Error whose message can be shown to the user.
 */
export function parseBackup(text: string): RuleData[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(NOT_JSON);
  }

  const list = Array.isArray(data) ? data : (data as { rules?: unknown } | null)?.rules;
  const rules = Array.isArray(list) ? list.map(toRule).filter((rule) => rule !== null) : [];
  if (rules.length === 0) {
    throw new Error(NO_RULES);
  }
  return rules;
}

/** Appends imported rules, giving each a new id so none can clash with an existing rule. */
export function mergeRules(existing: RuleData[], imported: RuleData[], now: number): RuleData[] {
  const firstId = Math.max(now, ...existing.map((rule) => rule.id + 1));
  return [...existing, ...imported.map((rule, index) => ({ ...rule, id: firstId + index }))];
}

const strings = (value: unknown): string[] | undefined =>
  Array.isArray(value) ? value.filter((item) => typeof item === 'string') : undefined;

function toRule(value: unknown, index: number): RuleData | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const raw = value as Record<string, unknown>;
  const domains = strings(raw.domains);
  if (!domains || !Array.isArray(raw.headers)) {
    return null;
  }

  const rule: RuleData = {
    id: typeof raw.id === 'number' ? raw.id : index,
    title: typeof raw.title === 'string' ? raw.title : 'Imported rule',
    domains,
    headers: raw.headers.map(toHeader).filter((header) => header !== null),
  };
  if (typeof raw.enabled === 'boolean') rule.enabled = raw.enabled;
  if (raw.matchType === 'domain' || raw.matchType === 'regex') rule.matchType = raw.matchType;
  const resourceTypes = strings(raw.resourceTypes);
  if (resourceTypes) rule.resourceTypes = resourceTypes;
  const methods = strings(raw.methods);
  if (methods) rule.methods = methods;
  return rule;
}

function toHeader(value: unknown): Header | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.name !== 'string') {
    return null;
  }

  const header: Header = { name: raw.name, value: typeof raw.value === 'string' ? raw.value : '' };
  if (raw.operation === 'set' || raw.operation === 'remove') header.operation = raw.operation;
  if (raw.target === 'request' || raw.target === 'response') header.target = raw.target;
  return header;
}
