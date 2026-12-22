(function () {
  var cfg = window.SITE_ADS || {};
  var network = cfg.network || '';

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

  if (network === 'adsterra') renderAdsterra();
})();
