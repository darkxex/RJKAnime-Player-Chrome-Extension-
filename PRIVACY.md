# Privacy Policy — RJKAnime Player

_Last updated: December 9, 2026_

RJKAnime Player ("the extension") is a browser extension that finds the video link used by the player on episode pages of jkanime.net and shows it in a text box so the user can copy it into an external media player.

## Summary

**The extension does not collect, store on any server, sell, share or transmit user data to the developer or to any third party.** Everything happens locally in your browser.

## What the extension accesses

- **Website content.** On jkanime.net pages (except the home page), the extension reads the page and the HTML of the video player iframes embedded in it, in order to find the video link. This content is processed locally, in your browser, and is not sent anywhere by the extension.
- **Requests to the player.** To read the player's HTML, the extension makes requests from your browser to the iframe addresses found on the page. Like any request made by your browser, these requests include the cookies your browser already holds for those sites and a `Referer` header set to `https://jkanime.net/`. They go to the website that hosts the player, not to the developer. The extension does not read, copy or store those cookies.

## What the extension stores

- A single on/off setting (`chrome.storage.sync`), which the browser may sync across your own devices.
- The last result found in each open tab (`chrome.storage.session`), kept only in memory and deleted when the tab or the browser is closed.

No personal information is stored.

## What the extension does not do

- It does not use analytics, advertising, tracking or telemetry.
- It does not send data to servers operated by the developer.
- It does not sell or transfer user data to third parties.
- It does not use or transfer user data for purposes unrelated to its single purpose, or to determine creditworthiness or for lending purposes.
- It does not load or execute remote code.

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Save the on/off setting and the temporary per-tab result. |
| `activeTab` | Let the popup communicate with the active tab when the user opens it. |
| `declarativeNetRequest` | Set the `Referer` header on the extension's own requests to the player pages. |
| Host access (`http://*/*`, `https://*/*`) | Download the HTML of the player iframes, which may be hosted on different domains. The content script itself only runs on jkanime.net. |

## Children's privacy

The extension does not knowingly collect any information from anyone, including children.

## Changes to this policy

If this policy changes, the updated version will be published in this repository with a new "Last updated" date.

## Contact

Developer: AngelXex — https://www.facebook.com/RipJKApp/

Source code: https://github.com/darkxex/RJKAnime-Player-Chrome-Extension-
