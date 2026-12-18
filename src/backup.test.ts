import { describe, expect, test } from 'vitest';
import { exportBackup, mergeRules, parseBackup } from './backup';
import type { RuleData } from './types';

const rules: RuleData[] = [
  {
    id: 1,
    title: 'Auth',
    enabled: false,
    matchType: 'domain',
    domains: ['example.com'],
    headers: [
      { name: 'Authorization', value: 'Bearer x' },
      { name: 'Content-Security-Policy', value: '', operation: 'remove', target: 'response' },
    ],
    resourceTypes: ['xmlhttprequest'],
    methods: ['POST'],
  },
  { id: 2, title: 'Old rule', domains: ['a\\.com'], headers: [{ name: 'a', value: 'b' }] },
];

describe('exportBackup and parseBackup', () => {
  test('a backup reads back as the same rules', () => {
    expect(parseBackup(exportBackup(rules))).toEqual(rules);
  });

  test('a backup says what it is, for anyone opening the file', () => {
    expect(JSON.parse(exportBackup(rules))).toMatchObject({ app: 'HeaderTools', formatVersion: 1 });
  });

  test('accepts a bare list of rules written by hand', () => {
    const text = JSON.stringify([{ title: 'Mine', domains: ['a\\.com'], headers: [{ name: 'x', value: 'y' }] }]);

    expect(parseBackup(text)).toMatchObject([{ title: 'Mine', domains: ['a\\.com'] }]);
  });

  test('rejects a file that is not JSON', () => {
    expect(() => parseBackup('not json')).toThrow('This file is not valid JSON.');
  });

  test.each(['{}', '[]', '{"rules": []}', '{"rules": "nope"}', '42'])('rejects %s as having no rules', (text) => {
    expect(() => parseBackup(text)).toThrow('This file does not contain any HeaderTools rules.');
  });

  test('rejects a file whose rules are not rules', () => {
    expect(() => parseBackup('[{"title": "No lists"}]')).toThrow('This file does not contain any HeaderTools rules.');
  });

  test('keeps only what it understands from each rule', () => {
    const text = JSON.stringify([{
      title: 42,
      domains: ['a\\.com', 7],
      headers: [{ name: 'x', value: 'y', operation: 'explode', target: 'sideways', extra: true }, 'junk', { value: 'no name' }],
      matchType: 'telepathy',
      enabled: 'yes',
      resourceTypes: ['image', 3],
      methods: 'GET',
      somethingElse: { nested: true },
    }]);

    expect(parseBackup(text)).toEqual([{
      id: 0,
      title: 'Imported rule',
      domains: ['a\\.com'],
      headers: [{ name: 'x', value: 'y' }],
      resourceTypes: ['image'],
    }]);
  });
});

describe('mergeRules', () => {
  test('adds imported rules after the existing ones', () => {
    const merged = mergeRules([rules[0]], [rules[1]], 1000);

    expect(merged.map((rule) => rule.title)).toEqual(['Auth', 'Old rule']);
  });

  test('gives imported rules ids that cannot clash with existing ones', () => {
    const existing = [{ ...rules[0], id: 1000 }, { ...rules[1], id: 1001 }];

    const merged = mergeRules(existing, [{ ...rules[0], id: 1000 }, { ...rules[1], id: 1001 }], 1000);

    expect(new Set(merged.map((rule) => rule.id)).size).toBe(4);
  });
});
