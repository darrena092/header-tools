// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RuleList from './RuleList';

function stubStorage(stored: Record<string, unknown> = {}) {
  const set = vi.fn();
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: (_keys: string[], callback: (result: Record<string, unknown>) => void) => callback(stored),
        set,
      },
    },
    declarativeNetRequest: { isRegexSupported: async () => ({ isSupported: true }) },
  });
  return set;
}

const twoRules = [
  { id: 1, title: 'First', domains: ['a\\.com'], headers: [{ name: 'a', value: '1' }] },
  { id: 2, title: 'Second', domains: ['b\\.com'], headers: [{ name: 'b', value: '2' }] },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('RuleList', () => {
  test('shows the rules already saved by an earlier version', async () => {
    stubStorage({
      rules: [{ id: 1, title: 'My old rule', domains: ['example\\.com'], headers: [{ name: 'a', value: 'b' }] }],
    });

    render(<RuleList />);

    expect(await screen.findByText('My old rule')).toBeTruthy();
  });

  test('explains what to do when there are no rules yet', async () => {
    stubStorage();

    render(<RuleList />);

    expect(await screen.findByText('No rules yet')).toBeTruthy();
  });

  test('does not claim there are no rules before the saved ones have loaded', () => {
    vi.stubGlobal('chrome', { storage: { local: { get: () => {}, set: () => {} } } });

    render(<RuleList />);

    expect(screen.queryByText('No rules yet')).toBeNull();
  });

  test('summarises each rule so it can be read without opening it', async () => {
    stubStorage({
      rules: [{
        id: 1,
        title: 'My old rule',
        domains: ['a\\.com', 'b\\.com'],
        headers: [{ name: 'a', value: 'b' }],
      }],
    });

    render(<RuleList />);

    expect(await screen.findByText('2 patterns · 1 header')).toBeTruthy();
  });

  test('starts a new rule that matches example.com by domain and is switched on', async () => {
    const set = stubStorage();
    render(<RuleList />);

    await userEvent.click(screen.getByRole('button', { name: 'New rule' }));

    const [{ rules }] = set.mock.calls[0];
    expect(rules[0]).toMatchObject({ matchType: 'domain', domains: ['example.com'], enabled: true });
  });

  test('opens a new rule straight away, ready to edit', async () => {
    stubStorage();
    render(<RuleList />);

    await userEvent.click(screen.getByRole('button', { name: 'New rule' }));

    expect(screen.getByRole('button', { name: 'Add domain' })).toBeTruthy();
  });

  test('switches a rule off without deleting it', async () => {
    const set = stubStorage({ rules: twoRules });
    render(<RuleList />);

    await userEvent.click((await screen.findAllByRole('switch', { name: 'Rule enabled' }))[0]);

    const [{ rules }] = set.mock.calls.at(-1)!;
    expect(rules.map((rule: { enabled?: boolean }) => rule.enabled)).toEqual([false, undefined]);
  });

  test('treats a rule saved by version 1 as switched on', async () => {
    stubStorage({ rules: twoRules });

    render(<RuleList />);

    const [first] = await screen.findAllByRole('switch', { name: 'Rule enabled' });
    expect((first as HTMLInputElement).checked).toBe(true);
  });

  test('offers to undo a deletion', async () => {
    stubStorage({ rules: twoRules });
    render(<RuleList />);

    await userEvent.click((await screen.findAllByRole('button', { name: 'Delete rule' }))[0]);

    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Deleted “First”.')).toBeTruthy();
  });

  test('puts a deleted rule back where it was on undo', async () => {
    const set = stubStorage({ rules: twoRules });
    render(<RuleList />);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Delete rule' }))[0]);

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));

    const [{ rules }] = set.mock.calls.at(-1)!;
    expect(rules).toEqual(twoRules);
    expect(screen.queryByText(/Deleted/)).toBeNull();
  });

  test('withdraws the offer to undo once something else is changed', async () => {
    stubStorage({ rules: twoRules });
    render(<RuleList />);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Delete rule' }))[0]);

    await userEvent.click(screen.getByRole('button', { name: 'New rule' }));

    expect(screen.queryByText(/Deleted/)).toBeNull();
  });
});
