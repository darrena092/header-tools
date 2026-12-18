<p align="center">
    <img alt='HeaderTools logo' src='htlogolarge.png' width='200'>
</p>

# HeaderTools
[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/darrena092)
 
## Overview
HeaderTools is a versatile and user-friendly browser extension supporting Firefox, Chrome and Brave, designed to let you set and remove request and response headers on the sites you choose, matched by domain or by regex.

This was largely created as a replacement for ModHeader due to the author's decision to include Adware in a recent update.

<p align="center">
    <img alt='HeaderTools screenshot' src='htscreenshot.png' width='400'>
</p>
 
## Features
* Rules: Each rule has a title, the sites it applies to and the headers it changes. Switch a rule off without deleting it, or pause everything from the top of the popup.
* Site Matching: Match by plain domain (subdomains included), or use regular expressions (regex) against the full URL when you need more control.
* Request and Response Headers: Set or remove headers on requests, and on responses too. Setting a header that already exists replaces it, which is useful for things like changing your user agent string.
* Limits: Optionally restrict a rule to certain request types (page loads, XHR/fetch, images and so on) or HTTP methods.
* Import and Export: Save your rules to a file as a backup, or to move them to another browser.
* User-friendly Interface: Light and dark themes, undo for deleted rules, and clear marking of anything the browser cannot use.
 
## How to Use
* Install the Extension:
    * Firefox (140 or later): install from the [Mozilla Addons Store](https://addons.mozilla.org/addon/headertools/).
    * Chrome/Brave: download the zip from the latest release on the releases page and unzip it. Open `chrome://extensions` (or `brave://extensions`), turn on Developer mode, click "Load unpacked" and choose the unzipped folder.
* Open the Extension: Click on the HeaderTools icon in your browser's toolbar.
* Create a Rule:
    * Click on the "New rule" button to start creating a rule.
    * Assign a title for your rule. This is optional but recommended for easy identification.
    * Enter the domains your rule should apply to, or switch to "Regex" to write patterns instead.
    * Define the headers you want to set or remove whenever a request matches your rule, on the request, the response or both.
    * Optionally limit the rule to certain request types or HTTP methods.
* Switch Rules On and Off: Use the switch on a rule to turn it off without deleting it, or the switch at the top of the popup to pause every rule.
* Back Up Your Rules: "Import / export" at the bottom of the popup opens a tab where you can save your rules to a file or load them from one.
* Automatic Save: Rules are automatically saved as you create them and are immediately active on your browser.
* NB: Regex patterns are matched against the full request URL. An empty pattern is ignored, and so is one the browser cannot use; the popup marks these in red. Chrome and Brave do not support lookaheads or backreferences in patterns.
 
## Development
HeaderTools is a Manifest V3 extension. The popup is a React app built with Vite, and the background script in `service/` turns your saved rules into `declarativeNetRequest` rules that the browser applies itself.

* `npm install` installs the dependencies.
* `npm test` runs the unit tests.
* `npm run package` builds the popup and writes the extension to `dist/` as a zip, ready to upload or to unpack and load as a temporary add-on.
* `npm run e2e:install` downloads Chrome and Firefox for testing, and `npm run e2e` then runs the browser tests in `e2e/` against the packaged extension. To use browsers you already have, set `HT_CHROME` and `HT_FIREFOX` to their executables instead.
* Release notes shown under "What's new" live in `service/releases.js`. A version listed there is announced once to people who update to it.
* `logo.svg` is the source of the logo. `htlogosq.png` (128px, used by the extension) and `htlogolarge.png` are rendered from it.

## Support
If you encounter any bugs or would like to request a feature, please raise an issue. Your feedback is invaluable in helping me improve HeaderTools.
 
## License
HeaderTools is licensed under the GNU General Public License v3.0.
 
## Note
This tool is geared towards developers and users comfortable with modifying HTTP header values. Please ensure you understand the implications of the rules you create.
