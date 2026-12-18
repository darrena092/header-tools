import { describe, expect, test } from 'vitest';
import { shouldAskForReview } from './review';

const DAY = 24 * 60 * 60 * 1000;
const activeRule = { id: 1, title: 'Rule', domains: ['example.com'], headers: [{ name: 'x', value: 'y' }] };

// Someone who should be asked: on Firefox, a week in, with a rule doing something.
const ready = {
  now: 10 * DAY,
  usingSince: 2 * DAY,
  firefox: true,
  done: false,
  whatsNewPending: false,
  rules: [activeRule],
};

describe('shouldAskForReview', () => {
  test('asks someone who has had a rule working for more than a week', () => {
    expect(shouldAskForReview(ready)).toBe(true);
  });

  test('does not ask in the first week', () => {
    expect(shouldAskForReview({ ...ready, usingSince: ready.now - 6 * DAY })).toBe(false);
  });

  test('does not ask before it knows how long the extension has been in use', () => {
    expect(shouldAskForReview({ ...ready, usingSince: undefined })).toBe(false);
  });

  test('never asks twice', () => {
    expect(shouldAskForReview({ ...ready, done: true })).toBe(false);
  });

  test('does not ask outside Firefox, where there is no store listing to review', () => {
    expect(shouldAskForReview({ ...ready, firefox: false })).toBe(false);
  });

  test('does not ask while an update announcement is still waiting to be read', () => {
    expect(shouldAskForReview({ ...ready, whatsNewPending: true })).toBe(false);
  });

  test.each([
    ['has no rules', []],
    ['has switched every rule off', [{ ...activeRule, enabled: false }]],
    ['has only rules that change nothing', [{ ...activeRule, headers: [] }]],
  ])('does not ask someone who %s', (_description, rules) => {
    expect(shouldAskForReview({ ...ready, rules })).toBe(false);
  });
});
