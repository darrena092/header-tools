// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PermissionNotice from './PermissionNotice';

function stubPermissions({ granted, grantOnRequest = true }: { granted: boolean; grantOnRequest?: boolean }) {
  const request = vi.fn(async () => grantOnRequest);
  vi.stubGlobal('chrome', {
    permissions: { contains: async () => granted, request },
  });
  return request;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PermissionNotice', () => {
  test('says nothing when the extension already has access to websites', async () => {
    stubPermissions({ granted: true });

    render(<PermissionNotice />);

    // Give the permission check time to finish before asserting absence.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('warns that headers are not being added when access is missing', async () => {
    stubPermissions({ granted: false });

    render(<PermissionNotice />);

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('needs access to websites'),
    );
  });

  test('asks the browser for access to all websites when the button is clicked', async () => {
    const request = stubPermissions({ granted: false });
    render(<PermissionNotice />);

    await userEvent.click(await screen.findByRole('button', { name: 'Grant access' }));

    expect(request).toHaveBeenCalledWith({ origins: ['<all_urls>'] });
  });

  test('goes away once access is granted', async () => {
    stubPermissions({ granted: false });
    render(<PermissionNotice />);

    await userEvent.click(await screen.findByRole('button', { name: 'Grant access' }));

    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('stays when the request is turned down', async () => {
    stubPermissions({ granted: false, grantOnRequest: false });
    render(<PermissionNotice />);

    await userEvent.click(await screen.findByRole('button', { name: 'Grant access' }));

    expect(screen.queryByRole('alert')).not.toBeNull();
  });
});
