import { GECKO_ID } from './extension.mjs';
import { startFirefox as startMarionette } from './marionette.mjs';

// Firefox gives each extension a random internal address. Pinning it lets the
// tests open the popup as an ordinary tab.
const UUID = '11111111-2222-4333-8444-555555555555';

/** Starts Firefox. The extension is installed afterwards with `install`. */
export async function startFirefox({ executablePath }) {
  const client = await startMarionette({
    executablePath,
    prefs: {
      'extensions.webextensions.uuids': JSON.stringify({ [GECKO_ID]: UUID }),
      // Accept the browser's own permission prompt, which a test cannot click.
      'extensions.webextOptionalPermissionPrompts': false,
    },
  });

  return {
    /** Installs an unpacked extension, or updates it if one with the same ID is installed. */
    install: (dir) => client.installAddon(dir),
    openPopup: (hash = '') => client.openExtensionPage(`moz-extension://${UUID}/build/index.html${hash}`),
    openExtensionPage: (file) => client.openExtensionPage(`moz-extension://${UUID}/${file}`),
    navigate: (url) => client.navigate(url),
    run: (body, ...args) => client.run(body, ...args),
    /** A real click, for actions the browser only allows from a person. */
    clickLikeAPerson: (text) => client.clickText(text),
    chooseFile: (filePath) => client.chooseFile(filePath),
    close: () => client.quit(),
  };
}
