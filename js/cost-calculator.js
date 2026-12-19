(function () {
  var form = document.getElementById('cost-calculator');
  var result = document.getElementById('calc-result');
  if (!form || !result) return;

  var UNVERIFIED = 'Fee information not currently verified. Check the official portal.';
  var VERIFIED = '19 December 2026';

  var SOURCES = {
    punjabTax: { href: 'https://excise.punjab.gov.pk/motorvehicle_tax', label: 'Punjab motor vehicle tax rates' },
    punjabReg: { href: 'https://excise.punjab.gov.pk/vehicle_registration', label: 'Punjab registration and transfer page' },
    punjabCalc: { href: 'https://excise.punjab.gov.pk/motortax', label: 'Punjab official tax calculator' },
    sindh: { href: 'https://www.excise.gos.pk/motor-vehicle-tax', label: 'Sindh motor vehicle tax page' },
    sindhCalc: { href: 'https://excise.gos.pk/online_services/online_tax_calculator/', label: 'Sindh online tax calculator' },
    kpkFees: { href: 'https://www.kpexcise.gov.pk/new/mvtax/', label: 'KPK motor vehicle tax page' },
    kpkAct: { href: 'https://kpcode.kp.gov.pk/uploads/THE_KHYBER_PAKHTUNKHWA_FINANCE_ACT_2025.pdf', label: 'Khyber Pakhtunkhwa Finance Act, 2025' },
    baloch: { href: 'https://excise.balochistan.gov.pk/wp-content/uploads/2026/01/mvtx.pdf', label: 'Balochistan motor vehicle tax schedule' },
    balochPay: { href: 'https://taxes.excise.gob.pk/', label: 'Balochistan tax payment portal' },
    islamabad: { href: 'https://islamabadexcise.gov.pk/', label: 'Islamabad Excise' },
    gb: { href: 'https://gbexcise.gov.pk/taxes/', label: 'Gilgit-Baltistan Excise taxes page' }
  };

  function money(n) {
    return 'PKR ' + Math.round(n).toLocaleString('en-PK');
  }

  function num(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n : NaN;
  }

  function linkList(keys) {
    return keys.map(function (key) {
      var item = SOURCES[key];
      return '<a href="' + item.href + '" target="_blank" rel="noopener noreferrer">' + item.label + '</a>';
    }).join(' · ');
  }

  function unverified(reason, keys) {
    return {
      ok: false,
      html: '<p class="unverified">' + UNVERIFIED + '</p>' +
        (reason ? '<p>' + reason + '</p>' : '') +
        '<p class="source-note">Sources checked on ' + VERIFIED + ': ' + linkList(keys) + '</p>'
    };
  }

  function done(lines, total, note, keys) {
    var rows = lines.map(function (line) {
      return '<tr><td>' + line.label + '</td><td>' + line.amount + '</td><td>' + line.basis + '</td></tr>';
    }).join('');
    return {
      ok: true,
      html: '<h2>Estimate breakdown</h2>' +
        '<p>This is an estimate from the published schedule. It is not an official quotation.</p>' +
        '<div class="table-scroll"><table><thead><tr><th>Item</th><th>Amount</th><th>Schedule basis</th></tr></thead><tbody>' +
        rows +
        '<tr><td><strong>Estimated total of listed lines</strong></td><td><strong>' + money(total) + '</strong></td><td>Other taxes or fees on the official schedule may still apply.</td></tr>' +
        '</tbody></table></div>' +
        (note ? '<p>' + note + '</p>' : '') +
        '<p class="source-note">Last verified ' + VERIFIED + '. Confirm the payable amount on the official portal: ' + linkList(keys) + '</p>'
    };
  }

  function punjabRegistration(category, cc, value) {
    if (category === 'motorcycle') {
      if (!(cc > 0)) return null;
      if (cc <= 70) return { amount: 1000, basis: 'Motorcycle / scooter up to 70 cc: PKR 1,000' };
      if (cc <= 100) return { amount: 1500, basis: 'Motorcycle / scooter 71 to 100 cc: PKR 1,500' };
      if (cc <= 125) return { amount: 2000, basis: 'Motorcycle / scooter 101 to 125 cc: PKR 2,000' };
      if (cc <= 150) return { amount: 2500, basis: 'Motorcycle / scooter 126 to 150 cc: PKR 2,500' };
      if (!(value > 0)) return { needValue: true };
      return { amount: value * 0.02, basis: 'Motorcycle / scooter above 150 cc: 2% of vehicle value' };
    }
    if (category === 'car' || category === 'van' || category === 'pickup') {
      if (!(cc > 0) || !(value > 0)) return { needValue: !(value > 0), needCc: !(cc > 0) };
      if (cc <= 1000) return { amount: value * 0.01, basis: 'Other vehicles not exceeding 1000 cc: 1% of value' };
      if (cc <= 2000) return { amount: value * 0.02, basis: 'Other vehicles exceeding 1000 cc but not more than 2000 cc: 2% of value' };
      return { amount: value * 0.04, basis: 'Other vehicles exceeding 2000 cc: 4% of value' };
    }
    return null;
  }

  function punjabToken(category, cc, value, status) {
    if (category === 'motorcycle') {
      if (status !== 'new') {
        return unverified('The Punjab page lists motorcycle token tax at the time of registration as 1,500. It does not list a separate annual motorcycle amount on the table checked.', ['punjabTax', 'punjabCalc']);
      }
      return done(
        [{ label: 'Token tax at registration', amount: money(1500), basis: 'Motor cycle at time of registration, Token Tax MVT 2026-27 column: 1500' }],
        1500,
        'The same official table also lists a professional tax of 200 for this row. That amount is not included here.',
        ['punjabTax', 'punjabCalc']
      );
    }
    if (category !== 'car') {
      return unverified('This tool calculates Punjab token tax only for the motorcycle and motor-car rows that were readable on the official table.', ['punjabTax', 'punjabCalc']);
    }
    if (!(cc > 0)) return { needCc: true };
    if (cc === 1000) {
      return done(
        [{ label: 'Token tax, 2026-27 column', amount: money(20000), basis: 'Motor Cars 1000 CC, Token Tax MVT 2026-27: 20000' }],
        20000,
        'The official row is labelled “Motor Cars 1000 CC”. This tool does not treat that figure as applying to a different engine size. Income tax and professional tax on the same table are not included.',
        ['punjabTax', 'punjabCalc']
      );
    }
    if (cc > 1000 && cc <= 2000) {
      if (!(value > 0)) return { needValue: true };
      var amount = value * 0.003;
      return done(
        [{ label: 'Token tax, 2026-27 column', amount: money(amount), basis: '1001 to 2000 cc rows share the 2026-27 cell: 0.3% of invoice price' }],
        amount,
        'The official table uses a merged 2026-27 cell for these engine bands. Income tax and professional tax are listed in separate columns and are not included.',
        ['punjabTax', 'punjabCalc']
      );
    }
    if (cc > 2000) {
      if (!(value > 0)) return { needValue: true };
      var high = value * 0.004;
      return done(
        [{ label: 'Token tax, 2026-27 column', amount: money(high), basis: '2001 to 2500 cc and 2500 above share the 2026-27 cell: 0.4% of invoice price' }],
        high,
        'Income tax and professional tax on the same table are not included.',
        ['punjabTax', 'punjabCalc']
      );
    }
    return unverified('The Punjab table checked lists “Motor Cars 1000 CC” and then bands from 1001 cc. It does not list a separate row for this engine size.', ['punjabTax', 'punjabCalc']);
  }

  function sindhRegistration(category, cc, value) {
    if (!(value > 0) && category !== 'other') return { needValue: true };
    if (category === 'motorcycle') {
      if (!(cc > 0)) return { needCc: true };
      var motoRate = cc <= 149 ? 0.01 : 0.02;
      return { amount: value * motoRate, basis: cc <= 149 ? 'Motorcycles and scooters up to 149 cc: 1% of vehicle value' : 'Motorcycles and scooters 150 cc and above: 2% of vehicle value' };
    }
    if (category === 'car') {
      if (!(cc > 0)) return { needCc: true };
      var rate = 0.01;
      var basis = 'Cars and jeeps up to 1000 cc: 1% of vehicle value';
      if (cc > 2500) { rate = 0.05; basis = 'Cars and jeeps above 2500 cc: 5% of vehicle value'; }
      else if (cc > 1300) { rate = 0.0225; basis = 'Cars and jeeps above 1300 cc and up to 2500 cc: 2.25% of vehicle value'; }
      else if (cc > 1000) { rate = 0.0125; basis = 'Cars and jeeps above 1000 cc and up to 1300 cc: 1.25% of vehicle value'; }
      return { amount: value * rate, basis: basis };
    }
    return null;
  }

  function sindhTransfer(category, cc) {
    if (category === 'motorcycle') return { amount: 500, basis: 'Motorcycle or scooter transfer fee: Rs. 500' };
    if (category === 'car') {
      if (!(cc > 0)) return { needCc: true };
      if (cc <= 800) return { amount: 1600, basis: 'Cars and jeeps up to 800 cc: Rs. 1,600' };
      if (cc <= 1500) return { amount: 2000, basis: 'Cars and jeeps from 801 cc to 1500 cc: Rs. 2,000' };
      if (cc <= 2000) return { amount: 3000, basis: 'Cars and jeeps from 1501 cc to 2000 cc: Rs. 3,000' };
      if (cc <= 3000) return { amount: 5000, basis: 'Cars and jeeps from 2001 cc to 3000 cc: Rs. 5,000' };
      return { amount: 7000, basis: 'Cars and jeeps above 3000 cc: Rs. 7,000' };
    }
    return null;
  }

  function kpkRegistration(category, cc, value) {
    if (category === 'motorcycle') {
      if (!(value > 0)) return { needValue: true };
      return { amount: value * 0.01, basis: 'Motor cycle / scooters: 1% of the value of the vehicle' };
    }
    if (category === 'car' || category === 'van' || category === 'pickup') {
      if (!(cc > 0) || !(value > 0)) return { needValue: !(value > 0), needCc: !(cc > 0) };
      if (cc === 1300) return { overlap: 'The KPK registration table lists both “upto 1300 cc” and “from 1300 cc to 2500”. This tool does not choose a rate for exactly 1300 cc.' };
      if (cc < 1300) return { amount: value * 0.01, basis: 'Cars, jeeps, vans and pickups up to 1300 cc: 1% of value' };
      if (cc <= 2500) return { amount: value * 0.02, basis: 'Cars, jeeps, vans and pickups from 1300 cc to 2500 cc: 2% of value' };
      return { amount: value * 0.04, basis: 'Cars, jeeps, vans and pickups above 2500 cc: 4% of value' };
    }
    return null;
  }

  function kpkToken(category, cc) {
    if (category === 'motorcycle') {
      return done(
        [{ label: 'Token tax', amount: money(2500), basis: 'Motor cycle / Scooter: Rs. 2500/- for life time' }],
        2500,
        'The schedule column is headed “Annual Rate of TAX”, and the motorcycle row itself says “for life time”.',
        ['kpkAct', 'kpkFees']
      );
    }
    if (category === 'car' || category === 'pickup' || category === 'van') {
      if (!(cc > 0)) return { needCc: true };
      var amount = 2000;
      var basis = 'Private motor vehicles up to 6 seats, engine not exceeding 1000 cc: Rs. 2000/-';
      if (cc > 2500) { amount = 8000; basis = 'Private motor vehicles up to 6 seats, engine exceeding 2500 cc: Rs. 8000/-'; }
      else if (cc > 1500) { amount = 5000; basis = 'Private motor vehicles up to 6 seats, engine exceeding 1500 cc but not exceeding 2500 cc: Rs. 5000/-'; }
      else if (cc > 1300) { amount = 4000; basis = 'Private motor vehicles up to 6 seats, engine exceeding 1300 cc but not exceeding 1500 cc: Rs. 4000/-'; }
      else if (cc > 1000) { amount = 3000; basis = 'Private motor vehicles up to 6 seats, engine exceeding 1000 cc but not exceeding 1300 cc: Rs. 3000/-'; }
      return done(
        [{ label: 'Token tax', amount: money(amount), basis: basis }],
        amount,
        'This uses the private-vehicle rows for seating capacity up to 6 persons. Vehicles with more than 6 seats are listed at Rs. 1500/- per seat and are not calculated here.',
        ['kpkAct', 'kpkFees']
      );
    }
    return unverified('This tool calculates Khyber Pakhtunkhwa token tax only for the motorcycle and private car, pickup, and van rows confirmed in the Finance Act schedule.', ['kpkAct', 'kpkFees']);
  }

  function balochBand(cc) {
    if (cc <= 660) return { annual: 1000, life: [10500, 9500, 8500], label: 'Cars and jeeps up to 660 cc' };
    if (cc <= 1000) return { annual: 1100, life: [12000, 11000, 10000], label: 'Cars and jeeps 661–1000 cc' };
    if (cc <= 1500) return { annual: 1400, life: [17000, 15000, 13000], label: 'Cars and jeeps 1001–1500 cc' };
    if (cc <= 2000) return { annual: 1700, life: [20000, 18000, 16000], label: 'Cars and jeeps 1501–2000 cc' };
    return { annual: 2000, life: [24000, 22000, 18000], label: 'Cars and jeeps above 2000 cc' };
  }

  function balochVanBand(cc) {
    if (cc <= 660) return { annual: 1000, life: [10500, 9500, 8500], label: 'Vans and station wagons up to 660 cc' };
    if (cc <= 1000) return { annual: 1100, life: [12000, 11000, 10000], label: 'Vans and station wagons 661–1000 cc' };
    if (cc <= 1500) return { annual: 1400, life: [17000, 15000, 13000], label: 'Vans and station wagons 1001–1500 cc' };
    if (cc <= 2000) return { annual: 1700, life: [20000, 18000, 16000], label: 'Vans and station wagons 1501–2000 cc' };
    return { annual: 2000, life: [24000, 22000, 18000], label: 'Vans and station wagons above 2000 cc' };
  }

  function lifeIndex(status) {
    if (status === 'new' || status === 'under5') return 0;
    if (status === '5to10') return 1;
    if (status === 'over10') return 2;
    return -1;
  }

  function balochToken(category, cc, status, payMode) {
    if (category === 'motorcycle') {
      return done(
        [{ label: 'Token tax', amount: money(1500), basis: 'Motorcycle / Scooter: Rs. 1,500/- lifetime' }],
        1500,
        'Taxes on the Balochistan schedule are stated as w.e.f. 1 July 2025.',
        ['baloch', 'balochPay']
      );
    }
    if (category === 'pickup') {
      return done(
        [{ label: 'Token tax', amount: money(2000), basis: 'Pickups / Delivery Vans: Rs. 2000/- per year' }],
        2000,
        'Taxes on the Balochistan schedule are stated as w.e.f. 1 July 2025.',
        ['baloch', 'balochPay']
      );
    }
    if (category !== 'car' && category !== 'van') {
      return unverified('This tool calculates Balochistan token tax for motorcycles, cars and jeeps, vans, and pickups listed on the official schedule.', ['baloch', 'balochPay']);
    }
    if (!(cc > 0)) return { needCc: true };
    var band = category === 'van' ? balochVanBand(cc) : balochBand(cc);
    if (payMode === 'annual') {
      return done(
        [{ label: 'Annual token tax', amount: money(band.annual), basis: band.label + ': Rs. ' + band.annual.toLocaleString('en-PK') + ' / year' }],
        band.annual,
        'The schedule also lists lifetime amounts. Choose lifetime only if that is the payment you intend to confirm on the official portal.',
        ['baloch', 'balochPay']
      );
    }
    var idx = lifeIndex(status);
    if (idx < 0) {
      return unverified('Lifetime token tax on the Balochistan schedule depends on registration age. Choose a registration status, or choose the annual amount.', ['baloch']);
    }
    var life = band.life[idx];
    return done(
      [{ label: 'Lifetime token tax', amount: money(life), basis: band.label + ', lifetime band for the selected registration age: Rs. ' + life.toLocaleString('en-PK') }],
      life,
      'Lifetime bands on the schedule are: new registration or not completed 5 years; completed 5 to 10 years; completed above 10 years.',
      ['baloch', 'balochPay']
    );
  }

  function balochRegistration(category, cc, value) {
    if (!(value > 0)) return { needValue: true };
    if (category === 'motorcycle') return { amount: value * 0.01, basis: 'Motor cycle registration fee: 1% of value. Fees w.e.f. 15/5/2025.' };
    if (category === 'car') {
      if (!(cc > 0)) return { needCc: true };
      if (cc === 1500) return { overlap: 'The Balochistan fee schedule lists both “upto 1500cc” at 1% and “1500cc & above” at 1.25%. This tool does not choose a rate for exactly 1500 cc.' };
      if (cc < 1500) return { amount: value * 0.01, basis: 'Cars & Jeeps up to 1500 cc: 1% of the value' };
      return { amount: value * 0.0125, basis: 'Cars & Jeeps 1500 cc and above: 1.25% of the value' };
    }
    if (category === 'pickup') return { amount: value * 0.0125, basis: 'Pick ups: 1.25% of value' };
    if (category === 'van') return { amount: value * 0.0125, basis: 'Vans & Station wagon: 1.25% of value' };
    return null;
  }

  function balochTransfer(category) {
    if (category === 'motorcycle') return { amount: 250, basis: 'Transfer fee, motorcycles: Rs. 250/-' };
    if (category === 'car' || category === 'van' || category === 'pickup') {
      return { amount: 1000, basis: 'Transfer fee, light vehicles: Rs. 1000/- . The schedule uses “light vehicles” and does not rename that row as car, van, or pickup.' };
    }
    return null;
  }

  function needInputs(flags) {
    var missing = [];
    if (flags.needCc) missing.push('engine capacity');
    if (flags.needValue) missing.push('vehicle value');
    result.innerHTML = '<p>Enter ' + missing.join(' and ') + ' to use the published schedule for this choice.</p>';
  }

  function calculate(data) {
    var region = data.region;
    var category = data.category;
    var cc = num(data.cc);
    var value = num(data.value);
    var status = data.status;
    var tx = data.transaction;
    var payMode = data.payMode;

    if (region === 'islamabad') return unverified('Islamabad Excise publishes its own portal. A current fee schedule was not confirmed for this tool.', ['islamabad']);
    if (region === 'gilgit') return unverified('The Gilgit-Baltistan taxes page says the department collects token tax. It does not publish a rate table.', ['gb']);

    if (tx === 'transfer' && region === 'punjab') {
      return unverified('Two Punjab Excise pages list different transfer fees. This tool does not choose between them.', ['punjabReg', 'punjabTax', 'punjabCalc']);
    }

    if (tx === 'token' && region === 'sindh') {
      return unverified('The Sindh motor vehicle tax page checked lists registration and transfer fees. It does not list token-tax amounts.', ['sindh', 'sindhCalc']);
    }

    if (tx === 'transfer' && region === 'kpk') {
      return unverified('The Khyber Pakhtunkhwa pages checked list registration fees and token-tax rates. They do not list a transfer-fee amount.', ['kpkFees', 'kpkAct']);
    }

    if (tx === 'token' && region === 'punjab') return punjabToken(category, cc, value, status);
    if (tx === 'token' && region === 'kpk') return kpkToken(category, cc);
    if (tx === 'token' && region === 'balochistan') return balochToken(category, cc, status, payMode);

    var line = null;
    var keys = [];
    if (tx === 'registration' && region === 'punjab') { line = punjabRegistration(category, cc, value); keys = ['punjabReg', 'punjabTax']; }
    if (tx === 'registration' && region === 'sindh') { line = sindhRegistration(category, cc, value); keys = ['sindh']; }
    if (tx === 'registration' && region === 'kpk') { line = kpkRegistration(category, cc, value); keys = ['kpkFees']; }
    if (tx === 'registration' && region === 'balochistan') { line = balochRegistration(category, cc, value); keys = ['baloch']; }
    if (tx === 'transfer' && region === 'sindh') { line = sindhTransfer(category, cc); keys = ['sindh']; }
    if (tx === 'transfer' && region === 'balochistan') { line = balochTransfer(category); keys = ['baloch']; }

    if (line && (line.needCc || line.needValue)) return line;
    if (line && line.overlap) return unverified(line.overlap, keys);
    if (!line) return unverified('The selected category is outside the schedule rows this tool can apply without guessing.', keys.length ? keys : ['punjabCalc']);

    var note = 'Only the fee line named above is included.';
    if (tx === 'registration' && region === 'punjab') note = 'Withholding tax, token tax, number plates, and other charges on the Punjab pages are not included in this registration-fee line.';
    if (tx === 'registration' && region === 'kpk') note = 'The KPK page also lists advance tax, plate packages, and late-registration penalties. Those are not included in this registration-fee line.';
    if (tx === 'registration' && region === 'sindh') note = 'The Sindh page says charges can depend on type, value, engine capacity, registration status, and transaction date.';
    if (tx === 'transfer' && region === 'balochistan' && category !== 'motorcycle') note = 'Heavy-vehicle transfer fee on the same schedule is Rs. 2000/-. This result uses the light-vehicle row. Confirm the vehicle class on the official schedule.';
    return done([{ label: tx === 'transfer' ? 'Transfer fee' : 'Registration fee', amount: money(line.amount), basis: line.basis }], line.amount, note, keys);
  }

  function syncFields() {
    var tx = form.transaction.value;
    var region = form.region.value;
    var payWrap = document.getElementById('calc-paymode-wrap');
    if (payWrap) payWrap.hidden = !(tx === 'token' && region === 'balochistan');
  }

  form.transaction.addEventListener('change', syncFields);
  form.region.addEventListener('change', syncFields);
  syncFields();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {
      region: form.region.value,
      category: form.category.value,
      cc: form.cc.value,
      value: form.value.value,
      status: form.status.value,
      transaction: form.transaction.value,
      payMode: form.payMode ? form.payMode.value : 'annual'
    };
    syncFields();
    if (!data.region || !data.category || !data.status || !data.transaction) {
      result.innerHTML = '<p>Choose province, category, registration status, and transaction type.</p>';
      return;
    }
    var output = calculate(data);
    if (output && (output.needCc || output.needValue)) {
      needInputs(output);
      return;
    }
    result.innerHTML = output.html;
    result.hidden = false;
  });
})();
