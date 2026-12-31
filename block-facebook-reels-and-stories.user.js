// ==UserScript==
// @name         Block Facebook Reels and Stories
// @namespace    local
// @version      1.3.0
// @description  Hide the Facebook home feed and block Reels and Stories across desktop and mobile Facebook.
// @match        https://*.facebook.com/*
// @downloadURL  https://raw.githubusercontent.com/joshuabremer/userscripts/main/block-facebook-reels-and-stories.user.js
// @updateURL    https://raw.githubusercontent.com/joshuabremer/userscripts/main/block-facebook-reels-and-stories.user.js
// @run-at       document-start
// @grant        GM_addStyle
// ==/UserScript==

(() => {
  "use strict";

  const BLOCKED_PATH_RE = /^\/(reels?|stories)(\/|$)/i;
  const HOME_PATH_RE = /^\/(home\.php)?$/i;
  const HOME_ATTR = "data-vm-fb-home";
  const DESKTOP_ATTR = "data-vm-fb-desktop";
  const HIDDEN_ATTR = "data-vm-fb-hidden";
  const FEED_UNIT_SELECTOR = '[data-pagelet^="FeedUnit"], [role="article"]';
  const DIRECT_HIDE_SELECTORS = [
    '[aria-label="Stories"]',
    '[aria-label="stories tray" i]',
    '[data-pagelet="Stories"]',
    '[data-testid="story-card"]',
    '[aria-label="Reels"]',
    '[aria-label="Reels and short videos"]',
    '[aria-label="Reels tray" i]',
    '[data-pagelet*="Reels" i]',
    '#screen-root [role="tablist"] [role="tab"][aria-label^="Reels" i]',
    '#screen-root [role="button"][aria-label^="View reel" i]',
  ];
  const HOME_FEED_SELECTORS = [
    `html[${HOME_ATTR}="true"][${DESKTOP_ATTR}="true"] [role="main"]`,
    `html[${HOME_ATTR}="true"][${DESKTOP_ATTR}="true"] [role="complementary"]`,
    `html[${HOME_ATTR}="true"] #screen-root [data-type="vscroller"] > [role="tablist"] ~ *`,
    `html[${HOME_ATTR}="true"] [role="feed"]`,
    `html[${HOME_ATTR}="true"] #m_newsfeed_stream`,
    `html[${HOME_ATTR}="true"] [data-sigil*="newsfeed" i]`,
  ];
  const REEL_LINK_SELECTOR =
    'a[href="/reel/"], a[href="/reels/"], a[href^="/reel/"], a[href^="/reels/"], a[href*="facebook.com/reel/"], a[href*="facebook.com/reels/"]';
  const NAV_BLOCKED_LINK_SELECTOR =
    '[role="navigation"] a[href^="/reel"], [role="navigation"] a[href*="facebook.com/reel"], [role="navigation"] a[href^="/stories"], [role="navigation"] a[href*="facebook.com/stories"], [role="banner"] a[href^="/reel"], [role="banner"] a[href*="facebook.com/reel"], li a[href="/reel/"], li a[href="/reels/"], li a[href^="/reel/"], li a[href^="/reels/"], a[aria-label="Reels" i]';
  const STORY_CREATE_LINK_SELECTOR = 'a[href^="/stories/create"]';

  let scheduled = false;
  let lastPath = "";

  if (redirectIfBlocked()) {
    return;
  }

  injectStyles();
  syncRootAttrs();
  listenToRouteChanges();
  startObserver();

  function redirectIfBlocked() {
    if (!BLOCKED_PATH_RE.test(window.location.pathname)) {
      return false;
    }

    window.location.replace(`${window.location.origin}/`);
    return true;
  }

  function injectStyles() {
    GM_addStyle(`
      [${HIDDEN_ATTR}="true"],
      ${DIRECT_HIDE_SELECTORS.join(",\n      ")},
      ${HOME_FEED_SELECTORS.join(",\n      ")} {
        display: none !important;
      }
    `);
  }

  function syncRootAttrs() {
    const root = document.documentElement;
    if (!root) {
      return;
    }

    if (window.location.hostname !== "m.facebook.com") {
      root.setAttribute(DESKTOP_ATTR, "true");
    }

    if (HOME_PATH_RE.test(window.location.pathname)) {
      root.setAttribute(HOME_ATTR, "true");
    } else {
      root.removeAttribute(HOME_ATTR);
    }
  }

  function listenToRouteChanges() {
    window.addEventListener("popstate", onRouteChange);
    if (window.navigation) {
      window.navigation.addEventListener("navigatesuccess", onRouteChange);
    }
  }

  function onRouteChange() {
    if (redirectIfBlocked()) {
      return;
    }

    lastPath = window.location.pathname;
    syncRootAttrs();
    scheduleSweep();
  }

  function startObserver() {
    const observer = new MutationObserver(() => {
      if (window.location.pathname !== lastPath) {
        onRouteChange();
        return;
      }

      scheduleSweep();
    });

    observer.observe(document, {
      childList: true,
      subtree: true,
    });

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", sweep, { once: true });
    } else {
      sweep();
    }
  }

  function scheduleSweep() {
    if (scheduled) {
      return;
    }

    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      sweep();
    });
  }

  function sweep() {
    if (redirectIfBlocked()) {
      return;
    }

    lastPath = window.location.pathname;
    syncRootAttrs();
    hideNavLinks();
    hideReelFeedUnits();
    hideStoryCreateShelves();
  }

  function hideNavLinks() {
    for (const link of document.querySelectorAll(NAV_BLOCKED_LINK_SELECTOR)) {
      if (link.closest(FEED_UNIT_SELECTOR)) {
        continue;
      }

      const container = link.closest("li") || link;
      hideElement(container);
    }
  }

  /**
   * Only hide feed units for Reels links — friend avatars on normal posts can link to /stories/.
   */
  function hideReelFeedUnits() {
    for (const link of document.querySelectorAll(REEL_LINK_SELECTOR)) {
      const feedUnit = link.closest(FEED_UNIT_SELECTOR);
      if (feedUnit) {
        hideElement(feedUnit);
      }
    }
  }

  function hideStoryCreateShelves() {
    for (const link of document.querySelectorAll(STORY_CREATE_LINK_SELECTOR)) {
      const tray = link.closest('[role="region"], [data-pagelet], [role="feed"] > div');
      hideElement(tray || link);
    }
  }

  function hideElement(el) {
    if (el && el.getAttribute(HIDDEN_ATTR) !== "true") {
      el.setAttribute(HIDDEN_ATTR, "true");
    }
  }
})();
