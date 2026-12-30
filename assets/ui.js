/* آیکون‌های SVG هوا با رنگ واقعی هر عنصر + ابزارهای نمایش مشترک */
(function (global) {
  'use strict';
  var P = {
    sun: '<g class="wx-rays" stroke="#f59e0b" stroke-width="2.3" stroke-linecap="round"><path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.8 1.8M17.1 17.1l1.8 1.8M18.9 5.1l-1.8 1.8M6.9 17.1l-1.8 1.8"/></g><circle cx="12" cy="12" r="4.7" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.3"/><circle cx="12" cy="12" r="3" fill="#fde047" stroke="none"/><circle cx="10.6" cy="10.6" r="1.1" fill="#fff7cc" stroke="none" opacity=".9"/>',
    moon: '<path d="M20.2 14.2A8.6 8.6 0 1 1 9.8 3.8a7 7 0 0 0 10.4 10.4Z" fill="#fde68a" stroke="#eab308" stroke-width="1.2"/><circle cx="9" cy="10" r="1.3" fill="#f59e0b" stroke="none" opacity=".35"/><circle cx="11.5" cy="15" r=".9" fill="#f59e0b" stroke="none" opacity=".3"/><path d="M18.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z" fill="#facc15" stroke="none"/>',
    cloudSun: '<g class="wx-rays" stroke="#f59e0b" stroke-width="1.9" stroke-linecap="round"><path d="M7.5 1.8v1.8M1.8 7.5h1.8M3.4 3.4l1.3 1.3M11.6 3.4l-1.3 1.3"/></g><circle cx="7.5" cy="7.5" r="3.1" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.1"/><circle cx="7.5" cy="7.5" r="1.8" fill="#fde047" stroke="none"/><g transform="translate(0 2.6)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#eef3f9" stroke="#93a7bc" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g>',
    cloudMoon: '<g transform="translate(2.2 -2.4)"><path d="M18.6 10.8A5.4 5.4 0 1 1 13.2 5.4a4.4 4.4 0 0 0 5.4 5.4Z" fill="#fde68a" stroke="#eab308" stroke-width="1.1"/></g><path d="M5.2 2.4l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5Z" fill="#facc15" stroke="none"/><g transform="translate(0 2.6)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#e3eaf4" stroke="#8b9db3" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g>',
    cloud: '<path d="M8.5 15.5h8a3.4 3.4 0 0 0 .7-6.7A4.8 4.8 0 0 0 8.4 9.6 3.2 3.2 0 0 0 8.5 15.5Z" fill="#aebdd0" stroke="#8496ab" stroke-width="1.1"/><g transform="translate(0 2.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#eef3f9" stroke="#93a7bc" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g>',
    fog: '<g transform="translate(0 -1.6)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#dfe7f1" stroke="#93a7bc" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><g class="wx-foglines" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"><path d="M5 18.6h14M7 21.6h10"/></g>',
    drizzle: '<g transform="translate(0 -3.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#d7e1ee" stroke="#8ba0b5" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><g class="wx-drops" fill="#38bdf8" stroke="none"><circle cx="8.6" cy="17.6" r="1.15"/><circle cx="12.4" cy="19.6" r="1.15"/><circle cx="16.2" cy="17.6" r="1.15"/><circle cx="10.5" cy="21.4" r="1"/><circle cx="14.4" cy="21.4" r="1"/></g>',
    rain: '<g transform="translate(0 -3.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#c2d0e0" stroke="#7f95ad" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><g class="wx-drops" stroke="#0284c7" stroke-width="2.1" stroke-linecap="round"><path d="M8.6 16.6l-.9 3M12.6 16.6l-.9 3M16.6 16.6l-.9 3"/></g>',
    snow: '<g transform="translate(0 -3.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#e6eef7" stroke="#93a7bc" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><g class="wx-flakes"><g stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"><path d="M8.4 16.5v3.4M6.9 17.3l3.0 1.7M9.9 17.3l-3.0 1.7"/></g><circle cx="8.4" cy="18.2" r=".55" fill="#ffffff" stroke="none"/><g stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"><path d="M12.4 18.900000000000002v3.4M10.9 19.8l3.0 1.7M13.9 19.8l-3.0 1.7"/></g><circle cx="12.4" cy="20.6" r=".55" fill="#ffffff" stroke="none"/><g stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"><path d="M16.4 16.5v3.4M14.9 17.3l3.0 1.7M17.9 17.3l-3.0 1.7"/></g><circle cx="16.4" cy="18.2" r=".55" fill="#ffffff" stroke="none"/></g>',
    thunder: '<g transform="translate(0 -3.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#a9bacc" stroke="#72879e" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><path class="wx-bolt" d="M13.2 14.2 9.6 19.4h2.9l-1.7 3.4 4.6-5.6h-3Z" fill="#facc15" stroke="#d97706" stroke-width="1" stroke-linejoin="round"/>',
    sleet: '<g transform="translate(0 -3.2)"><path d="M7 18h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 6.7 11 3.8 3.8 0 0 0 7 18Z" fill="#ccd9e8" stroke="#849bb2" stroke-width="1.2"/><ellipse cx="10" cy="11.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".55" stroke="none"/></g><g class="wx-drops" stroke="#0284c7" stroke-width="2.1" stroke-linecap="round"><path d="M8.6 16.6l-.9 3M16.6 16.6l-.9 3"/></g><g class="wx-flakes"><g stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"><path d="M12.6 17.7v3.4M11.1 18.5l3.0 1.7M14.1 18.5l-3.0 1.7"/></g><circle cx="12.6" cy="19.4" r=".55" fill="#ffffff" stroke="none"/></g>',
    flake: '<g stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"><path d="M12 5.5v13.0M6.3 8.8l11.3 6.5M17.7 8.8l-11.3 6.5"/></g><circle cx="12" cy="12" r=".55" fill="#ffffff" stroke="none"/>',
    bolt: '<path d="M13.4 2.6 6.8 13.4h4.4L9.4 21.4l7.4-10.8h-4.6Z" fill="#facc15" stroke="#d97706" stroke-width="1.1" stroke-linejoin="round"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
    home: '<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4h-4"/>',
    wind: '<g stroke="#38bdf8" stroke-width="2" stroke-linecap="round"><path d="M3 8h9.5a2.5 2.5 0 1 0-2.4-3.2M3 12.5h13.5a2.5 2.5 0 1 1-2.4 3.2M3 17h6"/></g>',
    drop: '<path d="M12 3.2s6.2 6.8 6.2 11.2a6.2 6.2 0 1 1-12.4 0C5.8 10 12 3.2 12 3.2Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.2"/><ellipse cx="9.8" cy="14.6" rx="1.5" ry="2.3" fill="#e0f2fe" stroke="none" opacity=".85" transform="rotate(-14 9.8 14.6)"/>',
    gauge: '<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M3 18h18"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    thermo: '<path d="M10 4a2 2 0 1 1 4 0v9.3a4.5 4.5 0 1 1-4 0Z"/><circle cx="12" cy="18" r="1.6"/>',
    uv: '<g class="wx-rays" stroke="#f59e0b" stroke-width="2.3" stroke-linecap="round"><path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.8 1.8M17.1 17.1l1.8 1.8M18.9 5.1l-1.8 1.8M6.9 17.1l-1.8 1.8"/></g><circle cx="12" cy="12" r="4.2" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.2"/><circle cx="12" cy="12" r="2.6" fill="#fde047" stroke="none"/>',
    leaf: '<path d="M5 19C5 11 11 5 20 4c-.6 9-5.5 15-13 15"/><path d="M5 19c2-5 5.5-8.5 10-10.5"/>',
    sunrise: '<g class="wx-rays" stroke="#f59e0b" stroke-width="1.9" stroke-linecap="round"><path d="M12 3.4v2M5.2 6.8l1.4 1.4M18.8 6.8l-1.4 1.4"/></g><path d="M7.4 15.5a4.6 4.6 0 0 1 9.2 0Z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.2"/><path d="M12 10.8v-3M10.2 9.4 12 7.6l1.8 1.8" stroke="#f59e0b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 18.6h17M6.5 21.6h11" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4Z"/><path d="M19 16.5l.8 2.2 2.2.8-2.2.8L19 22.5l-.8-2.2-2.2-.8 2.2-.8Z"/>',
    robot: '<path d="M12 7.5V4.2"/><circle class="rb-ant" cx="12" cy="3.2" r="1.5" fill="currentColor" stroke="none"/><rect x="4" y="7.5" width="16" height="12.5" rx="4.5"/><path d="M4 12.5H2.8M21.2 12.5H20" stroke-linecap="round"/><circle class="rb-eye" cx="9" cy="13" r="1.15" fill="currentColor" stroke="none"/><circle class="rb-eye" cx="15" cy="13" r="1.15" fill="currentColor" stroke="none"/><path d="M9.6 16.6c.7.8 1.5 1.2 2.4 1.2s1.7-.4 2.4-1.2"/><circle class="rb-cheek" cx="6.8" cy="15.8" r=".9" fill="currentColor" stroke="none" opacity=".45"/><circle class="rb-cheek" cx="17.2" cy="15.8" r=".9" fill="currentColor" stroke="none" opacity=".45"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14 21l-3.5-7.5L3 10Z"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2"/>',
    sunset: '<g class="wx-rays" stroke="#f97316" stroke-width="1.9" stroke-linecap="round"><path d="M5.2 6.8l1.4 1.4M18.8 6.8l-1.4 1.4"/></g><path d="M7.4 15.5a4.6 4.6 0 0 1 9.2 0Z" fill="#fb923c" stroke="#ea580c" stroke-width="1.2"/><path d="M12 7.6v3.2M10.2 9l1.8 1.8L13.8 9" stroke="#ea580c" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 18.6h17M6.5 21.6h11" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
  };
  function icon(name, cls) {
    return '<svg class="wx-ic wx-' + name + (cls ? ' ' + cls : '') + '" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (P[name] || P.cloud) + '</svg>';
  }

  var WMO = {
    0:'آفتابی',1:'غالباً آفتابی',2:'نیمه‌ابری',3:'ابری',45:'مه‌آلود',48:'مه یخ‌زده',
    51:'باران خفیف',53:'باران متوسط',55:'باران شدید',56:'باران یخ‌زده خفیف',57:'باران یخ‌زده',
    61:'باران سبک',63:'باران متوسط',65:'باران شدید',66:'باران یخ‌زده',67:'باران یخ‌زده شدید',
    71:'برف سبک',73:'برف متوسط',75:'برف سنگین',77:'دانه‌های برف',
    80:'رگبار خفیف',81:'رگبار متوسط',82:'رگبار شدید',85:'بارش برف',86:'بارش برف سنگین',
    95:'رعدوبرق',96:'رعدوبرق و تگرگ',99:'رعدوبرق شدید و تگرگ'
  };
  function condName(code, isDay) {
    if (isDay === 0 && code === 0) return 'صاف';
    if (isDay === 0 && code === 1) return 'غالباً صاف';
    return WMO[code] || 'نامشخص';
  }
  function condIcon(code, isDay) {
    if (code === 0) return isDay === 0 ? 'moon' : 'sun';
    if (code === 1 || code === 2) return isDay === 0 ? 'cloudMoon' : 'cloudSun';
    if (code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if (code === 56 || code === 57 || code === 66 || code === 67) return 'sleet';
    if (code >= 51 && code <= 55) return 'drizzle';
    if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'thunder';
    return 'cloud';
  }

  var PD = '۰۱۲۳۴۵۶۷۸۹';
  function pn(s) { return String(s).replace(/[0-9]/g, function (d) { return PD[d]; }); }
  function fmt(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    var n = digits ? v.toFixed(digits) : String(Math.round(v));
    return pn(n.replace('-', '−').replace('.', '٫'));
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var DIRS = ['شمالی','شمال‌شرقی','شرقی','جنوب‌شرقی','جنوبی','جنوب‌غربی','غربی','شمال‌غربی'];
  function dirName(deg) {
    if (deg == null) return '—';
    return DIRS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
  }
  function uvLabel(uv) {
    if (uv == null) return '—';
    if (uv < 3) return 'کم'; if (uv < 6) return 'متوسط'; if (uv < 8) return 'زیاد';
    if (uv < 11) return 'خیلی زیاد'; return 'شدید';
  }
  function aqiLabel(aqi) {
    if (aqi == null) return '—';
    if (aqi <= 50) return 'پاک'; if (aqi <= 100) return 'قابل قبول';
    if (aqi <= 150) return 'ناسالم برای گروه‌های حساس'; if (aqi <= 200) return 'ناسالم';
    if (aqi <= 300) return 'خیلی ناسالم'; return 'خطرناک';
  }
  function confLabel(c) {
    if (c == null) return '—';
    if (c >= 85) return 'اطمینان بالا';
    if (c >= 65) return 'اطمینان خوب';
    if (c >= 45) return 'اطمینان متوسط';
    return 'عدم‌قطعیت زیاد';
  }

  /* نوع بارش از کد هوا؛ اگر کد بارش نبود از دما حدس زده می‌شود */
  function precipKind(code, temp) {
    if ((code >= 71 && code <= 77) || code === 85 || code === 86)
      return { icon: 'flake', label: 'احتمال برف', short: 'برف' };
    if (code >= 95) return { icon: 'bolt', label: 'احتمال رعدوبرق', short: 'رعدوبرق' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      return { icon: 'drop', label: 'احتمال باران', short: 'باران' };
    if (temp != null && temp <= 1) return { icon: 'flake', label: 'احتمال برف', short: 'برف' };
    return { icon: 'drop', label: 'احتمال باران', short: 'باران' };
  }
  /* ذرات زنده صحنه هوا دور آیکون اصلی */
  function scene(cond) {
    var n = cond === 'rain' || cond === 'drizzle' || cond === 'thunder' || cond === 'sleet' ? 14 :
      cond === 'snow' ? 14 : cond === 'sun' || cond === 'cloudSun' ? 0 : 6, out = '';
    for (var i = 0; i < n; i++) out += '<i style="--i:' + i + '"></i>';
    return '<span class="wx-scene scene-' + cond + '" aria-hidden="true">' + out + '</span>';
  }
  /* تاریخ شمسی از تاریخ محلی شهر (YYYY-MM-DD)؛ ظهر UTC تا منطقه زمانی جابه‌جاش نکند */
  function shamsiLabel(isoDate) {
    var d = new Date(String(isoDate).slice(0, 10) + 'T12:00:00Z');
    if (isNaN(d)) return '';
    try {
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian',
        { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
    } catch (e) { return ''; }
  }
  global.UI = { precipKind: precipKind, scene: scene, icon: icon, condName: condName, condIcon: condIcon, pn: pn, fmt: fmt,
    esc: esc, dirName: dirName, uvLabel: uvLabel, aqiLabel: aqiLabel, confLabel: confLabel, shamsiLabel: shamsiLabel };
})(typeof window !== 'undefined' ? window : globalThis);
