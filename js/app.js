/* ============================================================
   ATOMIC VISION — portfolio
   Логика страницы: языки (ru/en), темы (light/dark), рендер работ,
   раскрывающиеся направления, лента леттеринга, меню, окно
   просмотра, анимации и интерактивные детали.
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.AV_DATA;
  if (!DATA) return;

  // Префикс путей к ассетам. Нужен только для корневого index.html-зеркала
  // (data-base="atomic-vision-portfolio/"); основной index.html работает без него.
  var BASE = document.documentElement.getAttribute('data-base') || '';
  function asset(path) { return BASE + path; }

  var LANGS = ['ru', 'en'];
  var DIR_ORDER = ['graphic', 'photo', 'type', 'visual'];
  var DIR_KEYS = { graphic: 'd1', photo: 'd2', type: 'd3', visual: 'd4' };
  var POSTERS = DATA.works.filter(function (w) { return w.cat === 'poster'; });
  var MOCKUPS = DATA.works.filter(function (w) { return w.cat === 'mockup'; });
  var LETTERING = DATA.works.filter(function (w) { return w.cat === 'lettering'; });

  var state = {
    lang: 'ru',
    theme: 'light',
    workList: POSTERS,
    workIndex: 0,
    lastTrigger: null
  };

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function t(key) {
    var dict = DATA.ui[state.lang] || DATA.ui.ru;
    return dict[key] != null ? dict[key] : (DATA.ui.ru[key] != null ? DATA.ui.ru[key] : key);
  }
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function findWork(id) {
    for (var i = 0; i < DATA.works.length; i++) {
      if (DATA.works[i].id === id) return DATA.works[i];
    }
    return null;
  }
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function isFinePointer() {
    return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }
  function isDialogOpen() { return !!(dialog && dialog.open); }

  /* ---------- elements ---------- */
  var docEl = document.documentElement;
  var header = $('#siteHeader');
  var brand = $('#brand');
  var themeToggle = $('#themeToggle');
  var scrollProgressBar = $('#scrollProgress');
  var hero = $('.hero');
  var heroOrbits = $('.hero__orbits');
  var menuBtn = $('#menuBtn');
  var menuBtnLabel = $('#menuBtnLabel');
  var mobileMenu = $('#mobileMenu');
  var mockupsGrid = $('#mockupsGrid');
  var marqueeTrack = $('#marqueeTrack');
  var tickerTrack = $('#tickerTrack');
  var dialog = $('#caseDialog');
  var caseMedia = $('#caseMedia');
  var caseSide = $('.case__side');

  /* ============================================================
     Язык
     ============================================================ */
  (function initLang() {
    var stored = null;
    try { stored = localStorage.getItem('av-lang'); } catch (e) { /* localStorage может быть недоступен */ }
    // украинский вариант заменён русским: старое сохранённое значение 'uk' ведёт на 'ru'
    if (stored === 'uk') stored = 'ru';
    if (stored && LANGS.indexOf(stored) > -1) {
      state.lang = stored;
    } else if (docEl.getAttribute('lang') === 'en') {
      state.lang = 'en';
    } else {
      state.lang = 'ru';
    }
  })();

  function applyContacts() {
    $all('[data-contact]').forEach(function (el) {
      var type = el.getAttribute('data-contact');
      var isTg = type === 'telegram';
      var url = isTg ? DATA.profile.telegramUrl : DATA.profile.emailUrl;
      el.setAttribute('href', url);
      if (isTg) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
      } else {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      }
    });
    $all('[data-contact-value]').forEach(function (el) {
      var type = el.getAttribute('data-contact-value');
      el.textContent = type === 'telegram' ? DATA.profile.telegramLabel : DATA.profile.emailLabel;
    });
  }

  function applyLanguage() {
    docEl.lang = state.lang;

    $all('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    $all('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });

    document.title = t('meta.title');
    var metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t('meta.desc'));
    var ogTitle = $('#ogTitle');
    if (ogTitle) ogTitle.setAttribute('content', t('meta.title'));
    var ogDesc = $('#ogDescription');
    if (ogDesc) ogDesc.setAttribute('content', t('meta.desc'));

    $all('[data-lang]').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === state.lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    updateMenuText();
    updateThemeLabel();
    applyContacts();
    renderWorks();
    renderMarquee();
    initReveal();

    if (isDialogOpen()) renderCase();
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0 || lang === state.lang) return;
    state.lang = lang;
    try { localStorage.setItem('av-lang', lang); } catch (e) { /* ignore */ }
    applyLanguage();
  }

  /* ============================================================
     Тема: светлая / тёмная
     ============================================================ */
  function currentTheme() {
    return docEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function updateThemeLabel() {
    if (!themeToggle) return;
    var label = t(state.theme === 'dark' ? 'a11y.themeToLight' : 'a11y.themeToDark');
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  function applyTheme(theme, persist) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    docEl.setAttribute('data-theme', state.theme);
    var meta = $('#themeColor');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#0B0B0A' : '#F2F0EA');
    updateThemeLabel();
    if (persist) {
      try { localStorage.setItem('av-theme', state.theme); } catch (e) { /* ignore */ }
    }
  }

  function setTheme(theme, origin) {
    theme = theme === 'dark' ? 'dark' : 'light';
    if (theme === state.theme) return;

    var reduce = prefersReducedMotion();
    var commit = function () { applyTheme(theme, true); };

    // Плавное «раскрытие» новой темы кругом из кнопки (View Transitions API).
    if (document.startViewTransition && !reduce && origin && origin.getBoundingClientRect) {
      var rect = origin.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var radius = Math.ceil(Math.sqrt(
        Math.pow(Math.max(cx, window.innerWidth - cx), 2) +
        Math.pow(Math.max(cy, window.innerHeight - cy), 2)
      ));
      try {
        var transition = document.startViewTransition(commit);
        transition.ready.then(function () {
          docEl.animate(
            { clipPath: ['circle(0px at ' + cx + 'px ' + cy + 'px)', 'circle(' + radius + 'px at ' + cx + 'px ' + cy + 'px)'] },
            { duration: 620, easing: 'cubic-bezier(.22,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(function () { /* переход отменён — тема уже применена */ });
        return;
      } catch (e) { /* fallback ниже */ }
    }

    if (!reduce) {
      docEl.classList.add('is-theme-transitioning');
      window.setTimeout(function () { docEl.classList.remove('is-theme-transitioning'); }, 520);
    }
    commit();
  }

  /* ============================================================
     Бегущая строка (ticker) — анимированные атомы
     ============================================================ */
  // Три орбиты: наклон, скорость и фаза электрона, путь движения и статичная позиция.
  var ATOM_ORBITS = [
    { rot: 0, dur: 4.8, begin: -0.6, path: 'M 6 50 A 44 17 0 1 1 94 50 A 44 17 0 1 1 6 50 Z', sx: 94, sy: 50 },
    { rot: 60, dur: 6.4, begin: -2.3, path: 'M 28 11.9 A 44 17 60 1 1 72 88.1 A 44 17 60 1 1 28 11.9 Z', sx: 72, sy: 88.1 },
    { rot: -60, dur: 5.6, begin: -3.4, path: 'M 28 88.1 A 44 17 -60 1 1 72 11.9 A 44 17 -60 1 1 28 88.1 Z', sx: 72, sy: 11.9 }
  ];

  function atomHTML(animated) {
    var rings = '';
    var electrons = '';
    for (var i = 0; i < ATOM_ORBITS.length; i++) {
      var o = ATOM_ORBITS[i];
      rings += '<ellipse cx="50" cy="50" rx="44" ry="17"' +
        (o.rot ? ' transform="rotate(' + o.rot + ' 50 50)"' : '') + '/>';
      if (animated) {
        electrons += '<circle class="atom__e" r="6.5">' +
          '<animateMotion dur="' + o.dur + 's" begin="' + o.begin + 's" repeatCount="indefinite" path="' + o.path + '"/>' +
        '</circle>';
      } else {
        electrons += '<circle class="atom__e" cx="' + o.sx + '" cy="' + o.sy + '" r="6.5"/>';
      }
    }
    return (
      '<span class="atom">' +
        '<svg class="atom__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
          '<g class="atom__rings">' + rings + '</g>' +
          '<circle class="atom__nucleus" cx="50" cy="50" r="8.5"/>' +
          electrons +
        '</svg>' +
      '</span>'
    );
  }

  function buildTicker() {
    if (!tickerTrack) return;

    // при reduced-motion электроны остаются статичными, лента не движется (см. CSS)
    var atom = atomHTML(!prefersReducedMotion());

    tickerTrack.innerHTML = '<div class="ticker__group">' + atom + '</div>';
    var unit = Math.max(1, tickerTrack.firstElementChild.getBoundingClientRect().width);
    var need = Math.max(window.innerWidth * 1.04, 1200);
    var copies = Math.max(1, Math.ceil(need / unit));

    var chunk = '';
    for (var i = 0; i < copies; i++) chunk += atom;

    tickerTrack.innerHTML =
      '<div class="ticker__group">' + chunk + '</div>' +
      '<div class="ticker__group" aria-hidden="true">' + chunk + '</div>';

    var half = Math.max(1, tickerTrack.firstElementChild.getBoundingClientRect().width);
    var dur = Math.min(160, Math.max(14, half / 42));
    tickerTrack.style.animationDuration = dur.toFixed(1) + 's';
  }

  // гигантские орбиты в hero: при reduced-motion электроны замирают (SVG-анимация не зависит от CSS)
  function syncHeroOrbits() {
    if (!heroOrbits) return;
    try {
      if (prefersReducedMotion()) heroOrbits.pauseAnimations();
      else heroOrbits.unpauseAnimations();
    } catch (e) { /* SVG SMIL может быть недоступен */ }
  }

  /* ============================================================
     Работы: раскрывающиеся направления и сетка мокапов
     ============================================================ */
  function cardHTML(w, index, panel) {
    var num = w.no || w.num || pad(index + 1);
    var label = t('a11y.openWork') + ': ' + w.title;
    var cover = (w.images && w.images[0]) || w.id;
    var cls = 'work-card' + (panel ? ' work-card--panel' : ' reveal');
    var style = panel ? '--i:' + index : '--d:' + (index % 2);
    return (
      '<article class="' + cls + '" style="' + style + '">' +
        '<button class="work-card__btn" type="button" data-work="' + esc(w.id) + '" aria-label="' + esc(label) + '">' +
          '<span class="work-card__media">' +
            '<img src="' + esc(asset('assets/works/card/' + cover + '.webp')) + '" width="' + w.w + '" height="' + w.h + '" alt="' + esc(w.title) + '" loading="lazy" decoding="async">' +
            '<span class="work-card__open" aria-hidden="true">' + esc(t('a11y.openWork')) + '</span>' +
          '</span>' +
          '<span class="work-card__caption">' +
            '<span class="work-card__num">' + esc(num) + '</span>' +
            '<span class="work-card__title">' + esc(w.title) + '</span>' +
            '<span class="work-card__meta">' + esc(t('cat.' + w.cat)) + ' · ' + esc(w.year) + '</span>' +
          '</span>' +
        '</button>' +
      '</article>'
    );
  }

  function renderWorks() {
    // постеры раскладываются по направлениям; на странице они видны только внутри
    // раскрытой строки направления
    DIR_ORDER.forEach(function (dir) {
      var list = POSTERS.filter(function (w) { return w.dir === dir; });
      $all('[data-dir-grid="' + dir + '"]').forEach(function (grid) {
        grid.innerHTML = list.map(function (w, i) { return cardHTML(w, i, true); }).join('');
      });
      var count = $('[data-dir-count="' + dir + '"]');
      if (count) count.textContent = t('works.' + DIR_KEYS[dir] + '.count');
    });

    if (mockupsGrid) {
      mockupsGrid.innerHTML = MOCKUPS.map(function (w, i) { return cardHTML(w, i, false); }).join('');
    }
  }

  function setDirection(dir, open) {
    DIR_ORDER.forEach(function (d) {
      var li = $('.discipline[data-dir="' + d + '"]');
      if (!li) return;
      var shouldOpen = d === dir && open;
      li.classList.toggle('is-open', shouldOpen);
      var btn = $('.discipline__btn', li);
      if (btn) btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
      var panel = $('.discipline__panel', li);
      if (panel) {
        panel.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
        panel.toggleAttribute('inert', !shouldOpen);
      }
    });
  }

  function toggleDirection(dir) {
    var li = $('.discipline[data-dir="' + dir + '"]');
    if (!li) return;
    setDirection(dir, !li.classList.contains('is-open'));
  }

  /* ============================================================
     Лента леттеринга (marquee)
     ============================================================ */
  function letteringCardHTML(w, clone) {
    var num = w.no || w.num || '';
    var label = t('a11y.openWork') + ': ' + w.title;
    return (
      '<button class="lettering-card" type="button" data-work="' + esc(w.id) + '"' +
        (clone ? ' tabindex="-1"' : '') +
        ' aria-label="' + esc(label) + '">' +
        '<span class="lettering-card__media">' +
          '<img src="' + esc(asset('assets/works/card/' + w.id + '.webp')) + '" width="' + w.w + '" height="' + w.h + '" alt="' + esc(w.title) + '" decoding="async">' +
        '</span>' +
        '<span class="lettering-card__caption">' +
          '<span class="lettering-card__title">' + esc(w.title) + '</span>' +
          '<span class="lettering-card__meta">' + esc(num) + '</span>' +
        '</span>' +
      '</button>'
    );
  }

  function renderMarquee() {
    if (!marqueeTrack) return;
    var first = LETTERING.map(function (w) { return letteringCardHTML(w, false); }).join('');
    var second = LETTERING.map(function (w) { return letteringCardHTML(w, true); }).join('');
    marqueeTrack.innerHTML =
      '<div class="marquee__group">' + first + '</div>' +
      '<div class="marquee__group" aria-hidden="true">' + second + '</div>';

    var selectedCount = $('#letteringSelectedCount');
    if (selectedCount) selectedCount.textContent = pad(LETTERING.length);
  }

  /* ============================================================
     Анимации появления
     ============================================================ */
  var revealObserver = null;

  function initReveal() {
    var els = $all('.reveal:not(.is-visible)');
    if (!els.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    }
    els.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ============================================================
     Счётчики в блоке леттеринга
     ============================================================ */
  var countersStarted = false;

  function animateCounter(el, delay) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    var duration = 1100;
    var start = null;

    function frame(now) {
      if (start === null) start = now;
      var p = Math.max(0, Math.min(1, (now - start - delay) / duration));
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) {
        window.requestAnimationFrame(frame);
      } else {
        el.textContent = target + suffix;
      }
    }
    el.textContent = '0' + suffix;
    window.requestAnimationFrame(frame);
  }

  function initCounters() {
    var stats = $all('.lettering__stat dt[data-count]');
    if (!stats.length || countersStarted) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      countersStarted = true;
      return;
    }
    var io = new IntersectionObserver(function (entries, obs) {
      var visible = entries.some(function (en) { return en.isIntersecting; });
      if (!visible) return;
      obs.disconnect();
      countersStarted = true;
      stats.forEach(function (el, i) { animateCounter(el, i * 140); });
    }, { threshold: 0.35 });
    stats.forEach(function (el) { io.observe(el); });
  }

  /* ============================================================
     Шапка, логотип, прогресс прокрутки, мобильное меню
     ============================================================ */
  var scrollTicking = false;
  var brandVisible = null;

  /* активный раздел в верхней навигации: подчёркивание следует за прокруткой */
  var navTargets = $all('.site-nav a[href^="#"]').map(function (a) {
    return { link: a, el: document.getElementById(a.getAttribute('href').slice(1)) };
  });
  var activeNavId = null;

  function updateActiveNav(y) {
    if (!navTargets.length) return;
    var probe = y + (window.innerHeight || 0) * 0.35;
    var active = null;
    navTargets.forEach(function (item) {
      if (!item.el) return;
      var top = item.el.getBoundingClientRect().top + y;
      if (top <= probe) active = item;
    });
    if (y + (window.innerHeight || 0) >= docEl.scrollHeight - 4) {
      for (var i = navTargets.length - 1; i >= 0; i--) {
        if (navTargets[i].el) { active = navTargets[i]; break; }
      }
    }
    var id = active ? active.link.getAttribute('href') : null;
    if (id === activeNavId) return;
    activeNavId = id;
    navTargets.forEach(function (item) {
      var on = item.link.getAttribute('href') === id;
      item.link.classList.toggle('is-current', on);
      if (on) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    });
  }

  function updateScrollState() {
    scrollTicking = false;
    var y = window.pageYOffset || docEl.scrollTop || 0;

    updateActiveNav(y);
    if (header) header.classList.toggle('is-scrolled', y > 14);

    // логотип в левом верхнем углу скрыт на первом экране и появляется при прокрутке
    var showBrand = y > 90;
    if (showBrand !== brandVisible) {
      brandVisible = showBrand;
      if (header) header.classList.toggle('is-brand-visible', showBrand);
      if (brand) {
        brand.tabIndex = showBrand ? 0 : -1;
        if (showBrand) brand.removeAttribute('aria-hidden');
        else {
          brand.setAttribute('aria-hidden', 'true');
          if (document.activeElement === brand) brand.blur();
        }
      }
    }

    var max = Math.max(1, docEl.scrollHeight - window.innerHeight);
    var progress = Math.min(1, Math.max(0, y / max));
    if (scrollProgressBar) scrollProgressBar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';

    if (hero) {
      var shift = Math.min(y, hero.offsetHeight || 0) * 0.14;
      hero.style.setProperty('--hero-shift', shift.toFixed(1) + 'px');
    }
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollState);
  }

  function spinBrand() {
    if (!brand || prefersReducedMotion()) return;
    if (brand.classList.contains('is-flipping')) return;
    brand.classList.add('is-flipping');
  }

  if (brand) {
    brand.addEventListener('pointerenter', function (e) {
      if (!e.pointerType || e.pointerType === 'mouse') spinBrand();
    });
    brand.addEventListener('click', function () { spinBrand(); });
    brand.addEventListener('focus', function () {
      try { if (brand.matches(':focus-visible')) spinBrand(); } catch (e) { /* ignore */ }
    });
    var brandCoin = $('.brand__coin', brand);
    if (brandCoin) {
      brandCoin.addEventListener('animationend', function (e) {
        if (e.animationName === 'brandFlip') brand.classList.remove('is-flipping');
      });
    }
  }

  function isMenuOpen() {
    return mobileMenu && !mobileMenu.hidden;
  }

  function updateMenuText() {
    if (!menuBtn) return;
    var open = menuBtn.getAttribute('aria-expanded') === 'true';
    if (menuBtnLabel) menuBtnLabel.textContent = open ? t('nav.close') : t('nav.menu');
    menuBtn.setAttribute('aria-label', open ? t('a11y.menuClose') : t('a11y.menu'));
  }

  function syncBodyLock() {
    document.body.classList.toggle('is-locked', Boolean(isMenuOpen() || isDialogOpen()));
  }

  function openMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    updateMenuText();
    syncBodyLock();
  }

  function closeMenu(restoreFocus) {
    if (!mobileMenu || !menuBtn || mobileMenu.hidden) return;
    mobileMenu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    updateMenuText();
    syncBodyLock();
    if (restoreFocus) menuBtn.focus();
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      if (isMenuOpen()) closeMenu(true); else openMenu();
    });
  }

  /* ============================================================
     Окно просмотра работы
     ============================================================ */
  function renderCase() {
    if (!dialog) return;
    var w = state.workList[state.workIndex];
    if (!w) return;

    var images = (w.images && w.images.length) ? w.images : [w.id];
    var num = w.no || w.num || pad(state.workIndex + 1);

    caseMedia.innerHTML = images.map(function (key, i) {
      var alt = w.title + (images.length > 1 ? ' — ' + (i + 1) + ' / ' + images.length : '');
      return (
        '<figure class="case__figure">' +
          '<img src="' + esc(asset('assets/works/' + key + '.webp')) + '" width="' + w.w + '" height="' + w.h + '" alt="' + esc(alt) + '" decoding="async"' +
            (i > 0 ? ' loading="lazy"' : '') + '>' +
        '</figure>'
      );
    }).join('');

    var eyebrow = $('#caseEyebrow');
    var title = $('#caseTitle');
    var desc = $('#caseDesc');
    var type = $('#caseType');
    var year = $('#caseYear');
    var count = $('#caseCount');

    if (eyebrow) eyebrow.textContent = num + ' — ' + t('cat.' + w.cat);
    if (title) title.textContent = w.title;
    if (desc) {
      var descText = w.desc ? (w.desc[state.lang] || w.desc.ru || '') : '';
      desc.textContent = descText;
      desc.hidden = !descText;
    }
    if (type) type.textContent = w.type[state.lang] || w.type.ru;
    if (year) year.textContent = w.year;
    if (count) count.textContent = pad(state.workIndex + 1) + ' / ' + pad(state.workList.length);

    var prev = $('#casePrev');
    var next = $('#caseNext');
    if (prev) prev.setAttribute('aria-label', t('modal.prev'));
    if (next) next.setAttribute('aria-label', t('modal.next'));

    caseMedia.classList.toggle('case__media--series', images.length > 1);
    caseMedia.scrollTop = 0;
    if (caseSide) caseSide.scrollTop = 0;

    // при перелистывании работы подпись в боковой панели появляется заново
    if (caseSide && !prefersReducedMotion()) {
      caseSide.classList.remove('is-swapping');
      void caseSide.offsetWidth;
      caseSide.classList.add('is-swapping');
    }
  }

  function listForWork(w) {
    if (w.cat === 'lettering') return LETTERING;
    if (w.cat === 'mockup') return MOCKUPS;
    return POSTERS;
  }

  function openWork(id, trigger) {
    var w = findWork(id);
    if (!w || !dialog) return;

    closeMenu(false);

    state.workList = listForWork(w);
    state.workIndex = Math.max(0, state.workList.indexOf(w));
    state.lastTrigger = trigger || null;

    renderCase();
    dialog.classList.toggle('case--lettering', w.cat === 'lettering');

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    syncBodyLock();
  }

  function closeCase() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); onDialogClose(); }
  }

  function onDialogClose() {
    syncBodyLock();
    var trigger = state.lastTrigger;
    state.lastTrigger = null;
    if (trigger && document.body.contains(trigger) && trigger.offsetParent !== null) {
      trigger.focus({ preventScroll: true });
    }
  }

  function stepWork(delta) {
    if (!state.workList.length) return;
    state.workIndex = (state.workIndex + delta + state.workList.length) % state.workList.length;
    renderCase();
  }

  if (dialog) {
    dialog.addEventListener('close', onDialogClose);
    dialog.addEventListener('cancel', function () {
      /* нативный Escape: close произойдёт сам, тело разблокирует onDialogClose */
    });
    var closeBtn = $('#caseClose');
    if (closeBtn) closeBtn.addEventListener('click', closeCase);
    var prevBtn = $('#casePrev');
    if (prevBtn) prevBtn.addEventListener('click', function () { stepWork(-1); });
    var nextBtn = $('#caseNext');
    if (nextBtn) nextBtn.addEventListener('click', function () { stepWork(1); });
  }

  /* ============================================================
     Интерактивные «фишки»: подсветка в hero, наклон карточек
     ============================================================ */
  var spot = { queued: false, x: 82, y: 8, px: 0, py: 0 };

  if (hero && isFinePointer() && !prefersReducedMotion()) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var nx = (e.clientX - r.left) / r.width;
      var ny = (e.clientY - r.top) / r.height;
      spot.x = nx * 100;
      spot.y = ny * 100;
      spot.px = (nx - 0.5) * 2;
      spot.py = (ny - 0.5) * 2;
      if (spot.queued) return;
      spot.queued = true;
      window.requestAnimationFrame(function () {
        spot.queued = false;
        // пятно света следует за курсором, заголовок и орбиты слегка наклоняются к нему
        hero.style.setProperty('--mx', spot.x.toFixed(1) + '%');
        hero.style.setProperty('--my', spot.y.toFixed(1) + '%');
        hero.style.setProperty('--hero-px', spot.px.toFixed(3));
        hero.style.setProperty('--hero-py', spot.py.toFixed(3));
        hero.style.setProperty('--hero-rx', (-spot.py * 2.8).toFixed(2) + 'deg');
        hero.style.setProperty('--hero-ry', (spot.px * 3.6).toFixed(2) + 'deg');
      });
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--mx', '82%');
      hero.style.setProperty('--my', '8%');
      hero.style.setProperty('--hero-px', '0');
      hero.style.setProperty('--hero-py', '0');
      hero.style.setProperty('--hero-rx', '0deg');
      hero.style.setProperty('--hero-ry', '0deg');
    });
  }

  var TILT_MAX = 5;

  function clearTilt(btn) {
    ['--rx', '--ry', '--mx', '--my'].forEach(function (prop) { btn.style.removeProperty(prop); });
  }

  if (isFinePointer() && !prefersReducedMotion()) {
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var btn = e.target && e.target.closest ? e.target.closest('.work-card__btn') : null;
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      var py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      btn.style.setProperty('--ry', ((px - 0.5) * TILT_MAX * 2).toFixed(2) + 'deg');
      btn.style.setProperty('--rx', ((0.5 - py) * TILT_MAX * 2).toFixed(2) + 'deg');
      btn.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      btn.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    }, { passive: true });

    document.addEventListener('pointerout', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.work-card__btn') : null;
      if (!btn) return;
      if (e.relatedTarget && btn.contains(e.relatedTarget)) return;
      clearTilt(btn);
    }, { passive: true });
  }

  /* ============================================================
     Общий делегированный клик и клавиатура
     ============================================================ */
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var langBtn = target.closest('[data-lang]');
    if (langBtn) {
      setLang(langBtn.getAttribute('data-lang'));
      return;
    }

    var themeBtn = target.closest('#themeToggle');
    if (themeBtn) {
      setTheme(state.theme === 'dark' ? 'light' : 'dark', themeBtn);
      return;
    }

    var dirBtn = target.closest('.discipline__btn');
    if (dirBtn) {
      var li = dirBtn.closest('.discipline');
      if (li) toggleDirection(li.getAttribute('data-dir'));
      return;
    }

    var workBtn = target.closest('[data-work]');
    if (workBtn) {
      openWork(workBtn.getAttribute('data-work'), workBtn);
      return;
    }

    // клик по ссылке внутри мобильного меню — закрыть меню
    if (target.closest('#mobileMenu a')) {
      closeMenu(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!dialog || !dialog.open) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepWork(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepWork(1); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isMenuOpen()) {
      closeMenu(true);
    }
  });

  window.addEventListener('scroll', onScroll, { passive: true });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900 && isMenuOpen()) closeMenu(false);
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      buildTicker();
      updateScrollState();
    }, 180);
  });

  if (window.matchMedia) {
    var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var onReduceChange = function () { buildTicker(); syncHeroOrbits(); };
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', onReduceChange);
    else if (mqReduce.addListener) mqReduce.addListener(onReduceChange);
  }

  /* ============================================================
     Старт
     ============================================================ */
  state.theme = currentTheme();
  applyTheme(state.theme, false);
  applyLanguage();
  buildTicker();
  syncHeroOrbits();
  initCounters();
  updateScrollState();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      initReveal();
      updateScrollState();
    });
  }
})();
