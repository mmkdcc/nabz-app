/* پنل تنظیمات + دکمه اشتراک‌گذاری — در همه صفحات تزریق می‌شود */
(function () {
  'use strict';
  if (typeof document === 'undefined' || !window.WXS) return;
  var esc = window.UI ? UI.esc : function (s) { return String(s); };

  function row(label, control, hint) {
    return '<div class="set-row"><div class="set-lbl">' + label +
      (hint ? '<small>' + hint + '</small>' : '') + '</div>' + control + '</div>';
  }
  function seg(name, options, value) {
    return '<div class="seg" role="radiogroup" aria-label="' + name + '">' + options.map(function (o) {
      return '<button type="button" class="seg-btn' + (o[0] === value ? ' on' : '') +
        '" data-seg="' + name + '" data-val="' + o[0] + '" role="radio" aria-checked="' + (o[0] === value) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function toggle(name, on) {
    return '<button type="button" class="switch' + (on ? ' on' : '') + '" data-toggle="' + name +
      '" role="switch" aria-checked="' + !!on + '" aria-label="' + name + '"><i></i></button>';
  }
  function num(name, value, min, max, unit) {
    return '<span class="num-in"><input type="number" inputmode="numeric" data-num="' + name +
      '" value="' + value + '" min="' + min + '" max="' + max + '"><small>' + unit + '</small></span>';
  }

  function build() {
    var s = WXS.store.get(), n = s.notify;
    var perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
    var html = '<div class="sheet-back" id="setBack" hidden><div class="sheet" role="dialog" aria-modal="true" aria-label="تنظیمات">' +
      '<div class="sheet-head"><h2>تنظیمات</h2><button type="button" class="sheet-x" id="setClose" aria-label="بستن">✕</button></div>' +
      '<div class="sheet-body">' +
      '<h3>ظاهر و واحدها</h3>' +
      row('تم', seg('theme', [['auto', 'خودکار'], ['light', 'روشن'], ['dark', 'تیره']], s.theme)) +
      row('واحد دما', seg('tempUnit', [['c', 'سانتی‌گراد'], ['f', 'فارنهایت']], s.tempUnit)) +
      row('واحد باد', seg('windUnit', [['kmh', 'km/h'], ['ms', 'm/s'], ['mph', 'mph']], s.windUnit)) +
      row('شهر پیش‌فرض', '<button type="button" class="mini-btn" id="setDefaultCity">' +
        (s.defaultCity ? esc(s.defaultCity.n) : 'شهری پین نشده') + ' — تغییر</button>',
        'شهر فعلی این صفحه به‌عنوان پیش‌فرض ذخیره می‌شود') +
      '<h3>اعلان‌های آب‌وهوا</h3>' +
      row('اعلان‌ها فعال', toggle('notify.enabled', n.enabled),
        perm === 'granted' ? 'مجوز مرورگر داده شده است' :
        perm === 'denied' ? 'مجوز در مرورگر رد شده؛ از تنظیمات مرورگر فعالش کن' :
        'با فعال کردن، مرورگر اجازه اعلان می‌خواهد') +
      row('باران', toggle('notify.rain', n.rain)) +
      row('آستانه احتمال بارش', num('notify.rainProb', n.rainProb, 10, 100, '٪')) +
      row('برف', toggle('notify.snow', n.snow)) +
      row('رعدوبرق', toggle('notify.storm', n.storm)) +
      row('باد شدید', toggle('notify.wind', n.wind)) +
      row('آستانه تندباد', num('notify.windKmh', n.windKmh, 20, 150, 'km/h')) +
      row('گرمای شدید', toggle('notify.heat', n.heat)) +
      row('آستانه گرما', num('notify.heatC', n.heatC, 25, 50, '°')) +
      row('سرمای شدید', toggle('notify.cold', n.cold)) +
      row('آستانه سرما', num('notify.coldC', n.coldC, -30, 15, '°')) +
      row('هشدار یخبندان', toggle('notify.frost', n.frost)) +
      row('تغییر ناگهانی دما', toggle('notify.tempSwing', n.tempSwing)) +
      row('آستانه تغییر دما', num('notify.swingC', n.swingC, 4, 25, '°')) +
      row('کیفیت هوای بد', toggle('notify.aqi', n.aqi)) +
      row('آستانه AQI', num('notify.aqiMax', n.aqiMax, 50, 400, '')) +
      row('ساعت سکوت', '<span class="num-in"><input type="time" data-time="notify.quietFrom" value="' + n.quietFrom +
        '"><small>تا</small><input type="time" data-time="notify.quietTo" value="' + n.quietTo + '"></span>',
        'در این بازه اعلان نمی‌آید') +
      '<div class="set-actions"><button type="button" class="btn" id="testNotify">ارسال اعلان تست</button></div>' +
      '<p class="set-note">اعلان‌ها وقتی سایت یا نسخه نصب‌شده (PWA) فعال است بررسی و ارسال می‌شوند. ' +
      'اعلان پس‌زمینه کامل، حتی وقتی سایت بسته است، نیازمند سرور Push است و در این نسخه استاتیک ممکن نیست.</p>' +
      '</div></div></div>';
    var div = document.createElement('div');
    div.innerHTML = html;
    document.body.appendChild(div.firstChild);
    wire();
  }

  function setPath(obj, path, value) {
    var parts = path.split('.'), cur = obj;
    for (var i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = value;
  }
  function save(mutator) {
    var s = WXS.store.get();
    mutator(s);
    WXS.store.set(s);
    WXS.applyTheme(s);
    document.dispatchEvent(new CustomEvent('wx-settings', { detail: s }));
  }

  function wire() {
    var back = document.getElementById('setBack');
    document.getElementById('setClose').addEventListener('click', close);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !back.hidden) close();
      if ((e.key === 's' || e.key === 'S') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
    });
    back.querySelectorAll('[data-seg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        save(function (s) { setPath(s, btn.dataset.seg, btn.dataset.val); });
        btn.parentElement.querySelectorAll('.seg-btn').forEach(function (b) {
          b.classList.toggle('on', b === btn); b.setAttribute('aria-checked', b === btn);
        });
      });
    });
    back.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var on = !btn.classList.contains('on');
        btn.classList.toggle('on', on); btn.setAttribute('aria-checked', on);
        save(function (s) { setPath(s, btn.dataset.toggle, on); });
        if (btn.dataset.toggle === 'notify.enabled' && on &&
            typeof Notification !== 'undefined' && Notification.permission === 'default') {
          Notification.requestPermission().then(function () {
            if (window.__wxData) WXS.checkAlerts(window.__wxData, window.__wxAqi);
          });
        }
      });
    });
    back.querySelectorAll('[data-num]').forEach(function (input) {
      input.addEventListener('change', function () {
        var v = Math.max(+input.min, Math.min(+input.max, +input.value || +input.min));
        input.value = v;
        save(function (s) { setPath(s, input.dataset.num, v); });
      });
    });
    back.querySelectorAll('[data-time]').forEach(function (input) {
      input.addEventListener('change', function () {
        save(function (s) { setPath(s, input.dataset.time, input.value); });
      });
    });
    document.getElementById('setDefaultCity').addEventListener('click', function () {
      if (window.__wxCity) {
        save(function (s) { s.defaultCity = window.__wxCity; });
        this.textContent = window.__wxCity.n + ' — ذخیره شد ✓';
      } else {
        this.textContent = 'از صفحه یک شهر این را بزن';
      }
    });
    document.getElementById('testNotify').addEventListener('click', function () {
      var btn = this;
      function send() {
        WXS.notify('🔔 اعلان تست آب‌وهوا', 'اعلان‌ها درست کار می‌کنند.').then(function (ok) {
          btn.textContent = ok ? 'ارسال شد ✓' : 'مجوز اعلان داده نشده';
          setTimeout(function () { btn.textContent = 'ارسال اعلان تست'; }, 2500);
        });
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'default')
        Notification.requestPermission().then(send);
      else send();
    });
  }
  function open() {
    var back = document.getElementById('setBack');
    back.hidden = false;
    requestAnimationFrame(function () { back.classList.add('show'); });
  }
  function close() {
    var back = document.getElementById('setBack');
    back.classList.remove('show');
    setTimeout(function () { back.hidden = true; }, 180);
  }

  function init() {
    build();
    var bar = document.querySelector('.topbar-in');
    if (bar && !document.getElementById('settingsBtn')) {
      var btn = document.createElement('button');
      btn.className = 'icon-btn'; btn.id = 'settingsBtn'; btn.type = 'button';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/></svg><span class="lbl">تنظیمات</span>';
      btn.addEventListener('click', open);
      bar.appendChild(btn);
    }
    /* بررسی دوره‌ای اعلان وقتی صفحه فعال است */
    setInterval(function () {
      if (document.visibilityState === 'visible' && window.__wxData)
        WXS.checkAlerts(window.__wxData, window.__wxAqi);
    }, 15 * 60 * 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.WXPanel = { open: open, close: close };
})();
