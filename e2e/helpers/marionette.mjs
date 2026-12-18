// A minimal client for Firefox's built-in Marionette automation interface.
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const freePort = () => new Promise((resolve) => {
  const server = net.createServer();
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

export async function startFirefox({ executablePath, prefs = {} }) {
  const port = await freePort();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'headertools-firefox-'));
  const profile = path.join(workDir, 'profile');
  const home = path.join(workDir, 'home');
  fs.mkdirSync(profile);
  fs.mkdirSync(home);

  const allPrefs = { 'marionette.port': port, ...prefs };
  fs.writeFileSync(path.join(profile, 'user.js'), Object.entries(allPrefs)
    .map(([name, value]) => `user_pref(${JSON.stringify(name)}, ${JSON.stringify(value)});`).join('\n'));

  const child = spawn(executablePath, ['-headless', '-no-remote', '-marionette', '-profile', profile], {
    env: {
      ...process.env,
      // Keep every file Firefox writes inside the temporary folder.
      HOME: home,
      CFFIXED_USER_HOME: home,
      // Needed to open extension pages, which ordinary automation may not navigate to.
      MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1',
      // GitHub's Linux runners do not allow the user namespaces that Firefox's
      // content sandbox is built on.
      ...(process.env.CI ? { MOZ_DISABLE_CONTENT_SANDBOX: '1' } : {}),
    },
    stdio: 'ignore',
  });

  const socket = await connect(port);
  const client = new Client(socket, child);
  await client.send('WebDriver:NewSession', { capabilities: { alwaysMatch: { acceptInsecureCerts: true } } });
  return client;
}

async function connect(port) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      return await new Promise((resolve, reject) => {
        const socket = net.connect(port, '127.0.0.1');
        socket.once('connect', () => resolve(socket));
        socket.once('error', reject);
      });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error('Firefox did not open its automation port');
}

class Client {
  #socket; #child; #buffer = Buffer.alloc(0); #pending = new Map(); #nextId = 1;

  constructor(socket, child) {
    this.#socket = socket;
    this.#child = child;
    socket.on('data', (chunk) => this.#onData(chunk));
  }

  #onData(chunk) {
    this.#buffer = Buffer.concat([this.#buffer, chunk]);
    for (;;) {
      const colon = this.#buffer.indexOf(':');
      if (colon === -1) return;
      const length = Number(this.#buffer.subarray(0, colon).toString());
      if (this.#buffer.length < colon + 1 + length) return;
      const message = JSON.parse(this.#buffer.subarray(colon + 1, colon + 1 + length).toString());
      this.#buffer = this.#buffer.subarray(colon + 1 + length);
      if (Array.isArray(message) && message[0] === 1) {
        const [, id, error, result] = message;
        const waiter = this.#pending.get(id);
        this.#pending.delete(id);
        if (error) waiter.reject(new Error(`${error.error}: ${error.message}`));
        else waiter.resolve(result);
      }
    }
  }

  send(name, params = {}) {
    const id = this.#nextId++;
    const payload = JSON.stringify([0, id, name, params]);
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject });
      this.#socket.write(`${Buffer.byteLength(payload)}:${payload}`);
    });
  }

  async installAddon(dir) {
    return (await this.send('Addon:Install', { path: dir, temporary: true })).value;
  }

  navigate(url) { return this.send('WebDriver:Navigate', { url }); }

  /** Opens an extension page in a new tab from browser-level code, then switches to it. */
  async openExtensionPage(url) {
    await this.send('Marionette:SetContext', { value: 'chrome' });
    try {
      await this.send('WebDriver:ExecuteScript', {
        script: 'const w = Services.wm.getMostRecentWindow("navigator:browser"); w.gBrowser.selectedTab = w.gBrowser.addTrustedTab(arguments[0]);',
        args: [url],
      });
    } finally {
      await this.send('Marionette:SetContext', { value: 'content' });
    }
    const handles = await this.send('WebDriver:GetWindowHandles');
    await this.send('WebDriver:SwitchToWindow', { handle: handles[handles.length - 1] });

    // The new tab starts blank. A script sent before the page arrives is thrown
    // away with it, so wait for the extension page to finish loading.
    for (let attempt = 0; attempt < 50; attempt++) {
      const { value } = await this.send('WebDriver:ExecuteScript', {
        script: "return document.readyState === 'complete' && location.protocol === 'moz-extension:';",
      }).catch(() => ({ value: false }));
      if (value) return;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`${url} did not load`);
  }

  /** Runs an async function body in the page; `args` are available as arguments. */
  async run(body, ...args) {
    const script = `const done = arguments[arguments.length - 1];
      (async () => { ${body} })().then((value) => done({ value }), (error) => done({ error: String(error) }));`;
    const { value } = await this.send('WebDriver:ExecuteAsyncScript', { script, args, scriptTimeout: 20000 });
    if (value.error) throw new Error(`in page: ${value.error}`);
    return value.value;
  }

  /**
   * Clicks the way a person would. Needed where the browser insists on a real
   * user action, such as before showing a permission prompt.
   */
  async clickText(text) {
    const found = await this.send('WebDriver:FindElement', {
      using: 'xpath',
      value: `//*[normalize-space(text())=${JSON.stringify(text)}]`,
    });
    await this.send('WebDriver:ElementClick', { id: Object.values(found.value)[0] });
  }

  /** Gives a file to the page's file chooser, as picking it in the dialog would. */
  async chooseFile(filePath) {
    const found = await this.send('WebDriver:FindElement', { using: 'css selector', value: 'input[type=file]' });
    await this.send('WebDriver:ElementSendKeys', { id: Object.values(found.value)[0], text: filePath });
  }

  async quit() {
    try { await this.send('Marionette:Quit', { flags: ['eForceQuit'] }); } catch {}
    this.#socket.destroy();
    this.#child.kill();
  }
}
