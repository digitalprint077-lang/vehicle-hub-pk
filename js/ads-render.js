(function () {
  var cfg = window.SITE_ADS || window.PDTG_ADS || {};
  var network = cfg.network || (cfg.enabled ? 'adsense' : '');

  function markLive(el) {
    if (el) el.classList.add('ad-live');
  }

  function loadScript(src, attrs) {
    if (!src) return null;
    if (document.querySelector('script[src="' + src + '"]')) return null;
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.setAttribute('data-cfasync', 'false');
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === true) s.setAttribute(k, '');
        else if (attrs[k] !== false && attrs[k] != null) s.setAttribute(k, attrs[k]);
      });
    }
    document.body.appendChild(s);
    return s;
  }

  function renderAdsterra() {
    var a = cfg.adsterra || {};
    if (!a.enabled) return;

    if (a.native && a.native.script && a.native.containerId) {
      var host =
        document.querySelector('[data-ad="top"]') ||
        document.querySelector('[data-ad="inarticle"]') ||
        document.querySelector('[data-ad]');
      if (host) {
        markLive(host);
        host.innerHTML = '';
        var box = document.createElement('div');
        box.id = a.native.containerId;
        host.appendChild(box);
        var native = document.createElement('script');
        native.async = true;
        native.src = a.native.script;
        native.setAttribute('data-cfasync', 'false');
        host.insertBefore(native, box);
      }
    }

    if (a.socialBar && a.socialBar.script) {
      loadScript(a.socialBar.script, { 'data-cfasync': 'false' });
    }
  }

  function renderAdsense() {
    var a = cfg.adsense || cfg;
    if (!a.enabled || !a.client) return;

    if (!document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
      var s = document.createElement('script');
      s.async = true;
      s.src =
        'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
        encodeURIComponent(a.client);
      s.crossOrigin = 'anonymous';
      document.head.appendChild(s);
    }

    function fill(el, slotId) {
      if (!el || !slotId) return;
      markLive(el);
      el.innerHTML =
        '<ins class="adsbygoogle" style="display:block" data-ad-client="' +
        a.client +
        '" data-ad-slot="' +
        slotId +
        '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {}
    }

    document.querySelectorAll('[data-ad]').forEach(function (el) {
      var key = el.getAttribute('data-ad');
      fill(el, a.slots && a.slots[key]);
    });
  }

  if (network === 'adsterra') renderAdsterra();
  else if (network === 'adsense') renderAdsense();
})();
