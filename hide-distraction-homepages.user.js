// ==UserScript==
// @name        Hide distraction homepages
// @namespace   local
// @version     1.3
// @match       https://www.reddit.com/
// @match       https://www.nytimes.com/
// @match       https://www.theringer.com/
// @match       https://slickdeals.net/
// @match       https://www.espn.com/
// @downloadURL https://raw.githubusercontent.com/joshuabremer/userscripts/main/hide-distraction-homepages.user.js
// @updateURL   https://raw.githubusercontent.com/joshuabremer/userscripts/main/hide-distraction-homepages.user.js
// @run-at      document-start
// @grant       none
// ==/UserScript==

window.stop();
document.documentElement.replaceChildren();
