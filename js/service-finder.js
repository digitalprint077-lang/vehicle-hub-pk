(function () {
  var form = document.getElementById('service-finder');
  if (!form) return;

  var results = document.getElementById('finder-results');
  var categoryWrap = document.getElementById('finder-category-wrap');
  var taskSelect = form.task;

  var REGIONS = {
    punjab: 'Punjab',
    sindh: 'Sindh',
    kpk: 'Khyber Pakhtunkhwa',
    islamabad: 'Islamabad',
    balochistan: 'Balochistan',
    gilgit: 'Gilgit-Baltistan',
    ajk: 'Azad Kashmir'
  };

  var TASKS = {
    verify: 'Vehicle verification',
    tax: 'Token tax',
    licence: 'Driving licence',
    challan: 'E-Challan',
    card: 'Smart card'
  };

  var ROUTES = {
    punjab: {
      verify: {
        guide: 'guides/vehicle-verification.html#punjab',
        official: [{ href: 'https://mtmis.excise.punjab.gov.pk/', label: 'Punjab MTMIS' }]
      },
      tax: {
        guide: 'guides/token-tax.html#punjab',
        official: [
          { href: 'https://mtmis.excise.punjab.gov.pk/', label: 'Check on MTMIS' },
          { href: 'https://epay.punjab.gov.pk/', label: 'e-Pay Punjab' }
        ]
      },
      licence: {
        guide: 'guides/driving-licence.html#punjab',
        official: [{ href: 'https://dlims.punjab.gov.pk/verify', label: 'Punjab DLIMS verify' }]
      },
      challan: {
        guide: 'guides/e-challan.html#punjab',
        official: [{ href: 'https://epay.punjab.gov.pk/', label: 'e-Pay Punjab' }]
      },
      card: {
        guide: 'guides/smart-card.html#punjab',
        official: [
          { href: 'https://vrcentpunjab.com/', label: 'E-Smart Card portal' },
          { href: 'https://ep.gov.pk/track.asp', label: 'Track smart card' }
        ]
      }
    },
    sindh: {
      verify: {
        guide: 'guides/vehicle-verification.html#sindh',
        official: [{ href: 'https://excise.gos.pk/vehicle/vehicle_search', label: 'Sindh vehicle search' }]
      },
      tax: {
        guide: 'guides/token-tax.html#sindh',
        official: [{ href: 'https://taxportal.excise.gos.pk/home/quick_pay', label: 'Sindh token tax quick pay' }]
      },
      licence: {
        guide: 'guides/driving-licence.html#sindh',
        official: [{ href: 'https://www.dlimssindh.com/verify', label: 'Sindh DLIMS verify' }]
      },
      challan: {
        guide: 'guides/e-challan.html#sindh',
        note: 'This site does not list a Sindh traffic e-challan URL. Vehicle and tax checks stay on excise.gos.pk.',
        official: [{ href: 'https://excise.gos.pk/', label: 'Sindh Excise' }]
      },
      card: {
        guide: 'guides/smart-card.html#sindh',
        note: 'Sindh does not have a separate VRC site listed here. Registration checks use Sindh vehicle search.',
        official: [{ href: 'https://excise.gos.pk/vehicle/vehicle_search', label: 'Sindh vehicle search' }]
      }
    },
    kpk: {
      verify: {
        guide: 'guides/vehicle-verification.html#kpk',
        note: 'This site does not list a KPK vehicle-ownership search. For a driving licence, use the KPK licence guide.',
        official: []
      },
      tax: {
        guide: 'guides/token-tax.html#kpk',
        note: 'This site does not list a KPK token-tax payment URL.',
        official: []
      },
      licence: {
        guide: 'guides/driving-licence.html#kpk',
        official: [{ href: 'https://dastakappecitizenkp.pk/', label: 'KPK citizen licence portal' }]
      },
      challan: {
        guide: 'guides/e-challan.html#kpk',
        note: 'No KPK e-challan URL is listed here.',
        official: []
      },
      card: {
        guide: 'guides/smart-card.html#kpk',
        note: 'No KPK vehicle smart-card tracker is listed.',
        official: []
      }
    },
    islamabad: {
      verify: {
        guide: 'guides/vehicle-verification.html#islamabad',
        official: [
          { href: 'https://islamabadexcise.gov.pk/', label: 'Islamabad Excise' },
          { href: 'https://portal.islamabadexcise.gov.pk:883/custom-login?callbackUrl=https%3A%2F%2Fportal.islamabadexcise.gov.pk%3A3001%2Fauth%2Fcallback%3Fredirect%3D%2F', label: 'Vehicle detail check' }
        ]
      },
      tax: {
        guide: 'guides/token-tax.html#islamabad',
        note: 'This site does not list a separate Islamabad e-Pay link.',
        official: [{ href: 'https://islamabadexcise.gov.pk/', label: 'Islamabad Excise' }]
      },
      licence: {
        guide: 'guides/driving-licence.html#islamabad',
        official: [{ href: 'https://dlims.islamabadpolice.gov.pk/verify-license-information', label: 'Islamabad ITP verify' }]
      },
      challan: {
        guide: 'guides/e-challan.html#islamabad',
        official: [{ href: 'http://58.65.189.226:8080/DSonline/Public/VEH/CHDETAIL/REQCHALLAN.php', label: 'Islamabad challan verification' }]
      },
      card: {
        guide: 'guides/smart-card.html#islamabad',
        official: [{ href: 'http://58.65.189.226:8081/etd-online-be/reqcard.php', label: 'Islamabad smart card status' }]
      }
    },
    balochistan: {
      verify: {
        guide: 'guides/vehicle-verification.html#balochistan',
        official: [{ href: 'https://etanb.com/vehicle-verification/', label: 'Balochistan vehicle verification' }]
      },
      tax: {
        guide: 'guides/token-tax.html#balochistan',
        official: [{ href: 'https://taxes.excise.gob.pk/', label: 'Balochistan tax payment' }]
      },
      licence: {
        guide: 'guides/driving-licence.html#balochistan',
        official: [{ href: 'https://qtp.gob.pk/driving/verfication', label: 'Balochistan licence verify' }]
      },
      challan: {
        guide: 'guides/e-challan.html#balochistan',
        note: 'This site does not list a separate Balochistan camera-challan pay link.',
        official: [{ href: 'https://qtp.gob.pk/', label: 'Quetta Traffic Police' }]
      },
      card: {
        guide: 'guides/smart-card.html#balochistan',
        note: 'Balochistan Excise shows smart card verification as under process. There is no live status URL on this site yet.',
        official: [{ href: 'https://excise.balochistan.gov.pk/', label: 'Balochistan Excise' }]
      }
    },
    gilgit: {
      verify: {
        guide: 'guides/vehicle-verification.html#gilgit',
        official: [{ href: 'https://gbexcise.gov.pk/vehicle-search/', label: 'GB vehicle search' }]
      },
      tax: {
        guide: 'guides/token-tax.html#gilgit',
        note: 'This site does not list a separate quick-pay address for GB.',
        official: [{ href: 'https://gbexcise.gov.pk/', label: 'GB Excise' }]
      },
      licence: {
        guide: 'guides/driving-licence.html#gilgit',
        official: [{ href: 'https://dlmis.gbp.gov.pk/verify/', label: 'Gilgit DLMIS verify' }]
      },
      challan: {
        guide: 'guides/e-challan.html#gilgit',
        note: 'No GB challan tool is listed here.',
        official: [{ href: 'https://gbexcise.gov.pk/vehicle-search/', label: 'GB vehicle search' }]
      },
      card: {
        guide: 'guides/smart-card.html#gilgit',
        note: 'No separate GB smart-card tracker is listed.',
        official: [{ href: 'https://gbexcise.gov.pk/', label: 'GB Excise' }]
      }
    },
    ajk: {
      verify: ajkResult(),
      tax: ajkResult(),
      licence: ajkResult(),
      challan: ajkResult(),
      card: ajkResult()
    }
  };

  function ajkResult() {
    return {
      guide: 'guides/districts.html',
      note: 'Azad Kashmir districts are listed for plate and name lookup only. This site does not list an Azad Kashmir Excise portal.',
      official: []
    };
  }

  function categoryNote(task, category) {
    if (!category) return '';
    if (task === 'licence') {
      return 'The official licence steps on this site tell you to choose the vehicle category, such as bike or car, on the government portal.';
    }
    if (task === 'tax' && category === 'motorcycle') {
      return 'Many motorcycles have lifetime token treatment at registration, but still verify the record before you buy.';
    }
    if (task === 'tax' && category === 'car') {
      return 'Many cars pay token tax on a periodic schedule. Confirm the current rule for the vehicle on the official portal.';
    }
    return '';
  }

  function categoryRelevant(task) {
    return task === 'licence' || task === 'tax';
  }

  function syncCategory() {
    var show = categoryRelevant(taskSelect.value);
    categoryWrap.hidden = !show;
    if (!show) form.category.value = '';
  }

  function linkHtml(href, label, external) {
    var extra = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return '<a class="btn' + (external ? ' ghost' : '') + '" href="' + href + '"' + extra + '>' + label + '</a>';
  }

  function render(region, task, category) {
    var route = ROUTES[region] && ROUTES[region][task];
    if (!route || !results) return;
    var html = '<p class="finder-results-kicker">' + REGIONS[region] + ' · ' + TASKS[task] + '</p>';
    html += '<h3>Matching guide and official links</h3>';
    if (route.note) html += '<p>' + route.note + '</p>';
    var note = categoryNote(task, category);
    if (note) html += '<p>' + note + '</p>';
    html += '<div class="finder-results-actions">';
    html += linkHtml(route.guide, 'Open the guide', false);
    (route.official || []).forEach(function (item) {
      html += linkHtml(item.href, item.label, true);
    });
    html += '</div>';
    results.innerHTML = html;
    results.hidden = false;
  }

  taskSelect.addEventListener('change', syncCategory);
  syncCategory();

  form.addEventListener('submit', function (e) {
    var region = form.region.value;
    var task = form.task.value;
    if (!region || !task) return;
    e.preventDefault();
    render(region, task, form.category.value);
  });
})();
