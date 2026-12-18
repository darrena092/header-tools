// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BackupPanel from './BackupPanel';
import { stubBrowser } from '../testBrowser';

const saved = [{ id: 1, title: 'Existing', domains: ['a\\.com'], headers: [{ name: 'a', value: '1' }] }];
const incoming = [{ id: 1, title: 'Incoming', domains: ['b\\.com'], headers: [{ name: 'b', value: '2' }] }];

const jsonFile = (content: unknown, name = 'rules.json') =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], name, { type: 'application/json' });

const chooseFile = (file: File) => userEvent.upload(screen.getByLabelText('Choose a backup file'), file);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('BackupPanel', () => {
  test('exports the saved rules as a file', async () => {
    stubBrowser({ stored: { rules: saved } });
    const onDownload = vi.fn();
    render(<BackupPanel onBack={() => {}} onDownload={onDownload} />);

    await userEvent.click(await screen.findByRole('button', { name: 'Export 1 rule' }));

    const [filename, text] = onDownload.mock.calls[0];
    expect(filename).toBe('headertools-rules.json');
    expect(JSON.parse(text).rules).toEqual(saved);
  });

  test('has nothing to export when there are no rules', async () => {
    stubBrowser();

    render(<BackupPanel onBack={() => {}} onDownload={() => {}} />);

    const button = await screen.findByRole('button', { name: 'Export 0 rules' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  test('says what a chosen file contains before changing anything', async () => {
    const state = stubBrowser({ stored: { rules: saved } });
    render(<BackupPanel onBack={() => {}} onDownload={() => {}} />);

    await chooseFile(jsonFile(incoming));

    expect(await screen.findByText('rules.json contains 1 rule.')).toBeTruthy();
    expect(state.stored.rules).toEqual(saved);
  });

  test('adds imported rules to the existing ones', async () => {
    const state = stubBrowser({ stored: { rules: saved } });
    render(<BackupPanel onBack={() => {}} onDownload={() => {}} />);
    await chooseFile(jsonFile(incoming));

    await userEvent.click(await screen.findByRole('button', { name: 'Add to my rules' }));

    expect((state.stored.rules as { title: string }[]).map((rule) => rule.title)).toEqual(['Existing', 'Incoming']);
    expect(screen.getByText('Added 1 rule.')).toBeTruthy();
  });

  test('replaces the existing rules when asked to', async () => {
    const state = stubBrowser({ stored: { rules: saved } });
    render(<BackupPanel onBack={() => {}} onDownload={() => {}} />);
    await chooseFile(jsonFile(incoming));

    await userEvent.click(await screen.findByRole('button', { name: 'Replace my rules' }));

    expect((state.stored.rules as { title: string }[]).map((rule) => rule.title)).toEqual(['Incoming']);
    expect(screen.getByText('Replaced your rules with 1 rule.')).toBeTruthy();
  });

  test('explains what is wrong with a file it cannot use, and changes nothing', async () => {
    const state = stubBrowser({ stored: { rules: saved } });
    render(<BackupPanel onBack={() => {}} onDownload={() => {}} />);

    await chooseFile(jsonFile('not json'));

    expect(await screen.findByText('This file is not valid JSON.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add to my rules' })).toBeNull();
    expect(state.stored.rules).toEqual(saved);
  });

  test('goes back to the rules', async () => {
    stubBrowser();
    const onBack = vi.fn();
    render(<BackupPanel onBack={onBack} onDownload={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Back to rules' }));

    expect(onBack).toHaveBeenCalledOnce();
  });
});
