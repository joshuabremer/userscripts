// ==UserScript==
// @name         Block Facebook Reels and Stories
// @namespace    local
// @version      1.1.0
// @description  Hide the Facebook home feed and block Reels and Stories across Facebook.
// @match        https://www.facebook.com/*
// @match        https://web.facebook.com/*
// @match        https://m.facebook.com/*
// @downloadURL  https://raw.githubusercontent.com/joshuabremer/userscripts/main/block-facebook-reels-and-stories.user.js
// @updateURL    https://raw.githubusercontent.com/joshuabremer/userscripts/main/block-facebook-reels-and-stories.user.js
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  "use strict";

  const BLOCKED_PATH_RE = /^\/(reels?|stories)(\/|$)/i;
  const HOME_PATH_RE = /^\/(home\.php)?$/i;
  const HOME_CLASS = "vm-fb-home";
  const DESKTOP_CLASS = "vm-fb-desktop";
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
  ];
  const HOME_FEED_SELECTORS = [
    `html.${HOME_CLASS}.${DESKTOP_CLASS} [role="main"]`,
    `html.${HOME_CLASS} [role="feed"]`,
    `html.${HOME_CLASS} #m_newsfeed_stream`,
    `html.${HOME_CLASS} [data-sigil*="newsfeed" i]`,
  ];
  const REEL_LINK_SELECTOR =
    'a[href="/reel/"], a[href="/reels/"], a[href^="/reel/"], a[href^="/reels/"], a[href*="facebook.com/reel/"], a[href*="facebook.com/reels/"]';
  const NAV_BLOCKED_LINK_SELECTOR =
    '[role="navigation"] a[href^="/reel"], [role="navigation"] a[href*="facebook.com/reel"], [role="navigation"] a[href^="/stories"], [role="navigation"] a[href*="facebook.com/stories"]';
  const STORY_CREATE_LINK_SELECTOR = 'a[href^="/stories/create"]';

  let scheduled = false;

  if (redirectIfBlocked()) {
    return;
  }

  if (window.location.hostname !== "m.facebook.com") {
    document.documentElement.classList.add(DESKTOP_CLASS);
  }

  syncHomeClass();
  injectStyles();
  hookHistoryNavigation();
  startObserver();

  function redirectIfBlocked() {
    if (!BLOCKED_PATH_RE.test(window.location.pathname)) {
      return false;
    }

    window.location.replace(`${window.location.origin}/`);
    return true;
  }

  function syncHomeClass() {
    document.documentElement.classList.toggle(
      HOME_CLASS,
      HOME_PATH_RE.test(window.location.pathname),
    );
  }

  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      [${HIDDEN_ATTR}="true"],
      ${DIRECT_HIDE_SELECTORS.join(",\n      ")},
      ${HOME_FEED_SELECTORS.join(",\n      ")} {
        display: none !important;
      }
    `;
    (document.head || document.documentElement).append(style);
  }

  function hookHistoryNavigation() {
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      onRouteChange();
    };

    history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      onRouteChange();
    };

    window.addEventListener("popstate", onRouteChange);
  }

  function onRouteChange() {
    if (redirectIfBlocked()) {
      return;
    }

    syncHomeClass();
    scheduleSweep();
  }

  function startObserver() {
    const observer = new MutationObserver(scheduleSweep);
    observer.observe(document.documentElement, {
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
    syncHomeClass();
    hideNavLinks();
    hideReelFeedUnits();
    hideStoryCreateShelves();
  }

  function hideNavLinks() {
    for (const link of document.querySelectorAll(NAV_BLOCKED_LINK_SELECTOR)) {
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
