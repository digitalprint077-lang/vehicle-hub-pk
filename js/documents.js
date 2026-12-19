(function () {
  var input = document.getElementById('doc-search');
  var province = document.getElementById('doc-province');
  var procedure = document.getElementById('doc-procedure');
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-doc-card]'));
  var empty = document.getElementById('doc-empty');
  if (!input || !cards.length) return;

  function matches(card) {
    var q = (input.value || '').trim().toLowerCase();
    var p = province ? province.value : '';
    var proc = procedure ? procedure.value : '';
    var text = (card.getAttribute('data-search') || card.textContent || '').toLowerCase();
    var provinces = (card.getAttribute('data-provinces') || '').split(/\s+/);
    var procedures = (card.getAttribute('data-procedures') || '').split(/\s+/);
    if (q && text.indexOf(q) === -1) return false;
    if (p && provinces.indexOf(p) === -1 && provinces.indexOf('all') === -1) return false;
    if (proc && procedures.indexOf(proc) === -1 && procedures.indexOf('all') === -1) return false;
    return true;
  }

  function filter() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) shown += 1;
    });
    if (empty) empty.hidden = shown !== 0;
  }

  input.addEventListener('input', filter);
  if (province) province.addEventListener('change', filter);
  if (procedure) procedure.addEventListener('change', filter);
  filter();
})();
