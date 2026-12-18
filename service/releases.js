// Release notes, newest first. Shown in the popup under "What's new"; a version
// listed here is also announced once to people who update to it.

/** @type {Array<{version: string, changes: string[]}>} */
export const releases = [
  {
    version: '2.0.0',
    changes: [
      'Rebuilt on Manifest V3, the current extension platform. Your existing rules carry over.',
      'Headers are now applied by the browser itself, so rules work from the moment it starts.',
      'Works in Chrome and Brave again, as well as Firefox.',
      'Switch a rule off without deleting it, pause everything from the top of the popup, and undo a deletion.',
      'Match sites by plain domain. Regular expressions are still there when you need them.',
      'Remove headers as well as set them, on responses as well as requests.',
      'Limit a rule to certain request types or methods.',
      'Export your rules to a file and import them again.',
      'Empty patterns are now ignored (they used to match every request; use .* for that), and patterns the browser cannot use are marked in red.',
      'A refreshed look that follows your light or dark theme.',
    ],
  },
];
