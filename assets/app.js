/* Lakeside Pension Plan sample member portal.
   Fictional demo app for accessibility test automation.
   Defect mode: add ?defects=all or ?defects=order,skip,outline,focuscolour,contrast,trap,obscured,dropdown,names,errors,structure */
(function () {
  'use strict';

  var ALL_DEFECTS = ['order', 'skip', 'outline', 'focuscolour', 'contrast', 'trap', 'obscured', 'dropdown', 'names', 'errors', 'structure'];
  var DEFECT_LABELS = {
    order: 'D1 tab order differs from visual order (Postal code)',
    skip: 'D2 Work phone extension not reachable by keyboard',
    outline: 'D3 no focus outline (Personal email, Save)',
    focuscolour: 'D4 wrong, low-contrast focus colour (Country)',
    contrast: 'D5 low text contrast (Address line 2 label, postal hint, error text)',
    trap: 'D6 keyboard trap in Message field',
    obscured: 'D7 cookie banner hides focused Send and Cancel (New Message page)',
    dropdown: 'D8 Country dropdown does not open with the keyboard',
    names: 'D9 wrong or missing accessible names and states (both extensions named "Ext", Change button, Country, Work email read-only)',
    errors: 'D10 errors and success message not exposed to screen readers (Personal Information)',
    structure: 'D11 page language, page title and Contact Information heading missing (Personal Information)',
    jump: 'D12 Tab order jumps on the address fields: from City, Tab goes to Postal code, then Province or state (Personal Information and New member registration)'
  };
  var EXTRA_DEFECTS = ['jump']; // on request only, not part of defects=all

  function readDefects() {
    var raw = new URLSearchParams(window.location.search).get('defects');
    if (!raw) return [];
    if (raw === 'all') return ALL_DEFECTS.slice();
    return raw.split(',').map(function (s) { return s.trim(); }).filter(function (s) { return ALL_DEFECTS.indexOf(s) !== -1 || EXTRA_DEFECTS.indexOf(s) !== -1; });
  }
  var defects = readDefects();
  function has(d) { return defects.indexOf(d) !== -1; }
  window.LPP = { defects: defects, has: has };

  /* ---------- Shell: header, footer, defect badge ---------- */
  var NAV = [
    ['index.html', 'Home'],
    ['retirement.html', 'Retirement'],
    ['documents.html', 'Documents'],
    ['personal-information.html', 'Personal Information'],
    ['message-centre.html', 'Message Centre']
  ];

  /* Visual only: wrap the page's opening heading (and a leading link or lead text) in a header band.
     Moves no focusable element out of DOM order. */
  function buildHero() {
    var main = document.getElementById('main');
    if (!main) return;
    var nodes = [];
    var el = main.firstElementChild;
    while (el && (el.tagName === 'A' || el.tagName === 'H1')) { nodes.push(el); if (el.tagName === 'H1') break; el = el.nextElementSibling; }
    if (!nodes.length || nodes[nodes.length - 1].tagName !== 'H1') return;
    var next = nodes[nodes.length - 1].nextElementSibling;
    if (next && next.tagName === 'P' && next.classList.contains('lead')) nodes.push(next);
    var hero = document.createElement('div');
    hero.className = 'page-hero';
    main.insertBefore(hero, nodes[0]);
    nodes.forEach(function (n) { hero.appendChild(n); });
  }

  function buildShell() {
    var page = document.body.getAttribute('data-page');
    var top = document.createElement('div');
    var html = '';
    if (defects.length) {
      html += '<div class="defect-badge" id="defect-badge">Defect mode on: ' +
        defects.map(function (d) { return DEFECT_LABELS[d]; }).join('; ') + '</div>';
    }
    html += '<a class="skip-link" id="skip-link" href="#main">Skip to main content</a>';
    html += '<header class="site-header"><div class="brand"><span class="brand-text"><span class="brand-name">Lakeside Pension Plan</span>' +
      '<span class="brand-sub">Member Portal</span></span></div><nav aria-label="Main"><ul>';
    NAV.forEach(function (n) {
      var id = 'nav-' + n[1].toLowerCase().replace(/\s+/g, '-');
      html += '<li><a id="' + id + '" href="' + n[0] + '"' + (n[0] === page ? ' aria-current="page"' : '') + '>' + n[1] + '</a></li>';
    });
    html += '</ul></nav><div class="header-end"><button type="button" class="btn-link" id="sign-out">Sign out</button></div></header>';
    top.innerHTML = html;
    var ref = document.body.firstChild;
    while (top.firstChild) document.body.insertBefore(top.firstChild, ref);

    var footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = '<a id="footer-privacy" href="index.html#privacy">Privacy Policy</a>' +
      '<a id="footer-cookies" href="index.html#cookies">Cookies Notice</a>' +
      '<a id="footer-contact" href="index.html#contact">Contact Us</a>';
    document.body.appendChild(footer);

    if (has('obscured') && /message-centre-new\.html$/.test(window.location.pathname)) {
      var cb = document.createElement('div');
      cb.className = 'cookie-banner';
      cb.id = 'cookie-banner';
      cb.innerHTML = '<p><strong>We use cookies</strong></p><p>We use cookies to keep you signed in and to understand how the portal is used.</p>' +
        '<button type="button" class="btn" id="cookie-accept">Accept cookies</button>';
      document.body.appendChild(cb);
      document.getElementById('cookie-accept').addEventListener('click', function () { cb.remove(); });
    }

    // Keep defect mode when moving between pages
    if (defects.length) {
      var q = 'defects=' + new URLSearchParams(window.location.search).get('defects');
      document.querySelectorAll('a[href$=".html"], a[href*=".html#"]').forEach(function (a) {
        var href = a.getAttribute('href');
        var parts = href.split('#');
        a.setAttribute('href', parts[0] + (parts[0].indexOf('?') === -1 ? '?' : '&') + q + (parts[1] ? '#' + parts[1] : ''));
      });
    }
  }

  /* ---------- Select-only combobox ---------- */
  function Combo(root, opts) {
    this.root = root;
    this.input = root.querySelector('[role="combobox"]');
    this.list = root.querySelector('[role="listbox"]');
    this.hidden = root.querySelector('input[type="hidden"]');
    this.options = Array.prototype.slice.call(this.list.querySelectorAll('[role="option"]'));
    this.activeIndex = -1;
    this.keyboardDisabled = !!(opts && opts.keyboardDisabled);
    this.onChange = opts && opts.onChange;
    var self = this;
    this.input.addEventListener('click', function () { self.isOpen() ? self.close() : self.open(); });
    this.input.addEventListener('keydown', function (e) { self.onKey(e); });
    this.input.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== self.input) self.close(); }, 150); });
    this.options.forEach(function (o, i) {
      o.addEventListener('mousedown', function (e) { e.preventDefault(); });
      o.addEventListener('click', function () { if (o.getAttribute('aria-disabled') !== 'true') { self.select(i); self.close(); self.input.focus(); } });
    });
  }
  Combo.prototype.isOpen = function () { return this.input.getAttribute('aria-expanded') === 'true'; };
  Combo.prototype.selectedIndex = function () {
    for (var i = 0; i < this.options.length; i++) if (this.options[i].getAttribute('aria-selected') === 'true') return i;
    return -1;
  };
  Combo.prototype.open = function () {
    this.list.hidden = false;
    this.input.setAttribute('aria-expanded', 'true');
    var s = this.selectedIndex();
    this.setActive(s === -1 ? this.nextEnabled(-1, 1) : s);
  };
  Combo.prototype.close = function () {
    this.list.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
    this.options.forEach(function (o) { o.classList.remove('active'); });
    this.activeIndex = -1;
  };
  Combo.prototype.setActive = function (i) {
    this.options.forEach(function (o) { o.classList.remove('active'); });
    if (i < 0) return;
    this.activeIndex = i;
    this.options[i].classList.add('active');
    this.input.setAttribute('aria-activedescendant', this.options[i].id);
  };
  Combo.prototype.nextEnabled = function (from, step) {
    var i = from;
    for (var n = 0; n < this.options.length; n++) {
      i += step;
      if (i < 0 || i >= this.options.length) return from;
      if (this.options[i].getAttribute('aria-disabled') !== 'true') return i;
    }
    return from;
  };
  Combo.prototype.select = function (i) {
    this.options.forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
    this.options[i].setAttribute('aria-selected', 'true');
    this.input.textContent = this.options[i].textContent;
    this.input.classList.remove('placeholder');
    if (this.hidden) this.hidden.value = this.options[i].getAttribute('data-value') || this.options[i].textContent;
    if (this.onChange) this.onChange(this.hidden ? this.hidden.value : this.options[i].textContent);
  };
  Combo.prototype.setValue = function (v) {
    for (var i = 0; i < this.options.length; i++) {
      var ov = this.options[i].getAttribute('data-value') || this.options[i].textContent;
      if (ov === v) { this.select(i); return; }
    }
  };
  Combo.prototype.value = function () { return this.hidden ? this.hidden.value : ''; };
  Combo.prototype.onKey = function (e) {
    var k = e.key;
    if (!this.isOpen()) {
      if (this.keyboardDisabled) return;
      if (k === 'Enter' || k === ' ' || k === 'ArrowDown' || (k === 'ArrowDown' && e.altKey)) { e.preventDefault(); this.open(); }
      return;
    }
    if (k === 'ArrowDown') { e.preventDefault(); this.setActive(this.nextEnabled(this.activeIndex, 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); this.setActive(this.nextEnabled(this.activeIndex, -1)); }
    else if (k === 'Home') { e.preventDefault(); this.setActive(this.nextEnabled(-1, 1)); }
    else if (k === 'End') { e.preventDefault(); this.setActive(this.nextEnabled(this.options.length, -1)); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (this.activeIndex >= 0) this.select(this.activeIndex); this.close(); }
    else if (k === 'Escape') { e.preventDefault(); this.close(); }
    else if (k === 'Tab') { this.close(); }
  };
  window.LPP.Combo = Combo;

  /* ---------- Helpers for forms ---------- */
  function setError(fieldId, message) {
    var el = document.getElementById(fieldId);
    var err = document.getElementById(fieldId + '-error');
    if (!el || !err) return;
    if (message) {
      err.textContent = message;
      err.hidden = false;
      el.setAttribute('aria-invalid', 'true');
      addDescribedBy(el, err.id);
    } else {
      err.textContent = '';
      err.hidden = true;
      el.removeAttribute('aria-invalid');
      removeDescribedBy(el, err.id);
    }
  }
  function addDescribedBy(el, id) {
    var ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (ids.indexOf(id) === -1) ids.unshift(id);
    el.setAttribute('aria-describedby', ids.join(' '));
  }
  function removeDescribedBy(el, id) {
    var ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== id; });
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
  }
  function showSummary(summaryId, errors) {
    var s = document.getElementById(summaryId);
    if (!errors.length) { s.hidden = true; s.innerHTML = ''; return; }
    s.innerHTML = '<h3>There is a problem</h3><ul>' + errors.map(function (e) {
      return '<li><a href="#' + e[0] + '">' + e[1] + '</a></li>';
    }).join('') + '</ul>';
    s.hidden = false;
    s.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.focus(); });
    });
    s.focus();
  }
  window.LPP.setError = setError;
  window.LPP.showSummary = showSummary;

  /* ---------- Defects that change the error and hint styling ---------- */
  function applyContrastDefect() {
    if (!has('contrast')) return;
    document.querySelectorAll('[data-defect-contrast]').forEach(function (el) { el.classList.add('defect-low-contrast'); });
    document.querySelectorAll('.error-text').forEach(function (el) { el.classList.add('defect-low-contrast-error'); });
  }
  window.LPP.applyContrastDefect = applyContrastDefect;

  document.addEventListener('DOMContentLoaded', function () {
    buildShell();
    buildHero();
    document.getElementById('skip-link').addEventListener('click', function (e) {
      e.preventDefault();
      var m = document.getElementById('main');
      m.focus();
    });
    document.getElementById('sign-out').addEventListener('click', function () {
      window.location.href = 'index.html' + window.location.search;
    });
    if (typeof window.pageInit === 'function') window.pageInit();
    applyContrastDefect();
  });
})();

// Pinned header (2026-12-10): keep focused fields clear of it, and unpin it when it would cover too much of the window.
(function () {
  function fit() {
    var h = document.querySelector('.site-header'); if (!h) return;
    var root = document.documentElement;
    var v = h.offsetHeight + 'px';
    if (root.style.getPropertyValue('--header-h') !== v) root.style.setProperty('--header-h', v);
    var tooBig = h.getBoundingClientRect().height > window.innerHeight * 0.25 || window.innerWidth < 600;
    root.classList.toggle('header-unpinned', tooBig);
  }
  window.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', fit);
  new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  fit();
})();

// D12 jump (2026-12-10): a script moves focus to the wrong field when Tab is pressed on the address fields,
// so focus goes City > Postal code > Province or state > Country instead of the displayed order. Shift+Tab mirrors it.
(function () {
  if (!window.LPP || !window.LPP.has('jump')) return;
  var F = { 'city': 'postal-code', 'postal-code': 'province', 'province': 'country' };
  var B = { 'country': 'province', 'province': 'postal-code', 'postal-code': 'city' };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
    var a = document.activeElement, m = e.shiftKey ? B : F;
    var t = a && m[a.id] && document.getElementById(m[a.id]);
    if (t && t.offsetParent !== null) { e.preventDefault(); t.focus(); }
  }, true);
})();
