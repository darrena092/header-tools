import { describe, expect, test } from 'vitest';
import { normalizeDomain, toDnrRules } from './rules.js';

const options = {
  resourceTypes: ['main_frame', 'xmlhttprequest'],
  isPatternSupported: () => true,
};

const rule = (overrides = {}) => ({
  id: 1,
  title: 'Rule',
  domains: ['example\\.com'],
  headers: [{ name: 'x-test', value: 'one' }],
  ...overrides,
});

describe('toDnrRules', () => {
  test('turns a saved rule into a header-setting rule for its pattern', () => {
    expect(toDnrRules([rule()], options)).toEqual([
      {
        id: 1,
        priority: 1,
        condition: {
          regexFilter: 'example\\.com',
          isUrlFilterCaseSensitive: true,
          resourceTypes: ['main_frame', 'xmlhttprequest'],
        },
        action: {
          type: 'modifyHeaders',
          requestHeaders: [{ header: 'x-test', operation: 'set', value: 'one' }],
        },
      },
    ]);
  });

  test('makes one rule per pattern, each with a unique id', () => {
    const result = toDnrRules([rule({ domains: ['a\\.com', 'b\\.com'] })], options);

    expect(result.map((r) => [r.id, r.condition.regexFilter])).toEqual([
      [1, 'a\\.com'],
      [2, 'b\\.com'],
    ]);
  });

  test('gives later saved rules a higher priority so they win, as before', () => {
    const result = toDnrRules([rule({ id: 1 }), rule({ id: 2 })], options);

    expect(result.map((r) => r.priority)).toEqual([1, 2]);
  });

  test('ignores empty patterns instead of matching every request', () => {
    const result = toDnrRules([rule({ domains: ['', '   ', 'a\\.com'] })], options);

    expect(result.map((r) => r.condition.regexFilter)).toEqual(['a\\.com']);
  });

  test('ignores patterns the browser does not support', () => {
    const result = toDnrRules([rule({ domains: ['(?=x)', 'a\\.com'] })], {
      ...options,
      isPatternSupported: (pattern) => pattern !== '(?=x)',
    });

    expect(result.map((r) => r.condition.regexFilter)).toEqual(['a\\.com']);
  });

  test('ignores headers whose name is not a valid header name', () => {
    const headers = [
      { name: '', value: 'a' },
      { name: 'bad name', value: 'b' },
      { name: 'x-ok', value: 'c' },
    ];

    const [result] = toDnrRules([rule({ headers })], options);

    expect(result.action.requestHeaders).toEqual([{ header: 'x-ok', operation: 'set', value: 'c' }]);
  });

  test('keeps the last value when a rule names the same header twice', () => {
    const headers = [
      { name: 'X-Test', value: 'first' },
      { name: 'x-test', value: 'second' },
    ];

    const [result] = toDnrRules([rule({ headers })], options);

    expect(result.action.requestHeaders).toEqual([{ header: 'x-test', operation: 'set', value: 'second' }]);
  });

  test('produces nothing for a rule with no usable headers', () => {
    expect(toDnrRules([rule({ headers: [{ name: '', value: 'a' }] })], options)).toEqual([]);
  });

  test('copes with a stored rule that is missing its lists', () => {
    expect(toDnrRules([{ id: 1, title: 'Broken' }], options)).toEqual([]);
  });

  test('leaves out a rule that is switched off, without changing the priority of the others', () => {
    const result = toDnrRules([rule({ enabled: false }), rule()], options);

    expect(result.map((r) => r.priority)).toEqual([2]);
  });

  test('installs nothing while the extension is paused', () => {
    expect(toDnrRules([rule()], { ...options, paused: true })).toEqual([]);
  });

  test('removes a header from the request when asked to', () => {
    const headers = [{ name: 'Cookie', value: 'ignored', operation: 'remove' }];

    const [result] = toDnrRules([rule({ headers })], options);

    expect(result.action).toEqual({
      type: 'modifyHeaders',
      requestHeaders: [{ header: 'Cookie', operation: 'remove' }],
    });
  });

  test('changes response headers separately from request headers', () => {
    const headers = [
      { name: 'x-test', value: 'one' },
      { name: 'Access-Control-Allow-Origin', value: '*', target: 'response' },
      { name: 'Content-Security-Policy', value: '', operation: 'remove', target: 'response' },
    ];

    const [result] = toDnrRules([rule({ headers })], options);

    expect(result.action).toEqual({
      type: 'modifyHeaders',
      requestHeaders: [{ header: 'x-test', operation: 'set', value: 'one' }],
      responseHeaders: [
        { header: 'Access-Control-Allow-Origin', operation: 'set', value: '*' },
        { header: 'Content-Security-Policy', operation: 'remove' },
      ],
    });
  });

  test('allows the same header name on the request and on the response', () => {
    const headers = [
      { name: 'x-test', value: 'request' },
      { name: 'x-test', value: 'response', target: 'response' },
    ];

    const [result] = toDnrRules([rule({ headers })], options);

    expect(result.action.requestHeaders).toHaveLength(1);
    expect(result.action.responseHeaders).toHaveLength(1);
  });

  test('matches a domain rule by domain, covering its subdomains, with no regular expression', () => {
    const result = toDnrRules(
      [rule({ matchType: 'domain', domains: ['example.com', 'https://Sub.Example.org/path'] })],
      options,
    );

    expect(result).toHaveLength(1);
    expect(result[0].condition).toEqual({
      requestDomains: ['example.com', 'sub.example.org'],
      resourceTypes: ['main_frame', 'xmlhttprequest'],
    });
  });

  test('does not ask whether a plain domain is a supported regular expression', () => {
    const result = toDnrRules([rule({ matchType: 'domain', domains: ['example.com'] })], {
      ...options,
      isPatternSupported: () => false,
    });

    expect(result).toHaveLength(1);
  });

  test('produces nothing for a domain rule with no valid domain', () => {
    expect(toDnrRules([rule({ matchType: 'domain', domains: ['', 'not a domain'] })], options)).toEqual([]);
  });

  test('limits a rule to the chosen request types', () => {
    const [result] = toDnrRules([rule({ resourceTypes: ['xmlhttprequest'] })], options);

    expect(result.condition.resourceTypes).toEqual(['xmlhttprequest']);
  });

  test('skips a rule limited only to request types this browser does not have', () => {
    expect(toDnrRules([rule({ resourceTypes: ['webbundle'] })], options)).toEqual([]);
  });

  test('limits a rule to the chosen methods', () => {
    const [result] = toDnrRules([rule({ methods: ['POST', 'put'] })], options);

    expect(result.condition.requestMethods).toEqual(['post', 'put']);
  });

  test('applies to every method when none is chosen', () => {
    const [result] = toDnrRules([rule({ methods: [] })], options);

    expect(result.condition).not.toHaveProperty('requestMethods');
  });
});

describe('normalizeDomain', () => {
  test.each([
    ['example.com', 'example.com'],
    ['  Example.COM  ', 'example.com'],
    ['https://www.example.com/some/path?q=1', 'www.example.com'],
    ['*.example.com', 'example.com'],
    ['localhost:3000', 'localhost'],
    ['example.com.', 'example.com'],
    ['bücher.de', 'xn--bcher-kva.de'],
  ])('reads %s as %s', (input, expected) => {
    expect(normalizeDomain(input)).toBe(expected);
  });

  test.each(['', '   ', 'not a domain', String.raw`example\.com`, '(?:www)?example.com', 'exa_mple.com', '.com', 'a..b'])(
    'rejects %s',
    (input) => {
      expect(normalizeDomain(input)).toBeNull();
    },
  );
});
