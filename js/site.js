(function () {
  var THEME_KEY = 'pei-theme';
  var revealObserver = null;

  function assetRoot() {
    try {
      var scripts = document.getElementsByTagName('script');
      for (var i = 0; i < scripts.length; i++) {
        var src = scripts[i].src || '';
        if (src.indexOf('/js/site.js') !== -1 || /js\/site\.js(\?|$)/.test(src)) {
          return src.replace(/js\/site\.js.*$/, '');
        }
      }
    } catch (e) {}
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (path.indexOf('/guides/') !== -1) return '../';
    return '';
  }

  function bootLoader() {
    if (!document.body) return;
    var reduce =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var existing = document.getElementById('pei-preloader');
    if (!existing) {
      var root = assetRoot();
      var d = document.createElement('div');
      d.id = 'pei-preloader';
      d.setAttribute('role', 'status');
      d.setAttribute('aria-live', 'polite');
      d.setAttribute('aria-label', 'Loading');
      d.innerHTML =
        '<div class="pei-preloader-doors" aria-hidden="true">' +
          '<div class="door left"></div>' +
          '<div class="door right"></div>' +
        '</div>' +
        '<div class="pei-preloader-core">' +
          '<div class="pei-knocker">' +
            '<div class="ripple"></div>' +
            '<div class="ripple r2"></div>' +
            '<div class="ripple r3"></div>' +
            '<div class="pei-logo-circle">' +
              '<img src="' + root + 'assets/logo.svg" width="52" height="52" alt="">' +
            '</div>' +
          '</div>' +
          '<p class="pei-knock-text">Loading<span>.</span><span>.</span><span>.</span></p>' +
        '</div>';
      document.body.insertBefore(d, document.body.firstChild);
      existing = d;
    }
    function hide() {
      if (!existing || existing.classList.contains('is-done')) return;
      existing.classList.add('is-done');
      setTimeout(function () {
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      }, reduce ? 0 : 800);
    }
    var wait = 0;
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(hide, wait);
    } else {
      document.addEventListener('DOMContentLoaded', function () {
        setTimeout(hide, wait);
      });
      window.addEventListener('load', function () {
        setTimeout(hide, wait);
      });
    }
    setTimeout(hide, 1200);
  }

  if (document.body) bootLoader();
  else document.addEventListener('DOMContentLoaded', bootLoader);

  function preferredTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme(theme) {
    var next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0f1612' : '#038b45');
    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      );
      btn.title = next === 'dark' ? 'Light mode' : 'Dark mode';
    });
  }

  function setTheme(theme) {
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme === 'dark' ? 'dark' : 'light');
    } catch (e) {}
  }

  applyTheme(preferredTheme());

  document.querySelectorAll('.theme-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setTheme(current === 'dark' ? 'light' : 'dark');
    });
  });

  if (window.matchMedia) {
    var scheme = window.matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function () {
      try {
        var saved = localStorage.getItem(THEME_KEY);
        if (saved === 'dark' || saved === 'light') return;
      } catch (e) {}
      applyTheme(preferredTheme());
    };
    if (scheme.addEventListener) scheme.addEventListener('change', onScheme);
    else if (scheme.addListener) scheme.addListener(onScheme);
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function normalizePath(pathname) {
    var path = (pathname || '/').replace(/\\/g, '/');
    try {
      path = decodeURIComponent(path);
    } catch (e) {}
    if (!path || path.charAt(path.length - 1) === '/') path += 'index.html';
    path = path.replace(/\/index\.html$/i, '/');
    if (path.length > 1 && path.charAt(path.length - 1) === '/') {
      path = path.slice(0, -1);
    }
    path = path.replace(/\.html$/i, '');
    if (!path) path = '/';
    return path.toLowerCase();
  }

  function markActiveNav() {
    var current = normalizePath(window.location.pathname);
    var isHome = current === '/' || /\/index\.html$/i.test(window.location.pathname);
    var pathName = window.location.pathname;
    var isLicence = /\/driving-licence(?:\.html)?$/i.test(pathName);
    var isProvince =
      /\/(?:provinces|punjab-excise|sindh-excise|kpk-excise|islamabad-excise|balochistan-excise|gilgit-excise|districts)(?:\.html)?$/i.test(pathName);
    var isService =
      /\/(?:provinces|vehicle-verification|token-tax|smart-card|e-challan|ownership-transfer|buyer-checklist|vehicle-documents|cost-calculator)(?:\.html)?$/i.test(pathName);
    var isGuide =
      /\/(?:driving-licence|vehicle-verification|token-tax|smart-card|e-challan|districts|ownership-transfer|buyer-checklist|vehicle-documents|cost-calculator)(?:\.html)?$/i.test(pathName) ||
      /\/how-it-works(?:\.html)?$/i.test(pathName);

    document
      .querySelectorAll('.nav-desktop a, .mobile-nav a')
      .forEach(function (a) {
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) {
          return;
        }
        var linkPath;
        var linkUrl;
        var label = (a.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        try {
          linkUrl = new URL(a.href, window.location.href);
          linkPath = normalizePath(linkUrl.pathname);
        } catch (e) {
          return;
        }

        var active = false;
        // External verify portals can be "/", which must never match Home.
        if (linkUrl.origin !== window.location.origin) {
          active = false;
        } else if (label === 'home') {
          active = isHome;
        } else if (linkUrl.hash) {
          active =
            current === linkPath &&
            decodeURIComponent(linkUrl.hash) ===
              decodeURIComponent(window.location.hash || '');
        } else {
          active = current === linkPath;
        }

        if (active) {
          a.classList.add('is-active');
          a.setAttribute('aria-current', 'page');
        } else {
          a.classList.remove('is-active');
          a.removeAttribute('aria-current');
        }
      });

    document.querySelectorAll('.nav-dropdown').forEach(function (drop) {
      var hasActive = !!drop.querySelector('a.is-active, a[aria-current="page"]');
      var kind = (drop.getAttribute('data-menu') || '').toLowerCase();
      if (!hasActive) {
        if (kind === 'services' && isService) hasActive = true;
        if (kind === 'provinces' && isProvince) hasActive = true;
        if (kind === 'licence' && isLicence) hasActive = true;
        if (kind === 'guides' && isGuide) hasActive = true;
      }
      drop.classList.toggle('has-active', hasActive);
    });
  }

  function bindNavDropdowns() {
    var dropdowns = document.querySelectorAll('.nav-dropdown');
    if (!dropdowns.length) return;

    function closeAll(except) {
      dropdowns.forEach(function (drop) {
        if (except && drop === except) return;
        drop.classList.remove('is-open');
        var btn = drop.querySelector('.nav-drop-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }

    dropdowns.forEach(function (drop, index) {
      var btn = drop.querySelector('.nav-drop-btn');
      var menu = drop.querySelector('.nav-drop-menu');
      if (!btn || !menu) return;
      if (!menu.id) {
        menu.id = 'nav-drop-' + (drop.getAttribute('data-menu') || 'menu') + '-' + index;
      }
      btn.setAttribute('aria-controls', menu.id);
      btn.setAttribute('aria-haspopup', 'true');

      function menuLinks() {
        return Array.prototype.slice.call(menu.querySelectorAll('a'));
      }

      function openMenu(focusFirst) {
        closeAll(drop);
        drop.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        if (focusFirst) {
          var links = menuLinks();
          if (links[0]) links[0].focus();
        }
      }

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var open = !drop.classList.contains('is-open');
        closeAll(open ? drop : null);
        drop.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          if (e.key === 'Enter' || e.key === ' ') return;
          e.preventDefault();
          openMenu(true);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          openMenu(false);
          var links = menuLinks();
          if (links.length) links[links.length - 1].focus();
        }
      });

      menu.addEventListener('keydown', function (e) {
        var links = menuLinks();
        if (!links.length) return;
        var current = links.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          links[(current + 1 + links.length) % links.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          links[(current - 1 + links.length) % links.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          links[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          links[links.length - 1].focus();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeAll();
          btn.focus();
        }
      });
    });

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.nav-dropdown')) return;
      closeAll();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeAll();
      var mobileNav = document.getElementById('mobile-nav');
      var navToggle = document.getElementById('nav-toggle');
      if (mobileNav && mobileNav.classList.contains('open')) {
        mobileNav.classList.remove('open');
        document.body.classList.remove('nav-open');
        if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function bindPressFeedback() {
    var selector =
      '.nav-desktop > a, .nav-drop-btn, .nav-drop-menu a, .mobile-nav > a, .mobile-nav .nav-drop-btn, .mobile-nav .nav-drop-menu a, .btn, a.btn, .service-card, .province-card, .category-card, .district-card, .side-panel a, .district-portal-link';
    document.addEventListener(
      'pointerdown',
      function (e) {
        var el = e.target && e.target.closest ? e.target.closest(selector) : null;
        if (!el) return;
        el.classList.add('is-pressing');
      },
      { passive: true }
    );
    function clearPress(e) {
      var el = e.target && e.target.closest ? e.target.closest(selector) : null;
      if (el) el.classList.remove('is-pressing');
      document.querySelectorAll('.is-pressing').forEach(function (node) {
        node.classList.remove('is-pressing');
      });
    }
    document.addEventListener('pointerup', clearPress, { passive: true });
    document.addEventListener('pointercancel', clearPress, { passive: true });
    document.addEventListener('pointerleave', clearPress, { passive: true });
  }

  function isInternalNavLink(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return false;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return false;
    try {
      var url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return false;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search &&
        url.hash
      ) {
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function bindPageTransitions() {
    if (prefersReducedMotion()) {
      document.body.classList.add('page-ready');
      return;
    }
    requestAnimationFrame(function () {
      document.body.classList.add('page-ready');
    });

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (!isInternalNavLink(a)) return;

      var toggle = document.getElementById('nav-toggle');
      var mobile = document.getElementById('mobile-nav');
      if (mobile && mobile.classList.contains('open')) {
        mobile.classList.remove('open');
        document.body.classList.remove('nav-open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var toggle = document.getElementById('nav-toggle');
  var mobile = document.getElementById('mobile-nav');
  if (toggle && mobile) {
    function setMobileNav(open) {
      mobile.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('nav-open', open);
    }
    toggle.addEventListener('click', function () {
      setMobileNav(!mobile.classList.contains('open'));
    });
    mobile.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        if (prefersReducedMotion()) setMobileNav(false);
      });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1120 && mobile.classList.contains('open')) setMobileNav(false);
    });
  }

  var TASK_ROUTES = {
    punjab: {
      verify: 'guides/vehicle-verification.html#punjab',
      tax: 'guides/token-tax.html#punjab',
      licence: 'guides/driving-licence.html#punjab',
      challan: 'guides/e-challan.html#punjab',
      card: 'guides/smart-card.html#punjab'
    },
    sindh: {
      verify: 'guides/vehicle-verification.html#sindh',
      tax: 'guides/token-tax.html#sindh',
      licence: 'guides/driving-licence.html#sindh',
      challan: 'guides/e-challan.html#sindh',
      card: 'guides/smart-card.html#sindh'
    },
    kpk: {
      verify: 'guides/vehicle-verification.html#kpk',
      tax: 'guides/token-tax.html#kpk',
      licence: 'guides/driving-licence.html#kpk',
      challan: 'guides/e-challan.html#kpk',
      card: 'guides/smart-card.html#kpk'
    },
    islamabad: {
      verify: 'guides/vehicle-verification.html#islamabad',
      tax: 'guides/token-tax.html#islamabad',
      licence: 'guides/driving-licence.html#islamabad',
      challan: 'guides/e-challan.html#islamabad',
      card: 'guides/smart-card.html#islamabad'
    },
    balochistan: {
      verify: 'guides/vehicle-verification.html#balochistan',
      tax: 'guides/token-tax.html#balochistan',
      licence: 'guides/driving-licence.html#balochistan',
      challan: 'guides/e-challan.html#balochistan',
      card: 'guides/smart-card.html#balochistan'
    },
    gilgit: {
      verify: 'guides/vehicle-verification.html#gilgit',
      tax: 'guides/token-tax.html#gilgit',
      licence: 'guides/driving-licence.html#gilgit',
      challan: 'guides/e-challan.html#gilgit',
      card: 'guides/smart-card.html#gilgit'
    }
  };

  function bindTaskPicker() {
    var form = document.getElementById('task-picker');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      var region = form.region && form.region.value;
      var task = form.task && form.task.value;
      var href = TASK_ROUTES[region] && TASK_ROUTES[region][task];
      if (!href) return;
      e.preventDefault();
      window.location.href = href;
    });
  }

  function bootA11y() {
    if (!document.body) return;
    if (!document.querySelector('.skip-link')) {
      var skip = document.createElement('a');
      skip.className = 'skip-link';
      skip.href = '#main';
      skip.textContent = 'Skip to content';
      document.body.insertBefore(skip, document.body.firstChild);
    }
    var main = document.getElementById('main');
    if (!main) {
      main = document.querySelector('.home-hero, .page-wrap');
      if (main) main.id = 'main';
    }
    if (main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
  }

  function markExternalLinks() {
    document.querySelectorAll('a[target="_blank"]').forEach(function (a) {
      if (a.dataset.externalMarked) return;
      a.dataset.externalMarked = '1';
      if (!a.getAttribute('title')) a.setAttribute('title', 'Opens in a new tab');
      var rel = (a.getAttribute('rel') || '').toLowerCase();
      if (rel.indexOf('noopener') === -1) {
        a.setAttribute('rel', (rel + ' noopener noreferrer').trim());
      }
    });
  }

  bootA11y();
  markExternalLinks();
  markActiveNav();
  bindNavDropdowns();
  bindPressFeedback();
  bindPageTransitions();
  bindTaskPicker();

  function revealSelector() {
    return [
      '.province-card',
      '.category-card',
      '.service-card',
      '.district-card',
      '.licence-row',
      '.cta-box',
      '.side-panel',
      '.article > h2',
      '.article > .lead',
      '.category-hero',
      '.district-province'
    ].join(',');
  }

  function prepareReveal(el, index) {
    if (el.classList.contains('reveal')) return;
    el.style.setProperty('--reveal-delay', Math.min(index, 8) * 55 + 'ms');
    el.classList.add('reveal');
  }

  function initReveal(root) {
    var scope = root || document;
    var reduce =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var nodes = scope.querySelectorAll(revealSelector());
    if (!nodes.length) return;

    if (reduce || !('IntersectionObserver' in window)) {
      nodes.forEach(function (el) {
        el.classList.add('reveal', 'is-in');
      });
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
      );
    }

    var groups = new WeakMap();
    nodes.forEach(function (el) {
      var parent = el.parentElement;
      var index = groups.get(parent) || 0;
      groups.set(parent, index + 1);
      prepareReveal(el, index);
      if (!el.classList.contains('is-in')) {
        revealObserver.observe(el);
      }
    });
  }

  window.PEI = window.PEI || {};
  window.PEI.refreshReveal = function (root) {
    initReveal(root || document);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initReveal(document);
    });
  } else {
    initReveal(document);
  }

  function pageWasReloaded() {
    try {
      var entries = performance.getEntriesByType && performance.getEntriesByType('navigation');
      if (entries && entries[0] && entries[0].type) return entries[0].type === 'reload';
      if (performance.navigation) return performance.navigation.type === 1;
    } catch (e) {}
    return false;
  }

  function showOpenAd() {
    var seenKey = 'vh-open-ad';
    var reloaded = pageWasReloaded();
    try {
      if (!reloaded && sessionStorage.getItem(seenKey) === '1') return;
      sessionStorage.setItem(seenKey, '1');
    } catch (e) {}

    var root = assetRoot();
    var overlay = document.createElement('div');
    overlay.id = 'vh-open-ad';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Vehicle Hub PK advertisement');
    overlay.innerHTML =
      '<div class="vh-open-ad-card">' +
        '<button type="button" class="vh-open-ad-close" aria-label="Close advertisement">Close</button>' +
        '<a class="vh-open-ad-link" href="' + root + 'notifications.html" aria-label="Open website notifications">' +
          '<picture>' +
            '<source srcset="' + root + 'assets/open-ad-v4.webp" type="image/webp">' +
            '<img src="' + root + 'assets/open-ad-v4.jpg" width="864" height="1152" alt="Vehicle Hub PK advertisement">' +
          '</picture>' +
        '</a>' +
      '</div>';

    var closed = false;
    function closeAd() {
      if (closed) return;
      closed = true;
      document.body.classList.remove('vh-open-ad-lock');
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(event) {
      if (event.key === 'Escape') closeAd();
    }

    document.body.appendChild(overlay);
    document.body.classList.add('vh-open-ad-lock');
    overlay.querySelector('.vh-open-ad-close').addEventListener('click', closeAd);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeAd();
    });
    document.addEventListener('keydown', onKey);
    overlay.querySelector('.vh-open-ad-close').focus();
  }

  function scheduleOpenAd() {
    window.setTimeout(showOpenAd, 1400);
  }
  if (document.body) scheduleOpenAd();
  else document.addEventListener('DOMContentLoaded', scheduleOpenAd);
})();
