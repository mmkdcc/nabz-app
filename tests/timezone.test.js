/* رگرسیون باگ ساعت شهر: current کهنه نباید تاریخ/ماه/ساعت را عقب ببرد */
'use strict';
const WX = require('../assets/engine.js');
require('../assets/ui.js');
const UI = globalThis.UI;
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

function rawStale(offset, timezone) {
  const days = ['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
  const time = [], temp = [], code = [];
  days.forEach((d, di) => { for (let h = 0; h < 24; h++) {
    time.push(d + 'T' + String(h).padStart(2, '0') + ':00');
    temp.push(di * 10 + h / 10); code.push(0);
  }});
  const daily = { time: days, weather_code: days.map(() => 0),
    temperature_2m_max: days.map((_, i) => 20 + i), temperature_2m_min: days.map((_, i) => i),
    sunrise: days.map(d => d + 'T07:05'), sunset: days.map(d => d + 'T17:12'),
    uv_index_max: days.map(() => 3), precipitation_sum: days.map(() => 0),
    precipitation_probability_max: days.map(() => 0),
    wind_speed_10m_max: days.map(() => 10), wind_gusts_10m_max: days.map(() => 15) };
  return {
    current: { time: '2026-12-29T23:30', temperature_2m: 7, apparent_temperature: 5,
      relative_humidity_2m: 70, is_day: 0, precipitation: 0, weather_code: 0,
      cloud_cover: 0, pressure_msl: 1016, wind_speed_10m: 5,
      wind_direction_10m: 0, wind_gusts_10m: 8 },
    hourly: { time, temperature_2m: temp, apparent_temperature: temp.map(v => v - 2),
      relative_humidity_2m: temp.map(() => 60), dew_point_2m: temp.map(() => 2),
      precipitation: temp.map(() => 0), precipitation_probability: temp.map(() => 0),
      weather_code: code, cloud_cover: temp.map(() => 0), visibility: temp.map(() => 20000),
      wind_speed_10m: temp.map(() => 6), wind_direction_10m: temp.map(() => 90),
      wind_gusts_10m: temp.map(() => 9), pressure_msl: temp.map(() => 1015),
      uv_index: temp.map(() => 2) },
    daily, utc_offset_seconds: offset, timezone
  };
}

/* دقیقاً اسکرین‌شات: چهارشنبه ۳۰ دسامبر ۱۳:۰۹ تهران، current سه‌شنبه ۲۳:۳۰ */
{
  const nowMs = Date.UTC(2026, 11, 30, 9, 39); // 13:09 Asia/Tehran (+03:30)
  const raw = rawStale(12600, 'Asia/Tehran');
  const d = WX.merge(raw, { nowMs });
  ok(d.cityNow === '2026-12-30T13:09' && d.current.time === d.cityNow, 'ساعت شهر بعدازظهر درست است');
  ok(d.currentStale && d.current._repaired, 'current کهنه تشخیص و ترمیم شد');
  ok(d.current.is_day === 1 && UI.condIcon(d.current.weather_code, d.current.is_day) === 'sun', 'بعدازظهر آیکون خورشید است');
  ok(UI.condName(d.current.weather_code, d.current.is_day) === 'آفتابی', 'بعدازظهر برچسب آفتابی است');
  ok(d.daily.time[0] === '2026-12-30', 'امروز چهارشنبه ۳۰ دسامبر است، نه سه‌شنبه');
  ok(d.hourly.time[d.nowHourIndex] === '2026-12-30T13:00', '۲۴ ساعت از ساعت فعلی شروع می‌شود');
  ok(Math.abs(d.current.temperature_2m - 11.315) < 0.01, 'دمای فعلی از ساعت درست آمد');
  ok(!WX.cacheFresh(raw, nowMs, nowMs), 'کش با current کهنه تازه حساب نمی‌شود');
}

/* نیمه‌شب: ماه و «صاف»، نه «آفتابی» */
{
  const nowMs = Date.UTC(2026, 11, 29, 20, 35); // 2026-12-30 00:05 Tehran
  const d = WX.merge(rawStale(12600, 'Asia/Tehran'), { nowMs });
  ok(d.cityNow === '2026-12-30T00:05' && d.current.is_day === 0, 'نیمه‌شب شهر درست است');
  ok(UI.condIcon(0, d.current.is_day) === 'moon' && UI.condName(0, d.current.is_day) === 'صاف',
    'شب ماه و برچسب صاف است');
  ok(d.hourly.time[d.nowHourIndex] === '2026-12-30T00:00', 'ساعتی از نیمه‌شب شروع می‌شود');
}

/* شهر خارجی: همان لحظه UTC، ساعت محلی خودش */
{
  const tokyo = WX.merge(rawStale(32400, 'Asia/Tokyo'), { nowMs: Date.UTC(2026, 11, 30, 4, 9) });
  ok(tokyo.cityNow === '2026-12-30T13:09' && tokyo.current.is_day === 1, 'توکیو ۱۳:۰۹ روزانه است');
  const ny = WX.merge(rawStale(-18000, 'America/New_York'), { nowMs: Date.UTC(2026, 11, 30, 18, 9) });
  ok(ny.cityNow === '2026-12-30T13:09' && ny.current.is_day === 1, 'نیویورک ۱۳:۰۹ روزانه است');
  const laNight = WX.merge(rawStale(-28800, 'America/Los_Angeles'), { nowMs: Date.UTC(2026, 11, 30, 9, 39) });
  ok(laNight.cityNow === '2026-12-30T01:39' && laNight.current.is_day === 0, 'لس‌آنجلس همان لحظه شب است');
}

/* current تازه ولی is_day اشتباه: طلوع/غروب شهر برنده است */
{
  const raw = rawStale(12600, 'Asia/Tehran');
  raw.current.time = '2026-12-30T13:00'; raw.current.is_day = 0;
  const d = WX.merge(raw, { nowMs: Date.UTC(2026, 11, 30, 9, 39) });
  ok(!d.currentStale && d.current.is_day === 1, 'is_day اشتباه API اصلاح شد');
  ok(WX.cacheFresh(raw, Date.UTC(2026, 11, 30, 9, 39), Date.UTC(2026, 11, 30, 9, 39)),
    'کش واقعاً تازه پذیرفته می‌شود');
}

console.log('timezone: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
