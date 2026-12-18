<p align="center">
    <img alt='HeaderTools logo' src='htlogolarge.png' width='200'>
</p>

# HeaderTools
[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/darrena092)
 
## Overview
HeaderTools is a versatile and user-friendly browser extension supporting Chrome, Brave and Firefox designed to provide users the capability to manipulate and inject request headers based on regex domain selectors.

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
* Install the Extension: Add HeaderTools to your Chrome/Brave browser using the latest release from the releases page or install from the [Mozilla Addons Store](https://addons.mozilla.org/addon/headertools/).
* Open the Extension: Click on the HeaderTools icon in your browser's toolbar.
* Create a Rule:
    * Click on the "New rule" button to start creating a rule.
    * Assign a title for your rule. This is optional but recommended for easy identification.
    * Enter the domains your rule should apply to, or switch to "Regex" to write patterns instead.
    * Define the headers you want to set or remove whenever a request matches your rule.
* Automatic Save: Rules are automatically saved as you create them and are immediately active on your browser.
* NB: Regex patterns are matched against the full request URL. An empty pattern is ignored, and so is one the browser cannot use; the popup marks these in red. Chrome and Brave do not support lookaheads or backreferences in patterns.
 
## Development
HeaderTools is a Manifest V3 extension. The popup is a React app built with Vite, and the background script in `service/` turns your saved rules into `declarativeNetRequest` rules that the browser applies itself.

* `npm install` installs the dependencies.
* `npm test` runs the unit tests.
* `npm run package` builds the popup and writes the extension to `dist/` as a zip, ready to upload or to unpack and load as a temporary add-on.
* `npm run e2e:install` downloads Chrome and Firefox for testing, and `npm run e2e` then runs the browser tests in `e2e/` against the packaged extension. To use browsers you already have, set `HT_CHROME` and `HT_FIREFOX` to their executables instead.
* Release notes shown under "What's new" live in `service/releases.js`.

## Support
If you encounter any bugs or would like to request a feature, please raise an issue. Your feedback is invaluable in helping me improve HeaderTools.
 
## License
HeaderTools is licensed under the GNU General Public License v3.0.
 
## Note
This tool is geared towards developers and users comfortable with using regex patterns and modifying HTTP header values. Please ensure you understand the implications of the rules you create.
