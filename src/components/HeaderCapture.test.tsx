// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import HeaderCapture from './HeaderCapture';

afterEach(cleanup);

describe('HeaderCapture', () => {
  test('adds a blank header for the user to fill in', async () => {
    const onHeadersChange = vi.fn();
    const existing = [{ name: 'x-one', value: '1' }];
    render(<HeaderCapture headers={existing} onHeadersChange={onHeadersChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add header' }));

    expect(onHeadersChange).toHaveBeenCalledWith([...existing, { name: '', value: '' }]);
  });

  test('removes the chosen header', async () => {
    const onHeadersChange = vi.fn();
    const headers = [{ name: 'x-one', value: '1' }, { name: 'x-two', value: '2' }];
    render(<HeaderCapture headers={headers} onHeadersChange={onHeadersChange} />);

    await userEvent.click(screen.getAllByRole('button', { name: 'Remove header' })[0]);

    expect(onHeadersChange).toHaveBeenCalledWith([{ name: 'x-two', value: '2' }]);
  });

  test('lets the only header be removed', async () => {
    const onHeadersChange = vi.fn();
    render(<HeaderCapture headers={[{ name: 'x-one', value: '1' }]} onHeadersChange={onHeadersChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Remove header' }));

    expect(onHeadersChange).toHaveBeenCalledWith([]);
  });

  test('can remove a header from the request instead of setting it', async () => {
    const onHeadersChange = vi.fn();
    render(<HeaderCapture headers={[{ name: 'Cookie', value: '' }]} onHeadersChange={onHeadersChange} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Action' }), 'Remove');

    expect(onHeadersChange).toHaveBeenCalledWith([{ name: 'Cookie', value: '', operation: 'remove' }]);
  });

  test('asks for no value when a header is being removed', () => {
    render(<HeaderCapture headers={[{ name: 'Cookie', value: '', operation: 'remove' }]} onHeadersChange={() => {}} />);

    expect(screen.queryByRole('textbox', { name: 'Value' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Name' })).toBeTruthy();
  });

  test('adds response headers as response headers', async () => {
    const onHeadersChange = vi.fn();
    render(<HeaderCapture target="response" headers={[]} onHeadersChange={onHeadersChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add header' }));

    expect(onHeadersChange).toHaveBeenCalledWith([{ name: '', value: '', target: 'response' }]);
  });
});
