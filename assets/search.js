/* جستجوی شهر + پین شهر — مشترک صفحه اصلی و صفحه جستجو */
(function (global) {
  'use strict';
  var IRAN_CITIES = [
{n:"تهران",lat:35.6892,lon:51.389,p:"تهران"},
{n:"کرج",lat:35.84,lon:50.9391,p:"البرز"},
{n:"مشهد",lat:36.2605,lon:59.6168,p:"خراسان رضوی"},
{n:"اصفهان",lat:32.6539,lon:51.666,p:"اصفهان"},
{n:"شیراز",lat:29.5918,lon:52.5837,p:"فارس"},
{n:"تبریز",lat:38.08,lon:46.2919,p:"آذربایجان شرقی"},
{n:"قم",lat:34.6396,lon:50.8759,p:"قم"},
{n:"اهواز",lat:31.3183,lon:48.6706,p:"خوزستان"},
{n:"کرمانشاه",lat:34.3277,lon:47.0778,p:"کرمانشاه"},
{n:"ارومیه",lat:37.5527,lon:45.076,p:"آذربایجان غربی"},
{n:"رشت",lat:37.2808,lon:49.5832,p:"گیلان"},
{n:"زاهدان",lat:30.5884,lon:61.8621,p:"سیستان و بلوچستان"},
{n:"همدان",lat:34.7983,lon:48.5148,p:"همدان"},
{n:"کرمان",lat:30.2839,lon:57.0834,p:"کرمان"},
{n:"یزد",lat:31.8974,lon:54.3569,p:"یزد"},
{n:"اردبیل",lat:38.2498,lon:48.2933,p:"اردبیل"},
{n:"بندرعباس",lat:27.1865,lon:56.2808,p:"هرمزگان"},
{n:"اراک",lat:34.0917,lon:48.4646,p:"مرکزی"},
{n:"سنندج",lat:35.3219,lon:46.9862,p:"کردستان"},
{n:"قزوین",lat:36.2797,lon:50.0049,p:"قزوین"},
{n:"گرگان",lat:36.8427,lon:54.4441,p:"گلستان"},
{n:"ساری",lat:36.5633,lon:53.0601,p:"مازندران"},
{n:"بجنورد",lat:37.4747,lon:57.329,p:"خراسان شمالی"},
{n:"بیرجند",lat:32.8663,lon:59.2211,p:"خراسان جنوبی"},
{n:"بوکان",lat:36.5,lon:46.1,p:"آذربایجان غربی"},
{n:"ایلام",lat:33.6374,lon:46.4227,p:"ایلام"},
{n:"یاسوج",lat:30.6682,lon:51.5878,p:"کهگیلویه و بویراحمد"},
{n:"شهرکرد",lat:32.3256,lon:50.8644,p:"چهارمحال و بختیاری"},
{n:"سمنان",lat:35.2362,lon:53.9221,p:"سمنان"},
{n:"کاشان",lat:33.985,lon:51.41,p:"اصفهان"},
{n:"نجف‌آباد",lat:32.6343,lon:51.366,p:"اصفهان"},
{n:"آبادان",lat:30.3392,lon:48.3043,p:"خوزستان"},
{n:"زابل",lat:31.1286,lon:61.4885,p:"سیستان و بلوچستان"},
{n:"خرم‌آباد",lat:33.4878,lon:48.3558,p:"لرستان"},
{n:"بروجرد",lat:33.8973,lon:48.7516,p:"لرستان"},
{n:"مراغه",lat:37.3891,lon:46.2382,p:"آذربایجان شرقی"},
{n:"مرند",lat:38.4329,lon:45.7749,p:"آذربایجان شرقی"},
{n:"میاندوآب",lat:36.9696,lon:46.1027,p:"آذربایجان غربی"},
{n:"خلخال",lat:37.6188,lon:48.5259,p:"اردبیل"},
{n:"پارس‌آباد",lat:39.6482,lon:47.9169,p:"اردبیل"},
{n:"لنگرود",lat:37.1929,lon:50.154,p:"گیلان"},
{n:"لاهیجان",lat:37.2072,lon:50.0036,p:"گیلان"},
{n:"آستارا",lat:38.4294,lon:48.8721,p:"گیلان"},
{n:"تالش",lat:37.24,lon:49.41,p:"گیلان"},
{n:"رودسر",lat:37.2819,lon:50.2962,p:"گیلان"},
{n:"قائمشهر",lat:36.4631,lon:52.8604,p:"مازندران"},
{n:"بابل",lat:36.5513,lon:52.6784,p:"مازندران"},
{n:"آمل",lat:36.4696,lon:52.3507,p:"مازندران"},
{n:"نوشهر",lat:36.6536,lon:51.4962,p:"مازندران"},
{n:"چالوس",lat:36.6552,lon:51.4215,p:"مازندران"},
{n:"تنکابن",lat:36.8069,lon:50.8738,p:"مازندران"},
{n:"رامسر",lat:36.8936,lon:50.6601,p:"مازندران"},
{n:"محمودآباد",lat:36.3703,lon:52.26,p:"مازندران"},
{n:"بابلسر",lat:36.7030,lon:52.6570,p:"مازندران"},
{n:"نور",lat:36.5717,lon:52.0119,p:"مازندران"},
{n:"فریدون‌کنار",lat:36.55,lon:52.52,p:"مازندران"},
{n:"بهشهر",lat:36.6833,lon:53.55,p:"مازندران"},
{n:"نکا",lat:36.65,lon:53.2167,p:"مازندران"},
{n:"سوادکوه",lat:36.1333,lon:52.9167,p:"مازندران"},
{n:"کلاردشت",lat:36.5667,lon:51.5333,p:"مازندران"},
{n:"عباس‌آباد",lat:36.55,lon:51.15,p:"مازندران"},
{n:"کیاسر",lat:36.1833,lon:53.4,p:"مازندران"},
{n:"جلین",lat:36.75,lon:53.6,p:"مازندران"},
{n:"ملایر",lat:34.2969,lon:48.8236,p:"همدان"},
{n:"تویسرکان",lat:34.8869,lon:48.4436,p:"همدان"},
{n:"اسدآباد",lat:34.7812,lon:48.1189,p:"همدان"},
{n:"الیگودرز",lat:33.4,lon:49.7,p:"لرستان"},
{n:"دورود",lat:33.5,lon:49.0333,p:"لرستان"},
{n:"شهر بابک",lat:30.1167,lon:55.1333,p:"کرمان"},
{n:"رفسنجان",lat:30.4067,lon:55.9939,p:"کرمان"},
{n:"سیرجان",lat:29.4522,lon:55.6822,p:"کرمان"},
{n:"جیرفت",lat:28.6714,lon:57.7428,p:"کرمان"},
{n:"بم",lat:29.106,lon:58.357,p:"کرمان"},
{n:"زرند",lat:30.8106,lon:56.3,p:"کرمان"},
{n:"مرودشت",lat:29.8742,lon:52.8025,p:"فارس"},
{n:"جهرم",lat:28.5,lon:53.3333,p:"فارس"},
{n:"کازرون",lat:29.6197,lon:51.59,p:"فارس"},
{n:"لار",lat:27.6761,lon:54.355,p:"فارس"},
{n:"داراب",lat:28.7508,lon:54.5444,p:"فارس"},
{n:"فسا",lat:28.9383,lon:52.6556,p:"فارس"},
{n:"آباده",lat:31.1594,lon:52.6512,p:"فارس"},
{n:"اقلید",lat:30.9,lon:52.6833,p:"فارس"},
{n:"استهبان",lat:29.1300,lon:54.0400,p:"فارس"},
{n:"فیروزآباد",lat:28.8439,lon:52.5708,p:"فارس"},
{n:"مهریز",lat:31.5833,lon:54.4500,p:"یزد"},
{n:"خرمشهر",lat:30.4269,lon:48.1746,p:"خوزستان"},
{n:"دزفول",lat:32.3813,lon:48.4061,p:"خوزستان"},
{n:"اندیمشک",lat:32.46,lon:48.6742,p:"خوزستان"},
{n:"مسجدسلیمان",lat:31.9417,lon:49.3011,p:"خوزستان"},
{n:"شوشتر",lat:32.0472,lon:48.8542,p:"خوزستان"},
{n:"بهبهان",lat:30.5994,lon:50.2417,p:"خوزستان"},
{n:"امیدیه",lat:30.7333,lon:49.7,p:"خوزستان"},
{n:"ماهشهر",lat:30.5608,lon:49.1989,p:"خوزستان"},
{n:"شادگان",lat:30.65,lon:48.6667,p:"خوزستان"},
{n:"بوشهر",lat:28.9234,lon:50.8203,p:"بوشهر"},
{n:"برازجان",lat:29.2567,lon:51.22,p:"بوشهر"},
{n:"گناوه",lat:29.5769,lon:50.5175,p:"بوشهر"},
{n:"دیلم",lat:30.1667,lon:50.0833,p:"بوشهر"},
{n:"کنگان",lat:27.85,lon:52.0667,p:"بوشهر"},
{n:"عسلویه",lat:27.4833,lon:52.6,p:"بوشهر"},
{n:"سیریک",lat:27.1833,lon:56.2333,p:"هرمزگان"},
{n:"میناب",lat:27.0833,lon:57.0833,p:"هرمزگان"},
{n:"قشم",lat:26.8,lon:55.9333,p:"هرمزگان"},
{n:"کیش",lat:26.5333,lon:53.9833,p:"هرمزگان"},
{n:"بندر لنگه",lat:26.5333,lon:54.8333,p:"هرمزگان"},
{n:"جاسک",lat:25.65,lon:57.7833,p:"هرمزگان"},
{n:"حاجی‌آباد",lat:28.2833,lon:55.9,p:"هرمزگان"},
{n:"رودان",lat:27.4333,lon:56.9333,p:"هرمزگان"},
{n:"سبزوار",lat:36.2122,lon:57.6819,p:"خراسان رضوی"},
{n:"نیشابور",lat:36.2133,lon:58.7958,p:"خراسان رضوی"},
{n:"تربت حیدریه",lat:35.274,lon:59.2194,p:"خراسان رضوی"},
{n:"قوچان",lat:37.106,lon:58.5095,p:"خراسان رضوی"},
{n:"کاشمر",lat:35.25,lon:58.4667,p:"خراسان رضوی"},
{n:"تربت جام",lat:35.2447,lon:60.623,p:"خراسان رضوی"},
{n:"گنبد کاووس",lat:37.25,lon:55.1672,p:"گلستان"},
{n:"علی‌آباد",lat:36.9167,lon:54.8833,p:"گلستان"},
{n:"آزادشهر",lat:36.85,lon:55.0833,p:"گلستان"},
{n:"مینودشت",lat:37.4333,lon:55.1,p:"گلستان"},
{n:"کردکوی",lat:37.2833,lon:54.1167,p:"گلستان"},
{n:"بندر ترکمن",lat:36.9,lon:54.05,p:"گلستان"},
{n:"آق‌قلا",lat:37.0167,lon:54.45,p:"گلستان"},
{n:"رامیان",lat:37.0167,lon:55.1,p:"گلستان"},
{n:"شیروان",lat:37.4,lon:57.1,p:"خراسان شمالی"},
{n:"اسفراین",lat:37.0667,lon:57.5167,p:"خراسان شمالی"},
{n:"مانه و سملقان",lat:37.35,lon:56.85,p:"خراسان شمالی"},
{n:"جرگلان",lat:37.9167,lon:56.75,p:"خراسان شمالی"},
{n:"قائن",lat:33.7266,lon:59.1844,p:"خراسان جنوبی"},
{n:"فردوس",lat:34.0,lon:58.2333,p:"خراسان جنوبی"},
{n:"طبس",lat:33.6,lon:56.9167,p:"خراسان جنوبی"},
{n:"بشرویه",lat:33.8667,lon:57.4333,p:"خراسان جنوبی"},
{n:"نهبندان",lat:31.5417,lon:60.0333,p:"خراسان جنوبی"},
{n:"خوسف",lat:32.6667,lon:58.2,p:"خراسان جنوبی"},
{n:"ایرانشهر",lat:27.2028,lon:60.6833,p:"سیستان و بلوچستان"},
{n:"چابهار",lat:25.2919,lon:60.643,p:"سیستان و بلوچستان"},
{n:"زابلی",lat:27.1333,lon:61.4833,p:"سیستان و بلوچستان"},
{n:"سراوان",lat:27.37,lon:62.33,p:"سیستان و بلوچستان"},
{n:"خاش",lat:28.2167,lon:61.2,p:"سیستان و بلوچستان"},
{n:"نیک‌شهر",lat:26.2333,lon:60.2167,p:"سیستان و بلوچستان"},
{n:"دلگان",lat:27.5,lon:59.9,p:"سیستان و بلوچستان"},
{n:"مهرستان",lat:27.1333,lon:61.5667,p:"سیستان و بلوچستان"},
{n:"ملکان",lat:37.15,lon:46.1,p:"آذربایجان شرقی"},
{n:"هادیشهر",lat:38.5,lon:46.0,p:"آذربایجان شرقی"},
{n:"اهر",lat:38.4774,lon:47.0696,p:"آذربایجان شرقی"},
{n:"سراب",lat:37.9408,lon:47.5367,p:"آذربایجان شرقی"},
{n:"بناب",lat:37.3403,lon:46.1386,p:"آذربایجان شرقی"},
{n:"جلفا",lat:38.95,lon:45.6167,p:"آذربایجان شرقی"},
{n:"مرزن‌آباد",lat:36.85,lon:51.6667,p:"مازندران"},
{n:"پل سفید",lat:36.0,lon:52.75,p:"مازندران"},
{n:"قصر شیرین",lat:34.5833,lon:45.5833,p:"کرمانشاه"},
{n:"اسلام آباد غرب",lat:34.1167,lon:46.5167,p:"کرمانشاه"},
{n:"سنقر",lat:34.7833,lon:47.6,p:"کرمانشاه"},
{n:"هرسین",lat:34.2667,lon:47.5,p:"کرمانشاه"},
{n:"صحنه",lat:34.4833,lon:47.7667,p:"کرمانشاه"},
{n:"گلپایگان",lat:33.45,lon:50.2833,p:"اصفهان"},
{n:"خمینی‌شهر",lat:32.7,lon:51.5167,p:"اصفهان"},
{n:"شاهین‌شهر",lat:33.9667,lon:51.5333,p:"اصفهان"},
{n:"فولادشهر",lat:32.55,lon:51.4667,p:"اصفهان"},
{n:"زرین‌شهر",lat:32.3333,lon:51.3333,p:"اصفهان"},
{n:"سمیرم",lat:31.4167,lon:51.5667,p:"اصفهان"},
{n:"کوهپایه",lat:32.4667,lon:51.9,p:"اصفهان"},
{n:"محلات",lat:33.9,lon:50.45,p:"مرکزی"},
{n:"خمین",lat:33.6333,lon:50.0833,p:"مرکزی"},
{n:"ساوه",lat:35.0213,lon:50.3568,p:"مرکزی"},
{n:"کمیجان",lat:33.75,lon:50.0,p:"مرکزی"},
{n:"تاکستان",lat:36.5167,lon:49.7,p:"قزوین"},
{n:"آبیک",lat:36.0333,lon:50.5333,p:"قزوین"},
{n:"بوئین زهرا",lat:36.0667,lon:49.3,p:"قزوین"},
{n:"الوند",lat:36.3333,lon:50.2833,p:"قزوین"},
{n:"ورامین",lat:35.3242,lon:51.6459,p:"تهران"},
{n:"شهریار",lat:35.6589,lon:51.0578,p:"تهران"},
{n:"قدس",lat:35.7167,lon:51.1,p:"تهران"},
{n:"ملارد",lat:35.6833,lon:51.0167,p:"تهران"},
{n:"اسلامشهر",lat:35.55,lon:51.2333,p:"تهران"},
{n:"پاکدشت",lat:35.4667,lon:51.6833,p:"تهران"},
{n:"پردیس",lat:35.75,lon:51.8333,p:"تهران"},
{n:"لواسان",lat:35.8333,lon:51.75,p:"تهران"},
{n:"فیروزکوه",lat:35.75,lon:52.7833,p:"تهران"},
{n:"نسیم شهر",lat:35.5333,lon:51.1833,p:"تهران"},
{n:"رباط کریم",lat:35.4833,lon:51.0833,p:"تهران"},
{n:"صنعتی",lat:35.6833,lon:51.05,p:"تهران"}
];
  var POPULAR = [
    {n:"تهران",lat:35.6892,lon:51.3890},{n:"مشهد",lat:36.2605,lon:59.6168},
    {n:"اصفهان",lat:32.6539,lon:51.6660},{n:"شیراز",lat:29.5918,lon:52.5837},
    {n:"تبریز",lat:38.0800,lon:46.2919},{n:"ساری",lat:36.5633,lon:53.0601},
    {n:"بابل",lat:36.5513,lon:52.6784},{n:"آمل",lat:36.4696,lon:52.3507}
  ];
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function norm(s){return String(s).replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ی").replace(/[آأإ]/g,"ا").replace(/[ً-ٰٟ]/g,"").replace(/ـ/g,"").replace(/\u200c/g," ").replace(/\s+/g," ").trim();}
  function compact(s){return norm(s).replace(/ /g,"");}

  /* ---------- پین شهر ---------- */
  function pins(){
    var p = (global.WXS && WXS.store.get().pinnedCities) || [];
    return Array.isArray(p) ? p.filter(function(c){return c && c.n && isFinite(c.lat) && isFinite(c.lon);}) : [];
  }
  function same(a,b){return Math.abs(a.lat-b.lat)<0.01 && Math.abs(a.lon-b.lon)<0.01;}
  function isPinned(c){return pins().some(function(p){return same(p,c);});}
  function savePins(list){
    var primary = list[0] || null;
    WXS.store.update({pinnedCities:list, defaultCity:primary});
    return list;
  }
  function togglePin(c){
    var list = pins(), city = {n:c.n||c.name, lat:+c.lat, lon:+c.lon};
    if (list.some(function(p){return same(p,city);})) {
      savePins(list.filter(function(p){return !same(p,city);}));
      return false;
    }
    list.unshift(city);
    savePins(list.slice(0,6));
    return true;
  }
  function setPrimary(c){
    var list = pins().filter(function(p){return !same(p,c);});
    list.unshift({n:c.n||c.name, lat:+c.lat, lon:+c.lon});
    return savePins(list.slice(0,6));
  }
  function pinBtn(c){
    var on = isPinned(c);
    return '<button type="button" class="pin-btn'+(on?' on':'')+'" data-pin="1" '+
      'data-n="'+esc(c.n||c.name)+'" data-lat="'+c.lat+'" data-lon="'+c.lon+'" '+
      'aria-pressed="'+on+'" aria-label="'+(on?'حذف پین ':'پین کردن ')+esc(c.n||c.name)+' در صفحه اصلی" '+
      'title="'+(on?'پین شده — برای حذف بزن':'پین در صفحه اصلی')+'">'+(on?'📌':'📍')+'</button>';
  }

  /* ---------- جستجو ---------- */
  function localSearch(q){
    var nq = norm(q);
    var cq = compact(q);
    return IRAN_CITIES.filter(function(c){
      var nn=norm(c.n), np=norm(c.p), cn=compact(c.n);
      return nn.indexOf(nq)===0 || nn.indexOf(" "+nq)>-1 || cn.indexOf(cq)===0 ||
        (nq.length>=3 && nn.indexOf(nq)>-1) || (q.length>=3 && np.indexOf(nq)===0);
    }).slice(0,12).map(function(c){return {name:c.n,sub:c.p+"، ایران",lat:c.lat,lon:c.lon};});
  }
  function attach(opts){
    var qEl=opts.input, resEl=opts.results, clearBtn=opts.clear||null;
    var timer=null, ctrl=null, lastQ=""; var apiCache={};
    function render(list,q){
      if(!list.length){
        resEl.innerHTML='<div class="empty">شهری با نام «'+esc(q)+'» پیدا نشد<br>املای دیگه‌ای رو امتحان کن</div>';
        return;
      }
      resEl.innerHTML=list.map(function(c,i){
        return '<div class="city-row" style="animation-delay:'+(i*40)+'ms">'+
          '<a class="c-main" href="weather.html?name='+encodeURIComponent(c.name)+'&lat='+c.lat+'&lon='+c.lon+'">'+
          '<span class="c-name">'+esc(c.name)+'</span>'+
          '<span class="c-sub" style="display:block">'+esc(c.sub||'')+'</span></a>'+
          pinBtn({n:c.name,lat:c.lat,lon:c.lon})+
          '<span class="c-go">مشاهده ‹</span></div>';
      }).join('');
    }
      function handleApi(d,q,local){
          if(q!==lastQ) return;
          var api=(d.results||[]).map(function(c){return {name:c.name,lat:c.latitude,lon:c.longitude,
            sub:[c.admin1,c.country].filter(Boolean).join("، ")};});
          if(api.length){
            var seen={};
            local.forEach(function(c){seen[compact(c.name)+'|'+c.lat.toFixed(1)+'|'+c.lon.toFixed(1)]=1;});
            render(local.concat(api.filter(function(a){
              var k=compact(a.name)+'|'+a.lat.toFixed(1)+'|'+a.lon.toFixed(1);
              if(seen[k])return false; seen[k]=1; return true;
            })),q);
          } else if(!local.length) render([],q);
      }
    function search(q){
      if(ctrl) ctrl.abort();
      ctrl = ('AbortController' in global) ? new AbortController() : null;
      var local = localSearch(q);
      if(local.length) render(local,q);
      else resEl.innerHTML='<div class="empty">در حال جستجو…</div>';
      if(apiCache[q]){ handleApi(apiCache[q],q,local); return; }
      fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+
            '&count=12&language=fa&format=json', ctrl?{signal:ctrl.signal}:undefined)
        .then(function(r){return r.ok?r.json():{results:[]};})
        .then(function(d){ apiCache[q]=d; handleApi(d,q,local); })
        .catch(function(){ if(q===lastQ && !local.length) render([],q); });
    }
    qEl.addEventListener('input',function(){
      var v=qEl.value.trim();
      if(clearBtn) clearBtn.style.display=v?'block':'none';
      if(opts.onQuery) opts.onQuery(v);
      clearTimeout(timer);
      if(v.length<2){ lastQ=''; if(ctrl)ctrl.abort(); resEl.innerHTML=''; return; }
      var loc=localSearch(v); if(loc.length) render(loc,v);
      timer=setTimeout(function(){lastQ=v;search(v);},250);
    });
    resEl.addEventListener('click',function(e){
      var b=e.target.closest('[data-pin]'); if(!b) return;
      e.preventDefault();
      var on=togglePin({n:b.dataset.n,lat:+b.dataset.lat,lon:+b.dataset.lon});
      b.classList.toggle('on',on); b.textContent=on?'📌':'📍';
      b.setAttribute('aria-pressed',on);
      if(opts.onPinChange) opts.onPinChange();
    });
    if(clearBtn) clearBtn.addEventListener('click',function(){
      clearTimeout(timer); lastQ=''; if(ctrl)ctrl.abort();
      qEl.value=''; clearBtn.style.display='none'; resEl.innerHTML='';
      if(opts.onQuery) opts.onQuery('');
      qEl.focus();
    });
    return {refreshPins:function(){
      resEl.querySelectorAll('[data-pin]').forEach(function(b){
        var on=isPinned({lat:+b.dataset.lat,lon:+b.dataset.lon});
        b.classList.toggle('on',on); b.textContent=on?'📌':'📍'; b.setAttribute('aria-pressed',on);
      });
    }};
  }
  global.WXSearch = {POPULAR:POPULAR, pins:pins, isPinned:isPinned, togglePin:togglePin,
    setPrimary:setPrimary, pinBtn:pinBtn, attach:attach, esc:esc};
})(window);
