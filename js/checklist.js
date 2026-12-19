(function () {
  var KEY = 'pei-buyer-checklist';
  var form = document.getElementById('buyer-checklist');
  if (!form) return;

  var boxes = Array.prototype.slice.call(form.querySelectorAll('input[type="checkbox"]'));
  var meter = document.getElementById('check-meter-fill');
  var label = document.getElementById('check-progress');
  var status = document.getElementById('check-status');

  function readSaved() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function save() {
    var data = {};
    boxes.forEach(function (box) { data[box.id] = box.checked; });
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  function update() {
    var done = boxes.filter(function (box) { return box.checked; }).length;
    var pct = boxes.length ? Math.round((done / boxes.length) * 100) : 0;
    if (label) label.textContent = done + ' of ' + boxes.length + ' items ticked · ' + pct + '% complete';
    if (meter) meter.style.width = pct + '%';
    var bar = document.getElementById('check-meter');
    if (bar) bar.setAttribute('aria-valuenow', String(pct));
  }

  var saved = readSaved();
  boxes.forEach(function (box) {
    if (saved[box.id]) box.checked = true;
    box.addEventListener('change', function () {
      save();
      update();
    });
  });
  update();

  var printBtn = document.getElementById('check-print');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  var saveBtn = document.getElementById('check-save');
  if (saveBtn) saveBtn.addEventListener('click', function () {
    save();
    if (status) status.textContent = 'Checklist saved in this browser only. It is not sent to Vehicle Hub PK.';
  });

  var downloadBtn = document.getElementById('check-download');
  if (downloadBtn) downloadBtn.addEventListener('click', function () {
    var lines = ['Vehicle Hub PK used-vehicle buyer checklist', 'This checklist does not independently verify vehicle ownership or legal status.', ''];
    boxes.forEach(function (box) {
      var text = box.parentNode ? box.parentNode.textContent.replace(/\s+/g, ' ').trim() : box.id;
      lines.push((box.checked ? '[x] ' : '[ ] ') + text);
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'vehicle-hub-pk-buyer-checklist.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  var resetBtn = document.getElementById('check-reset');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    boxes.forEach(function (box) { box.checked = false; });
    try { localStorage.removeItem(KEY); } catch (e) {}
    update();
    if (status) status.textContent = 'Checklist cleared in this browser.';
  });
})();
