/* آیکون‌های خطی SVG و ابزارهای نمایش مشترک */
(function (global) {
  'use strict';
  var P = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z"/>',
    cloudSun: '<path d="M12 3v1.5M18.4 5.6l-1 1M21 12h-1.5M5.6 5.6l1 1"/><circle cx="12" cy="9" r="2.6"/><path d="M7 20h9.5a3.5 3.5 0 0 0 .6-6.95A5 5 0 0 0 7.4 14 3.2 3.2 0 0 0 7 20Z"/>',
    cloudMoon: '<path d="M17 4.5A4.6 4.6 0 1 1 12 9.6a3.8 3.8 0 0 0 5-5.1Z"/><path d="M7 20h9.5a3.5 3.5 0 0 0 .6-6.95A5 5 0 0 0 7.4 14 3.2 3.2 0 0 0 7 20Z"/>',
    cloud: '<path d="M6.5 19h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 12 3.6 3.6 0 0 0 6.5 19Z"/>',
    fog: '<path d="M6.5 15h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 8 3.6 3.6 0 0 0 6.5 15Z"/><path class="wx-foglines" d="M5 19h14M7 22h10"/>',
    drizzle: '<path d="M6.5 14h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 7 3.6 3.6 0 0 0 6.5 14Z"/><path class="wx-drops" d="M8.5 17.5v.01M12 17.5v.01M15.5 17.5v.01M10 20.5v.01M14 20.5v.01"/>',
    rain: '<path d="M6.5 14h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 7 3.6 3.6 0 0 0 6.5 14Z"/><path class="wx-drops" d="M8.5 17l-.7 2.5M12.5 17l-.7 2.5M16.5 17l-.7 2.5"/>',
    snow: '<path d="M6.5 14h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 7 3.6 3.6 0 0 0 6.5 14Z"/><path class="wx-flakes" d="M8.5 17.5v.01M12 20v.01M15.5 17.5v.01M10 17.5v.01M14 20v.01M8.5 20v.01"/>',
    thunder: '<path d="M6.5 14h10a4 4 0 0 0 .7-7.9A5.5 5.5 0 0 0 6.6 7 3.6 3.6 0 0 0 6.5 14Z"/><path class="wx-bolt" d="M12.5 15.5 10 19h3l-2 3.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
    home: '<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4h-4"/>',
    wind: '<path d="M3 8h9.5a2.5 2.5 0 1 0-2.4-3.2M3 12.5h13.5a2.5 2.5 0 1 1-2.4 3.2M3 17h6"/>',
    drop: '<path d="M12 3.5s6 6.6 6 11a6 6 0 1 1-12 0c0-4.4 6-11 6-11Z"/>',
    gauge: '<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M3 18h18"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    thermo: '<path d="M10 4a2 2 0 1 1 4 0v9.3a4.5 4.5 0 1 1-4 0Z"/><circle cx="12" cy="18" r="1.6"/>',
    uv: '<circle cx="12" cy="12" r="3.4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
    leaf: '<path d="M5 19C5 11 11 5 20 4c-.6 9-5.5 15-13 15"/><path d="M5 19c2-5 5.5-8.5 10-10.5"/>',
    sunrise: '<path d="M5 18h14M7 21h10"/><path d="M8 15a4 4 0 0 1 8 0"/><path d="M12 5V2.5M12 2.5 10 4.5M12 2.5l2 2M4.6 8.6l1.8 1M19.4 8.6l-1.8 1"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4Z"/><path d="M19 16.5l.8 2.2 2.2.8-2.2.8L19 22.5l-.8-2.2-2.2-.8 2.2-.8Z"/>',
    robot: '<path d="M12 7.5V4.2"/><circle class="rb-ant" cx="12" cy="3.2" r="1.5" fill="currentColor" stroke="none"/><rect x="4" y="7.5" width="16" height="12.5" rx="4.5"/><path d="M4 12.5H2.8M21.2 12.5H20" stroke-linecap="round"/><circle class="rb-eye" cx="9" cy="13" r="1.15" fill="currentColor" stroke="none"/><circle class="rb-eye" cx="15" cy="13" r="1.15" fill="currentColor" stroke="none"/><path d="M9.6 16.6c.7.8 1.5 1.2 2.4 1.2s1.7-.4 2.4-1.2"/><circle class="rb-cheek" cx="6.8" cy="15.8" r=".9" fill="currentColor" stroke="none" opacity=".45"/><circle class="rb-cheek" cx="17.2" cy="15.8" r=".9" fill="currentColor" stroke="none" opacity=".45"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14 21l-3.5-7.5L3 10Z"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2"/>',
    sunset: '<path d="M5 18h14M7 21h10"/><path d="M8 15a4 4 0 0 1 8 0"/><path d="M12 2.5V5M12 5l-2-2M12 5l2-2M4.6 8.6l1.8 1M19.4 8.6l-1.8 1"/>'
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
  function condName(code) { return WMO[code] || 'نامشخص'; }
  function condIcon(code, isDay) {
    if (code === 0) return isDay === 0 ? 'moon' : 'sun';
    if (code === 1 || code === 2) return isDay === 0 ? 'cloudMoon' : 'cloudSun';
    if (code === 3) return 'cloud';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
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
      return { icon: 'snow', label: 'احتمال برف', short: 'برف' };
    if (code >= 95) return { icon: 'thunder', label: 'احتمال رعدوبرق', short: 'رعدوبرق' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82))
      return { icon: 'drop', label: 'احتمال باران', short: 'باران' };
    if (temp != null && temp <= 1) return { icon: 'snow', label: 'احتمال برف', short: 'برف' };
    return { icon: 'drop', label: 'احتمال باران', short: 'باران' };
  }
  /* ذرات زنده صحنه هوا دور آیکون اصلی */
  function scene(cond) {
    var n = cond === 'rain' || cond === 'drizzle' || cond === 'thunder' ? 14 :
      cond === 'snow' ? 14 : cond === 'sun' || cond === 'cloudSun' ? 8 : 6, out = '';
    for (var i = 0; i < n; i++) out += '<i style="--i:' + i + '"></i>';
    return '<span class="wx-scene scene-' + cond + '" aria-hidden="true">' + out + '</span>';
  }
  global.UI = { precipKind: precipKind, scene: scene, icon: icon, condName: condName, condIcon: condIcon, pn: pn, fmt: fmt,
    esc: esc, dirName: dirName, uvLabel: uvLabel, aqiLabel: aqiLabel, confLabel: confLabel };
})(typeof window !== 'undefined' ? window : globalThis);
