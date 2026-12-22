(function () {
  var KEY = 'pei-lang';

  var STRINGS = {
    en: {
      skip: 'Skip to content',
      home: 'Home',
      about: 'About',
      notifications: 'Notifications',
      contact: 'Contact',
      services: 'Vehicle services',
      provinces: 'Provinces',
      licence: 'Driving licence',
      guides: 'Guides',
      menu: 'Menu',
      langToUr: 'اردو',
      langToEn: 'English',
      langLabelUr: 'Switch to Urdu',
      langLabelEn: 'Switch to English',
      themeDark: 'Switch to dark mode',
      themeLight: 'Switch to light mode',
      footerServices: 'Services',
      footerProvinces: 'Provinces',
      footerGuides: 'Guides',
      footerNote: 'Official portals only',
      legalNotice: 'Guide text about fees, tax, and legal steps stays in English until a verified Urdu version is published.'
    },
    ur: {
      skip: 'مواد پر جائیں',
      home: 'ہوم',
      about: 'تعارف',
      notifications: 'اطلاعات',
      contact: 'رابطہ',
      services: 'گاڑی کی خدمات',
      provinces: 'صوبے',
      licence: 'ڈرائیونگ لائسنس',
      guides: 'رہنمائی',
      menu: 'مینو',
      langToUr: 'اردو',
      langToEn: 'English',
      langLabelUr: 'اردو میں دیکھیں',
      langLabelEn: 'انگریزی میں دیکھیں',
      themeDark: 'ڈارک موڈ',
      themeLight: 'لائٹ موڈ',
      footerServices: 'خدمات',
      footerProvinces: 'صوبے',
      footerGuides: 'رہنمائی',
      footerNote: 'صرف سرکاری پورٹل',
      legalNotice: 'فیس، ٹیکس اور قانونی مراحل کا متن انگریزی میں رہے گا جب تک تصدیق شدہ اردو ترجمہ شائع نہ ہو۔'
    }
  };

  function currentLang() {
    try {
      return localStorage.getItem(KEY) === 'ur' ? 'ur' : 'en';
    } catch (e) {
      return 'en';
    }
  }

  function applyLang(lang) {
    var next = lang === 'ur' ? 'ur' : 'en';
    var copy = STRINGS[next];
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ur' ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (copy[key]) el.textContent = copy[key];
    });

    var labelMap = {
      Home: copy.home,
      About: copy.about,
      Notifications: copy.notifications,
      Contact: copy.contact,
      'Skip to content': copy.skip,
      'Vehicle services': copy.services,
      Provinces: copy.provinces,
      'Driving licence': copy.licence,
      Guides: copy.guides
    };
    document.querySelectorAll('.nav-desktop > a, .mobile-nav > a, .skip-link, .nav-drop-btn').forEach(function (el) {
      var caret = el.querySelector('.nav-drop-caret');
      var current = (el.childNodes[0] && el.childNodes[0].nodeType === 3 ? el.childNodes[0].textContent : el.textContent) || '';
      var key = current.replace(/\s+/g, ' ').trim();
      if (!el.getAttribute('data-en-label')) el.setAttribute('data-en-label', key);
      var english = el.getAttribute('data-en-label');
      var translated = next === 'ur' ? labelMap[english] : english;
      if (!translated) return;
      if (caret) {
        el.childNodes[0].textContent = translated + ' ';
      } else {
        el.textContent = translated;
      }
    });
    document.querySelectorAll('.footer-col h3').forEach(function (el) {
      if (!el.getAttribute('data-en-label')) el.setAttribute('data-en-label', el.textContent.trim());
      var english = el.getAttribute('data-en-label');
      var map = { Services: copy.footerServices, Provinces: copy.footerProvinces, Guides: copy.footerGuides };
      el.textContent = next === 'ur' ? (map[english] || english) : english;
    });

    document.querySelectorAll('.lang-toggle').forEach(function (btn) {
      var urdu = next === 'ur';
      btn.textContent = urdu ? copy.langToEn : copy.langToUr;
      btn.setAttribute('aria-pressed', urdu ? 'true' : 'false');
      btn.setAttribute('aria-label', urdu ? copy.langLabelEn : copy.langLabelUr);
      btn.title = urdu ? 'English' : 'اردو';
    });

    var toggle = document.getElementById('nav-toggle');
    if (toggle) toggle.setAttribute('aria-label', copy.menu);

    document.querySelectorAll('.theme-toggle').forEach(function (btn) {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-label', dark ? copy.themeLight : copy.themeDark);
    });

    var notice = document.getElementById('lang-legal-note');
    if (notice) {
      notice.hidden = next !== 'ur';
      notice.textContent = copy.legalNotice;
    }
  }

  function setLang(lang) {
    var next = lang === 'ur' ? 'ur' : 'en';
    try { localStorage.setItem(KEY, next); } catch (e) {}
    applyLang(next);
  }

  applyLang(currentLang());

  document.querySelectorAll('.lang-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setLang(currentLang() === 'ur' ? 'en' : 'ur');
    });
  });

  window.PEI = window.PEI || {};
  window.PEI.applyLang = function () { applyLang(currentLang()); };
})();
