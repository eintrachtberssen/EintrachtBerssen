// Wird von allen Seiten geladen (Base.astro). Eigene Datei statt Inline-Skript, damit die
// Content-Security-Policy Inline-Skripte komplett verbieten kann.

// Handy-Menü
(function () {
  var b = document.querySelector('.burger');
  var n = document.getElementById('site-nav');
  if (!b || !n) return;
  function isOpen() { return b.getAttribute('aria-expanded') === 'true'; }
  function setOpen(open) {
    b.setAttribute('aria-expanded', String(open));
    b.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    n.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);
  }
  b.addEventListener('click', function () { setOpen(!isOpen()); });
  // Escape schließt das Menü und setzt den Fokus zurück auf den Knopf
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    b.focus();
  });
})();

(function () {
  // E-Mail-Adressen erst im Browser zusammensetzen (Spam-Schutz)
  document.querySelectorAll('a.mail[data-u]').forEach(function (a) {
    var m = a.dataset.u + '@' + a.dataset.d;
    a.href = 'mailto:' + m;
    a.textContent = m;
  });

  // Zwei-Klick-Inhalte – nur https und nur bekannte Anbieter (zweite Sicherung, geprüft wird schon beim Bauen)
  var HOSTS = {
    youtube: ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com']
  };
  function embedAllowed(kind, src, script) {
    try {
      if (kind === 'fussballde') {
        if (!/^[A-Za-z0-9-]{8,64}$/.test(src || '')) return false;
        if (!script) return true;
        var su = new URL(script);
        return su.protocol === 'https:' && /(^|\.)fussball\.de$/.test(su.hostname);
      }
      var u = new URL(src);
      return u.protocol === 'https:' && (HOSTS[kind] || []).indexOf(u.hostname) !== -1;
    } catch (err) { return false; }
  }
  // fussball.de-Zustimmung auf Wunsch merken – nur im Browser (localStorage), kein Cookie, nichts geht an uns.
  var FBDE_KEY = 'eintracht-consent-fussballde';
  function fbdeRemembered() { try { return localStorage.getItem(FBDE_KEY) === '1'; } catch (err) { return false; } }
  function fbdeRemember(on) { try { if (on) localStorage.setItem(FBDE_KEY, '1'); else localStorage.removeItem(FBDE_KEY); } catch (err) { /* z. B. privater Modus */ } }

  // Lädt alle fussball.de-Inhalte der Seite (z. B. Spielplan und Tabelle) – Skripte nur einmal
  function loadFussballde() {
    var scripts = {}, legacy = [];
    document.querySelectorAll('.consent[data-consent-kind="fussballde"]:not(.loaded)').forEach(function (b) {
      var bsrc = b.dataset.consentSrc, type = b.dataset.consentType, script = b.dataset.consentScript;
      if (!embedAllowed('fussballde', bsrc, script)) return;
      b.classList.add('loaded');
      if (type && script) {
        // neuer fussball.de-Einbettungscode: Platzhalter-Element + Script
        var w = document.createElement('div');
        w.className = 'fussballde_widget';
        w.setAttribute('data-id', bsrc);
        w.setAttribute('data-type', type);
        b.innerHTML = '';
        b.appendChild(w);
        scripts[script] = true;
      } else {
        var id = 'fbde-' + Math.random().toString(36).slice(2);
        b.innerHTML = '<div id="' + id + '"></div>';
        legacy.push([id, bsrc]);
      }
    });
    Object.keys(scripts).forEach(function (src2) {
      var s = document.createElement('script');
      s.src = src2;
      document.body.appendChild(s);
    });
    if (legacy.length) {
      var s2 = document.createElement('script');
      s2.src = 'https://www.fussball.de/static/layout/fbde2/egm//js/widget2.js';
      s2.onload = function () { legacy.forEach(function (l) { new window.fussballdeWidgetAPI().showWidget(l[0], l[1]); }); };
      document.body.appendChild(s2);
    }
  }
  if (fbdeRemembered()) loadFussballde();

  // Datenschutz-Seite: Einstellung anzeigen und widerrufen
  var setting = document.querySelector('[data-consent-setting="fussballde"]');
  if (setting) {
    var stateEl = setting.querySelector('[data-consent-state]'), toggle = setting.querySelector('[data-consent-revoke]');
    var paint = function () {
      var on = fbdeRemembered();
      stateEl.textContent = on ? 'fussball.de-Inhalte werden in diesem Browser automatisch geladen.' : 'fussball.de-Inhalte werden erst nach Klick auf „Inhalt laden“ geladen.';
      toggle.hidden = !on;
    };
    toggle.addEventListener('click', function () { fbdeRemember(false); paint(); });
    setting.hidden = false;
    paint();
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-consent-load]');
    if (!btn) return;
    var box = btn.closest('.consent');
    var kind = box.dataset.consentKind, src = box.dataset.consentSrc, title = box.dataset.consentTitle || '';
    if (!embedAllowed(kind, src, box.dataset.consentScript)) return;
    if (kind === 'fussballde') {
      var remember = box.querySelector('[data-consent-remember]');
      if (remember && remember.checked) fbdeRemember(true);
      loadFussballde();
      return;
    }
    box.classList.add('loaded');
    if (kind === 'youtube') src = src.replace('www.youtube.com/embed', 'www.youtube-nocookie.com/embed');
    var f = document.createElement('iframe');
    f.src = src; f.title = title; f.loading = 'lazy'; f.allowFullscreen = true;
    f.setAttribute('allow', 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen');
    box.innerHTML = '';
    box.appendChild(f);
  });

  // Terminübersicht: Filter nach Abteilung und „Nur Heimspiele“ (ohne JavaScript ist einfach alles sichtbar)
  var tf = document.querySelector('[data-termine-filter]');
  if (tf) {
    var area = tf.closest('[data-termine]'), ab = '', homeOnly = false;
    var apply = function () {
      var any = false;
      area.querySelectorAll('[data-month]').forEach(function (m) {
        var shown = 0;
        m.querySelectorAll('[data-abteilung]').forEach(function (row) {
          var ok = (!ab || row.dataset.abteilung === ab) && (!homeOnly || row.dataset.heim === '1');
          row.hidden = !ok;
          if (ok) shown++;
        });
        m.hidden = shown === 0;
        if (shown) any = true;
      });
      area.querySelector('[data-termine-none]').hidden = any;
      tf.querySelectorAll('[data-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === ab)); });
      var hb = tf.querySelector('[data-filter-home]');
      if (hb) hb.setAttribute('aria-pressed', String(homeOnly));
    };
    tf.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-filter-home')) homeOnly = !homeOnly; else ab = b.dataset.filter;
      apply();
    });
    tf.hidden = false;
  }

  // Lightbox für Galerien
  var dlg = document.querySelector('.lightbox');
  if (!dlg || !dlg.showModal) return;
  var img = dlg.querySelector('.lightbox__img'), count = dlg.querySelector('.lightbox__count');
  var list = [], idx = 0;
  function show(i) { idx = (i + list.length) % list.length; img.src = list[idx].href; img.alt = list[idx].querySelector('img').alt; count.textContent = (idx + 1) + ' / ' + list.length; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-gallery] a');
    if (!a) return;
    e.preventDefault();
    list = Array.prototype.slice.call(a.closest('[data-gallery]').querySelectorAll('a'));
    show(list.indexOf(a));
    dlg.showModal();
  });
  dlg.querySelector('.lightbox__close').onclick = function () { dlg.close(); };
  dlg.querySelector('.lightbox__prev').onclick = function () { show(idx - 1); };
  dlg.querySelector('.lightbox__next').onclick = function () { show(idx + 1); };
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', function (e) {
    if (!dlg.open) return;
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });
})();

// Kalender-Abo: Adresse in die Zwischenablage (ohne JavaScript bleibt der Knopf versteckt)
(function () {
  if (!navigator.clipboard) return;
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () {
        var t = b.textContent;
        b.textContent = 'Kopiert ✓';
        setTimeout(function () { b.textContent = t; }, 2000);
      });
    });
  });
})();

// Mannschaftsseiten: Spielplan und Tabelle als Reiter (ohne JavaScript stehen beide untereinander)
(function () {
  document.querySelectorAll('[data-tabs]').forEach(function (box) {
    var list = box.querySelector('[role="tablist"]');
    if (!list) return;
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    }
    list.hidden = false;
    box.classList.add('is-tabbed');
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
    // Direktlink auf #tabelle öffnet den passenden Reiter
    var fromHash = tabs.filter(function (t) { return '#' + t.getAttribute('aria-controls') === location.hash; })[0];
    select(fromHash || tabs[0]);
  });
})();
