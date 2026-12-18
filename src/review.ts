import type { RuleData } from './types';

export const LISTING_URL = 'https://addons.mozilla.org/firefox/addon/headertools/';
export const REVIEW_URL = `${LISTING_URL}reviews/`;

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** The Mozilla store is the only listing, so reviews are only asked for in Firefox. */
export const isFirefox = () => chrome.runtime.getURL('').startsWith('moz-extension://');

/** Records that the person has been asked, or has gone to review, so they are never asked again. */
export const markReviewAskDone = () => chrome.storage.local.set({ reviewAskDone: true });

interface ReviewAskInput {
  now: number;
  /** When this person started using this version line; see service/install.js. */
  usingSince: number | undefined;
  firefox: boolean;
  done: boolean;
  whatsNewPending: boolean;
  rules: RuleData[];
}

/**
 * Whether to show the one-time request for a review. It waits until the
 * extension has had a week to prove itself and is actually doing something,
 * and stays out of the way of the update announcement.
 */
export function shouldAskForReview({ now, usingSince, firefox, done, whatsNewPending, rules }: ReviewAskInput): boolean {
  if (!firefox || done || whatsNewPending || usingSince === undefined) {
    return false;
  }
  const hasWorkingRule = rules.some((rule) => rule.enabled !== false && rule.headers.length > 0);
  return hasWorkingRule && now - usingSince >= WEEK;
}
