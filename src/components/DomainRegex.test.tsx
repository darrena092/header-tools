// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DomainRegex from './DomainRegex';

function stubRegexSupport(unsupported: string[] = []) {
  vi.stubGlobal('chrome', {
    declarativeNetRequest: {
      isRegexSupported: async ({ regex }: { regex: string }) => ({ isSupported: !unsupported.includes(regex) }),
    },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('DomainRegex', () => {
  test('tells the user an empty pattern is ignored', async () => {
    stubRegexSupport();

    render(<DomainRegex domains={['']} onDomainsChange={() => {}} />);

    expect(await screen.findByText('Empty patterns are ignored.')).toBeTruthy();
  });

  test('tells the user when the browser cannot use a pattern', async () => {
    stubRegexSupport(['(?=x)']);

    render(<DomainRegex domains={['(?=x)']} onDomainsChange={() => {}} />);

    expect(await screen.findByText('This browser cannot use this pattern, so it is ignored.')).toBeTruthy();
  });

  test('shows no message for a pattern the browser accepts', async () => {
    stubRegexSupport();

    render(<DomainRegex domains={['example\\.com']} onDomainsChange={() => {}} />);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(/ignored/)).toBeNull();
  });

  test('flags an entry that is not a domain when matching by domain', () => {
    stubRegexSupport();

    render(<DomainRegex matchType="domain" domains={['not a domain']} onDomainsChange={() => {}} />);

    expect(screen.getByText('This is not a valid domain, so it is ignored.')).toBeTruthy();
  });

  test('accepts a domain typed with a scheme and path', async () => {
    stubRegexSupport();

    render(<DomainRegex matchType="domain" domains={['https://example.com/login']} onDomainsChange={() => {}} />);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(/ignored/)).toBeNull();
  });

  test('switches between matching by domain and by regular expression', async () => {
    stubRegexSupport();
    const onMatchTypeChange = vi.fn();
    render(
      <DomainRegex matchType="domain" domains={['example.com']} onDomainsChange={() => {}} onMatchTypeChange={onMatchTypeChange} />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Regex' }));

    expect(onMatchTypeChange).toHaveBeenCalledWith('regex');
  });
});
