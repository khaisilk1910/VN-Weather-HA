/* VN Weather HA — 6 weather designs. Offline and image-free. MIT License. */
(() => {
  'use strict';
  const TAG = 'vn-weather-ha-card';
  const EDITOR = 'vn-weather-ha-card-editor';
  const DESIGNS = Object.freeze({
    'liquid-glass': '01 · Liquid Glass — Apple Weather',
    'bento-grid': '02 · Bento Grid — Modern Dashboard',
    'dynamic-sky': '03 · Dynamic Sky — Live Weather',
    'obsidian-luxury': '04 · Obsidian Luxury — Champagne Gold',
    'spatial-visionos': '05 · Spatial VisionOS — Aurora Glass',
    'editorial-swiss': '06 · Editorial Swiss — Alabaster / Carbon',
  });
  const DEFAULTS = Object.freeze({
    mode: 'detailed', design: 'liquid-glass', forecast_type: 'daily', forecast_slots: 7,
    show_forecast: true, show_source: true, show_date: true, auto_day_night: true,
    effects: 'subtle', contrast: 'auto', language: 'auto', show_chart: false,
    background_transparency: 0, show_design_switch: true,
  });
  const I18N = {
    vi: {weather:'DỰ BÁO THỜI TIẾT',compact:'Thu gọn',detailed:'Mở rộng',hourly:'Theo giờ',daily:'Theo ngày',
      feels:'Cảm nhận',humidity:'Độ ẩm',pressure:'Áp suất',wind:'Gió',gust:'Gió giật',cloud:'Mây che',
      visibility:'Tầm nhìn',uv:'Chỉ số UV',dew:'Điểm sương',rain:'Khả năng mưa',sunup:'Bình minh',
      sundown:'Hoàng hôn',high:'Cao nhất',low:'Thấp nhất',updated:'Cập nhật',stale:'Dữ liệu lưu tạm, có thể đã cũ',
      empty:'Chưa có dữ liệu thời tiết. Kiểm tra kết nối và thực thể weather.',
      choose:'Hãy chọn thực thể weather trong trình chỉnh sửa thẻ.',source:'Nguồn',
      noforecast:'Chưa có dữ liệu dự báo',today:'Hôm nay',forecast:'DỰ BÁO THỜI TIẾT',chart:'Biểu đồ',list:'Danh sách',
      daylight:'Ánh sáng ban ngày',dayLength:'Độ dài ngày',sunLeft:'Còn lại',switch_design:'Đổi giao diện',next_design:'Chuyển sang',condition:{sunny:'Trời nắng','clear-night':'Trời quang',partlycloudy:'Có mây rải rác',
        cloudy:'Nhiều mây',rainy:'Trời mưa',pouring:'Mưa to',fog:'Sương mù',lightning:'Dông',
        'lightning-rainy':'Dông mưa',snowy:'Tuyết','snowy-rainy':'Mưa tuyết',windy:'Nhiều gió',
        'windy-variant':'Nhiều gió',hail:'Mưa đá',exceptional:'Thời tiết cực đoan'}},
    en: {weather:'WEATHER FORECAST',compact:'Collapse',detailed:'Expand',hourly:'Hourly',daily:'Daily',
      feels:'Feels like',humidity:'Humidity',pressure:'Pressure',wind:'Wind',gust:'Gusts',cloud:'Clouds',
      visibility:'Visibility',uv:'UV index',dew:'Dew point',rain:'Rain chance',sunup:'Sunrise',
      sundown:'Sunset',high:'High',low:'Low',updated:'Updated',stale:'Cached weather data may be outdated',
      empty:'No weather data. Check the integration and weather entity.',
      choose:'Choose a weather entity in the card editor.',source:'Source',noforecast:'No forecast available',
      today:'Today',forecast:'WEATHER FORECAST',chart:'Chart',list:'List',daylight:'Daylight',dayLength:'Day length',sunLeft:'Remaining',switch_design:'Switch design',next_design:'Switch to',
      condition:{sunny:'Sunny','clear-night':'Clear night',partlycloudy:'Partly cloudy',cloudy:'Cloudy',
        rainy:'Rain',pouring:'Heavy rain',fog:'Fog',lightning:'Thunderstorm',
        'lightning-rainy':'Thunderstorms',snowy:'Snow','snowy-rainy':'Sleet',windy:'Windy',
        'windy-variant':'Windy',hail:'Hail',exceptional:'Severe weather'}},
  };
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = value => typeof value === 'number' && Number.isFinite(value);
  const clamp = (value,low,high) => Math.min(high,Math.max(low,Number.isFinite(Number(value))?Number(value):low));
  const numberText = (value,digits=0) => num(value)
    ? new Intl.NumberFormat(undefined,{maximumFractionDigits:digits}).format(value) : '—';
  const metric = (value,unit='',digits=0) => num(value) ? `${numberText(value,digits)}${unit?' '+unit:''}` : null;
  const unitFrom = (s,key,fallback) => s?.attributes?.[key] || fallback;
  const sourceName = value => value==='open_meteo'?'Open-Meteo':value==='met_norway'?'MET Norway':(value||'—');
  const VI_DAYS = {Sun:'CN',Mon:'T2',Tue:'T3',Wed:'T4',Thu:'T5',Fri:'T6',Sat:'T7'};
  const VI_FULL_DAYS = {Sunday:'Chủ Nhật',Monday:'Thứ Hai',Tuesday:'Thứ Ba',Wednesday:'Thứ Tư',
    Thursday:'Thứ Năm',Friday:'Thứ Sáu',Saturday:'Thứ Bảy'};
  const dateParts = (date,tz,options) => {
    const opts={...options}; if(tz)opts.timeZone=tz;
    try{return new Intl.DateTimeFormat('en-US',opts).formatToParts(date);}
    catch(_e){delete opts.timeZone;return new Intl.DateTimeFormat('en-US',opts).formatToParts(date);}
  };
  const part = (parts,key) => parts.find(p=>p.type===key)?.value||'';
  const displayDate = (date,tz,lang,format='short') => {
    if(!date)return '—';const d=new Date(date);if(!Number.isFinite(d.getTime()))return '—';
    const clock=format==='clock',full=format==='full';
    const pts=dateParts(d,tz,clock?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:
      {weekday:full?'long':'short',day:'2-digit',month:'2-digit',...(full?{year:'numeric'}:{})});
    if(clock)return `${part(pts,'hour')}:${part(pts,'minute')}`;
    const wd=part(pts,'weekday'),day=part(pts,'day'),month=part(pts,'month');
    if(lang==='vi')return full?`${VI_FULL_DAYS[wd]||wd}, ${day}/${month}/${part(pts,'year')}`:
      `${VI_DAYS[wd]||wd}, ${Number(day)}/${Number(month)}`;
    return full?`${wd}, ${month}/${day}/${part(pts,'year')}`:`${wd}, ${Number(month)}/${Number(day)}`;
  };
  const HOUR_LABEL = (date,tz) => displayDate(date,tz,'en','clock');
  const calendarIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>';
  const ICON_PATHS = {
    humidity:'<path d="M12 2C8 8 5 12 5 16a7 7 0 0 0 14 0c0-4-3-8-7-14Z"/>',
    wind:'<path d="M3 8h13a3 3 0 1 0-3-3M2 12h18a3 3 0 1 1-3 3M4 16h8a3 3 0 1 1-3 3"/>',
    pressure:'<circle cx="12" cy="12" r="9"/><path d="m12 12 5-5M5 18h14"/>',
    visibility:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    uv:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    cloud:'<path d="M5 18a4 4 0 0 1 0-8 7 7 0 0 1 13-2 5 5 0 0 1 1 10Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    dew:'<path d="M12 2C8 8 5 12 5 16a7 7 0 0 0 14 0c0-4-3-8-7-14Z"/><path d="M8 16a4 4 0 0 0 4 4"/>',
  };
  const icon = name => `<svg class="metric-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]||ICON_PATHS.cloud}</svg>`;
  // Self-contained vector weather symbols: never fetch bitmap images or icon libraries.
  const weatherIcon = (condition,size='medium') => {
    const sunny=condition==='sunny',night=condition==='clear-night',partly=condition==='partlycloudy'||condition==='partlycloudy-night';
    const rainy=['rainy','pouring','snowy-rainy'].includes(condition);
    const storm=['lightning','lightning-rainy','exceptional'].includes(condition);
    const snow=['snowy','hail'].includes(condition),fog=condition==='fog';
    const cloud='<g class="vnh-icon-cloud"><path d="M21 49h32c6 0 10-4.5 10-10a10 10 0 0 0-10-10c-2-8-9-13-17-13-9 0-16 7-17 15a9 9 0 0 0 2 18Z" fill="url(#vnh-cloud)" stroke="#ffffff" stroke-opacity=".58" stroke-width="1"/><path d="M23 37c3-8 10-12 18-11" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round" fill="none"/></g>';
    const sun='<g class="vnh-icon-sun"><circle cx="43" cy="25" r="22" fill="#ffe278" opacity=".17"/><circle cx="43" cy="25" r="17" fill="#ffd75b" opacity=".19"/><circle cx="43" cy="25" r="14" fill="url(#vnh-sun)"/><path d="M34 18a11 11 0 0 1 8-4" stroke="#fff7bf" stroke-opacity=".85" stroke-width="2" fill="none" stroke-linecap="round"/></g>';
    const moon='<path d="M47 8c-12 4-17 20-8 29 4 5 10 6 15 5-5 8-18 11-27 5-10-7-12-21-5-31C28 8 39 6 47 8Z" fill="#fde68a"/>';
    const flakes=snow?'<g fill="#dcf8ff"><circle cx="26" cy="56" r="2"/><circle cx="39" cy="58" r="2"/><circle cx="52" cy="56" r="2"/></g>':'';
    const rain=rainy?'<g class="vnh-icon-rain"><path d="M27 53l-4 8m15-8-4 8m16-8-4 8" stroke="#6bd9ff" stroke-width="3.5" stroke-linecap="round"/></g>':'';
    const bolt=storm?'<path class="vnh-icon-bolt" d="M38 42l-8 14h8l-3 12 16-19H41l6-7Z" fill="#fde047"/>':'';
    const mist=fog?'<path d="M17 54h38M22 60h29" stroke="#e0f2fe" stroke-width="3" stroke-linecap="round"/>':'';
    const graphic= sunny?sun:night?moon:partly?`${condition==='partlycloudy-night'?moon:sun}${cloud}`:`${cloud}${rain}${bolt}${flakes}${mist}`;
    return `<svg class="weather-symbol weather-symbol-${size}" viewBox="${size==='large'?'7 1 62 64':'0 0 72 72'}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="vnh-cloud" x1="0" x2=".6" y1="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".5" stop-color="#e8f5ff"/><stop offset="1" stop-color="#8ab6e5"/></linearGradient>
      <linearGradient id="vnh-sun" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#fff3a6"/><stop offset="1" stop-color="#ffad2e"/></linearGradient>
      </defs>${graphic}</svg>`;
  };
  // Small condition icon placed above a chart day/hour label (nested SVG).
  const chartIcon = (condition,x,y,size=18) => weatherIcon(condition||'cloudy','small')
    .replace('<svg ',`<svg x="${(x-size/2).toFixed(1)}" y="${y}" width="${size}" height="${size}" `);
  const STYLE = `
    :host {display:block;font-family:var(--primary-font-family,"Plus Jakarta Sans",Inter,system-ui,sans-serif);}
    *{box-sizing:border-box}button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    button:focus-visible,[data-action="more"]:focus-visible{outline:2px solid #fff;outline-offset:3px}
    ha-card{display:block;position:relative;isolation:isolate;overflow:hidden;border-radius:30px;color:#fff;
      --muted:rgba(235,245,255,.75);--panel:rgba(255,255,255,.085);--edge:rgba(255,255,255,.18);
      --vnh-bg-opacity:1;--vnh-card-background:#14345c;
      border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 42px -16px rgba(0,12,35,.55);
      background:transparent!important;font-size:13px;line-height:1.35;min-width:0}
    ha-card::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;
      background:var(--vnh-card-background);opacity:var(--vnh-bg-opacity);
      transition:opacity .28s ease,background .7s ease}
    ha-card.design-liquid-glass{--vnh-card-background:radial-gradient(circle at 83% 11%,rgba(253,224,71,.26),transparent 35%),
      radial-gradient(ellipse at 16% 38%,rgba(125,211,252,.37),transparent 58%),
      linear-gradient(165deg,#1e4b7a 0%,#2a629a 38%,#1d3e69 72%,#132847 100%);
      border-color:rgba(255,255,255,.25);--muted:rgba(231,246,255,.80);--edge:rgba(255,255,255,.22)}
    ha-card.design-bento-grid{--vnh-card-background:linear-gradient(180deg,#161d2d 0%,#0f1420 100%);
      --muted:rgba(185,199,219,.84);--panel:rgba(255,255,255,.045);--edge:rgba(255,255,255,.085)}
    ha-card.design-dynamic-sky{--vnh-card-background:linear-gradient(165deg,#2563eb 0%,#3b82f6 42%,#1e40af 100%);
      --muted:rgba(240,247,255,.82)}
    ha-card.design-dynamic-sky.weather-rain{--vnh-card-background:linear-gradient(165deg,#1e293b,#334155 48%,#0f172a)}
    ha-card.design-dynamic-sky.weather-storm{--vnh-card-background:linear-gradient(165deg,#0f172a,#1e1b4b 50%,#090d16)}
    ha-card.design-dynamic-sky.phase-dusk:not(.weather-rain):not(.weather-storm),ha-card.design-dynamic-sky.phase-dawn:not(.weather-rain):not(.weather-storm){
      --vnh-card-background:linear-gradient(165deg,#4c1d95,#c026d3 36%,#ea580c 78%,#fbbf24)}
    ha-card.design-dynamic-sky.phase-night:not(.weather-rain):not(.weather-storm){
      --vnh-card-background:linear-gradient(165deg,#020617,#0f172a 55%,#1e1b4b)}
    ha-card.design-dynamic-sky.weather-fog{--vnh-card-background:linear-gradient(155deg,#42556b,#647f91 55%,#2b4256)}
    ha-card.design-dynamic-sky.weather-snow{--vnh-card-background:linear-gradient(155deg,#5f80ae,#7398b8 55%,#314c78)}
    .sky-layer{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none;
      opacity:var(--vnh-bg-opacity);transition:opacity .28s ease}
    .design-dynamic-sky .sky-layer{display:block}
    .sky-orb{position:absolute;width:245px;height:245px;right:-82px;top:-65px;border-radius:50%;
      background:radial-gradient(circle,rgba(253,230,138,.35),rgba(255,255,255,.09) 28%,transparent 72%)}
    .phase-night .sky-orb,.weather-storm .sky-orb{opacity:.06}
    .sky-cloud{position:absolute;width:180px;height:70px;border-radius:50%;filter:blur(17px);
      background:rgba(238,247,255,.13);animation:skyDrift 24s linear infinite;left:-70px;top:16%}
    .sky-cloud:nth-child(3){top:43%;left:28%;width:230px;opacity:.5;animation-duration:34s;animation-delay:-12s}
    .sky-cloud:nth-child(4){top:73%;left:-50px;width:175px;opacity:.45;animation-duration:31s;animation-delay:-6s}
    .sky-rain,.sky-star{position:absolute;display:none;left:var(--x);top:var(--y)}
    .weather-rain .sky-rain,.weather-storm .sky-rain,.weather-snow .sky-rain{display:block}
    .sky-rain{height:24px;width:1.3px;background:linear-gradient(transparent,rgba(191,231,255,.66));
      transform:rotate(17deg);animation:skyRain var(--speed) linear infinite;animation-delay:var(--delay)}
    .weather-snow .sky-rain{height:5px;width:5px;background:rgba(248,251,255,.82);border-radius:50%;animation-name:skySnow}
    .phase-night:not(.weather-rain):not(.weather-storm) .sky-star{display:block}
    .sky-star{height:var(--r);width:var(--r);border-radius:50%;background:#fff8cb;animation:skyTwinkle var(--speed) ease-in-out infinite alternate}
    .weather-storm .sky-layer:after{content:'';position:absolute;inset:0;background:#fff;opacity:0;animation:skyFlash 12s linear infinite}
    .effects-off .sky-cloud,.effects-off .sky-rain,.effects-off .sky-star,.effects-off .sky-layer:after{animation:none!important}
    .effects-off .sky-rain,.effects-off .sky-layer:after{display:none!important}
    .effects-off .weather-symbol-large{animation:none!important}
    .effects-subtle .sky-rain:nth-child(n+27){display:none}
    .paused .sky-cloud,.paused .sky-rain,.paused .sky-star,.paused .sky-layer:after,.paused .weather-symbol-large{animation-play-state:paused!important}
    .preview *,.preview *:before,.preview *:after{animation:none!important;transition:none!important}
    .preview button,.preview .hero,.preview .spatial-point,
    .edit-mode button,.edit-mode .hero,.edit-mode .spatial-point{pointer-events:none!important}
    .content{position:relative;z-index:2;padding:15px 17px 13px}
    .design-bento-grid .content{padding:13px 14px 12px}
    .header{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;min-width:0}
    .header-copy{min-width:0;flex:1}.eyebrow{font-size:10px;letter-spacing:.15em;font-weight:800;color:var(--muted)}
    .location{font-size:23px;line-height:1.12;letter-spacing:-.035em;font-weight:800;margin:3px 0 0;overflow-wrap:anywhere}
    .date-line{margin:3px 0 0;display:flex;align-items:center;gap:5px;font-size:11px;color:var(--muted);font-weight:550}
    .date-line svg{width:13px;height:13px;flex-shrink:0}.date-line[hidden]{display:none}
    /* Two minimal controls are always side-by-side, including compact mode. */
    .header-actions{display:flex;align-items:center;justify-content:flex-end;gap:7px;flex-shrink:0}
    .design-cycle{display:inline-grid;place-items:center;flex-shrink:0;width:38px;height:38px;min-width:38px;
      border-radius:50%;padding:0;cursor:pointer;color:#fff;
      border:1px solid rgba(255,255,255,.43);
      background:linear-gradient(145deg,rgba(255,255,255,.28),rgba(255,255,255,.085));
      -webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 5px 16px rgba(12,32,77,.17);
      transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease,background .25s ease}
    .design-cycle:hover{transform:translateY(-1px);border-color:rgba(255,255,255,.76);
      background:linear-gradient(145deg,rgba(255,255,255,.43),rgba(255,255,255,.15));
      box-shadow:inset 0 1px 0 rgba(255,255,255,.48),0 7px 18px rgba(9,30,73,.23)}
    .design-cycle:active{transform:scale(.94)}
    .design-cycle:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .design-cycle svg{width:19px;height:19px;display:block;stroke:currentColor;fill:none;stroke-width:1.9;
      stroke-linecap:round;stroke-linejoin:round;transition:transform .3s cubic-bezier(.22,1,.36,1)}
    .design-cycle:hover svg{transform:rotate(45deg)}
    .design-cycle[hidden]{display:none!important}
    .design-bento-grid .design-cycle{background:linear-gradient(145deg,rgba(145,130,255,.25),rgba(255,255,255,.065));
      border-color:rgba(198,187,255,.36)}
    .collapse-button{display:inline-grid;place-items:center;flex-shrink:0;
      width:38px;height:38px;min-width:38px;padding:0;border-radius:50%;cursor:pointer;
      border:1px solid rgba(255,255,255,.46);background:linear-gradient(145deg,rgba(255,255,255,.29),rgba(255,255,255,.09));
      box-shadow:inset 0 1px 0 rgba(255,255,255,.38),0 5px 16px rgba(12,32,77,.17);
      color:#fff;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
      transition:transform .24s ease,background .25s ease,border-color .25s ease,box-shadow .25s ease}
    .collapse-button:hover{transform:translateY(-1px);border-color:rgba(255,255,255,.76);
      background:linear-gradient(145deg,rgba(255,255,255,.43),rgba(255,255,255,.17));
      box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 7px 19px rgba(5,24,65,.22)}
    .collapse-button:active{transform:translateY(0) scale(.95)}
    .collapse-button:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .collapse-arrow{width:17px;height:17px;display:block;stroke:currentColor;fill:none;stroke-width:2.4;
      stroke-linecap:round;stroke-linejoin:round;transition:transform .32s cubic-bezier(.22,1,.36,1)}
    .compact .collapse-arrow{transform:rotate(180deg)}
    .design-bento-grid .collapse-button{background:linear-gradient(145deg,rgba(145,130,255,.25),rgba(255,255,255,.065));
      border-color:rgba(198,187,255,.36)}
    .design-bento-grid .location{font-size:16px;margin:0;padding-left:13px;position:relative}
    .design-bento-grid .location:before{content:'';position:absolute;left:0;top:6px;height:7px;width:7px;border-radius:50%;background:#34d399;
      box-shadow:0 0 9px #34d399}
    .design-bento-grid .date-line{padding-left:13px}
    .design-bento-grid .eyebrow{display:none}
    .hero{display:flex;align-items:center;justify-content:space-between;gap:2px;min-width:0;cursor:pointer;
      border-radius:16px;outline:none;margin:9px 0 9px}
    .temperature{font-size:61px;font-weight:850;letter-spacing:-.075em;line-height:1;white-space:nowrap;
      text-shadow:0 6px 22px rgba(0,0,0,.19);font-variant-numeric:tabular-nums}
    .temp-unit{font-size:.53em;font-weight:650;letter-spacing:-.05em;vertical-align:top;margin-left:2px}
    .hero-copy{min-width:0;flex:1 1 auto;position:relative;z-index:1}
    .condition{margin-top:6px;font-size:15px;font-weight:700}
    .summary{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin-top:7px;font-size:10px;line-height:1.35}
    .summary-chip{display:inline-flex;align-items:center;gap:4px;min-height:22px;border:1px solid transparent;
      border-radius:8px;padding:3px 7px;font-weight:750;white-space:nowrap;letter-spacing:.005em}
    .summary-feels{color:#e6d6ff;background:rgba(167,139,250,.18);border-color:rgba(216,190,255,.19)}
    .summary-high{color:#ffe09d;background:rgba(255,176,67,.17);border-color:rgba(255,215,146,.2)}
    .summary-low{color:#a5edff;background:rgba(56,189,248,.18);border-color:rgba(166,233,255,.2)}
    .summary-chip .summary-icon{font-size:12px;font-weight:900;line-height:1}
    .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
    .weather-symbol{display:block;overflow:visible;flex-shrink:0}
    .weather-symbol-large{width:clamp(104px,33%,134px);height:auto;aspect-ratio:1;overflow:visible;
      filter:drop-shadow(0 14px 15px rgba(6,23,54,.25)) drop-shadow(0 0 13px rgba(181,222,255,.16));
      transform:translate3d(0,0,0);will-change:transform;animation:iconFloat 5.8s ease-in-out infinite}
    .weather-symbol-large .vnh-icon-sun{transform-origin:43px 25px;animation:iconSunGlow 6.4s ease-in-out infinite}
    .weather-symbol-large .vnh-icon-cloud{animation:iconCloudDrift 6.2s ease-in-out infinite}
    .weather-symbol-large .vnh-icon-rain{animation:iconRainShimmer 2.2s ease-in-out infinite}
    .weather-symbol-large .vnh-icon-bolt{animation:iconLightning 5.8s ease-in-out infinite}
    .weather-symbol-small{width:30px;height:30px}.weather-symbol-medium{width:45px;height:45px}
    .details{display:grid;gap:8px;margin-top:9px}.compact .details{display:none}
    .panel{min-width:0;background:var(--panel);border:1px solid var(--edge);border-radius:18px;padding:11px;
      -webkit-backdrop-filter:blur(19px);backdrop-filter:blur(19px)}
    .design-liquid-glass .panel{background:rgba(255,255,255,.095);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 7px 20px -10px rgba(0,0,0,.36)}
    .section-label{display:flex;gap:5px;align-items:center;color:var(--muted);font-size:10px;letter-spacing:.085em;font-weight:800;text-transform:uppercase}
    .section-label .metric-icon{width:14px;height:14px}.metric-value{font-weight:800;font-size:25px;margin-top:6px;line-height:1.12;white-space:nowrap}
    .metric-value .metric-unit{font-size:11px;opacity:.78;font-weight:600}.metric-sub{font-size:10px;color:var(--muted);margin-top:5px}
    .metric-sub b{color:#fff}.details-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .details-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
    .progress{height:6px;width:100%;margin-top:9px;border-radius:999px;background:rgba(255,255,255,.14);overflow:hidden}
    .progress>i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#7dd3fc,#67e8f9)}
    .uv-gradient{height:6px;position:relative;margin-top:9px;border-radius:99px;
      background:linear-gradient(90deg,#34d399,#fbbf24,#f97316,#f43f5e)}
    .uv-gradient:after{content:'';position:absolute;top:50%;left:var(--uv);transform:translate(-50%,-50%);
      width:9px;height:9px;border-radius:50%;background:#fff;border:2px solid #334155}
    .mini-panel{padding:9px 10px}.mini-panel .metric-value{font-size:15px;margin-top:6px;white-space:normal;overflow-wrap:anywhere}
    .mini-panel .metric-sub{margin-top:3px}.mini-panel .section-label{font-size:9px;letter-spacing:.03em}
    /* Always-visible solar overview, intentionally kept outside .details / compact visibility rules. */
    .sun-overview{margin-top:9px;padding:10px 12px 9px}
    .sun-header{display:flex;align-items:center;justify-content:space-between;gap:7px}
    .sun-remaining{font-size:10px;color:#fde68a;text-align:right;white-space:nowrap}
    .sun-path{display:block;width:100%;height:auto;max-height:62px;margin:2px 0 -2px}
    .sun-times{display:flex;justify-content:space-between;align-items:center;gap:6px;color:var(--muted);font-size:10px}
    .sun-times b{color:#fff;font-weight:750}
    .sun-unavailable .sun-path{opacity:.35}
    .design-bento-grid .sun-overview{border-radius:19px;background:rgba(255,255,255,.052)}
    .design-bento-grid .sun-overview .sun-times{font-size:11px}
    .design-dynamic-sky .sun-overview{background:rgba(15,23,42,.31);border-color:rgba(255,255,255,.16);
      backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .compass{height:36px;width:36px;border:1px solid rgba(255,255,255,.23);background:rgba(255,255,255,.08);
      border-radius:50%;display:grid;place-items:center;flex-shrink:0;color:#99f6e4;font-size:20px}
    .compass>i{font-style:normal;display:block;transform:rotate(var(--deg))}
    .wind-header{display:flex;justify-content:space-between;align-items:flex-start;gap:4px}
    .forecast-shell{margin-top:9px;border:1px solid var(--edge);border-radius:18px;padding:11px;
      background:var(--panel);backdrop-filter:blur(17px);-webkit-backdrop-filter:blur(17px)}
    .forecast-shell[hidden]{display:none}
    .forecast-header{display:flex;align-items:center;justify-content:space-between;gap:7px;flex-wrap:wrap}
    .forecast-label{font-size:10px;font-weight:800;letter-spacing:.06em;color:rgba(255,255,255,.87)}
    .forecast-controls{display:flex;align-items:center;gap:5px}.forecast-tabs{display:flex;gap:2px;padding:3px;background:rgba(0,0,0,.22);border-radius:99px}
    .tab,.chart-toggle{border:0;background:transparent;color:rgba(255,255,255,.65);font-size:10px;font-weight:750;
      padding:5px 9px;border-radius:99px;white-space:nowrap}
    .tab[aria-selected="true"]{background:rgba(255,255,255,.24);color:#fff}
    .chart-toggle{border:1px solid var(--edge);padding:5px 8px;color:#d8c4ff;background:rgba(255,255,255,.045)}
    .chart-toggle[hidden]{display:none}
    .forecast-content{margin-top:8px;min-width:0}
    .forecast-scroll{display:flex;gap:7px;overflow-x:auto;padding-bottom:3px;scrollbar-width:none;
      mask-image:linear-gradient(to right,#000 0%,#000 89%,transparent 100%)}
    .forecast-scroll::-webkit-scrollbar{display:none}
    .forecast-item{flex:0 0 62px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;
      padding:7px 5px;background:rgba(255,255,255,.055);border-radius:14px;text-align:center;border:1px solid transparent}
    .forecast-item:first-child{border-color:rgba(255,255,255,.24);background:rgba(255,255,255,.16)}
    .forecast-day{font-size:11px;font-weight:750}.forecast-date{font-size:9px;color:var(--muted)}
    .forecast-temp{font-size:12px;font-weight:800}.forecast-low{font-size:10px;color:var(--muted)}
    .forecast-pop{font-size:10px;color:#7dd3fc;font-weight:650}
    .forecast-table{display:grid;gap:6px}.forecast-row{display:grid;grid-template-columns:56px 30px 32px minmax(30px,1fr) 34px;
      align-items:center;gap:5px;min-width:0}.forecast-row .weather-symbol{width:28px;height:28px}
    .forecast-day-cell{font-size:11px;font-weight:800}.forecast-day-cell small{font-size:9px;color:var(--muted);display:block;font-weight:550}
    .forecast-low-cell{font-size:11px;color:var(--muted);text-align:right}
    .forecast-high-cell{font-size:11px;font-weight:800}.forecast-temp-track{height:6px;background:rgba(0,0,0,.20);border-radius:99px;position:relative;overflow:hidden}
    .forecast-temp-track i{display:block;position:absolute;top:0;bottom:0;border-radius:99px;
      background:linear-gradient(90deg,#7dd3fc,#fde68a,#fb923c)}
    .forecast-day-cell .pop-inline{font-size:9px;color:#7dd3fc}
    .chart-svg{width:100%;height:auto;overflow:visible;display:block}
    .chart-legend{display:flex;gap:14px;flex-wrap:wrap;margin:0 0 2px;font-size:10px;
      font-weight:700;color:rgba(241,248,255,.85)}
    .chart-legend span{display:inline-flex;align-items:center;gap:5px}
    .chart-legend i{display:inline-block;width:18px;height:0;border-top:2.5px solid #a78bfa;border-radius:3px}
    .chart-legend i.legend-low{border-top-color:#7dd3fc}
    .notice{margin-top:8px;border:1px solid rgba(255,224,142,.42);background:rgba(255,198,84,.13);border-radius:10px;padding:9px;font-size:11px}
    .footer{margin-top:9px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;
      font-size:10px;color:var(--muted);border-top:1px solid rgba(255,255,255,.13);padding-top:8px}
    .source{display:inline-flex;gap:6px;align-items:center}.source-dot{width:6px;height:6px;border-radius:50%;background:#34d399}
    .source.stale .source-dot{background:#fbbf24}.attribution{font-size:9px;color:var(--muted);margin-top:4px;opacity:.75}
    .empty{font-size:12px;color:var(--muted);padding:10px 0}
    /* Bento: asymmetrical full-width hero, radial UV, compass, slim detail pills. */
    .design-bento-grid .hero{background:linear-gradient(125deg,rgba(99,102,241,.19),rgba(30,41,59,.54),rgba(56,189,248,.1));
      border:1px solid rgba(255,255,255,.08);margin:10px 0 0;padding:11px 12px;border-radius:23px}
    .design-bento-grid .temperature{font-size:50px;margin-top:6px}
    .design-bento-grid .condition{display:inline-flex;background:rgba(255,255,255,.09);border-radius:20px;
      padding:5px 9px;color:#bae6fd;font-size:10px;margin:0;font-weight:750}
    .design-bento-grid .summary{margin-top:8px}
    .design-bento-grid .weather-symbol-large{width:clamp(96px,29%,116px)}
    .design-bento-grid .panel{border-radius:22px;background:rgba(255,255,255,.043);border-color:rgba(255,255,255,.085);backdrop-filter:none}
    .design-bento-grid .details-grid-2{gap:8px}
    .design-bento-grid .metric-value{font-size:29px}
    .uv-dial{width:88px;height:88px;margin:6px auto 2px;position:relative}
    .uv-dial svg{width:100%;height:100%;transform:rotate(-90deg)}
    .uv-dial .uv-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
    .uv-center strong{font-size:21px}.uv-center small{font-size:9px;color:#fcd34d}
    .bento-uv{text-align:center}.bento-uv .section-label{justify-content:center}
    .bento-uv .metric-sub{font-size:10px}
    .bento-wind{display:flex;justify-content:space-between;align-items:center;gap:8px}
    .bento-wind .compass{height:67px;width:67px;position:relative;background:rgba(15,23,42,.55)}
    .bento-wind .compass>i{font-size:29px}.bento-wind .compass:after{content:'N';font-size:9px;position:absolute;top:3px;left:50%;transform:translateX(-50%);color:#94a3b8}
    .bento-mini-row .panel{padding:8px 6px;text-align:center;border-radius:16px}
    .bento-mini-row .section-label{justify-content:center;font-size:9px}
    .bento-mini-row .metric-value{font-size:13px;white-space:normal;margin-top:4px}
    .design-bento-grid .forecast-shell{border-radius:22px;background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.085)}
    .design-bento-grid .forecast-item:first-child{background:rgba(139,92,246,.19);border-color:rgba(167,139,250,.3)}
    .design-bento-grid .forecast-label{display:none}
    /* Dynamic Sky: floating HUD, always-on three essentials, night/rain/storm live CSS effects. */
    .design-dynamic-sky .hero{margin:11px 0 10px}
    .design-dynamic-sky .temperature{font-size:62px}
    .design-dynamic-sky .hud-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:8px 0;
      border-radius:17px;background:rgba(15,23,42,.31);border:1px solid rgba(255,255,255,.16);
      backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .hud-item{text-align:center;padding:2px 5px;min-width:0}.hud-item+.hud-item{border-left:1px solid rgba(255,255,255,.14)}
    .hud-label{font-size:9px;letter-spacing:.07em;color:rgba(255,255,255,.75);text-transform:uppercase}
    .hud-value{font-size:13px;font-weight:750;margin-top:4px;overflow-wrap:anywhere}
    .design-dynamic-sky .panel,.design-dynamic-sky .forecast-shell{background:rgba(15,23,42,.31);
      border-color:rgba(255,255,255,.16);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
    .hud-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 13px}
    .hud-detail{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;min-width:0;font-size:11px}
    .hud-detail span{color:var(--muted)}.hud-detail strong{font-size:11px;text-align:right;overflow-wrap:anywhere}
    .contrast-high .panel,.contrast-high .forecast-shell{background:rgba(9,18,34,.85);border-color:rgba(255,255,255,.35)}
    .contrast-high .hud-stats{background:rgba(9,18,34,.78)}
    .compact .details{display:none}
    @keyframes iconFloat{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-6px,0)}}
    @keyframes iconSunGlow{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(1.075);opacity:1}}
    @keyframes iconCloudDrift{0%,100%{transform:translateX(0)}50%{transform:translateX(-1.8px)}}
    @keyframes iconRainShimmer{0%,100%{opacity:.72;transform:translateY(-1px)}50%{opacity:1;transform:translateY(2px)}}
    @keyframes iconLightning{0%,85%,100%{opacity:1}87%{opacity:.35}89%{opacity:1}}
    .effects-off .weather-symbol-large,.effects-off .weather-symbol-large *{animation:none!important}
    .paused .weather-symbol-large,.paused .weather-symbol-large *{animation-play-state:paused!important}
    @keyframes skyDrift{from{transform:translateX(-240px)}to{transform:translateX(750px)}}
    @keyframes skyRain{from{transform:translate3d(0,-120px,0)}to{transform:translate3d(-65px,850px,0)}}
    @keyframes skySnow{from{transform:translate3d(0,-90px,0)}to{transform:translate3d(65px,900px,0)}}
    @keyframes skyTwinkle{from{opacity:.12;transform:scale(.7)}to{opacity:.9;transform:scale(1.3)}}
    @keyframes skyFlash{0%,96%,100%{opacity:0}97%{opacity:.34}98%{opacity:0}98.5%{opacity:.18}}
    /* Luxury 04: Obsidian — mechanical Swiss gauges, champagne gold, matte black. */
    ha-card.design-obsidian-luxury{--vnh-card-background:
      radial-gradient(120% 65% at 86% 0%,rgba(229,199,123,.15),transparent 62%),
      linear-gradient(160deg,#17191e 0%,#101115 49%,#090a0d 100%);
      --muted:#a5a4a7;--panel:rgba(255,255,255,.024);--edge:rgba(229,199,123,.16);
      border-color:rgba(229,199,123,.32);border-radius:28px;
      box-shadow:inset 0 1px 0 rgba(241,223,170,.24),0 25px 57px -20px rgba(0,0,0,.86)}
    .design-obsidian-luxury .content{padding:16px 18px 14px}
    .design-obsidian-luxury .eyebrow{color:#e5c77b;letter-spacing:.20em;font-size:9px}
    .design-obsidian-luxury .location{font-size:19px;font-weight:750;letter-spacing:-.035em;margin-top:4px}
    .design-obsidian-luxury .date-line{color:#929397;font-size:11px}
    .design-obsidian-luxury .design-cycle,.design-obsidian-luxury .collapse-button{
      border-color:rgba(229,199,123,.39);color:#f1dfaa;
      background:linear-gradient(145deg,rgba(212,175,55,.20),rgba(212,175,55,.035));
      box-shadow:inset 0 1px 0 rgba(229,199,123,.18),0 5px 14px rgba(0,0,0,.25)}
    .design-obsidian-luxury .hero{margin:10px 0 9px;padding-bottom:8px}
    .design-obsidian-luxury .temperature{font-family:Georgia,'Times New Roman',serif;font-size:76px;
      font-weight:500;letter-spacing:-.045em;text-shadow:none}
    .design-obsidian-luxury .temp-unit{color:#e5c77b;font-family:Georgia,'Times New Roman',serif;font-weight:500}
    .design-obsidian-luxury .condition{font-size:13px;font-weight:600;letter-spacing:.016em;color:#e7e7e8}
    .design-obsidian-luxury .summary{margin-top:8px}
    .design-obsidian-luxury .summary-chip{background:rgba(229,199,123,.045);border-color:rgba(229,199,123,.15);padding:4px 5px}
    .design-obsidian-luxury .summary-feels{color:#dbc8ef}.design-obsidian-luxury .summary-high{color:#f1d18d}
    .design-obsidian-luxury .summary-low{color:#a5d8ec}
    .design-obsidian-luxury .weather-symbol-large{width:clamp(90px,27%,112px);
      filter:sepia(.32) saturate(.8) drop-shadow(0 7px 14px rgba(212,175,55,.17))}
    .design-obsidian-luxury .panel,.design-obsidian-luxury .forecast-shell{
      background:linear-gradient(180deg,rgba(255,255,255,.028),rgba(255,255,255,.01));
      border-color:rgba(229,199,123,.16);backdrop-filter:none;-webkit-backdrop-filter:none}
    .design-obsidian-luxury .luxury-sun{margin-top:10px;border-radius:17px;padding:11px 12px}
    .luxury-sun-label{display:flex;justify-content:space-between;gap:7px;align-items:center;font-size:10px;color:var(--muted)}
    .luxury-sun-label b{color:#f1d18d;font-weight:750;font-variant-numeric:tabular-nums}
    .luxury-sun-now{font-variant-numeric:tabular-nums;font-weight:750;color:#e5c77b;white-space:nowrap}
    .luxury-sun-track{height:3px;margin:11px 2px 4px;border-radius:99px;background:rgba(255,255,255,.12);position:relative}
    .luxury-sun-track>i{display:block;border-radius:inherit;height:100%;background:linear-gradient(90deg,#aa8a2a,#e5c77b,#f1dfaa)}
    .luxury-sun-track>em{position:absolute;top:50%;width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%);
      background:#f1dfaa;box-shadow:0 0 10px rgba(229,199,123,.7)}
    .design-obsidian-luxury .details{margin-top:10px;gap:9px}
    .obsidian-gauges{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
    .obsidian-gauge{min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;
      padding:8px 3px 9px;border:1px solid rgba(229,199,123,.15);border-radius:16px;background:rgba(255,255,255,.018)}
    .obsidian-gauge svg{width:min(85px,100%);height:56px;margin:-3px 0 -12px}
    .obsidian-gauge strong{font-size:15px;line-height:1.1;font-weight:750;font-variant-numeric:tabular-nums}
    .obsidian-gauge strong small{color:#e5c77b;font-size:10px;padding-left:1px}
    .obsidian-gauge>span{text-transform:uppercase;letter-spacing:.10em;color:#99989b;font-size:9px;margin-top:4px}
    .obsidian-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 16px;
      background:rgba(255,255,255,.024);border:1px solid rgba(229,199,123,.14);border-radius:17px;padding:11px}
    .obsidian-metrics>div{display:flex;justify-content:space-between;align-items:center;gap:5px;min-width:0;font-size:11px}
    .obsidian-metrics span{color:#a5a4a7}.obsidian-metrics strong{font-size:11px;overflow-wrap:anywhere;text-align:right}
    .design-obsidian-luxury .forecast-shell{margin-top:12px;border:0;border-top:1px solid rgba(229,199,123,.18);
      padding:11px 0 2px;border-radius:0;background:none}
    .design-obsidian-luxury .forecast-label{color:#aba9a4;text-transform:uppercase;letter-spacing:.18em}
    .design-obsidian-luxury .forecast-tabs{background:rgba(0,0,0,.38);border:1px solid rgba(229,199,123,.17)}
    .design-obsidian-luxury .tab[aria-selected="true"]{background:rgba(229,199,123,.20);color:#f1dfaa}
    .design-obsidian-luxury .forecast-temp-track{background:rgba(255,255,255,.10)}
    .design-obsidian-luxury .forecast-temp-track i{background:linear-gradient(90deg,#aa8a2a,#f1dfaa)}
    .design-obsidian-luxury .forecast-high-cell,.design-obsidian-luxury .forecast-pop{color:#e5c77b}
    .design-obsidian-luxury .forecast-item{border:1px solid rgba(229,199,123,.13);background:rgba(255,255,255,.025)}
    .design-obsidian-luxury .forecast-item:first-child{border-color:rgba(229,199,123,.42);background:rgba(229,199,123,.1)}

    /* Luxury 05: Spatial VisionOS — layered frosted glass and animated aurora. */
    ha-card.design-spatial-visionos{--vnh-card-background:linear-gradient(145deg,#25425f,#28355c 46%,#302d53 76%,#182e42);
      --muted:rgba(239,243,255,.75);--panel:rgba(255,255,255,.095);--edge:rgba(255,255,255,.25);
      border-color:rgba(255,255,255,.44);border-radius:34px;perspective:1100px;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 28px 58px -15px rgba(0,0,0,.65)}
    .design-spatial-visionos::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;
      background:radial-gradient(240px circle at var(--vnh-mx,65%) var(--vnh-my,15%),rgba(255,255,255,.15),transparent 73%);
      border-radius:inherit;opacity:var(--vnh-bg-opacity)}
    .luxury-aurora-layer{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;
      opacity:var(--vnh-bg-opacity);transition:opacity .3s ease}
    .luxury-aurora-layer>i{position:absolute;width:245px;height:245px;border-radius:50%;filter:blur(35px);
      animation:auroraLuxury 13s ease-in-out infinite alternate}
    .luxury-aurora-layer>i:first-child{top:-95px;left:-75px;background:rgba(56,189,248,.55)}
    .luxury-aurora-layer>i:nth-child(2){top:25%;right:-95px;background:rgba(139,92,246,.55);animation-delay:-5s;animation-duration:16s}
    .luxury-aurora-layer>i:nth-child(3){bottom:-115px;left:8%;background:rgba(251,191,36,.27);animation-delay:-9s;animation-duration:18s}
    @keyframes auroraLuxury{0%{transform:translate3d(-20px,0,0) scale(.95)}100%{transform:translate3d(25px,22px,0) scale(1.16)}}
    .design-spatial-visionos .content{padding:16px 18px 14px;
      transform:rotateX(var(--vnh-tilt-x,0deg)) rotateY(var(--vnh-tilt-y,0deg));
      transition:transform .18s ease-out}
    .design-spatial-visionos .eyebrow{color:#d1f0ff;font-size:10px;letter-spacing:.11em}
    .design-spatial-visionos .location{font-size:20px;margin-top:3px;text-shadow:0 1px 7px #0003}
    .design-spatial-visionos .design-cycle,.design-spatial-visionos .collapse-button{
      border-color:rgba(255,255,255,.45);background:linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.085))}
    .design-spatial-visionos .hero{margin:9px 0 8px}
    .design-spatial-visionos .temperature{font-size:65px;letter-spacing:-.075em}
    .design-spatial-visionos .weather-symbol-large{width:clamp(100px,32%,130px);
      filter:drop-shadow(0 10px 16px rgba(56,189,248,.25)) drop-shadow(0 0 12px rgba(255,255,255,.18))}
    .design-spatial-visionos .condition{font-size:14px}
    .design-spatial-visionos .panel,.design-spatial-visionos .forecast-shell{
      background:linear-gradient(140deg,rgba(255,255,255,.17),rgba(255,255,255,.06));
      border-color:rgba(255,255,255,.25);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 19px -12px rgba(0,0,0,.36);
      backdrop-filter:blur(25px) saturate(145%);-webkit-backdrop-filter:blur(25px) saturate(145%)}
    .design-spatial-visionos .sun-overview{margin-top:7px;border-radius:19px;padding:9px 12px 8px}
    .design-spatial-visionos .sun-path{max-height:42px;margin:0 0 -6px}
    .design-spatial-visionos .sun-header{font-size:10px}
    .design-spatial-visionos .details{margin-top:8px}
    .spatial-capsules{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .spatial-capsule{display:flex;flex-direction:column;gap:3px;border-radius:17px;padding:9px 11px;
      border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.095);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.21)}
    .spatial-capsule>span{font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:rgba(255,255,255,.7)}
    .spatial-capsule strong{font-size:16px;overflow-wrap:anywhere}
    .spatial-capsule small{color:#b4eafa;font-size:10px}
    .spatial-cloud{display:flex;justify-content:space-between;color:#d1f0ff;padding:3px 6px;font-size:11px}
    .design-spatial-visionos .forecast-shell{margin-top:8px;border-radius:23px}
    .design-spatial-visionos .forecast-tabs{background:rgba(0,0,0,.22)}
    .design-spatial-visionos .tab[aria-selected="true"]{background:rgba(255,255,255,.25)}
    .spatial-tooltip{color:#bae6fd;font-size:11px;font-weight:750;margin:0 0 2px;min-height:15px}
    .spatial-chart{overflow:visible}
    .spatial-point{cursor:pointer;outline:none}
    .spatial-point text{font-size:9.5px;font-weight:700;fill:rgba(255,255,255,.77)}
    .spatial-point.selected text{fill:#f0f9ff}
    .spatial-point:focus-visible circle:nth-child(2){stroke:#fff;stroke-width:3.5}
    /* Daily Spatial forecast: two independent temperature curves and temperature-aware thermal bands. */
    .spatial-series-legend{display:flex;align-items:center;gap:13px;flex-wrap:wrap;margin:1px 0 0;
      font-size:10px;font-weight:700;color:rgba(241,248,255,.85)}
    .spatial-series-legend span{display:inline-flex;align-items:center;gap:5px}
    .spatial-series-legend i{display:inline-block;width:18px;height:0;border-top:2.5px solid #7dd3fc;border-radius:3px}
    .spatial-series-legend .low-line i{border-color:#a6baff}
    .spatial-tooltip .spatial-max{color:#bcefff}.spatial-tooltip .spatial-min{color:#c6d1ff}
    .spatial-chart .spatial-high-curve,.spatial-chart .spatial-low-curve{fill:none;stroke-linecap:round;stroke-linejoin:round}
    .spatial-chart .spatial-high-curve{stroke:#7dd3fc;stroke-width:2.65px}
    .spatial-chart .spatial-low-curve{stroke:#a6baff;stroke-width:2.4px}
    .spatial-chart .spatial-high-label{fill:#d8f5ff;font-size:10px;font-weight:800}
    .spatial-chart .spatial-low-label{fill:#d4d6ff;font-size:10px;font-weight:800}
    .spatial-chart .spatial-day-label{fill:rgba(241,248,255,.78);font-size:9.5px;font-weight:750}
    .spatial-point.selected .spatial-high-label,.spatial-point.selected .spatial-low-label,
    .spatial-point.selected .spatial-day-label{fill:#fff}
    .spatial-point:focus-visible .spatial-hit{stroke:#fff;stroke-width:1;stroke-dasharray:3 3}
    .effects-off .luxury-aurora-layer>i,.paused .luxury-aurora-layer>i{animation:none!important}
    .paused .luxury-aurora-layer>i{animation-play-state:paused!important}

    /* Luxury 06: Editorial Swiss — alabaster + carbon, vermilion, microtype and bar charts. */
    ha-card.design-editorial-swiss{--vnh-card-background:#f4f2ee;--muted:#6b6863;
      --panel:rgba(20,20,20,.035);--edge:rgba(20,20,20,.14);
      color:#141414;border-color:rgba(20,20,20,.17);border-radius:24px;
      box-shadow:0 24px 60px -20px rgba(0,0,0,.42)}
    ha-card.design-editorial-swiss.editorial-carbon{--vnh-card-background:#141414;
      --muted:#a2a09a;--panel:rgba(255,255,255,.04);--edge:rgba(255,255,255,.17);
      color:#f4f2ee;border-color:rgba(255,255,255,.19)}
    .design-editorial-swiss .content{padding:16px 18px 14px}
    .design-editorial-swiss .header{border-bottom:1px solid var(--edge);padding-bottom:10px}
    .design-editorial-swiss .eyebrow{color:#ff5526;letter-spacing:.18em;font-size:9px}
    .design-editorial-swiss .location{font-size:13px;font-weight:850;text-transform:uppercase;letter-spacing:.10em;margin-top:5px}
    .design-editorial-swiss .date-line{font-size:10px;letter-spacing:.03em;font-family:'JetBrains Mono',ui-monospace,monospace}
    .design-editorial-swiss .design-cycle,.design-editorial-swiss .collapse-button{
      border-color:var(--edge);color:inherit;background:var(--panel);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
    .design-editorial-swiss .design-cycle:hover,.design-editorial-swiss .collapse-button:hover{
      border-color:#ff5526;background:rgba(255,85,38,.08);box-shadow:none}
    .design-editorial-swiss .hero{margin:8px 0 2px;padding:4px 0 9px}
    .design-editorial-swiss .temperature{font-size:71px;font-weight:850;color:inherit;text-shadow:none;letter-spacing:-.075em}
    .design-editorial-swiss .temp-unit{font-size:.48em;color:#ff5526}
    .design-editorial-swiss .condition{font-size:13px;margin-top:6px;font-weight:650}
    .design-editorial-swiss .weather-symbol-large{width:clamp(84px,27%,110px);
      filter:grayscale(.3) drop-shadow(0 6px 8px rgba(0,0,0,.12))}
    .design-editorial-swiss .summary{gap:5px;margin-top:8px}
    .design-editorial-swiss .summary-chip{background:rgba(22,22,22,.045);border-color:rgba(22,22,22,.1);font-size:9px;padding:4px 6px}
    .design-editorial-swiss .summary-feels{color:#7255a1}
    .design-editorial-swiss .summary-high{color:#cf421a}
    .design-editorial-swiss .summary-low{color:#267ba8}
    .design-editorial-swiss.editorial-carbon .summary-chip{background:rgba(255,255,255,.055);border-color:rgba(255,255,255,.13)}
    .design-editorial-swiss.editorial-carbon .summary-feels{color:#e3cfff}
    .design-editorial-swiss.editorial-carbon .summary-high{color:#ff916e}
    .design-editorial-swiss.editorial-carbon .summary-low{color:#92dfff}
    .design-editorial-swiss .panel{background:transparent;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
    .design-editorial-swiss .luxury-sun{padding:7px 0 10px;margin-top:4px;border-bottom:1px solid var(--edge);border-radius:0}
    .design-editorial-swiss .luxury-sun-label{font-size:10px}
    .design-editorial-swiss .luxury-sun-label b{color:inherit}
    .design-editorial-swiss .luxury-sun-now{color:#ff5526}
    .design-editorial-swiss .luxury-sun-track{height:3px;margin-top:8px;background:var(--edge)}
    .design-editorial-swiss .luxury-sun-track i{background:linear-gradient(90deg,#ffab95,#ff5526)}
    .design-editorial-swiss .luxury-sun-track em{background:#ff5526;box-shadow:0 0 7px rgba(255,85,38,.35)}
    .design-editorial-swiss .details{margin-top:9px;gap:7px}
    .editorial-micro-head{display:flex;justify-content:space-between;gap:8px;color:var(--muted);
      font:700 10px ui-monospace,monospace;letter-spacing:.12em;margin-bottom:2px}
    .editorial-micro-head span{font-weight:400}
    .editorial-micro-row{display:grid;grid-template-columns:minmax(71px,.9fr) minmax(55px,1.5fr) minmax(36px,.5fr);
      align-items:center;gap:8px;font-size:11px;min-width:0}
    .editorial-micro-row>span:first-child{color:var(--muted)}
    .editorial-micro-row strong{text-align:right;font-size:11px;font-family:ui-monospace,monospace;font-variant-numeric:tabular-nums}
    .editorial-dots{display:flex;align-items:center;gap:4px;min-width:0}
    .editorial-dots i{height:6px;flex:1;min-width:0;background:var(--edge);border-radius:4px}
    .editorial-dots i.active{background:currentColor}
    .editorial-dots.accent i.active{background:#ff5526}
    .editorial-other{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 18px;
      padding-top:10px;margin-top:4px;border-top:1px solid var(--edge)}
    .editorial-other>div{display:flex;align-items:center;justify-content:space-between;gap:5px;
      font-family:ui-monospace,monospace;font-size:10px;min-width:0}
    .editorial-other span{color:var(--muted);text-transform:uppercase;font-size:9px}
    .editorial-other b{text-align:right;overflow-wrap:anywhere}
    .design-editorial-swiss .forecast-shell{border:0;border-radius:0;
      padding:11px 0 0;margin-top:11px;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none}
    .design-editorial-swiss .forecast-label{font:700 10px ui-monospace,monospace;letter-spacing:.12em;color:var(--muted)}
    .design-editorial-swiss .forecast-tabs{padding:0;border-radius:0;background:none;gap:9px}
    .design-editorial-swiss .tab{border-radius:0;padding:1px 0;font:750 10px ui-monospace,monospace;color:var(--muted);text-transform:uppercase}
    .design-editorial-swiss .tab[aria-selected="true"]{color:#ff5526;background:transparent;border-bottom:1px solid #ff5526}
    .editorial-forecast{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:3px}
    .editorial-forecast::-webkit-scrollbar{display:none}
    .editorial-fc-item{flex:1 0 32px;min-width:32px;display:flex;align-items:center;flex-direction:column;
      gap:4px;text-align:center;font-family:ui-monospace,monospace;font-variant-numeric:tabular-nums}
    .editorial-fc-item strong{font-size:10px}.editorial-fc-item.current strong,.editorial-fc-item.current>span{color:#ff5526}
    .editorial-fc-track{width:18px;height:54px;border-radius:3px;background:var(--panel);padding:2px;display:flex;align-items:flex-end}
    .editorial-fc-track i{width:100%;background:currentColor;border-radius:2px 2px 1px 1px;opacity:.8}
    .editorial-fc-item.current .editorial-fc-track i{background:#ff5526;opacity:1}
    .editorial-fc-item>span{font-size:10px;font-weight:750}.editorial-fc-item small{font-size:9px;color:var(--muted)}
    .design-editorial-swiss .footer{border-top-color:var(--edge)}
    .design-editorial-swiss .source-dot{background:#ff5526}
    .design-editorial-swiss .notice{color:#141414}
    .design-editorial-swiss.editorial-carbon .notice{color:#f4f2ee}
    /* Equal height across all six designs: shared block heights, shorter
       designs carry extra information (quick-stats strip, sun meta,
       forecast rain/wind) and the forecast area flexes to fill the rest,
       so switching design never changes the card's size. */
    .header{min-height:60px}
    .hero{min-height:140px}
    .sun-overview{min-height:112px}
    .design-spatial-visionos .sun-path{max-height:62px}
    .luxury-sun-meta{display:flex;justify-content:space-between;gap:7px;margin-top:9px;
      font-size:10px;color:var(--muted)}
    .luxury-sun-meta b{color:#f1d18d;font-weight:750;font-variant-numeric:tabular-nums}
    .design-editorial-swiss .luxury-sun-meta b{color:inherit}
    .quick-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:8px 0;
      border-radius:17px;background:var(--panel);border:1px solid var(--edge)}
    .design-editorial-swiss .quick-stats{border-radius:0;border-left:0;border-right:0;background:none}
    .design-editorial-swiss .quick-stats .hud-label{color:var(--muted)}
    .design-editorial-swiss .quick-stats .hud-item+.hud-item{border-left-color:var(--edge)}
    .design-bento-grid .quick-stats{border-radius:19px}
    .details{min-height:205px;align-content:space-between}
    .design-dynamic-sky .details{min-height:149px}
    .bento-top .panel{padding:9px}
    .bento-top .metric-value{font-size:20px}
    .bento-top .uv-dial{width:58px;height:58px;margin:4px auto 0}
    .bento-top .bento-wind{flex-direction:column;align-items:flex-start;gap:4px}
    .bento-top .bento-wind .compass{height:44px;width:44px}
    .bento-top .bento-wind .compass>i{font-size:19px}
    .forecast-extra{font-size:9px;color:var(--muted);font-variant-numeric:tabular-nums}
    .editorial-fc-pop{color:#ff5526;font-weight:700}
    .design-editorial-swiss .header-copy{position:relative}
    ha-card.equal-height{display:flex;flex-direction:column;
      min-height:calc(964px + var(--vnh-equal-extra,0px))}
    ha-card.equal-height.compact{min-height:calc(804px + var(--vnh-equal-extra,0px))}
    .equal-height .content{flex:1;display:flex;flex-direction:column}
    .equal-height .dashboard{display:flex;flex-direction:column;gap:10px}
    .equal-height .hero,.equal-height .quick-stats,.equal-height .hud-stats,
    .equal-height .sun-overview,.equal-height .luxury-sun,.equal-height .details,
    .equal-height .forecast-shell{margin-top:0;margin-bottom:0}
    .equal-height .forecast-shell{flex:1;display:flex;flex-direction:column;min-height:306px}
    .equal-height .forecast-content{flex:1;display:flex;flex-direction:column;justify-content:space-evenly}
    .equal-height .forecast-table{flex:1;align-content:space-evenly;overflow-y:auto;min-height:0}
    .equal-height .forecast-content{min-height:0}
    .equal-height .forecast-scroll,.equal-height .editorial-forecast{overflow-x:auto;min-height:0}
    .equal-height .forecast-scroll{flex:1;align-items:stretch}
    .equal-height .forecast-item{justify-content:center}
    .equal-height .editorial-forecast{flex:1;align-items:stretch}
    .editorial-fc-item{display:flex;flex-direction:column;align-items:center;gap:3px}
    .equal-height .editorial-fc-track{flex:1;height:auto;min-height:54px}
    .equal-height .spatial-chart,.equal-height .chart-svg{max-height:222px}
    @media(max-width:380px){.design-obsidian-luxury .temperature{font-size:61px}
      .design-spatial-visionos .temperature{font-size:54px}
      .design-editorial-swiss .temperature{font-size:56px}
      .design-obsidian-luxury .weather-symbol-large,.design-spatial-visionos .weather-symbol-large,
      .design-editorial-swiss .weather-symbol-large{width:92px}
      .design-obsidian-luxury .content,.design-spatial-visionos .content,.design-editorial-swiss .content{padding:14px 13px 12px}
      .luxury-sun-label{font-size:9px}.obsidian-gauge strong{font-size:12px}
      .editorial-micro-head{font-size:9px}}
    @media(prefers-reduced-motion:reduce){.luxury-aurora-layer>i{animation:none!important}
      .design-spatial-visionos .content{transform:none!important}}
    @media(max-width:370px){.content{padding:13px 12px}.design-bento-grid .content{padding:11px 10px}
      .temperature{font-size:51px}.design-dynamic-sky .temperature{font-size:52px}
      .design-bento-grid .temperature{font-size:44px}.weather-symbol-large{width:114px;height:auto}.design-bento-grid .weather-symbol-large{width:105px}
      .forecast-header{gap:4px}.tab{padding:5px 6px}.chart-toggle{padding:5px}}
    @media(max-width:320px){.details-grid-3{gap:5px}.mini-panel{padding:8px 5px}
      .mini-panel .metric-value{font-size:12px}.weather-symbol-large{width:86px;height:auto}.design-bento-grid .weather-symbol-large{width:82px}
      .hud-value{font-size:11px}}
    @media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;will-change:auto!important}}
  `;

  class VNWeatherHACard extends HTMLElement {
    constructor(){
      super();this.attachShadow({mode:'open'});this._config={...DEFAULTS};this._hass=null;
      this._activeDesign=DEFAULTS.design;this._designKey=null;this._renderedDesign=null;
      this._mode=DEFAULTS.mode;this._tab=DEFAULTS.forecast_type;this._chart=false;
      this._spatialPoint=0;
      this._forecasts={hourly:[],daily:[]};this._unsub=[];this._subscriptionEpoch=0;this._subscriptionKey='';
      this._ticker=null;this._observer=null;this._inViewport=true;this._shellReady=false;
      this.shadowRoot.addEventListener('click',e=>this._click(e));
      for(const type of ['pointerdown','mousedown'])this.shadowRoot.addEventListener(type,e=>{
        if(e.target.closest?.('button[data-action]'))e.stopPropagation();
      });
      this.shadowRoot.addEventListener('keydown',e=>{
        if(e.key!=='Enter'&&e.key!==' ')return;
        const point=e.target.closest?.('[data-spatial-point]');
        if(point){e.preventDefault();this._selectSpatialPoint(point.dataset.spatialPoint);return;}
        if(e.target.closest?.('[data-action="more"]')){e.preventDefault();this._moreInfo();}
      });
      this.shadowRoot.addEventListener('pointerover',e=>{
        const point=e.target.closest?.('[data-spatial-point]');
        if(point&&e.pointerType==='mouse')this._selectSpatialPoint(point.dataset.spatialPoint);
      });
      this.shadowRoot.addEventListener('pointermove',e=>this._spatialPointer(e));
      this.shadowRoot.addEventListener('pointerleave',()=>this._resetSpatialPointer());
    }
    static getConfigElement(){return document.createElement(EDITOR);}
    static getStubConfig(hass,entities,entitiesFallback){
      const offered=[...(entities||[]),...(entitiesFallback||[])].find(x=>x.startsWith('weather.'));
      const entity=offered||Object.keys(hass?.states||{}).find(x=>x.startsWith('weather.'))||'';
      return {entity,...DEFAULTS};
    }
    setConfig(value){
      if(!value||typeof value!=='object')throw new Error('VN Weather HA: card configuration is required');
      const cfg={...DEFAULTS,...value};
      for(const key of ['show_forecast','show_source','show_date','auto_day_night','show_chart','show_design_switch'])
        if(typeof cfg[key]==='string')cfg[key]=!['false','no','off','0',''].includes(cfg[key].trim().toLowerCase());
      if(cfg.language!==undefined&&!['auto','vi','en'].includes(cfg.language))
        throw new Error('language must be auto, vi or en');
      // Ignore deprecated theme / photo settings so previously configured dashboards keep working.
      if(!Object.hasOwn(DESIGNS,cfg.design))throw new Error('Invalid design: choose one of the six available designs');
      if(!['compact','detailed'].includes(cfg.mode))throw new Error('mode must be compact or detailed');
      if(!['hourly','daily'].includes(cfg.forecast_type))throw new Error('forecast_type must be hourly or daily');
      if(!['off','subtle','full'].includes(cfg.effects))throw new Error('effects must be off, subtle or full');
      if(!['auto','high'].includes(cfg.contrast))throw new Error('contrast must be auto or high');
      cfg.forecast_slots=Math.round(clamp(cfg.forecast_slots,3,10));
      cfg.background_transparency=clamp(cfg.background_transparency,0,100);
      const old=this._config.entity,oldDesign=this._config.design;
      const newKey=this._designStorageKey(cfg);
      // Preserve quick changes on HA updates; an explicit Edit-card change still wins.
      if(this._designKey!==newKey){
        this._designKey=newKey;
        this._activeDesign=this._readDesign(newKey)||cfg.design;
      }else if(oldDesign!==cfg.design){
        this._activeDesign=cfg.design;
        this._rememberDesign();
      }
      this._config=cfg;this._mode=cfg.mode;
      if(this._activeDesign!==this._renderedDesign)this._shellReady=false;
      this._tab=cfg.forecast_type;this._chart=cfg.show_chart===true;
      if(old!==cfg.entity)this._changeSubscription(true);
      this._render();
    }
    set hass(value){const previous=this._hass?.connection;
      const entityId=this._config.entity;
      const unchanged=this._shellReady&&this._hass&&value&&
        this._hass.states?.[entityId]===value.states?.[entityId]&&
        this._hass.states?.['sun.sun']===value.states?.['sun.sun']&&
        this._hass.language===value.language&&
        this._hass.config?.time_zone===value.config?.time_zone;
      this._hass=value;
      this._changeSubscription(previous!==value?.connection);
      if(!unchanged)this._render();}
    connectedCallback(){this._changeSubscription(false);this._render();
      if(!this._ticker)this._ticker=setInterval(()=>this._checkTimeTransition(),60000);
      if(typeof IntersectionObserver!=='undefined'&&!this._observer){
        this._observer=new IntersectionObserver(entries=>{
          this._inViewport=entries[0]?.isIntersecting??true;this._setPause();
        },{threshold:0});this._observer.observe(this);
      }
      if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',this._visibilityHandler ||= ()=>this._setPause());
    }
    disconnectedCallback(){this._unsubscribe();if(this._ticker){clearInterval(this._ticker);this._ticker=null;}
      this._observer?.disconnect();this._observer=null;
      if(typeof document!=='undefined'&&document.removeEventListener&&this._visibilityHandler)
        document.removeEventListener('visibilitychange',this._visibilityHandler);
    }
    getCardSize(){
      // Masonry hint only (1 unit = 50px). All six designs share one height
      // per mode (see .equal-height), so the hint is design-independent.
      let px=this._mode==="compact"?804:964;
      if(this._config.show_forecast!==false)px+=Math.max(0,this._config.forecast_slots-7)*36;
      else px-=306;
      if(this._config.show_source===false)px-=42;
      return Math.max(4,Math.ceil(px/50));
    }
    getGridOptions(){
      // Sections view: default half width, never narrower than half, height = content.
      return {columns:6,min_columns:6,max_columns:12,rows:'auto'};
    }
    set preview(value){this._preview=Boolean(value);if(this._shellReady)this._render();}
    get preview(){return Boolean(this._preview);}
    // Lovelace sets editMode while the dashboard is being edited: inner
    // buttons must not swallow the click that opens the card editor.
    set editMode(value){this._editMode=Boolean(value);if(this._shellReady)this._render();}
    get editMode(){return Boolean(this._editMode);}
    _designStorageKey(cfg){
      return `vn-weather-ha:design:v1:${encodeURIComponent(cfg.entity||'')}:${encodeURIComponent(cfg.name||'')}`;
    }
    _readDesign(key){
      try{const value=globalThis.localStorage?.getItem(key);return Object.hasOwn(DESIGNS,value)?value:null;}
      catch(_e){return null;}
    }
    _rememberDesign(){
      try{globalThis.localStorage?.setItem(this._designKey,this._activeDesign);}
      catch(_e){/* HA webviews / private browsing may disallow storage. */}
    }
    _cycleDesign(){
      const designs=Object.keys(DESIGNS);
      const index=designs.indexOf(this._activeDesign);
      this._activeDesign=designs[(index+1)%designs.length];
      this._rememberDesign();
      this._shellReady=false;
      this._render();
    }
    _unsubscribe(){this._subscriptionEpoch++;this._subscriptionKey='';for(const fn of this._unsub.splice(0)){
      try{fn();}catch(_e){/* disconnected from HA */}
    }}
    _changeSubscription(force){
      if(!this.isConnected||!this._hass?.connection?.subscribeMessage||!this._config.entity)return;
      const conn=this._hass.connection,key=this._config.entity;
      if(!force&&this._subscriptionKey===key&&this._subConnection===conn)return;
      this._unsubscribe();this._subConnection=conn;this._subscriptionKey=key;this._forecasts={hourly:[],daily:[]};
      const epoch=this._subscriptionEpoch;
      for(const forecastType of ['hourly','daily']){
        Promise.resolve().then(()=>conn.subscribeMessage(event=>{
          if(epoch!==this._subscriptionEpoch||!this.isConnected)return;
          if(Array.isArray(event?.forecast)){this._forecasts[forecastType]=event.forecast;this._render();}
        },{type:'weather/subscribe_forecast',entity_id:key,forecast_type:forecastType}))
          .then(unsub=>{if(epoch!==this._subscriptionEpoch||!this.isConnected){if(typeof unsub==='function')unsub();}
            else if(typeof unsub==='function')this._unsub.push(unsub);})
          .catch(err=>{if(epoch===this._subscriptionEpoch)console.debug('VN Weather HA forecast unavailable',forecastType,err);});
      }
    }
    _click(event){
      const button=event.target.closest?.('button[data-action]');
      if(button){event.stopPropagation?.();event.preventDefault?.();const action=button.dataset.action;
        if(action==='design-cycle'){this._cycleDesign();return;}
        if(action==='mode')this._mode=this._mode==='detailed'?'compact':'detailed';
        if(action==='hourly'||action==='daily')this._tab=action;
        if(action==='chart')this._chart=!this._chart;
        this._render();return;
      }
      const point=event.target.closest?.('[data-spatial-point]');
      if(point){this._selectSpatialPoint(point.dataset.spatialPoint);return;}
      if(event.target.closest?.('[data-action="more"]'))this._moreInfo();
    }
    _selectSpatialPoint(value){
      const index=Number(value);if(!Number.isInteger(index)||index<0)return;
      if(index===this._spatialPoint)return;
      this._spatialPoint=index;this._render();
    }
    _spatialPointer(event){
      if(this._activeDesign!=='spatial-visionos'||event.pointerType!=='mouse'||
         this._config.effects==='off'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
      const card=this.shadowRoot.querySelector?.('ha-card');
      const rect=card?.getBoundingClientRect?.();if(!rect?.width||!rect.height)return;
      const x=clamp((event.clientX-rect.left)/rect.width,0,1),y=clamp((event.clientY-rect.top)/rect.height,0,1);
      const strength=this._config.effects==='full'?3.2:1.6;
      card.style.setProperty('--vnh-tilt-x',`${((.5-y)*strength).toFixed(2)}deg`);
      card.style.setProperty('--vnh-tilt-y',`${((x-.5)*strength).toFixed(2)}deg`);
      card.style.setProperty('--vnh-mx',`${(x*100).toFixed(1)}%`);
      card.style.setProperty('--vnh-my',`${(y*100).toFixed(1)}%`);
    }
    _resetSpatialPointer(){const card=this.shadowRoot.querySelector?.('ha-card');
      if(card){card.style.setProperty('--vnh-tilt-x','0deg');card.style.setProperty('--vnh-tilt-y','0deg');}}
    _moreInfo(){if(this._config.entity)this.dispatchEvent(new CustomEvent('hass-more-info',
      {detail:{entityId:this._config.entity},bubbles:true,composed:true}));}
    _tr(){const value=this._config.language&&this._config.language!=='auto'?this._config.language:(this._hass?.language||'vi');
      const code=value.split('-')[0]==='vi'?'vi':'en';return {code,t:I18N[code]};}
    _phase(attrs,weather,tz,now=Date.now()){
      if(this._config.auto_day_night===false)return weather==='clear-night'?'night':'day';
      const sunrise=Date.parse(attrs.sunrise||''),sunset=Date.parse(attrs.sunset||'');
      if(Number.isFinite(sunrise)&&Number.isFinite(sunset)&&sunset>sunrise&&Math.abs(now-sunrise)<36*3600000){
        if(Math.abs(now-sunrise)<=35*60000)return 'dawn';
        if(Math.abs(now-sunset)<=35*60000)return 'dusk';
        return now>sunrise&&now<sunset?'day':'night';
      }
      const sun=this._hass?.states?.['sun.sun']?.state;
      if(sun==='below_horizon')return 'night';if(sun==='above_horizon')return 'day';
      if(weather==='clear-night')return 'night';
      try{const hour=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:tz}).format(now));
        return hour>=6&&hour<18?'day':'night';}
      catch(_e){const hour=new Date(now).getHours();return hour>=6&&hour<18?'day':'night';}
    }
    _kind(weather,attrs){
      if(['lightning','lightning-rainy','exceptional'].includes(weather))return 'storm';
      if(['rainy','pouring','snowy-rainy'].includes(weather))return 'rain';
      if(['snowy','hail'].includes(weather))return 'snow';
      if(weather==='fog')return 'fog';
      if(['windy','windy-variant'].includes(weather)||(num(attrs.wind_speed)&&attrs.wind_speed>=32))return 'wind';
      if(['cloudy','partlycloudy'].includes(weather))return 'cloud';
      if(weather==='sunny'||weather==='clear-night')return 'sun';return 'neutral';
    }
    _rows(){const now=Date.now(),rows=this._forecasts[this._tab]||[];
      return rows.filter(row=>{const stamp=new Date(row.datetime).getTime();
        return Number.isFinite(stamp)&&(this._tab==='daily'||stamp>=now-30*60000);
      }).slice(0,this._config.forecast_slots);
    }
    _currentHighLow(attrs){const current=this._forecasts.daily?.[0]||{};
      return {high:num(attrs.forecast_high)?attrs.forecast_high:current.temperature,
        low:num(attrs.forecast_low)?attrs.forecast_low:current.templow};
    }
    _skyMarkup(){
      if(this._activeDesign==='spatial-visionos')return `<div class="luxury-aurora-layer" aria-hidden="true"><i></i><i></i><i></i></div>`;
      if(this._activeDesign!=='dynamic-sky')return '<div class="sky-layer" aria-hidden="true"></div>';
      const clouds='<div class="sky-cloud"></div><div class="sky-cloud"></div><div class="sky-cloud"></div>';
      const rain=Array.from({length:72},(_,i)=>`<i class="sky-rain" style="--x:${(i*43+11)%100}%;--y:${(i*37+17)%95}%;--speed:${(1.65+i%5*.14).toFixed(2)}s;--delay:-${(i*.19).toFixed(2)}s"></i>`).join('');
      const stars=Array.from({length:42},(_,i)=>`<i class="sky-star" style="--x:${(i*73+9)%100}%;--y:${(i*41+3)%78}%;--r:${i%4===0?3:2}px;--speed:${2+(i%5)}s"></i>`).join('');
      return `<div class="sky-layer" aria-hidden="true"><div class="sky-orb"></div>${clouds}${rain}${stars}</div>`;
    }
    _sunInfo(a,tz,lang){
      const sunrise=Date.parse(a.sunrise||''),sunset=Date.parse(a.sunset||'');
      if(!Number.isFinite(sunrise)||!Number.isFinite(sunset)||sunset<=sunrise)return null;
      const now=Date.now(),fraction=clamp((now-sunrise)/(sunset-sunrise),0,1),sunX=28+264*fraction;
      const sunY=54-132*fraction*(1-fraction);
      return {fraction,pct:Math.round(fraction*100),x:sunX,y:sunY,
        durationMin:Math.round((sunset-sunrise)/60000),
        leftMin:Math.max(0,Math.round((sunset-Date.now())/60000)),
        start:displayDate(a.sunrise,tz,lang,'clock'),end:displayDate(a.sunset,tz,lang,'clock')};
    }
    _hero(a,s,weather,phase,t,hiLo,variant){
      const unit=unitFrom(s,'temperature_unit','°C');const temp=num(a.temperature)?numberText(a.temperature,1):'—';
      const label=t.condition[weather]||weather.replaceAll('-',' ')||'—';
      const actual=phase==='night'&&weather==='sunny'?'clear-night':phase==='night'&&weather==='partlycloudy'?'partlycloudy-night':weather;
      const feelChip=`<span class="summary-chip summary-feels" title="${escapeHtml(t.feels)}">${escapeHtml(t.feels)} ${escapeHtml(metric(a.apparent_temperature,unit,1)||'—')}</span>`;
      const highChip=num(hiLo.high)?`<span class="summary-chip summary-high" title="${escapeHtml(t.high)}"><span class="summary-icon" aria-hidden="true">↑</span>${escapeHtml(metric(hiLo.high,'°'))}<span class="sr-only"> ${escapeHtml(t.high)}</span></span>`:'';
      const lowChip=num(hiLo.low)?`<span class="summary-chip summary-low" title="${escapeHtml(t.low)}"><span class="summary-icon" aria-hidden="true">↓</span>${escapeHtml(metric(hiLo.low,'°'))}<span class="sr-only"> ${escapeHtml(t.low)}</span></span>`:'';
      const extras=`<div class="summary">${feelChip}${highChip}${lowChip}</div>`;
      return `<div class="hero" role="button" data-action="more" tabindex="0" aria-label="${escapeHtml(label)}">
        <div class="hero-copy"><div class="${variant==='bento-grid'?'condition':'temperature'}">${variant==='bento-grid'?escapeHtml(label):`${escapeHtml(temp)}<span class="temp-unit">${escapeHtml(unit)}</span>`}</div>
        ${variant==='bento-grid'?`<div class="temperature">${escapeHtml(temp)}<span class="temp-unit">${escapeHtml(unit)}</span></div>`:`<div class="condition">${escapeHtml(label)}</div>`}
        ${extras}</div>${weatherIcon(actual,'large')}</div>`;
    }
    _sunArc(info,t){
      const remainingMs=info?Date.parse(this._hass?.states?.[this._config.entity]?.attributes?.sunset||'')-Date.now():NaN;
      const remaining=info&&remainingMs>0&&info.fraction<1?
        `${Math.floor(remainingMs/3600000)}h ${Math.floor(remainingMs%3600000/60000)}m`:'';
      const path=info?`<path d="M28 54 Q160 -12 292 54" fill="none" stroke="url(#arcGrad)" stroke-width="3"
            stroke-dasharray="${(info.fraction*300).toFixed(1)} 300"/>
          <circle cx="${info.x.toFixed(1)}" cy="${info.y.toFixed(1)}" r="11" fill="#fde047" opacity=".4" filter="url(#arcGlow)"/>
          <circle cx="${info.x.toFixed(1)}" cy="${info.y.toFixed(1)}" r="6" fill="#fde047"/>
          <circle cx="${info.x.toFixed(1)}" cy="${info.y.toFixed(1)}" r="2.7" fill="#fff"/>`:'';
      return `<section class="panel sun-overview${info?'':' sun-unavailable'}" aria-label="${escapeHtml(t.daylight)}">
        <div class="sun-header"><span class="section-label">${icon('sun')}${escapeHtml(t.daylight)}</span>
        ${remaining?`<span class="sun-remaining">${escapeHtml(remaining)}</span>`:''}</div>
        <svg class="sun-path" viewBox="0 0 320 68" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><defs>
          <linearGradient id="arcGrad"><stop stop-color="#fde047" stop-opacity=".28"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#fb923c" stop-opacity=".32"/></linearGradient>
          <filter id="arcGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter></defs>
          <line x1="16" y1="54" x2="304" y2="54" stroke="#fff" stroke-opacity=".23" stroke-dasharray="3 3"/>
          <path d="M28 54 Q160 -12 292 54" fill="none" stroke="#fff" stroke-opacity=".19" stroke-width="2"/>
          ${path}</svg>
        <div class="sun-times"><span>${escapeHtml(t.sunup)} <b>${info?escapeHtml(info.start):'—'}</b></span>
          <span>${escapeHtml(t.sundown)} <b>${info?escapeHtml(info.end):'—'}</b></span></div></section>`;
    }
    // Obsidian and Editorial: linear sunrise/sunset timeline remains outside .details in compact mode.
    _luxurySun(info,t){
      const pct=info?info.pct:0;
      const now=this._hass?.states?.[this._config.entity]?.attributes?.time_zone||this._hass?.config?.time_zone;
      return `<section class="panel sun-overview luxury-sun${info?'':' sun-unavailable'}" aria-label="${escapeHtml(t.daylight)}">
        <div class="luxury-sun-label"><span>${escapeHtml(t.sunup)} <b>${info?escapeHtml(info.start):'—'}</b></span>
        <span class="luxury-sun-now">${escapeHtml(displayDate(new Date(),now,'en','clock'))}</span>
        <span>${escapeHtml(t.sundown)} <b>${info?escapeHtml(info.end):'—'}</b></span></div>
        <div class="luxury-sun-track" role="img" aria-label="${escapeHtml(t.daylight)}: ${pct}%">
          <i style="width:${pct}%"></i><em style="left:${pct}%"></em>
        </div>
        <div class="luxury-sun-meta"><span>${escapeHtml(t.dayLength)} <b>${info?`${Math.floor(info.durationMin/60)}h ${String(info.durationMin%60).padStart(2,'0')}m`:'—'}</b></span>
        <span>${escapeHtml(t.daylight)} <b>${pct}%</b></span>
        <span>${escapeHtml(t.sunLeft)} <b>${info?`${Math.floor(info.leftMin/60)}h ${String(info.leftMin%60).padStart(2,'0')}m`:'—'}</b></span></div></section>`;
    }
    _luxuryGauge(label,value,pct,unit=''){
      if(!num(value))return '';
      return `<div class="obsidian-gauge"><svg viewBox="0 0 100 66" aria-hidden="true">
        <path d="M10 55 A40 40 0 0 1 90 55" fill="none" stroke="rgba(255,255,255,.10)" stroke-width="4" stroke-linecap="round" pathLength="100"/>
        <path d="M10 55 A40 40 0 0 1 90 55" fill="none" stroke="#e5c77b" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="${clamp(pct,0,100)} 100"/>
        </svg><strong>${escapeHtml(numberText(value,1))}<small>${escapeHtml(unit)}</small></strong>
        <span>${escapeHtml(label)}</span></div>`;
    }
    _obsidianDetails(a,s,t){
      const unit=unitFrom(s,'temperature_unit','°C');
      const gauges=[this._luxuryGauge(t.uv,a.uv_index,num(a.uv_index)?a.uv_index/11*100:0),
        this._luxuryGauge(t.humidity,a.humidity,a.humidity,'%'),
        this._luxuryGauge(t.pressure,a.pressure,num(a.pressure)?(a.pressure-980)/60*100:0)].filter(Boolean);
      const extras=[[t.feels,metric(a.apparent_temperature,unit,1)],
        [t.wind,metric(a.wind_speed,unitFrom(s,'wind_speed_unit','km/h'),1)],
        [t.gust,metric(a.wind_gust_speed,unitFrom(s,'wind_speed_unit','km/h'),1)],
        [t.visibility,metric(a.visibility,unitFrom(s,'visibility_unit','km'),1)],
        [t.cloud,metric(a.cloud_coverage,'%')],[t.dew,metric(a.dew_point,unit,1)]].filter(x=>x[1]);
      return `<div class="details obsidian-details">${gauges.length?`<div class="obsidian-gauges">${gauges.join('')}</div>`:''}
        ${extras.length?`<div class="obsidian-metrics">${extras.map(([label,value])=>`<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div>`:''}</div>`;
    }
    _spatialDetails(a,s,t){
      const u=unitFrom(s,'temperature_unit','°C'),wind=unitFrom(s,'wind_speed_unit','km/h');
      const tiles=[
        [t.humidity,metric(a.humidity,'%'),metric(a.dew_point,u,1)],
        [t.wind,metric(a.wind_speed,wind,1),metric(a.wind_gust_speed,wind,1)],
        [t.uv,metric(a.uv_index,'',1),null],
        [t.pressure,metric(a.pressure,unitFrom(s,'pressure_unit','hPa'),1),metric(a.visibility,unitFrom(s,'visibility_unit','km'),1)],
      ].filter(x=>x[1]);
      return `<div class="details spatial-details">${tiles.length?`<div class="spatial-capsules">${tiles.map(([name,value,sub])=>
        `<div class="spatial-capsule"><span>${escapeHtml(name)}</span><strong>${escapeHtml(value)}</strong>${sub?`<small>${escapeHtml(sub)}</small>`:''}</div>`).join('')}</div>`:''}
        <div class="spatial-cloud"><span>${escapeHtml(t.cloud)} <b>${escapeHtml(metric(a.cloud_coverage,'%')||'—')}</b></span>
        <span>${escapeHtml(t.feels)} <b>${escapeHtml(metric(a.apparent_temperature,u,1)||'—')}</b></span></div></div>`;
    }
    _editorialDots(value,max,accent=false){
      const on=num(value)?Math.round(clamp(value/max*10,0,10)):0;
      return `<span class="editorial-dots${accent?' accent':''}" aria-hidden="true">${Array.from({length:10},(_,i)=>`<i class="${i<on?'active':''}"></i>`).join('')}</span>`;
    }
    _editorialDetails(a,s,t){
      const metrics=[[t.humidity,a.humidity,100,'%'],[t.cloud,a.cloud_coverage,100,'%'],[t.uv,a.uv_index,11,'']];
      const today=this._forecasts.daily?.[0]||{};
      const others=[[t.feels,metric(a.apparent_temperature,unitFrom(s,'temperature_unit','°C'),1)],
        [t.rain,metric(today.precipitation_probability,'%')],
        [t.wind,metric(a.wind_speed,unitFrom(s,'wind_speed_unit','km/h'),1)],
        [t.gust,metric(a.wind_gust_speed,unitFrom(s,'wind_speed_unit','km/h'),1)],
        [t.pressure,metric(a.pressure,unitFrom(s,'pressure_unit','hPa'),1)],
        [t.visibility,metric(a.visibility,unitFrom(s,'visibility_unit','km'),1)],
        [t.dew,metric(a.dew_point,unitFrom(s,'temperature_unit','°C'),1)]].filter(x=>x[1]);
      return `<div class="details editorial-details"><div class="editorial-micro-head">VI KHÍ HẬU <span>INDEX / METRICS</span></div>
        ${metrics.map(([name,value,max,unit],i)=>`<div class="editorial-micro-row"><span>${escapeHtml(name)}</span>
          ${this._editorialDots(value,max,i===2)}<strong>${num(value)?escapeHtml(numberText(value,i===2?1:0))+escapeHtml(unit):'—'}</strong></div>`).join('')}
        ${others.length?`<div class="editorial-other">${others.map(([name,value])=>`<div><span>${escapeHtml(name)}</span><b>${escapeHtml(value)}</b></div>`).join('')}</div>`:''}
      </div>`;
    }
    _spatialDailyChartMarkup(rows,tz,lang,t){
      const list=rows.filter(row=>num(row.temperature));
      if(!list.length)return `<div class="empty">${escapeHtml(t.noforecast)}</div>`;
      // Weather HA represents the daily minimum as templow. Never infer it from the current temperature.
      const all=list.flatMap(row=>num(row.templow)?[row.temperature,row.templow]:[row.temperature]);
      const min=Math.min(...all)-2,max=Math.max(...all)+2,span=Math.max(1,max-min);
      const w=320,h=170,top=21,bottom=57,pad=25;
      const yFor=value=>top+(1-(value-min)/span)*(h-top-bottom);
      const f=value=>value.toFixed(1);
      const pts=list.map((row,i)=>({
        x:pad+i/Math.max(1,list.length-1)*(w-2*pad),
        highY:yFor(row.temperature),lowY:num(row.templow)?yFor(row.templow):null,row,i,
        label:displayDate(row.datetime,tz,lang).split(',')[0],
      }));
      if(this._spatialPoint>=pts.length)this._spatialPoint=0;
      const curved=(points,key)=>{
        if(!points.length)return '';
        let d=`M${f(points[0].x)} ${f(points[0][key])}`;
        for(let i=0;i<points.length-1;i++){
          const a=points[i],b=points[i+1],cx=(a.x+b.x)/2;
          d+=` C${f(cx)} ${f(a[key])},${f(cx)} ${f(b[key])},${f(b.x)} ${f(b[key])}`;
        }
        return d;
      };
      // Separate low-temperature segments preserve gaps in the provider's data.
      const lowRuns=[];let run=[];
      for(const pt of pts){
        if(pt.lowY!==null)run.push(pt);
        else if(run.length){lowRuns.push(run);run=[];}
      }
      if(run.length)lowRuns.push(run);
      const hasLow=lowRuns.length>0;
      const heatColor=temperature=>temperature>=34?'#fb9780':temperature>=28?'#ffc67c':
        temperature>=23?'#79d9cf':temperature>=18?'#6dc8ff':'#8eabff';
      const gradients=[],bands=[];
      for(let i=0;i<pts.length-1;i++){
        const a=pts[i],b=pts[i+1];
        if(a.lowY===null||b.lowY===null)continue;
        const cx=(a.x+b.x)/2,id=`vnh-spatial-thermal-${i}`;
        const highAverage=(a.row.temperature+b.row.temperature)/2;
        const lowAverage=(a.row.templow+b.row.templow)/2;
        const strength=clamp(.30+(highAverage-18)*.011,.3,.49);
        gradients.push(`<linearGradient id="${id}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${heatColor(highAverage)}" stop-opacity="${f(strength)}"/>
          <stop offset="55%" stop-color="${heatColor((highAverage+lowAverage)/2)}" stop-opacity=".24"/>
          <stop offset="100%" stop-color="${heatColor(lowAverage)}" stop-opacity=".13"/>
        </linearGradient>`);
        const polygon=`M${f(a.x)} ${f(a.highY)} C${f(cx)} ${f(a.highY)},${f(cx)} ${f(b.highY)},${f(b.x)} ${f(b.highY)}
          L${f(b.x)} ${f(b.lowY)} C${f(cx)} ${f(b.lowY)},${f(cx)} ${f(a.lowY)},${f(a.x)} ${f(a.lowY)} Z`;
        bands.push(`<path class="spatial-thermal-band" d="${polygon}" fill="url(#${id})"/>`);
      }
      const selected=pts[this._spatialPoint],item=selected.row;
      const label=displayDate(item.datetime,tz,lang);
      const rain=num(item.precipitation_probability)?`${numberText(item.precipitation_probability)}%`:'—';
      const detail=`<span>${escapeHtml(label)}</span> · <span class="spatial-max">↑ ${escapeHtml(metric(item.temperature,'°C',1))}</span>`+
        (num(item.templow)?` · <span class="spatial-min">↓ ${escapeHtml(metric(item.templow,'°C',1))}</span>`:'')+
        ` · ${escapeHtml(t.rain)} ${escapeHtml(rain)}`;
      const hitWidth=(w-2*pad)/Math.max(1,pts.length-1);
      return `<div class="spatial-tooltip" aria-live="polite">${detail}</div>
        <div class="spatial-series-legend" aria-hidden="true"><span><i></i>${escapeHtml(t.high)}</span>
          ${hasLow?`<span class="low-line"><i></i>${escapeHtml(t.low)}</span>`:''}</div>
        <svg class="chart-svg spatial-chart spatial-daily-chart" viewBox="0 0 ${w} ${h}" role="group"
             aria-label="${escapeHtml(t.forecast)}: ${escapeHtml(t.high)}${hasLow?' / '+escapeHtml(t.low):''}">
          <defs>${gradients.join('')}
            <filter id="spatialDailyHighGlow" x="-30%" y="-100%" width="160%" height="300%">
              <feGaussianBlur stdDeviation="2" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <path d="M${pad} ${h-bottom+6}H${w-pad}" stroke="rgba(255,255,255,.12)" stroke-dasharray="3 5" fill="none"/>
          ${bands.join('')}
          <path class="spatial-high-curve" d="${curved(pts,'highY')}" filter="url(#spatialDailyHighGlow)"/>
          ${lowRuns.filter(run=>run.length>1).map(run=>`<path class="spatial-low-curve" d="${curved(run,'lowY')}"/>`).join('')}
          ${pts.map(pt=>{
            const low=num(pt.row.templow);
            const name=`${pt.label} ${t.high} ${metric(pt.row.temperature,'°C',1)}`+
              (low?` ${t.low} ${metric(pt.row.templow,'°C',1)}`:'');
            return `<g class="spatial-point${pt.i===this._spatialPoint?' selected':''}" data-spatial-point="${pt.i}"
                role="button" tabindex="0" aria-label="${escapeHtml(name)}">
                <rect class="spatial-hit" x="${f(pt.x-hitWidth/2)}" y="12" width="${f(hitWidth)}" height="${h-24}" fill="transparent"/>
                <circle cx="${f(pt.x)}" cy="${f(pt.highY)}" r="${pt.i===this._spatialPoint?5:3.6}"
                  fill="${pt.i===this._spatialPoint?'#fff':'#183352'}" stroke="#7dd3fc" stroke-width="2.1"/>
                <text class="spatial-high-label" x="${f(pt.x)}" y="${f(pt.highY-13)}" text-anchor="middle">${escapeHtml(numberText(pt.row.temperature))}°</text>
                ${low?`<circle cx="${f(pt.x)}" cy="${f(pt.lowY)}" r="${pt.i===this._spatialPoint?4.5:3.4}"
                  fill="${pt.i===this._spatialPoint?'#fff':'#202e54'}" stroke="#a6baff" stroke-width="2"/>
                  <text class="spatial-low-label" x="${f(pt.x)}" y="${f(pt.lowY+17)}" text-anchor="middle">${escapeHtml(numberText(pt.row.templow))}°</text>`:''}
                ${chartIcon(pt.row.condition,pt.x,h-36)}
                <text class="spatial-day-label" x="${f(pt.x)}" y="${h-7}" text-anchor="middle">${escapeHtml(pt.label)}</text>
              </g>`;
          }).join('')}
        </svg>`;
    }
    _spatialChartMarkup(rows,tz,lang,t){
      if(this._tab==='daily')return this._spatialDailyChartMarkup(rows,tz,lang,t);
      const list=rows.filter(r=>num(r.temperature));if(!list.length)return `<div class="empty">${escapeHtml(t.noforecast)}</div>`;
      const values=list.map(x=>x.temperature),min=Math.min(...values)-2,max=Math.max(...values)+2,span=Math.max(1,max-min);
      const w=320,h=138,top=23,bottom=46,pad=23;
      const pts=list.map((row,i)=>({x:pad+i/Math.max(1,list.length-1)*(w-2*pad),
        y:top+(1-(row.temperature-min)/span)*(h-top-bottom),row,i,
        label:this._tab==='hourly'?HOUR_LABEL(row.datetime,tz).slice(0,2)+'h':displayDate(row.datetime,tz,lang).split(',')[0]}));
      if(this._spatialPoint>=pts.length)this._spatialPoint=0;
      let path=`M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
      for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],cx=(a.x+b.x)/2;
        path+=` C${cx.toFixed(1)} ${a.y.toFixed(1)},${cx.toFixed(1)} ${b.y.toFixed(1)},${b.x.toFixed(1)} ${b.y.toFixed(1)}`;}
      const sel=pts[this._spatialPoint],item=sel.row,
        label=this._tab==='hourly'?HOUR_LABEL(item.datetime,tz):displayDate(item.datetime,tz,lang),
        rain=num(item.precipitation_probability)?`${numberText(item.precipitation_probability)}%`:'—';
      return `<div class="spatial-tooltip" aria-live="polite">${escapeHtml(label)} · ${escapeHtml(metric(item.temperature,'°C',1))} · ${escapeHtml(t.rain)} ${escapeHtml(rain)}</div>
        <svg class="chart-svg spatial-chart" viewBox="0 0 ${w} ${h}" role="group" aria-label="${escapeHtml(t.forecast)}"><defs>
        <linearGradient id="spatialArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#38bdf8" stop-opacity=".40"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></linearGradient>
        <filter id="spatialGlow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
        <path d="${path} L${pts.at(-1).x.toFixed(1)} ${h-bottom+6} L${pts[0].x.toFixed(1)} ${h-bottom+6} Z" fill="url(#spatialArea)"/>
        <path d="${path}" fill="none" stroke="#7dd3fc" stroke-width="2.6" stroke-linecap="round" filter="url(#spatialGlow)"/>
        ${pts.map(p=>`<g data-spatial-point="${p.i}" role="button" tabindex="0" aria-label="${escapeHtml(p.label)} ${escapeHtml(metric(p.row.temperature,'°C',1))}" class="spatial-point${p.i===this._spatialPoint?' selected':''}">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="17" fill="transparent"/>
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.i===this._spatialPoint?5:3.3}" fill="${p.i===this._spatialPoint?'#fff':'#122340'}" stroke="#7dd3fc" stroke-width="2"/>
          <text x="${p.x.toFixed(1)}" y="${(p.y-12).toFixed(1)}" text-anchor="middle">${escapeHtml(numberText(p.row.temperature))}°</text>
          ${chartIcon(p.row.condition,p.x,h-36)}
          <text x="${p.x.toFixed(1)}" y="${h-6}" text-anchor="middle">${escapeHtml(p.label)}</text>
        </g>`).join('')}</svg>`;
    }
    _editorialForecastMarkup(rows,tz,lang){
      const data=rows.filter(r=>num(r.temperature));if(!data.length)return '<div class="empty">—</div>';
      const temps=data.map(r=>r.temperature),min=Math.min(...temps)-2,max=Math.max(...temps)+2,span=Math.max(1,max-min);
      return `<div class="editorial-forecast">${data.map((row,i)=>{
        const label=this._tab==='hourly'?HOUR_LABEL(row.datetime,tz).slice(0,2)+'h':displayDate(row.datetime,tz,lang).split(',')[0];
        const sub=this._tab==='hourly'?num(row.precipitation_probability)?`${numberText(row.precipitation_probability)}%`:'—':metric(row.templow,'°')||'—';
        const pct=clamp(((row.temperature-min)/span)*100,17,100);
        const pop=num(row.precipitation_probability)?`${numberText(row.precipitation_probability)}%`:'—';
        return `<div class="editorial-fc-item${i===0?' current':''}"><strong>${escapeHtml(numberText(row.temperature))}°</strong>
          ${weatherIcon(row.condition||'cloudy','small')}
          <div class="editorial-fc-track"><i style="height:${pct.toFixed(1)}%"></i></div>
          <span>${escapeHtml(label)}</span><small>${escapeHtml(sub)}</small><small class="editorial-fc-pop">💧${escapeHtml(pop)}</small></div>`;
      }).join('')}</div>`;
    }
    _humidity(a,t,unit){if(!num(a.humidity))return '';
      return `<div class="panel"><div class="section-label">${icon('humidity')}${escapeHtml(t.humidity)}</div>
        <div class="metric-value">${escapeHtml(numberText(a.humidity))}<span class="metric-unit">%</span></div>
        <div class="progress"><i style="width:${clamp(a.humidity,0,100)}%"></i></div>
        ${num(a.dew_point)?`<div class="metric-sub">${escapeHtml(t.dew)}: <b>${escapeHtml(metric(a.dew_point,unit,1))}</b></div>`:''}</div>`;
    }
    _wind(a,s,t,withCompass=true){if(!num(a.wind_speed))return '';
      const unit=unitFrom(s,'wind_speed_unit','km/h');const bearing=clamp(a.wind_bearing??0,0,360);
      return `<div class="panel"><div class="wind-header"><div class="section-label">${icon('wind')}${escapeHtml(t.wind)}</div>
        ${withCompass&&num(a.wind_bearing)?`<div class="compass" title="${Math.round(bearing)}°"><i style="--deg:${bearing}deg">➤</i></div>`:''}</div>
        <div class="metric-value">${escapeHtml(numberText(a.wind_speed,1))} <span class="metric-unit">${escapeHtml(unit)}</span></div>
        ${num(a.wind_gust_speed)?`<div class="metric-sub">${escapeHtml(t.gust)}: <b>${escapeHtml(metric(a.wind_gust_speed,unit,1))}</b></div>`:''}</div>`;
    }
    _mini(label,value,extra=''){return value?`<div class="panel mini-panel"><div class="section-label">${escapeHtml(label)}</div>
      <div class="metric-value">${escapeHtml(value)}</div>${extra?`<div class="metric-sub">${extra}</div>`:''}</div>`:'';}
    _uv(a,t){if(!num(a.uv_index))return '';
      return `<div class="panel mini-panel"><div class="section-label">${escapeHtml(t.uv)}</div>
        <div class="metric-value">${escapeHtml(numberText(a.uv_index,1))}</div>
        <div class="uv-gradient" style="--uv:${clamp(a.uv_index/11*100,0,100)}%"></div></div>`;
    }
    _liquidDetails(a,s,t,tz,lang){
      const unit=unitFrom(s,'temperature_unit','°C');
      const first=[this._humidity(a,t,unit),this._wind(a,s,t)].filter(Boolean).join('');
      const last=[this._uv(a,t),this._mini(t.pressure,metric(a.pressure,unitFrom(s,'pressure_unit','hPa'),1)),
        this._mini(t.visibility,metric(a.visibility,unitFrom(s,'visibility_unit','km'),1),
          num(a.cloud_coverage)?`${escapeHtml(t.cloud)}: <b>${escapeHtml(metric(a.cloud_coverage,'%'))}</b>`:'')].filter(Boolean).join('');
      return `<div class="details">${first?`<div class="details-grid-2">${first}</div>`:''}
        ${last?`<div class="details-grid-3">${last}</div>`:''}</div>`;
    }
    _uvBento(a,t){if(!num(a.uv_index))return '';
      const pct=clamp(a.uv_index/11,0,1);const circumference=2*Math.PI*40;
      return `<div class="panel bento-uv"><div class="section-label">${escapeHtml(t.uv)}</div>
        <div class="uv-dial"><svg viewBox="0 0 100 100" aria-hidden="true"><defs>
          <linearGradient id="uvDialGradient"><stop stop-color="#34d399"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>
          <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="9"/>
          <circle cx="50" cy="50" r="40" fill="none" stroke="url(#uvDialGradient)" stroke-width="9"
            stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${(circumference*(1-pct)).toFixed(2)}"/></svg>
          <div class="uv-center"><strong>${escapeHtml(numberText(a.uv_index,1))}</strong><small>${t.uv==='Chỉ số UV'?(a.uv_index<3?'Thấp':a.uv_index<6?'Trung bình':a.uv_index<8?'Cao':'Rất cao'):(a.uv_index<3?'Low':a.uv_index<6?'Moderate':a.uv_index<8?'High':'Very high')}</small></div>
        </div></div>`;
    }
    _bentoDetails(a,s,t,tz,lang){
      const unit=unitFrom(s,'temperature_unit','°C');
      const humidity=this._humidity(a,t,unit);
      const uv=this._uvBento(a,t);
      const windUnit=unitFrom(s,'wind_speed_unit','km/h');
      const wind=num(a.wind_speed)?`<div class="panel bento-wind"><div><div class="section-label">${escapeHtml(t.wind)}</div>
        <div class="metric-value">${escapeHtml(numberText(a.wind_speed,1))} <span class="metric-unit">${escapeHtml(windUnit)}</span></div>
        ${num(a.wind_gust_speed)?`<div class="metric-sub">${escapeHtml(t.gust)} ${escapeHtml(metric(a.wind_gust_speed,windUnit,1))}</div>`:''}</div>
        ${num(a.wind_bearing)?`<div class="compass"><i style="--deg:${clamp(a.wind_bearing,0,360)}deg">➤</i></div>`:''}</div>`:'';
      const mini=[this._mini(t.pressure,metric(a.pressure,unitFrom(s,'pressure_unit','hPa'),1)),
        this._mini(t.visibility,metric(a.visibility,unitFrom(s,'visibility_unit','km'),1)),
        this._mini(t.cloud,metric(a.cloud_coverage,'%'))].filter(Boolean).join('');
      return `<div class="details bento-details"><div class="details-grid-3 bento-top">${uv}${humidity}${wind}</div>
        ${mini?`<div class="details-grid-3 bento-mini-row">${mini}</div>`:''}</div>`;
    }
    _dynamicStats(a,s,t,cls='hud-stats'){
      const windUnit=unitFrom(s,'wind_speed_unit','km/h');
      return `<div class="${cls}">
        <div class="hud-item"><div class="hud-label">${escapeHtml(t.humidity)}</div><div class="hud-value">${escapeHtml(metric(a.humidity,'%')||'—')}</div></div>
        <div class="hud-item"><div class="hud-label">${escapeHtml(t.wind)}</div><div class="hud-value">${escapeHtml(metric(a.wind_speed,windUnit,1)||'—')}</div></div>
        <div class="hud-item"><div class="hud-label">UV</div><div class="hud-value">${escapeHtml(numberText(a.uv_index,1))}</div></div>
      </div>`;
    }
    _dynamicDetails(a,s,t,tz,lang){
      const today=this._forecasts.daily?.[0]||{};
      const attrs=[
        [t.feels,metric(a.apparent_temperature,unitFrom(s,'temperature_unit','°C'),1)],
        [t.high,metric(a.forecast_high??today.temperature,unitFrom(s,'temperature_unit','°C'),1)],
        [t.low,metric(a.forecast_low??today.templow,unitFrom(s,'temperature_unit','°C'),1)],
        [t.rain,metric(today.precipitation_probability,'%')],
        [t.dew,metric(a.dew_point,unitFrom(s,'temperature_unit','°C'),1)],
        [t.gust,metric(a.wind_gust_speed,unitFrom(s,'wind_speed_unit','km/h'),1)],
        [t.pressure,metric(a.pressure,unitFrom(s,'pressure_unit','hPa'),1)],
        [t.visibility,metric(a.visibility,unitFrom(s,'visibility_unit','km'),1)],
        [t.cloud,metric(a.cloud_coverage,'%')],
      ].filter(([,value])=>value);
      return attrs.length?`<div class="details"><div class="panel hud-details">${attrs.map(([key,value])=>
        `<div class="hud-detail"><span>${escapeHtml(key)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div></div>`:'';
    }
    _forecastMarkup(t,lang,tz){
      const rows=this._rows();if(!rows.length)return `<div class="empty">${escapeHtml(t.noforecast)}</div>`;
      const design=this._activeDesign;
      if(design==='bento-grid'&&this._chart)return this._chartMarkup(rows,tz,lang,t);
      if(design==='spatial-visionos')return this._spatialChartMarkup(rows,tz,lang,t);
      if(design==='editorial-swiss')return this._editorialForecastMarkup(rows,tz,lang);
      if((design==='liquid-glass'||design==='obsidian-luxury')&&this._tab==='daily'){
        const all=rows.flatMap(x=>[x.templow,x.temperature]).filter(num);
        const min=all.length?Math.min(...all):0,max=all.length?Math.max(...all):1,range=Math.max(1,max-min);
        return `<div class="forecast-table" role="list">${rows.map(row=>{
          const low=num(row.templow)?row.templow:row.temperature,high=row.temperature;
          const left=clamp(((low-min)/range)*100,0,100),width=clamp(((high-low)/range)*100,5,100-left);
          const date=displayDate(row.datetime,tz,lang),split=date.split(',');
          const pop=num(row.precipitation_probability)?row.precipitation_probability:null;
          return `<div class="forecast-row" role="listitem"><div class="forecast-day-cell">${escapeHtml(split[0])}
            <small>${escapeHtml((split[1]||'').trim())}${pop!==null?` <span class="pop-inline">${numberText(pop)}%</span>`:''}</small></div>
            ${weatherIcon(row.condition||'cloudy','small')}<span class="forecast-low-cell">${escapeHtml(metric(low,'°')||'—')}</span>
            <span class="forecast-temp-track"><i style="left:${left}%;width:${width}%"></i></span>
            <span class="forecast-high-cell">${escapeHtml(metric(high,'°')||'—')}</span></div>`;
        }).join('')}</div>`;
      }
      return `<div class="forecast-scroll" role="list" aria-label="${escapeHtml(t.forecast)}">${rows.map((row,i)=>{
        const date=this._tab==='hourly'?HOUR_LABEL(row.datetime,tz):displayDate(row.datetime,tz,lang);
        const bits=date.split(',');const title=this._tab==='hourly'&&i===0?t.today:(bits[0]||date);
        const secondary=this._tab==='daily'?(bits[1]||'').trim():'';
        return `<div class="forecast-item" role="listitem"><span class="forecast-day">${escapeHtml(title)}</span>
          ${secondary?`<span class="forecast-date">${escapeHtml(secondary)}</span>`:''}
          ${weatherIcon(row.condition||'cloudy','small')}
          <span class="forecast-temp">${escapeHtml(metric(row.temperature,'°')||'—')}</span>
          ${this._tab==='daily'&&num(row.templow)?`<span class="forecast-low">${escapeHtml(metric(row.templow,'°'))}</span>`:''}
          ${num(row.precipitation_probability)?`<span class="forecast-pop">💧${escapeHtml(metric(row.precipitation_probability,'%'))}</span>`:''}
          ${num(row.precipitation)?`<span class="forecast-extra">${escapeHtml(numberText(row.precipitation,1))} ${escapeHtml(unitFrom(this._hass?.states?.[this._config.entity],'precipitation_unit','mm'))}</span>`:''}
          ${num(row.wind_speed)?`<span class="forecast-extra">${escapeHtml(numberText(row.wind_speed))} ${escapeHtml(unitFrom(this._hass?.states?.[this._config.entity],'wind_speed_unit','km/h'))}</span>`:''}</div>`;
      }).join('')}</div>`;
    }
    _chartMarkup(rows,tz,lang,t){
      const data=rows.filter(x=>num(x.temperature));if(!data.length)return '<div class="empty">—</div>';
      // Daily chart carries both series: high (violet) and low (sky), like
      // the Spatial chart. Hourly rows have no templow, so they stay single.
      const hasLow=this._tab==='daily'&&data.some(x=>num(x.templow));
      const values=data.flatMap(x=>hasLow&&num(x.templow)?[x.temperature,x.templow]:[x.temperature]);
      const min=Math.min(...values)-2,max=Math.max(...values)+2,span=Math.max(1,max-min);
      const w=320,h=hasLow?146:132,pad=22,top=21,bottom=hasLow?58:47;
      const yFor=value=>top+(1-(value-min)/span)*(h-top-bottom);
      const pts=data.map((item,i)=>({x:pad+i/Math.max(1,data.length-1)*(w-pad*2),
        y:yFor(item.temperature),temp:item.temperature,
        lowY:hasLow&&num(item.templow)?yFor(item.templow):null,low:item.templow,condition:item.condition,
        label:this._tab==='hourly'?HOUR_LABEL(item.datetime,tz).slice(0,2)+'h':displayDate(item.datetime,tz,lang).split(',')[0]}));
      const curved=(points,key)=>{
        let d=`M${points[0].x.toFixed(1)} ${points[0][key].toFixed(1)}`;
        for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],cx=(a.x+b.x)/2;
          d+=` C${cx.toFixed(1)} ${a[key].toFixed(1)},${cx.toFixed(1)} ${b[key].toFixed(1)},${b.x.toFixed(1)} ${b[key].toFixed(1)}`;}
        return d;
      };
      const path=curved(pts,'y');
      // Separate low segments preserve gaps in the provider's data.
      const lowRuns=[];let run=[];
      for(const pt of pts){
        if(pt.lowY!==null)run.push(pt);
        else if(run.length){lowRuns.push(run);run=[];}
      }
      if(run.length)lowRuns.push(run);
      const area=`${path} L${pts.at(-1).x.toFixed(1)} ${h-bottom+4} L${pts[0].x.toFixed(1)} ${h-bottom+4} Z`;
      const legend=hasLow?`<div class="chart-legend" aria-hidden="true">
        <span><i class="legend-high"></i>${escapeHtml(t.high)}</span>
        <span><i class="legend-low"></i>${escapeHtml(t.low)}</span></div>`:'';
      return `${legend}<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img"
          aria-label="${escapeHtml(t.forecast)}: ${escapeHtml(t.high)}${hasLow?' / '+escapeHtml(t.low):''}"><defs>
        <linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a78bfa" stop-opacity=".45"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs>
        <path d="${area}" fill="url(#chartArea)"/>
        ${lowRuns.filter(r=>r.length>1).map(r=>`<path d="${curved(r,'lowY')}" fill="none" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round"/>`).join('')}
        <path d="${path}" fill="none" stroke="#a78bfa" stroke-width="2.5" stroke-linecap="round"/>
        ${pts.map(p=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#0f172a" stroke="#c4b5fd" stroke-width="2"/>
          <text x="${p.x.toFixed(1)}" y="${(p.y-9).toFixed(1)}" fill="#f8fafc" text-anchor="middle" font-size="10" font-weight="700">${numberText(p.temp)}°</text>
          ${p.lowY!==null?`<circle cx="${p.x.toFixed(1)}" cy="${p.lowY.toFixed(1)}" r="3.5" fill="#0f172a" stroke="#7dd3fc" stroke-width="2"/>
          <text x="${p.x.toFixed(1)}" y="${(p.lowY+16).toFixed(1)}" fill="#bae6fd" text-anchor="middle" font-size="10" font-weight="700">${numberText(p.low)}°</text>`:''}
          ${chartIcon(p.condition,p.x,h-38)}
          <text x="${p.x.toFixed(1)}" y="${h-6}" fill="#94a3b8" text-anchor="middle" font-size="10" font-weight="600">${escapeHtml(p.label)}</text>`).join('')}</svg>`;
    }
    _setPause(){const card=this.shadowRoot.querySelector?.('ha-card');if(card)
      card.classList.toggle('paused',!this._inViewport||(typeof document!=='undefined'&&!!document.hidden));}
    _checkTimeTransition(){
      const a=this._hass?.states?.[this._config.entity]?.attributes||{};const tz=a.time_zone||this._hass?.config?.time_zone;
      const phase=this._phase(a,this._hass?.states?.[this._config.entity]?.state,tz);
      const date=this._config.show_date?displayDate(new Date(),tz,this._tr().code,'full'):'';
      const currentSunInfo=this._sunInfo(a,tz,this._tr().code);
      const sunPct=currentSunInfo?.pct??-1;
      const clock=displayDate(new Date(),tz,'en','clock');
      if(phase!==this._lastPhase||date!==this._lastDateLabel||sunPct!==this._lastSunPct||
        (['obsidian-luxury','editorial-swiss'].includes(this._activeDesign)&&clock!==this._lastClockLabel))this._render();
    }
    _render(){
      if(!this.shadowRoot)return;
      const {t,code}=this._tr(),s=this._hass?.states?.[this._config.entity],a=s?.attributes||{};
      const tz=a.time_zone||this._hass?.config?.time_zone||undefined,weather=s?.state||'';
      const present=!!s&&weather!=='unknown'&&weather!=='unavailable';
      const phase=this._phase(a,weather,tz),kind=this._kind(weather,a),design=this._activeDesign;
      const date=this._config.show_date?displayDate(new Date(),tz,code,'full'):'';
      this._lastPhase=phase;this._lastDateLabel=date;this._lastSunPct=this._sunInfo(a,tz,code)?.pct??-1;
      this._lastClockLabel=displayDate(new Date(),tz,'en','clock');
      const location=String(this._config.name||a.friendly_name||this._config.entity||'My Home');
      const highLow=this._currentHighLow(a);
      const hero=present?this._hero(a,s,weather,phase,t,highLow,design):
        `<div class="empty">${escapeHtml(this._config.entity?t.empty:t.choose)}</div>`;
      const solar=present?(['obsidian-luxury','editorial-swiss'].includes(design)?
        this._luxurySun(this._sunInfo(a,tz,code),t):this._sunArc(this._sunInfo(a,tz,code),t)):'';
      // Compact mode: every design shows the same quick-stats strip
      // (Dynamic Sky's HUD is that strip), so all six stay the same height
      // with the same information instead of shorter cards leaving a gap.
      const strip=this._mode==='compact'&&design!=='dynamic-sky'?
        this._dynamicStats(a,s,t,'quick-stats'):'';
      const dashboard=present?design==='liquid-glass'?`${hero}${strip}${solar}${this._liquidDetails(a,s,t,tz,code)}`:
        design==='bento-grid'?`${hero}${strip}${solar}${this._bentoDetails(a,s,t,tz,code)}`:
        design==='dynamic-sky'?`${hero}${this._dynamicStats(a,s,t)}${solar}${this._dynamicDetails(a,s,t,tz,code)}`:
        design==='obsidian-luxury'?`${hero}${strip}${solar}${this._obsidianDetails(a,s,t)}`:
        design==='spatial-visionos'?`${hero}${strip}${solar}${this._spatialDetails(a,s,t)}`:
        `${hero}${strip}${solar}${this._editorialDetails(a,s,t)}`:hero;
      const notice=a.is_stale?`<div class="notice" role="status">⚠ ${escapeHtml(t.stale)}</div>`:'';
      const source=sourceName(a.data_source);
      const footer=this._config.show_source!==false&&present?`<div class="footer"><span class="source ${a.is_stale?'stale':''}"><i class="source-dot"></i>
        ${escapeHtml(t.source)}: ${escapeHtml(source)}${a.model?` · ${escapeHtml(a.model)}`:''}</span>
        ${a.last_refresh?`<span>${escapeHtml(t.updated)} ${escapeHtml(displayDate(a.last_refresh,tz,code,'clock'))}</span>`:''}</div>
        <div class="attribution">${a.data_source==='open_meteo'?'Weather data: Open-Meteo.com (CC BY 4.0)':
          a.data_source==='met_norway'?'Weather data: MET Norway':`Weather data: ${escapeHtml(source)}`}</div>`:'';
      // Node smoke tests have no querySelector implementation. Keep identical content in the fallback.
      if(typeof this.shadowRoot.querySelector!=='function'){
        this.shadowRoot.innerHTML=`<ha-card class="design-${design}" style="--vnh-bg-opacity:${1-this._config.background_transparency/100}"><div class="eyebrow">${escapeHtml(t.weather)}</div><div class="location">${escapeHtml(location)}</div>
          ${date?`<div class="date-line">${calendarIcon}${escapeHtml(date)}</div>`:''}
          ${this._config.show_design_switch!==false?`<button class="design-cycle" data-action="design-cycle" aria-label="${escapeHtml(t.switch_design)}"></button>`:''}${dashboard}
          ${this._config.show_forecast!==false&&present?`<div class="forecast-shell">${this._forecastMarkup(t,code,tz)}</div>`:''}${notice}${footer}</ha-card>`;
        return;
      }
      if(!this._shellReady){
        this.shadowRoot.innerHTML=`<style>${STYLE}</style><ha-card aria-label="VN Weather HA">
          ${this._skyMarkup()}<div class="content"><header class="header"><div class="header-copy">
          <div class="eyebrow"></div><div class="location"></div><div class="date-line" hidden>${calendarIcon}<span class="date-text"></span></div>
          </div><div class="header-actions">
          <button type="button" class="design-cycle" data-action="design-cycle" aria-label="${escapeHtml(t.switch_design)}"><svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3.5" y="5" width="11" height="10.5" rx="2.3"/><path d="M10 18.4h8.3c1.3 0 2.2-1 2.2-2.3V9.4"/><path d="m16.3 7.4 3.5 1.9-1.5-3.7"/>
          </svg></button>
          <button type="button" class="collapse-button" data-action="mode"><svg class="collapse-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg></button></div></header>
          <div class="dashboard"></div><section class="forecast-shell"><div class="forecast-header">
            <span class="forecast-label"></span><div class="forecast-controls"><div class="forecast-tabs" role="tablist">
            <button class="tab" role="tab" type="button" data-action="hourly"></button>
            <button class="tab" role="tab" type="button" data-action="daily"></button></div>
            <button class="chart-toggle" type="button" data-action="chart"></button></div></div>
            <div class="forecast-content"></div></section><div class="notice-slot"></div><div class="footer-slot"></div></div></ha-card>`;
        this._shellReady=true;
      }
      this._renderedDesign=design;
      const root=this.shadowRoot,card=root.querySelector('ha-card');
      const equal=present&&this._config.show_forecast!==false&&this._config.show_source!==false;
      const cls=`design-${design} phase-${phase} weather-${kind} effects-${this._config.effects} ${this._config.contrast==='high'?'contrast-high ':''}${design==='editorial-swiss'&&['night','dusk'].includes(phase)?'editorial-carbon ':''}${this._preview?'preview ':''}${this._editMode?'edit-mode ':''}${equal?'equal-height ':''}${this._mode==='compact'?'compact':''}`.trim();
      if(card.className!==cls)card.className=cls;
      card.style.setProperty('--vnh-equal-extra',`${Math.max(0,this._config.forecast_slots-7)*36}px`);
      card.style.setProperty('--vnh-bg-opacity',String(1-this._config.background_transparency/100));
      const setText=(sel,value)=>{const el=root.querySelector(sel);if(el.textContent!==value)el.textContent=value;};
      const setMarkup=(sel,html)=>{const el=root.querySelector(sel);if(el._vnhMarkup!==html){el.innerHTML=html;el._vnhMarkup=html;}};
      setText('.eyebrow',t.weather);setText('.location',location);
      const dateLine=root.querySelector('.date-line');dateLine.hidden=!date;
      if(date)setText('.date-text',date);
      const collapseButton=root.querySelector('.collapse-button');
      collapseButton.setAttribute('aria-expanded',String(this._mode!=='compact'));
      collapseButton.setAttribute('aria-label',this._mode==='compact'?t.detailed:t.compact);
      collapseButton.title=this._mode==='compact'?t.detailed:t.compact;
      const designButton=root.querySelector('.design-cycle');
      designButton.hidden=this._config.show_design_switch===false;
      const designs=Object.keys(DESIGNS),next=designs[(designs.indexOf(design)+1)%designs.length];
      const nextName=DESIGNS[next].split(' · ')[1]?.split(' — ')[0]||next;
      const hint=`${t.next_design} ${nextName}`;
      designButton.setAttribute('aria-label',hint);
      designButton.title=hint;
      setMarkup('.dashboard',dashboard);
      root.querySelector('.forecast-shell').hidden=this._config.show_forecast===false||!present;
      if(this._config.show_forecast!==false&&present){
        setText('.forecast-label',t.forecast);
        for(const f of ['hourly','daily']){
          const tab=root.querySelector(`.tab[data-action="${f}"]`);
          if(tab.textContent!==(f==='hourly'?t.hourly:t.daily))tab.textContent=f==='hourly'?t.hourly:t.daily;
          tab.setAttribute('aria-selected',String(this._tab===f));
        }
        const chartButton=root.querySelector('.chart-toggle');chartButton.hidden=design!=='bento-grid';
        if(design==='bento-grid'){
          setText('.chart-toggle',this._chart?t.list:t.chart);
          chartButton.setAttribute('aria-pressed',String(this._chart));
        }
        setMarkup('.forecast-content',this._forecastMarkup(t,code,tz));
      }
      setMarkup('.notice-slot',notice);setMarkup('.footer-slot',footer);
      if(typeof document!=='undefined')this._setPause();
    }
  }

  class VNWeatherHACardEditor extends HTMLElement {
    constructor(){
      super();this.attachShadow({mode:'open'});this._config={};this._hass=null;this._rendered=false;
      this._entitiesFingerprint='';this._deferredEntityUpdate=false;
      this.shadowRoot.addEventListener('change',e=>this._onChange(e));
      this.shadowRoot.addEventListener('input',e=>{
        if(['background_transparency','name'].includes(e.target?.name))this._onChange(e);
      });
      this.shadowRoot.addEventListener('focusout',e=>{
        if(e.target?.name==='entity'&&this._deferredEntityUpdate)this._syncWeatherEntities();
      });
    }
    setConfig(config){this._config={...(config||{})};this._ensureForm();this._syncWeatherEntities();this._syncControls();}
    set hass(value){this._hass=value;
      if(this._rendered&&this._formLang!==this._lang()){
        this._rendered=false;this._entitiesFingerprint='';
      }
      this._ensureForm();this._syncWeatherEntities();this._syncControls();}
    _lang(){return String(this._hass?.language||'vi').split('-')[0]==='vi'?'vi':'en';}
    _onChange(event){
      const input=event.target;if(!input?.name)return;
      const value=input.type==='checkbox'?input.checked:
        ['forecast_slots','background_transparency'].includes(input.name)?Number(input.value):input.value;
      if(input.name==='background_transparency')this._updateTransparencyLabel(value);
      if(this._config[input.name]===value)return;
      this._config={...this._config,[input.name]:value};
      this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this._config}},bubbles:true,composed:true}));
    }
    _updateTransparencyLabel(value){
      const label=this.shadowRoot.querySelector?.('.transparency-value');
      if(label)label.textContent=`${clamp(value,0,100)}%`;
    }
    _ensureForm(){
      if(this._rendered)return;
      this._formLang=this._lang();
      const L=this._lang()==='vi'?{
        g1:'1 · Dữ liệu thời tiết',entity:'Thực thể thời tiết',chooseEntity:'-- Chọn thực thể thời tiết --',
        name:'Tên địa điểm',language:'Ngôn ngữ',langAuto:'Theo Home Assistant',
        showDate:'Hiện thứ, ngày/tháng/năm dưới tên địa điểm',showSource:'Hiện nguồn dữ liệu và giờ cập nhật',
        g2:'2 · Sáu giao diện hiện đại',design:'Kiểu giao diện',
        designSwitch:'Hiện nút đổi giao diện nhanh (nhấn để chuyển lần lượt 6 mẫu)',
        designHint:'6 mẫu gồm Liquid Glass, Bento Grid, Dynamic Sky, Obsidian Luxury, Spatial VisionOS và Editorial Swiss (Alabaster/Carbon). Không có ảnh nền hoặc phụ thuộc thư viện ngoài. Cả 6 mẫu cùng chiều cao ở từng chế độ.',
        transparency:'Độ trong suốt nền thẻ',opaque:'0% · Nền đậm',transparent:'100% · Trong suốt',
        transparencyHint:'Chỉ thay độ trong suốt của nền màu/gradient; chữ, icon, nút và các ô thông tin vẫn giữ độ rõ. Kéo để xem trước ngay.',
        mode:'Bố cục ban đầu',detailed:'Mở rộng chi tiết',compact:'Thu gọn chi tiết',
        dayNight:'Tự đổi ngày / đêm theo thời tiết thực',effects:'Hiệu ứng nền động',
        off:'Tắt',subtle:'Nhẹ (khuyên dùng)',full:'Đầy đủ',contrast:'Tương phản',
        contrastAuto:'Mặc định',contrastHigh:'Cao',g3:'3 · Dự báo',showForecast:'Hiện dự báo thời tiết',
        forecastType:'Chế độ dự báo',hourly:'Theo giờ',daily:'Theo ngày',slots:'Số mốc dự báo',
        chart:'Mở biểu đồ nhiệt độ mặc định (chỉ Bento Grid)',
      }:{
        g1:'1 · Weather data',entity:'Weather entity',chooseEntity:'-- Select weather entity --',
        name:'Location name',language:'Language',langAuto:'Follow Home Assistant',
        showDate:'Show weekday and date under the location name',showSource:'Show data source and update time',
        g2:'2 · Six modern designs',design:'Design',
        designSwitch:'Show quick design switch (tap to cycle through the 6 designs)',
        designHint:'Liquid Glass, Bento Grid, Dynamic Sky, Obsidian Luxury, Spatial VisionOS and Editorial Swiss (Alabaster/Carbon). No background images or external libraries. All six designs share one height per mode.',
        transparency:'Card background transparency',opaque:'0% · Solid',transparent:'100% · Transparent',
        transparencyHint:'Only the colour/gradient background fades; text, icons, buttons and info panels stay readable. Drag for a live preview.',
        mode:'Initial layout',detailed:'Detailed',compact:'Compact',
        dayNight:'Auto day / night from real weather',effects:'Animated background effects',
        off:'Off',subtle:'Subtle (recommended)',full:'Full',contrast:'Contrast',
        contrastAuto:'Default',contrastHigh:'High',g3:'3 · Forecast',showForecast:'Show weather forecast',
        forecastType:'Forecast mode',hourly:'Hourly',daily:'Daily',slots:'Forecast slots',
        chart:'Open temperature chart by default (Bento Grid only)',
      };
      this.shadowRoot.innerHTML=`<style>
        :host{display:block;font-family:var(--primary-font-family,system-ui);color:var(--primary-text-color)}
        .form{display:grid;gap:10px;padding:8px 2px}.group{padding:11px;border:1px solid var(--divider-color,#ddd);border-radius:15px;display:grid;gap:8px}
        .group-title{font-size:13px;font-weight:800}.hint{font-size:11px;color:var(--secondary-text-color,#777);line-height:1.5}
        label{display:grid;gap:6px;font-size:13px;font-weight:600}
        select,input:not([type=checkbox]){box-sizing:border-box;width:100%;min-width:0;border:1px solid var(--divider-color,#ccc);border-radius:9px;
          padding:10px;background:var(--card-background-color,#fff);color:var(--primary-text-color,#111);font:inherit}
        .check{display:flex;gap:10px;align-items:center}.check input{width:18px;height:18px;accent-color:var(--primary-color,#039be5)}
        .range-label{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .transparency-value{font-size:12px;min-width:45px;text-align:center;font-weight:800;
          border-radius:999px;padding:4px 9px;color:var(--primary-color,#039be5);background:var(--secondary-background-color,rgba(127,127,127,.1))}
        input[type=range]{appearance:none;-webkit-appearance:none;width:100%;height:7px;border:0;padding:0;
          border-radius:99px;background:linear-gradient(90deg,#2563eb,#93c5fd 55%,#f1f5f9);cursor:pointer}
        input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;
          border-radius:50%;background:#fff;border:4px solid var(--primary-color,#2563eb);box-shadow:0 2px 7px #0003}
        input[type=range]::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:#fff;
          border:4px solid var(--primary-color,#2563eb);box-shadow:0 2px 7px #0003}
        .range-ends{display:flex;justify-content:space-between;color:var(--secondary-text-color,#777);font-size:10px;font-weight:500}
        select:focus-visible,input:focus-visible{outline:2px solid var(--primary-color,#039be5);outline-offset:1px}
        .check{cursor:pointer}.check span{flex:1}
      </style><div class="form">
        <div class="group"><div class="group-title">${L.g1}</div>
          <label>${L.entity} <select name="entity"><option value="">${L.chooseEntity}</option></select></label>
          <label>${L.name} <input name="name" placeholder="My Home" autocomplete="off" /></label>
          <label>${L.language} <select name="language"><option value="auto">${L.langAuto}</option><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
          <label class="check"><input name="show_date" type="checkbox" />${L.showDate}</label>
          <label class="check"><input name="show_source" type="checkbox" />${L.showSource}</label>
        </div>
        <div class="group"><div class="group-title">${L.g2}</div>
          <label>${L.design} <select name="design">${Object.entries(DESIGNS).map(([id,text])=>`<option value="${id}">${text}</option>`).join('')}</select></label>
          <label class="check"><input name="show_design_switch" type="checkbox" />${L.designSwitch}</label>
          <p class="hint">${L.designHint}</p>
          <label class="range-field"><span class="range-label"><span>${L.transparency}</span><output class="transparency-value" for="background_transparency">0%</output></span>
            <input name="background_transparency" id="background_transparency" type="range" min="0" max="100" step="5" value="0" aria-label="${L.transparency}" />
            <span class="range-ends"><span>${L.opaque}</span><span>${L.transparent}</span></span></label>
          <p class="hint">${L.transparencyHint}</p>
          <label>${L.mode} <select name="mode"><option value="detailed">${L.detailed}</option><option value="compact">${L.compact}</option></select></label>
          <label class="check"><input name="auto_day_night" type="checkbox" />${L.dayNight}</label>
          <label>${L.effects} <select name="effects"><option value="off">${L.off}</option><option value="subtle">${L.subtle}</option><option value="full">${L.full}</option></select></label>
          <label>${L.contrast} <select name="contrast"><option value="auto">${L.contrastAuto}</option><option value="high">${L.contrastHigh}</option></select></label>
        </div>
        <div class="group"><div class="group-title">${L.g3}</div>
          <label class="check"><input name="show_forecast" type="checkbox" />${L.showForecast}</label>
          <label>${L.forecastType} <select name="forecast_type"><option value="hourly">${L.hourly}</option><option value="daily">${L.daily}</option></select></label>
          <label>${L.slots} <select name="forecast_slots">${[3,4,5,6,7,8,9,10].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></label>
          <label class="check"><input name="show_chart" type="checkbox" />${L.chart}</label>
        </div>
      </div>`;
      this._rendered=true;this._syncControls();
    }
    _syncControls(){if(!this._rendered||typeof this.shadowRoot.querySelectorAll!=='function')return;
      const cfg={...DEFAULTS,name:'',entity:'',...this._config};
      this._updateTransparencyLabel(cfg.background_transparency);
      for(const input of this.shadowRoot.querySelectorAll('[name]')){
        if(input===this.shadowRoot.activeElement)continue;
        const value=cfg[input.name];if(input.type==='checkbox')input.checked=Boolean(value);
        else if(input.value!==String(value))input.value=String(value??'');
      }
    }
    _syncWeatherEntities(){
      if(!this._hass||!this._rendered||typeof this.shadowRoot.querySelector!=='function')return;
      const select=this.shadowRoot.querySelector('select[name="entity"]');if(!select)return;
      const states=this._hass.states||{},records=Object.keys(states).filter(x=>x.startsWith('weather.')).sort()
        .map(key=>[key,states[key]?.attributes?.friendly_name||key]);
      const fingerprint=JSON.stringify([records,this._config.entity||'']);
      if(fingerprint===this._entitiesFingerprint){this._deferredEntityUpdate=false;return;}
      if(this.shadowRoot.activeElement===select){this._deferredEntityUpdate=true;return;}
      const selected=this._config.entity||select.value||'';
      if(selected&&!records.some(([key])=>key===selected))records.push([selected,selected]);
      select.innerHTML=`<option value="">${this._lang()==='vi'?'-- Chọn thực thể thời tiết --':'-- Select weather entity --'}</option>`+records.map(([key,name])=>
        `<option value="${escapeHtml(key)}">${escapeHtml(name)} · ${escapeHtml(key)}</option>`).join('');
      select.value=selected;this._entitiesFingerprint=fingerprint;this._deferredEntityUpdate=false;
    }
  }
  if(!customElements.get(TAG))customElements.define(TAG,VNWeatherHACard);
  if(!customElements.get(EDITOR))customElements.define(EDITOR,VNWeatherHACardEditor);
  globalThis.customCards=globalThis.customCards||[];
  if(!globalThis.customCards.some(card=>card.type===TAG))globalThis.customCards.push({
    type:TAG,name:'VN Weather HA · 6 Modern & Luxury Designs',
    description:'6 image-free designs including Obsidian Luxury, Spatial VisionOS and Editorial Swiss; live HA forecasts.',
    preview:true,documentationURL:'https://github.com/khaisilk1910/VN-Weather-HA',
    getEntitySuggestion:(_hass,entityId)=>entityId.startsWith('weather.')?
      {config:{type:`custom:${TAG}`,entity:entityId,design:'liquid-glass',mode:'detailed'}}:null,
  });
})();
