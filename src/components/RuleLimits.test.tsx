// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RuleLimits from './RuleLimits';

afterEach(cleanup);

describe('RuleLimits', () => {
  test('limits the rule to a request type when its chip is clicked', async () => {
    const onChange = vi.fn();
    render(<RuleLimits resourceTypes={[]} methods={[]} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'XHR / fetch' }));

    expect(onChange).toHaveBeenCalledWith({ resourceTypes: ['xmlhttprequest'] });
  });

  test('limits the rule to a method when its chip is clicked', async () => {
    const onChange = vi.fn();
    render(<RuleLimits resourceTypes={[]} methods={['GET']} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'POST' }));

    expect(onChange).toHaveBeenCalledWith({ methods: ['GET', 'POST'] });
  });

  test('lifts a limit when a chosen chip is clicked again', async () => {
    const onChange = vi.fn();
    render(<RuleLimits resourceTypes={[]} methods={['GET', 'POST']} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'GET' }));

    expect(onChange).toHaveBeenCalledWith({ methods: ['POST'] });
  });

  test('shows which limits are chosen', () => {
    render(<RuleLimits resourceTypes={['image']} methods={[]} onChange={() => {}} />);

    expect(screen.getByRole('button', { name: 'Images' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Scripts' }).getAttribute('aria-pressed')).toBe('false');
  });
});
