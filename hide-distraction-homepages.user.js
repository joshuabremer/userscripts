// ==UserScript==
// @name        Hide distraction homepages
// @namespace   local
// @version     1.1
// @match       https://www.reddit.com/
// @match       https://www.nytimes.com/
// @match       https://www.theringer.com/
// @match       https://slickdeals.net/
// @downloadURL https://raw.githubusercontent.com/joshuabremer/userscripts/main/hide-distraction-homepages.user.js
// @updateURL   https://raw.githubusercontent.com/joshuabremer/userscripts/main/hide-distraction-homepages.user.js
// @run-at      document-start
// @grant       GM_addStyle
// ==/UserScript==

GM_addStyle('html { display: none !important; }');
