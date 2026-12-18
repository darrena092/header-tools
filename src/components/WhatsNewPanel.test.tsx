// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WhatsNewPanel from './WhatsNewPanel';
import { releases } from '../whatsNew';

afterEach(cleanup);

describe('WhatsNewPanel', () => {
  test('lists every release with its changes, newest first', () => {
    render(<WhatsNewPanel onBack={() => {}} />);

    const headings = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
    expect(headings).toEqual(releases.map((release) => `Version ${release.version}`));
    expect(screen.getByText(releases[0].changes[0])).toBeTruthy();
  });

  test('goes back to the rules', async () => {
    const onBack = vi.fn();
    render(<WhatsNewPanel onBack={onBack} />);

    await userEvent.click(screen.getByRole('button', { name: 'Back to rules' }));

    expect(onBack).toHaveBeenCalledOnce();
  });
});
