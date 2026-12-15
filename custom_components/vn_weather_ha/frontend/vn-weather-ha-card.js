/* VN Weather HA Compact Six 0.4.7 */
(() => {
'use strict';
  const SYMBOL = {sunny:'sun','clear-night':'moon',partlycloudy:'partly',cloudy:'cloud',rainy:'rain',pouring:'rain',snowy:'snow',
    'snowy-rainy':'snow',lightning:'storm','lightning-rainy':'storm',fog:'fog',windy:'wind','windy-variant':'wind',hail:'snow',exceptional:'storm'};
  const I18N = {
    vi: {weather:'DỰ BÁO THỜI TIẾT',compact:'Thu gọn',detailed:'Chi tiết',hourly:'Theo giờ',daily:'Theo ngày',feels:'Cảm nhận',
      humidity:'Độ ẩm',pressure:'Áp suất',wind:'Gió',gust:'Gió giật',cloud:'Mây',visibility:'Tầm nhìn',uv:'UV',dew:'Điểm sương',
      rain:'Khả năng mưa',sunup:'Bình minh',sundown:'Hoàng hôn',high:'Cao nhất',low:'Thấp nhất',updated:'Cập nhật',
      stale:'Dữ liệu lưu tạm, có thể đã cũ',empty:'Chưa có dữ liệu. Kiểm tra kết nối và entity thời tiết.',
      choose:'Chọn thực thể weather trong trình chỉnh sửa thẻ.',source:'Nguồn',noforecast:'Chưa có dự báo cho chế độ này',
      today:'Hôm nay',settings:'Thiết lập thẻ',forecast:'DỰ BÁO THỜI TIẾT',
      condition:{sunny:'Trời nắng','clear-night':'Trời quang',partlycloudy:'Có mây rải rác',cloudy:'Nhiều mây',
        rainy:'Trời mưa',pouring:'Mưa to',fog:'Sương mù',lightning:'Dông','lightning-rainy':'Dông mưa',snowy:'Tuyết',
        'snowy-rainy':'Mưa tuyết',windy:'Nhiều gió','windy-variant':'Nhiều gió',hail:'Mưa đá'}},
    en: {weather:'WEATHER FORECAST',compact:'Compact',detailed:'Details',hourly:'Hourly',daily:'Daily',feels:'Feels like',
      humidity:'Humidity',pressure:'Pressure',wind:'Wind',gust:'Gusts',cloud:'Cloud',visibility:'Visibility',uv:'UV',
      dew:'Dew point',rain:'Rain chance',sunup:'Sunrise',sundown:'Sunset',high:'High',low:'Low',updated:'Updated',
      stale:'Cached weather data may be outdated',empty:'No current weather data. Check integration and connection.',
      choose:'Select a weather entity in the card editor.',source:'Source',noforecast:'No forecast for this view',
      today:'Today',settings:'Card settings',forecast:'WEATHER OUTLOOK',condition:{}},
  };
  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = v => typeof v === 'number' && Number.isFinite(v);
  const numberText = (v, digits=0) => num(v) ? new Intl.NumberFormat(undefined,{maximumFractionDigits:digits}).format(v) : '—';
  const metricValue = (v,unit='',digits=0) => num(v) ? `${numberText(v,digits)}${unit?' '+unit:''}` : null;
  const sourceTitle = v => v==='open_meteo' ? 'Open-Meteo' : v==='met_norway' ? 'MET Norway' : (v || '—');
  const unitFrom = (s,k,fallback) => s?.attributes?.[k] || fallback;
  const clamp = (value,min,max) => Math.min(max,Math.max(min,Number.isFinite(+value) ? +value : min));
  // Use stable short weekday labels instead of Intl's verbose Vietnamese "Thứ ...".
  // Derive weekday AND calendar day in the weather entity's timezone so labels
  // stay correct near midnight when HA and the browser use different timezones.
  const WEEKDAYS_VI = Object.freeze({Sun:'CN',Mon:'T2',Tue:'T3',Wed:'T4',Thu:'T5',Fri:'T6',Sat:'T7'});
  const compactDate = (v,tz,locale,type) => {
    if (!v) return '—';
    const d=new Date(v); if(!Number.isFinite(d.getTime())) return '—';
    const options=type==='clock'||type==='hourly' ? {hour:'2-digit',minute:'2-digit'} :
      {weekday:'short',day:'numeric',month:'numeric'};
    if(tz)options.timeZone=tz;
    const language=locale==='vi'?'vi-VN':'en-US';
    const format=() => {
      if(type==='clock'||type==='hourly')return new Intl.DateTimeFormat(language,options).format(d);
      // en-US provides Mon...Sun consistently; explicit mapping produces
      // T2...T7/CN without depending on the browser's CLDR translation.
      const parts=new Intl.DateTimeFormat('en-US',options).formatToParts(d);
      const part=name=>parts.find(item=>item.type===name)?.value||'';
      const weekday=part('weekday'),day=part('day'),month=part('month');
      return locale==='vi' ? `${WEEKDAYS_VI[weekday]||weekday}, ${day}/${month}` :
        `${weekday}, ${month}/${day}`;
    };
    try{return format();}
    catch(_e){delete options.timeZone;return format();}
  };

  // Current local calendar date for the optional subtitle below the location.
  // The selected weather entity's timezone wins, then HA's timezone, then the browser.
  const FULL_WEEKDAYS_VI=Object.freeze({Sunday:'Chủ Nhật',Monday:'Thứ Hai',Tuesday:'Thứ Ba',
    Wednesday:'Thứ Tư',Thursday:'Thứ Năm',Friday:'Thứ Sáu',Saturday:'Thứ Bảy'});
  const headerDate = (date,tz,locale) => {
    const options={weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'};
    if(tz)options.timeZone=tz;
    const format=()=>{
      if(locale!=='vi')return new Intl.DateTimeFormat('en-US',{
        ...options,day:'numeric',month:'short'}).format(date);
      const parts=new Intl.DateTimeFormat('en-US',options).formatToParts(date);
      const part=type=>parts.find(item=>item.type===type)?.value||'';
      return `${FULL_WEEKDAYS_VI[part('weekday')]||part('weekday')}, ${part('day')}/${part('month')}/${part('year')}`;
    };
    try{return format();}catch(_e){delete options.timeZone;return format();}
  };

  const CALENDAR_ICON='<svg class="date-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>';

  // Small hand-drawn SVG weather glyphs: fast, crisp at every scale, no external fonts/images.
  const weatherIcon = (condition,large=false,night=false) => {
    const kind = SYMBOL[condition] || 'cloud';
    const cloud = `<path d="M25 78c-13 0-21-8-21-20 0-11 8-20 19-21 4-17 18-28 35-26 15 2 25 12 29 25 14-1 25 8 25 21 0 12-9 21-22 21Z" fill="#d8e9ff"/>
      <path d="M25 78c-13 0-21-8-21-20 0-11 8-20 19-21 4-17 18-28 35-26 15 2 25 12 29 25 14-1 25 8 25 21 0 12-9 21-22 21Z" fill="url(#v-cloud)" opacity=".65"/>`;
    const moon = `<path d="M69 10C49 28 54 58 79 66 65 80 38 71 31 49 24 28 40 8 69 10Z" fill="#fff3c5"/>`;
    const sun = `<g stroke="#ffd979" stroke-width="4.5" stroke-linecap="round">${Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4;return `<path d="M${58+37*Math.cos(a)} ${45+37*Math.sin(a)}l${10*Math.cos(a)} ${10*Math.sin(a)}"/>`;}).join('')}</g><circle cx="58" cy="45" r="27" fill="#ffce57"/><circle cx="52" cy="37" r="21" fill="#ffec98" opacity=".38"/>`;
    const drops = `<g stroke="#73cbff" stroke-width="5" stroke-linecap="round"><path d="M32 86l-7 15M58 86l-7 15M84 86l-7 15"/></g>`;
    const type = kind==='sun' ? sun : kind==='moon' ? moon : kind==='partly' ? `${night?moon:sun}<g transform="translate(20 24) scale(.83)">${cloud}</g>`
      : kind==='rain' ? `${cloud}${drops}` : kind==='storm' ? `${cloud}<path d="M57 68L43 93h15l-8 24 31-38H62l10-11Z" fill="#ffcc5b"/>`
      : kind==='snow' ? `${cloud}<g fill="#dcfaff"><circle cx="27" cy="94" r="4"/><circle cx="57" cy="98" r="4"/><circle cx="84" cy="94" r="4"/></g>`
      : kind==='fog' ? `${cloud}<g stroke="#c6efff" stroke-width="5" stroke-linecap="round"><path d="M20 89h70M33 101h57"/></g>`
      : kind==='wind' ? `${cloud}<g stroke="#a8f2ff" stroke-width="5" fill="none" stroke-linecap="round"><path d="M6 90h92M22 103h58"/></g>` : cloud;
    return `<svg class="weather-icon ${large?'icon-large':''}" viewBox="0 0 120 120" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="v-cloud" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#97b3ea"/></linearGradient></defs>
      ${type}</svg>`;
  };
  const METRIC_ICONS = {
    humidity:'<path d="M12 2C9 7 5 11 5 16a7 7 0 0 0 14 0c0-5-4-9-7-14Z"/>',
    wind:'<path d="M3 8h13a3 3 0 1 0-3-3M2 12h18a3 3 0 1 1-3 3M4 16h8a3 3 0 1 1-3 3"/>',
    pressure:'<circle cx="12" cy="12" r="9"/><path d="m12 12 5-5M5 18h14"/>',
    visibility:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    uv:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M19.1 4.9 17 7m-10 10-2.1 2.1"/>',
    cloud:'<path d="M5 18a4 4 0 0 1 0-8 7 7 0 0 1 13-2 5 5 0 0 1 1 10Z"/>',
    gust:'<path d="M3 8h13a3 3 0 1 0-3-3M2 13h17m-15 5h8a3 3 0 1 0-3-3"/>',
    dew:'<path d="M12 2C9 7 5 12 5 16a7 7 0 0 0 14 0c0-4-4-9-7-14Z"/><path d="M8 16a4 4 0 0 0 4 4"/>',
    high:'<path d="m12 4-6 7h4v9h4v-9h4Z"/>', low:'<path d="m12 20-6-7h4V4h4v9h4Z"/>',
    sunup:'<path d="M2 20h20M12 4v4m-8 8h2m12 0h2M5 12l2 2m10 0 2-2M5 19a7 7 0 0 1 14 0M12 13v5m-3-3 3-3 3 3"/>',
    sundown:'<path d="M2 20h20M12 4v4m-8 8h2m12 0h2M5 12l2 2m10 0 2-2M5 19a7 7 0 0 1 14 0M12 12v6m-3-3 3 3 3-3"/>',
    rain:'<path d="M5 16a4 4 0 0 1 0-8 7 7 0 0 1 13-1 5 5 0 0 1 1 9ZM7 20l-1 2m7-2-1 2m7-2-1 2"/>',
  };
  const metricIcon = kind => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${METRIC_ICONS[kind]||METRIC_ICONS.cloud}</svg>`;


const CSS = `:host{display:block;--alpha:1;--ink:#fff;--muted:#cad8f0;--edge:rgba(255,255,255,.22);--panel:rgba(255,255,255,.08);font-family:var(--primary-font-family,'Inter',system-ui,sans-serif);min-width:0}
*{box-sizing:border-box}button{font:inherit;cursor:pointer;touch-action:manipulation}button:focus-visible{outline:2px solid #f9d87c;outline-offset:3px}
ha-card{display:block;position:relative;overflow:hidden;isolation:isolate;color:var(--ink);border-radius:27px;border:1px solid var(--edge);background:transparent;box-shadow:0 12px 30px rgba(0,0,0,.19);container-type:inline-size;font-variant-numeric:tabular-nums}
ha-card::before{content:'';position:absolute;inset:0;pointer-events:none;background:var(--bg);opacity:var(--alpha);z-index:0}
ha-card::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:0;background:var(--overlay,none)}
.main{position:relative;z-index:1;padding:16px 17px 15px;min-width:0}
.header,.buttons,.hero,.forecast-head,.label-row,.sun-times{display:flex;justify-content:space-between;align-items:center;gap:9px;min-width:0}
.header{align-items:flex-start}.header-copy{flex:1;min-width:0}.eyebrow{font-size:10px;letter-spacing:.14em;font-weight:800;color:var(--subhead,#ddedff);text-transform:uppercase}
.name{font-size:20px;line-height:1.17;letter-spacing:-.027em;font-weight:800;margin:4px 0 0;overflow-wrap:anywhere}
.date{display:flex;align-items:center;gap:5px;margin-top:4px;font-size:10px;color:var(--muted);line-height:1.3}.date svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:1.8}
.buttons{gap:7px;flex-shrink:0}.round-btn{display:grid;place-items:center;width:36px;height:36px;min-width:36px;border:1px solid rgba(255,255,255,.28);border-radius:50%;color:var(--ink);background:rgba(255,255,255,.12);box-shadow:inset 0 1px rgba(255,255,255,.2),0 3px 10px rgba(0,0,0,.12);backdrop-filter:blur(14px);transition:background .2s,transform .25s}
.round-btn:hover{background:rgba(255,255,255,.22);transform:translateY(-1px)}.round-btn svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}.round-btn .arrow{transition:transform .3s}.collapsed .round-btn .arrow{transform:rotate(180deg)}
.hero{margin:10px 0 9px;min-height:116px;align-items:center;gap:6px}.hero-copy{flex:1;min-width:0}.temperature{font-size:clamp(42px,13cqw,62px);line-height:1;font-weight:800;letter-spacing:-.06em;white-space:nowrap}.temperature small{font-size:.42em;vertical-align:top;letter-spacing:0}
.description{font-weight:750;font-size:13px;margin-top:7px;line-height:1.25}.temp-pills{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}.temp-pill{font-size:10px;font-weight:700;border-radius:7px;padding:4px 6px;white-space:nowrap;line-height:1.05;border:1px solid rgba(255,255,255,.12)}
.temp-feels{color:#e8ccff;background:rgba(169,103,220,.18)}.temp-hi{color:#ffdf93;background:rgba(255,186,58,.13)}.temp-lo{color:#a4ecff;background:rgba(25,184,229,.14)}
.hero-icon{width:clamp(105px,32%,152px);flex-shrink:0;display:grid;place-items:center;min-width:0;filter:drop-shadow(0 10px 15px rgba(0,0,0,.15))}.hero-icon .weather-icon{width:100%;height:auto;max-height:142px;animation:floatIcon 4.8s ease-in-out infinite}
.sun-box{border:1px solid var(--edge);border-radius:18px;background:var(--panel);padding:10px 12px 9px;margin:0 0 10px;backdrop-filter:blur(12px);min-width:0}
.sun-title{font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.sun-count{font-size:10px;color:var(--sun-ink,#ffe096)}
.sun-arc{display:block;width:100%;height:45px;margin:0 auto -4px;overflow:visible}.sun-times{font-size:9px;color:var(--muted);line-height:1.35}.sun-times b{color:var(--ink);font-weight:800}
.sun-times span:last-child{text-align:right}.sun-line{height:5px;position:relative;background:rgba(255,255,255,.12);border-radius:8px;margin:13px 2px 11px}.sun-line i{position:absolute;inset:0 auto 0 0;border-radius:8px;background:linear-gradient(90deg,#e0b35b,#fde697);width:var(--progress,50%)}.sun-line i::after{content:'';position:absolute;right:-4px;top:-2px;width:9px;height:9px;border-radius:50%;background:#ffe8aa;box-shadow:0 0 10px #f9ca4f}
.details{display:grid;gap:8px;margin:0 0 10px}.collapsed .details{display:none}.metrics-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.metric{border:1px solid var(--edge);background:var(--panel);border-radius:14px;padding:10px 9px;min-width:0}.metric-label{font-size:9px;font-weight:750;color:var(--muted);text-transform:uppercase;letter-spacing:.035em}.metric-value{font-size:15px;font-weight:800;margin-top:3px;overflow-wrap:anywhere}.metric-value small{font-size:10px;font-weight:500;opacity:.72}.metric-extra{font-size:10px;color:var(--muted);margin-top:4px;line-height:1.25}.wide{grid-column:span 2}
.meter{height:4px;background:rgba(255,255,255,.15);border-radius:4px;overflow:hidden;margin-top:7px}.meter i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#5ad4ff,#e0cc82)}
.forecast-shell{border:1px solid var(--edge);background:var(--panel);border-radius:19px;padding:11px 12px 10px;margin-top:0;min-width:0;backdrop-filter:blur(10px)}
.forecast-head{align-items:center}.section-title{font-size:10px;letter-spacing:.13em;font-weight:850;text-transform:uppercase}.forecast-tabs{display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,.19);flex-shrink:0}.forecast-tab{border:0;border-radius:999px;background:transparent;color:var(--muted);padding:5px 9px;font-size:10px;font-weight:750;white-space:nowrap}.forecast-tab.active{background:rgba(255,255,255,.22);color:var(--ink)}
.forecast-content{margin-top:9px;min-height:0}.forecast-items{display:flex;gap:7px;overflow:auto hidden;scrollbar-width:none;padding-bottom:3px}.forecast-items::-webkit-scrollbar{display:none}.forecast-item{min-width:59px;flex:1;display:flex;align-items:center;flex-direction:column;gap:3px;text-align:center;padding:8px 5px;border-radius:13px;background:rgba(255,255,255,.055)}
.forecast-item:first-child{background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.14)}.forecast-item .when{font-size:10px;font-weight:750;white-space:nowrap}.forecast-item .when-sub{font-size:9px;color:var(--muted)}.forecast-item .weather-icon{width:28px;height:28px}.forecast-item .heat{font-size:13px;font-weight:800}.forecast-item .cold{font-size:10px;color:var(--muted)}.forecast-item .rain{font-size:9px;color:#83dcff}
.range-rows{display:grid;gap:7px}.range-row{display:grid;grid-template-columns:49px 28px 27px minmax(0,1fr) 27px;align-items:center;gap:7px;font-size:11px}.range-row .date-day{font-weight:750}.range-row .date-sub{font-size:9px;color:var(--muted)}.range-row .weather-icon{width:26px;height:26px}.range-row .low{color:#a5c9f7}.range-row .high{font-weight:750;text-align:right}.range-track{height:5px;border-radius:9px;position:relative;background:rgba(0,0,0,.2);overflow:hidden}.range-track i{position:absolute;top:0;bottom:0;left:var(--left);width:var(--width);background:linear-gradient(90deg,#78cfff,#ffda84);border-radius:6px}
.chart-summary{font-size:10px;min-height:14px;color:var(--muted);margin-top:7px;line-height:1.4}.chart-legend{display:flex;align-items:center;gap:12px;font-size:10px;margin-top:3px;color:var(--muted)}.chart-legend span{display:flex;align-items:center;gap:5px}.chart-legend i{width:14px;height:2px;border-radius:6px;background:#65d8ff}.chart-legend .low-key{background:#a9a8ff}
.svg-chart{width:100%;height:auto;display:block;margin:3px 0 0;overflow:visible}.chart-dot{cursor:pointer}.chart-label{font-size:9px;fill:var(--muted)}.chart-temp{font-size:10px;fill:var(--ink);font-weight:700}.chart-temp.min{fill:#afb7ff}.chart-dot:hover circle{stroke-width:3}
.empty{font-size:11px;color:var(--muted);padding:10px 0}.footer{font-size:9px;color:var(--muted);padding:6px 2px 0;opacity:.86}.notice{font-size:10px;color:#ffdfa2;padding:6px 0}.dot-grid{display:flex;gap:4px;margin-top:5px}.dot-grid i{height:5px;flex:1;min-width:0;border-radius:3px;background:rgba(255,255,255,.15)}.dot-grid i.on{background:var(--dot-color,#dcd4c8)}
@container (min-width:355px){.metrics-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.metric{padding:9px 7px}.metric-label{font-size:8.5px}.metric-value{font-size:13px}}
/* 1: Liquid Glass */
.design-liquid-glass{--ink:#fff;--muted:#d2e9ff;--panel:rgba(255,255,255,.105);--edge:rgba(255,255,255,.24);--subhead:#e2f1ff;--bg:radial-gradient(circle at 85% 12%,rgba(255,218,127,.39),transparent 29%),radial-gradient(circle at 8% 30%,rgba(91,200,255,.44),transparent 55%),linear-gradient(155deg,#226fbc,#1c3f8f 72%,#172c59)}
.design-liquid-glass .sun-box,.design-liquid-glass .forecast-shell,.design-liquid-glass .metric{box-shadow:inset 0 1px rgba(255,255,255,.21),0 6px 16px rgba(0,15,45,.14)}
/* 2: Bento Grid */
.design-bento-grid{--ink:#f6f5ff;--muted:#aaaecb;--edge:rgba(255,255,255,.11);--panel:rgba(255,255,255,.055);--bg:linear-gradient(150deg,#20283e,#111522 70%,#0a1125)}
.design-bento-grid .hero{background:linear-gradient(120deg,rgba(92,79,200,.25),rgba(32,155,207,.13));border:1px solid var(--edge);border-radius:20px;padding:10px 12px;min-height:110px}.design-bento-grid .metric{background:rgba(255,255,255,.042)}.design-bento-grid .metric:first-child{background:rgba(105,89,220,.14)}
/* 3: Dynamic Sky */
.design-dynamic-sky{--ink:#fff;--muted:rgba(255,255,255,.8);--edge:rgba(255,255,255,.2);--panel:rgba(8,27,59,.27);--bg:linear-gradient(160deg,#257dd6,#2250a9 69%,#1a2865)}
.design-dynamic-sky.weather-rain,.design-dynamic-sky.weather-storm{--bg:linear-gradient(160deg,#214f6a,#262743 76%,#171d38)}.design-dynamic-sky.weather-sun{--bg:linear-gradient(160deg,#348fd8,#3b73cd 65%,#655ba5)}.design-dynamic-sky.phase-night{--bg:linear-gradient(145deg,#101936,#211b53,#20163e)}
.design-dynamic-sky::after{background:radial-gradient(ellipse at 88% 5%,rgba(255,255,255,.2),transparent 30%);animation:skyBreathe 9s ease-in-out infinite}
/* 4: Obsidian Luxury */
.design-obsidian-luxury{--ink:#f9f6ea;--muted:#b5ad9b;--edge:rgba(229,199,123,.19);--panel:rgba(227,191,111,.045);--subhead:#e5c77b;--sun-ink:#e5c77b;--bg:radial-gradient(circle at 86% 4%,rgba(212,175,55,.1),transparent 50%),linear-gradient(160deg,#1c1c21,#0b0d11)}
.design-obsidian-luxury .temperature{font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:clamp(48px,15cqw,71px)}.design-obsidian-luxury .temperature small,.design-obsidian-luxury .section-title{color:#e5c77b}.design-obsidian-luxury .sun-box,.design-obsidian-luxury .metric,.design-obsidian-luxury .forecast-shell{border-color:rgba(229,199,123,.17)}
.design-obsidian-luxury .round-btn{border-color:rgba(229,199,123,.35);background:rgba(229,199,123,.08);color:#e5c77b}.design-obsidian-luxury .chart-temp{fill:#f9e7ba}.design-obsidian-luxury .forecast-tab.active{background:rgba(229,199,123,.2);color:#f1dfaa}
/* 5: Spatial VisionOS */
.design-spatial-visionos{--ink:#fff;--muted:#d3d5ef;--panel:rgba(255,255,255,.095);--edge:rgba(255,255,255,.28);--bg:radial-gradient(circle at 93% 4%,rgba(25,173,220,.54),transparent 48%),radial-gradient(circle at 105% 75%,rgba(128,56,225,.54),transparent 45%),radial-gradient(circle at 4% 3%,rgba(42,145,201,.43),transparent 53%),linear-gradient(145deg,#283950,#222942 62%,#312750)}
.design-spatial-visionos .main{padding:15px 16px 15px}.design-spatial-visionos .hero{margin:10px 0 8px;min-height:113px}.design-spatial-visionos .sun-box{margin-bottom:9px}.design-spatial-visionos .forecast-content{margin-top:3px}.design-spatial-visionos .forecast-shell{padding:10px 12px 10px}.design-spatial-visionos .svg-chart{margin-top:0}
.design-spatial-visionos .metric,.design-spatial-visionos .forecast-shell,.design-spatial-visionos .sun-box{box-shadow:inset 0 1px rgba(255,255,255,.28),0 7px 15px rgba(0,0,0,.11);backdrop-filter:blur(16px)}
/* 6: Editorial Swiss */
.design-editorial-swiss{--ink:#141414;--muted:#716d67;--edge:rgba(22,22,22,.14);--panel:rgba(0,0,0,.035);--dot-color:#191919;--subhead:#56524e;--bg:linear-gradient(145deg,#f6f5f1,#e9e6df);border-radius:23px}
.design-editorial-swiss.is-carbon{--ink:#f4f2ee;--muted:#a19f9a;--edge:rgba(255,255,255,.15);--panel:rgba(255,255,255,.055);--dot-color:#ede9dd;--subhead:#beb8b0;--bg:linear-gradient(150deg,#202020,#111111)}
.design-editorial-swiss .temperature{font-size:clamp(49px,15cqw,72px);font-weight:850;letter-spacing:-.085em}.design-editorial-swiss .temperature small{color:#ff5526}.design-editorial-swiss .temp-hi{color:#ff8559}.design-editorial-swiss .temp-feels{color:#b188dc}.design-editorial-swiss .temp-lo{color:#3f9fbc}
.design-editorial-swiss .round-btn{border-color:var(--edge);color:var(--ink);background:var(--panel)}.design-editorial-swiss .forecast-tab{color:var(--muted)}.design-editorial-swiss .forecast-tab.active{color:#ff5526;background:rgba(255,85,38,.1)}.design-editorial-swiss .sun-box{border-radius:8px}.design-editorial-swiss .metric,.design-editorial-swiss .forecast-shell{border-radius:9px}.design-editorial-swiss .section-title{color:#ff5526}
.material-toggle{align-self:center;border:1px solid var(--edge);background:var(--panel);color:var(--ink);font-size:9px;padding:6px 8px;border-radius:100px;white-space:nowrap}.material-toggle span{display:inline-block;background:#ff5526;width:6px;height:6px;border-radius:50%;margin-right:5px}
@keyframes floatIcon{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}@keyframes skyBreathe{50%{opacity:.55}}
@container (max-width:375px){.main{padding:13px 12px 12px}.design-spatial-visionos .main{padding:13px 12px}.hero{min-height:101px;margin:9px 0 8px}.hero-icon{width:32%;min-width:87px}.temperature{font-size:clamp(38px,12.8cqw,54px)}.temp-pill{font-size:9px;padding:3px 4px}.metric{padding:8px 6px}.metric-label{font-size:8px}.metric-value{font-size:12px}.forecast-shell{padding:9px 8px}.range-row{grid-template-columns:40px 23px 23px minmax(0,1fr) 23px;gap:5px}.sun-box{padding:8px 10px}.round-btn{width:34px;height:34px;min-width:34px}.name{font-size:19px}}
@container (max-width:315px){.hero-icon{min-width:75px}.temperature{font-size:39px}.metrics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:auto}.temp-pills{gap:3px}.temp-pill{font-size:8px}.buttons{gap:4px}}
@media(prefers-reduced-motion:reduce){.hero-icon .weather-icon,.design-dynamic-sky::after{animation:none}.round-btn{transition:none}}

ha-card.effect-off .hero-icon .weather-icon{animation:none}
/* Lightweight atmosphere is painted behind the content, never occupying layout space. */
.sky-fx{display:none;position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}
.design-dynamic-sky .sky-fx,.design-spatial-visionos .sky-fx{display:block}
.sky-fx::before,.sky-fx::after{content:'';position:absolute;inset:-25%;pointer-events:none}
.design-dynamic-sky.weather-rain .sky-fx::before,.design-dynamic-sky.weather-storm .sky-fx::before{
  opacity:.24;background:repeating-linear-gradient(110deg,transparent 0 25px,rgba(195,234,255,.72) 26px 27px,transparent 28px 48px);transform:translate3d(20px,-60px,0);animation:skyRain 2.7s linear infinite}
.design-dynamic-sky.weather-cloud .sky-fx::after{background:radial-gradient(ellipse at 22% 23%,rgba(255,255,255,.14),transparent 36%),radial-gradient(ellipse at 75% 45%,rgba(255,255,255,.1),transparent 40%);animation:skyCloud 18s ease-in-out infinite}
.design-dynamic-sky.phase-night .sky-fx::before{background-image:radial-gradient(1px 1px at 20% 30%,#fffce1 95%,transparent),radial-gradient(1px 1px at 40% 9%,#f5f5ff 95%,transparent),radial-gradient(2px 2px at 69% 21%,#fffce1 95%,transparent),radial-gradient(1px 1px at 86% 80%,#fffce1 95%,transparent);background-size:125px 125px;opacity:.5;animation:skyStars 6s ease-in-out infinite}
.design-spatial-visionos .sky-fx::before{background:radial-gradient(circle at 9% 30%,rgba(29,206,245,.27),transparent 31%),radial-gradient(circle at 94% 77%,rgba(178,85,248,.3),transparent 43%);filter:blur(24px);animation:auroraFloat 13s ease-in-out infinite}
.design-spatial-visionos .sky-fx::after{inset:0;opacity:0;transition:opacity .18s;background:radial-gradient(200px circle at var(--mx,50%) var(--my,35%),rgba(255,255,255,.12),transparent 75%)}
@media(hover:hover){.design-spatial-visionos:hover .sky-fx::after{opacity:1}}
.effect-off .sky-fx::before,.effect-off .sky-fx::after{animation:none;opacity:0}.effect-subtle .sky-fx::before{animation-duration:16s}
@keyframes skyRain{to{transform:translate3d(-70px,210px,0)}}@keyframes skyCloud{50%{transform:translate3d(35px,-12px,0)}}@keyframes skyStars{50%{opacity:.22}}@keyframes auroraFloat{50%{transform:translate3d(22px,15px,0) scale(1.05)}}
@media(prefers-reduced-motion:reduce){.sky-fx::before,.sky-fx::after{animation:none!important}}
`;
  const DESIGNS=Object.freeze([
    ['liquid-glass','Liquid Glass'],['bento-grid','Bento Grid'],['dynamic-sky','Dynamic Sky'],
    ['obsidian-luxury','Obsidian Luxury'],['spatial-visionos','Spatial VisionOS'],['editorial-swiss','Editorial Swiss']
  ]);
  const DEFAULTS=Object.freeze({design:'liquid-glass',mode:'detailed',forecast_type:'daily',forecast_slots:7,
    show_forecast:true,show_date:true,show_source:false,show_design_switch:true,background_transparency:0,
    auto_day_night:true,effects:'subtle',contrast:'auto',language:'auto'});
  const uiIcon=(kind)=>kind==='change'?'<svg viewBox="0 0 24 24"><rect x="3.5" y="4" width="12" height="12" rx="2.8"/><rect x="9" y="9" width="11.5" height="11.5" rx="2.8"/></svg>':
    '<svg class="arrow" viewBox="0 0 24 24"><path d="m6 14 6-6 6 6"/></svg>';
  const fmt=(v,d=0)=>num(v)?numberText(v,d):'—';
  const duration=(a,b)=>{if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return '';
    const mins=Math.round((b-a)/60000);return mins>=60?`${Math.floor(mins/60)}h ${mins%60}m`:`${mins}m`;};
  const validNumber=v=>num(v)?v:null;
  const smoothPath=(coords)=>{
    if(!coords.length)return '';
    let p=`M${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
    for(let i=1;i<coords.length;i++){const a=coords[i-1],b=coords[i],m=(a.x+b.x)/2;
      p+=` C${m.toFixed(2)} ${a.y.toFixed(2)},${m.toFixed(2)} ${b.y.toFixed(2)},${b.x.toFixed(2)} ${b.y.toFixed(2)}`;}
    return p;
  };
  const dotGrid=(fraction,accent=false)=>{
    const count=Math.round(clamp(fraction,0,1)*10);
    return `<div class="dot-grid" style="--dot-color:${accent?'#ff5526':'var(--ink)'}">${Array.from({length:10},(_,i)=>`<i class="${i<count?'on':''}"></i>`).join('')}</div>`;
  };

  class VNWeatherHACard extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});this._config={...DEFAULTS};this._hass=null;
      this._forecasts={daily:[],hourly:[]};this._unsub=[];this._subscriptionKey='';this._subConnection=null;this._epoch=0;
      this._tab='daily';this._collapsed=false;this._design=null;this._editorialCarbon=false;this._bentoChart=false;
      this._spatialPoint=0;this._hasSetConfig=false;this._lastPhase='';this._ticker=null;
      this.shadowRoot.addEventListener('click',e=>this._click(e));
      this.shadowRoot.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-action="more"]')){e.preventDefault();this._moreInfo();}});
      this.shadowRoot.addEventListener('pointerdown',e=>{if(e.target.closest?.('button[data-action]'))e.stopPropagation();});
      this.shadowRoot.addEventListener('pointermove',e=>{if(this._design!=='spatial-visionos')return;
        const card=this.shadowRoot.querySelector?.('ha-card');if(!card)return;const r=card.getBoundingClientRect();
        card.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
        card.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');});
    }
    static getConfigElement(){return document.createElement('vn-weather-ha-card-editor');}
    static getStubConfig(hass){return {entity:Object.keys(hass?.states||{}).find(v=>v.startsWith('weather.'))||'',...DEFAULTS};}
    setConfig(value){if(!value||typeof value!=='object')throw new Error('VN Weather HA: card configuration is required');
      const c={...DEFAULTS,...value};
      c.forecast_slots=clamp(c.forecast_slots,3,8);c.background_transparency=clamp(c.background_transparency,0,100);
      if(!DESIGNS.some(([v])=>v===c.design))c.design='liquid-glass';
      if(!['daily','hourly'].includes(c.forecast_type))c.forecast_type='daily';
      if(!['compact','detailed'].includes(c.mode))c.mode='detailed';
      if(!['off','subtle','full'].includes(c.effects))c.effects='subtle';
      const changed=this._config.entity!==c.entity;
      const designChanged=this._hasSetConfig&&this._config.design!==c.design;
      this._config=c;
      if(!this._hasSetConfig||designChanged){
        let saved=null;try{saved=window.localStorage.getItem(`vn_weather_design_${c.entity||'default'}_${c.name||''}_${c.design}`);}catch(_e){}
        this._design=designChanged?c.design:(DESIGNS.some(([id])=>id===saved)?saved:c.design);
      }
      if(!this._hasSetConfig)this._collapsed=c.mode==='compact';
      if(!this._hasSetConfig)this._tab=c.forecast_type;
      this._hasSetConfig=true;
      if(changed)this._changeSubscription(true);
      this._render();
    }
    set hass(value){const changed=this._hass?.connection!==value?.connection;this._hass=value;this._changeSubscription(changed);this._render();}
    connectedCallback(){this._changeSubscription(false);this._render();
      if(!this._ticker)this._ticker=setInterval(()=>{if(this.isConnected)this._render();},60000);
    }
    disconnectedCallback(){this._unsubscribe();if(this._ticker){clearInterval(this._ticker);this._ticker=null;}}
    getCardSize(){return this._collapsed?5:7;}
    _unsubscribe(){this._epoch++;this._subscriptionKey='';for(const unsub of this._unsub.splice(0)){try{unsub();}catch(_e){}}}
    _changeSubscription(force){
      if(!this.isConnected||!this._hass?.connection?.subscribeMessage||!this._config.entity)return;
      const conn=this._hass.connection,key=this._config.entity;
      if(!force&&this._subscriptionKey===key&&this._subConnection===conn)return;
      this._unsubscribe();this._subscriptionKey=key;this._subConnection=conn;this._forecasts={daily:[],hourly:[]};
      const epoch=this._epoch;
      ['daily','hourly'].forEach(type=>Promise.resolve().then(()=>conn.subscribeMessage(ev=>{
        if(epoch===this._epoch&&this.isConnected&&Array.isArray(ev?.forecast)){this._forecasts[type]=ev.forecast;this._render();}
      },{type:'weather/subscribe_forecast',entity_id:key,forecast_type:type}))
        .then(unsub=>{if(epoch!==this._epoch){if(typeof unsub==='function')unsub();}else if(typeof unsub==='function')this._unsub.push(unsub);})
        .catch(()=>{}));
    }
    _click(e){const btn=e.target.closest('button[data-action]');
      if(!btn){const more=e.target.closest('[data-action="more"]');if(more)this._moreInfo();return;}
      e.preventDefault();e.stopPropagation();const action=btn.dataset.action;
      if(action==='switch'){
        const i=DESIGNS.findIndex(([id])=>id===this._design);
        this._design=DESIGNS[(i+1)%DESIGNS.length][0];
        try{window.localStorage.setItem(`vn_weather_design_${this._config.entity||'default'}_${this._config.name||''}_${this._config.design}`,this._design);}catch(_e){}
      }
      else if(action==='collapse')this._collapsed=!this._collapsed;
      else if(action==='daily'||action==='hourly'){this._tab=action;this._spatialPoint=0;}
      else if(action==='chart')this._bentoChart=!this._bentoChart;
      else if(action==='material')this._editorialCarbon=!this._editorialCarbon;
      else if(action==='point'){this._spatialPoint=Number(btn.dataset.idx)||0;}
      this._render();
    }
    _moreInfo(){if(this._config.entity)this.dispatchEvent(new CustomEvent('hass-more-info',
      {detail:{entityId:this._config.entity},bubbles:true,composed:true}));}
    _tr(){const l=this._config.language!=='auto'?this._config.language:this._hass?.language||'vi';const code=l.startsWith('vi')?'vi':'en';return {code,t:I18N[code]};}
    _phase(a,w,tz){if(!this._config.auto_day_night)return w==='clear-night'?'night':'day';
      if(this._hass?.states?.['sun.sun']?.state==='below_horizon')return 'night';
      if(this._hass?.states?.['sun.sun']?.state==='above_horizon')return 'day';
      const up=Date.parse(a.sunrise),down=Date.parse(a.sunset),now=Date.now();
      if(Number.isFinite(up)&&Number.isFinite(down)&&down>up)return now<up||now>down?'night':'day';
      if(w==='clear-night')return 'night';
      try{const h=Number(new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',hourCycle:'h23'}).format(now));return h>=6&&h<18?'day':'night';}
      catch(_e){const h=new Date().getHours();return h>=6&&h<18?'day':'night';}
    }
    _weatherKind(w){return ['rainy','pouring','lightning-rainy'].includes(w)?'rain':w==='lightning'?'storm':w==='fog'?'fog':w==='sunny'||w==='clear-night'?'sun':'cloud';}
    _upcoming(type){const now=Date.now();return (this._forecasts[type]||[]).filter(r=>{
      const t=Date.parse(r.datetime);return Number.isFinite(t)&&(type==='daily'||t>=now-1800000);
    }).slice(0,this._config.forecast_slots);}
    _sun(a,tz,code){
      const state=this._hass?.states?.['sun.sun'];const sunrise=a.sunrise||state?.attributes?.next_rising;
      const sunset=a.sunset||state?.attributes?.next_setting;
      const rise=Date.parse(sunrise),set=Date.parse(sunset),now=Date.now();
      const exact=Number.isFinite(rise)&&Number.isFinite(set)&&set>rise&&set-rise<24*3600000;
      const fraction=exact?clamp((now-rise)/(set-rise),0,1):.5;
      const pt=28+264*fraction,y=56-2*80*fraction*(1-fraction);
      const clock=v=>v?compactDate(v,tz,code,'clock'):'--:--';
      const remaining=exact?(now<rise?`Đến bình minh ${duration(now,rise)}`:now<=set?`Còn ${duration(now,set)}`:'Đã hoàng hôn'):'';
      const labels=`<div class="sun-times"><span>${code==='vi'?'Bình minh':'Sunrise'} <b>${escapeHtml(clock(sunrise))}</b></span><span>${code==='vi'?'Hoàng hôn':'Sunset'} <b>${escapeHtml(clock(sunset))}</b></span></div>`;
      const line=`<div class="sun-line" style="--progress:${(fraction*100).toFixed(1)}%"><i></i></div>`;
      if(this._design==='obsidian-luxury'||this._design==='editorial-swiss')return `<div class="sun-box"><div class="label-row"><span class="sun-title">☀ ${code==='vi'?'Ánh sáng ban ngày':'Daylight'}</span><span class="sun-count">${escapeHtml(remaining)}</span></div>${line}${labels}</div>`;
      return `<div class="sun-box"><div class="label-row"><span class="sun-title">☼ ${code==='vi'?'Ánh sáng ban ngày':'Daylight'}</span><span class="sun-count">${escapeHtml(remaining)}</span></div>
        <svg class="sun-arc" viewBox="0 0 320 70" preserveAspectRatio="none" aria-hidden="true">
          <path d="M28 56 Q160 -24 292 56" fill="none" stroke="rgba(255,255,255,.23)" stroke-width="1.6"/>
          <line x1="12" y1="56" x2="308" y2="56" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 5"/>
          <path d="M28 56 Q160 -24 292 56" fill="none" stroke="#f2cd68" stroke-width="2.4" stroke-linecap="round"/>
          ${exact?`<circle cx="${pt.toFixed(2)}" cy="${y.toFixed(2)}" r="9" fill="#ffd75d" opacity=".18"/><circle cx="${pt.toFixed(2)}" cy="${y.toFixed(2)}" r="4.6" fill="#ffeb90" stroke="#fff7d6" stroke-width="1.6"/>`:''}</svg>${labels}</div>`;
    }
    _metrics(a,s,t){
      const unit=unitFrom(s,'temperature_unit','°C'),wind=unitFrom(s,'wind_speed_unit','km/h'),p=unitFrom(s,'pressure_unit','hPa');
      const metrics=[
        [t.humidity,fmt(a.humidity)+'%',num(a.humidity)?a.humidity:null],
        [t.wind,fmt(a.wind_speed,1)+' '+wind,null],
        [t.uv,fmt(a.uv_index,1),num(a.uv_index)?a.uv_index/11*100:null],
        [t.pressure,fmt(a.pressure,1)+' '+p,null],
        [t.visibility,fmt(a.visibility,1)+' '+unitFrom(s,'visibility_unit','km'),null],
        [t.cloud,fmt(a.cloud_coverage)+'%',num(a.cloud_coverage)?a.cloud_coverage:null],
        [t.gust,fmt(a.wind_gust_speed,1)+' '+wind,null],
        [t.dew,fmt(a.dew_point,1)+unit,null]
      ].filter(([_,v])=>!v.startsWith('—'));
      if(this._design==='editorial-swiss')return `<div class="details" aria-label="Vi khí hậu"><div class="metrics-grid">${metrics.map(([k,v,pct],i)=>
        `<div class="metric"><div class="metric-label">${escapeHtml(k)}</div><div class="metric-value">${escapeHtml(v)}</div>${pct!=null?dotGrid(pct/100,i===2):''}</div>`).join('')}</div></div>`;
      return `<div class="details"><div class="metrics-grid">${metrics.map(([k,v,pct])=>`<div class="metric"><div class="metric-label">${escapeHtml(k)}</div><div class="metric-value">${escapeHtml(v)}</div>${pct!=null?`<div class="meter"><i style="width:${clamp(pct,0,100)}%"></i></div>`:''}</div>`).join('')}</div></div>`;
    }
    _forecastRange(items,tz,code){
      const vals=items.flatMap(r=>[r.temperature,r.templow]).filter(num);const min=Math.min(...vals),max=Math.max(...vals),span=Math.max(1,max-min);
      return `<div class="range-rows">${items.map(r=>{
        const high=validNumber(r.temperature),low=validNumber(r.templow),top=high??low??min,bottom=low??high??min;
        const l=clamp((bottom-min)/span*100,0,100),width=Math.max(3,clamp((top-bottom)/span*100,0,100-l));
        const d=compactDate(r.datetime,tz,code,'daily').split(',');
        return `<div class="range-row"><span class="date-day">${escapeHtml(d[0])}<small class="date-sub">${escapeHtml(d.slice(1).join(','))}</small></span>
        ${weatherIcon(r.condition)}<span class="low">${low===null?'—':fmt(low)+'°'}</span>
        <span class="range-track" style="--left:${l}%;--width:${width}%"><i></i></span><span class="high">${high===null?'—':fmt(high)+'°'}</span></div>`;
      }).join('')}</div>`;
    }
    _forecastCards(items,tz,code){return `<div class="forecast-items">${items.map((r,i)=>{
      const cd=compactDate(r.datetime,tz,code,this._tab),part=cd.split(',');
      return `<div class="forecast-item"><span class="when">${escapeHtml(part[0])}</span><span class="when-sub">${escapeHtml(part.slice(1).join(','))}</span>
        ${weatherIcon(r.condition)}<span class="heat">${num(r.temperature)?fmt(r.temperature,1)+'°':'—'}</span>
        ${this._tab==='daily'&&num(r.templow)?`<span class="cold">${fmt(r.templow,1)}°</span>`:''}
        ${num(r.precipitation_probability)?`<span class="rain">💧${fmt(r.precipitation_probability)}%</span>`:''}</div>`;
    }).join('')}</div>`;}
    _forecastChart(items,tz,code,dual){
      if(!items.length)return '<div class="empty">Chưa có dữ liệu dự báo</div>';
      const rows=items.filter(r=>num(r.temperature));if(rows.length<2)return this._forecastCards(items,tz,code);
      const minPool=dual?rows.flatMap(r=>[r.temperature,r.templow]):rows.map(r=>r.temperature);
      const vals=minPool.filter(num),min=Math.min(...vals)-2,max=Math.max(...vals)+2,span=Math.max(1,max-min);
      const W=340,H=158,pad=25,top=22,base=128;const x=i=>pad+i*(W-2*pad)/(rows.length-1);
      const y=v=>base-(v-min)/span*(base-top);
      const highs=rows.map((r,i)=>({x:x(i),y:y(r.temperature),v:r.temperature,i}));
      const lows=rows.map((r,i)=>num(r.templow)?({x:x(i),y:y(r.templow),v:r.templow,i}):null);
      let segmentPaths='',lowLines='';
      if(dual){
        for(let i=1;i<rows.length;i++){
          if(!lows[i-1]||!lows[i])continue;
          const a=highs[i-1],b=highs[i],c=lows[i],d=lows[i-1],mx=(a.x+b.x)/2;
          const mean=(a.v+b.v+c.v+d.v)/4,ratio=clamp((mean-min)/span,0,1);
          const amber=Math.round(ratio*100);const cyan=100-amber;
          segmentPaths+=`<path d="M${a.x} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y} L${c.x} ${c.y} C${mx} ${c.y} ${mx} ${d.y} ${d.x} ${d.y} Z" fill="url(#gradient-${i})" opacity=".64"/>
            <defs><linearGradient id="gradient-${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ratio>.58?'#f6a75d':'#4dd1fd'}" stop-opacity="${(.19+ratio*.17).toFixed(2)}"/><stop offset="100%" stop-color="${ratio>.55?'#a99bff':'#596cff'}" stop-opacity=".35"/></linearGradient></defs>`;
        }
        let current=[];for(let i=0;i<=lows.length;i++){
          if(i<lows.length&&lows[i]){current.push(lows[i]);continue;}
          if(current.length>1)lowLines+=`<path d="${smoothPath(current)}" fill="none" stroke="#a9b1ff" stroke-width="2.6" stroke-linecap="round"/>`;
          current=[];
        }
      }
      const area=`${smoothPath(highs)} L${highs[highs.length-1].x} ${base} L${highs[0].x} ${base}Z`;
      const idx=clamp(this._spatialPoint,0,rows.length-1),r=rows[idx];
      const infotext=this._tab==='daily'
        ?`${compactDate(r.datetime,tz,code,'daily')} · ↑ ${fmt(r.temperature,1)}°${num(r.templow)?` · ↓ ${fmt(r.templow,1)}°`:''} · Mưa ${fmt(r.precipitation_probability)}%`
        :`${compactDate(r.datetime,tz,code,'hourly')} · ${fmt(r.temperature,1)}° · Mưa ${fmt(r.precipitation_probability)}%`;
      return `<div class="chart-summary" aria-live="polite">${escapeHtml(infotext)}</div>
        ${dual?'<div class="chart-legend"><span><i></i>Cao nhất</span><span><i class="low-key"></i>Thấp nhất</span></div>':''}
        <svg class="svg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ nhiệt độ ${dual?'cao nhất và thấp nhất':'theo giờ'}">
          <defs><linearGradient id="chart-bg" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#63cfff" stop-opacity=".28"/><stop offset="1" stop-color="#63cfff" stop-opacity="0"/></linearGradient></defs>
          ${dual?segmentPaths:`<path d="${area}" fill="url(#chart-bg)"/>`}
          <path d="${smoothPath(highs)}" stroke="#67d7ff" stroke-width="3" stroke-linecap="round" fill="none"/>
          ${lowLines}
          ${highs.map((p,i)=>`<g class="chart-dot"><circle cx="${p.x}" cy="${p.y}" r="${i===idx?5:3.4}" fill="${i===idx?'#fff':'#183b64'}" stroke="#6cdbff" stroke-width="2"/>
            <text class="chart-temp" text-anchor="middle" x="${p.x}" y="${p.y-10}">${fmt(p.v)}°</text></g>`).join('')}
          ${dual?lows.map(p=>p?`<circle cx="${p.x}" cy="${p.y}" r="2.8" fill="#45426e" stroke="#b5bdff" stroke-width="1.7"/><text class="chart-temp min" text-anchor="middle" x="${p.x}" y="${Math.min(150,p.y+15)}">${fmt(p.v)}°</text>`:'').join(''):''}
          ${rows.map((q,i)=>`<g><text class="chart-label" x="${x(i)}" y="154" text-anchor="middle">${escapeHtml(this._tab==='daily'?compactDate(q.datetime,tz,code,'daily').split(',')[0]:compactDate(q.datetime,tz,code,'hourly').slice(0,5))}</text>
            <foreignObject x="${x(i)-16}" y="0" width="32" height="150"><button xmlns="http://www.w3.org/1999/xhtml" data-action="point" data-idx="${i}" aria-label="${escapeHtml(compactDate(q.datetime,tz,code,this._tab))}" style="opacity:0;border:0;width:32px;height:150px;padding:0;background:transparent;cursor:pointer"></button></foreignObject></g>`).join('')}
        </svg>`;
    }
    _forecast(t,tz,code){
      const items=this._upcoming(this._tab);const chosen=this._tab==='daily';
      const switcher=`<div class="forecast-tabs"><button type="button" data-action="hourly" class="forecast-tab ${!chosen?'active':''}" aria-selected="${!chosen}">${escapeHtml(t.hourly)}</button><button type="button" data-action="daily" class="forecast-tab ${chosen?'active':''}" aria-selected="${chosen}">${escapeHtml(t.daily)}</button></div>`;
      const chartButton=this._design==='bento-grid'?`<button data-action="chart" class="forecast-tab" title="Đổi danh sách / biểu đồ">${this._bentoChart?'☰':'⌁'}</button>`:'';
      let content=items.length
        ? this._design==='spatial-visionos'?this._forecastChart(items,tz,code,chosen):
          this._design==='bento-grid'&&this._bentoChart?this._forecastChart(items,tz,code,chosen):
          this._design==='liquid-glass'&&chosen||this._design==='obsidian-luxury'&&chosen?this._forecastRange(items,tz,code):
          this._design==='editorial-swiss'?this._editorialForecast(items,tz,code):this._forecastCards(items,tz,code)
        : `<div class="empty">${escapeHtml(t.noforecast)}</div>`;
      return `<div class="forecast-shell"><div class="forecast-head"><span class="section-title">${escapeHtml(t.forecast)}</span>
        <div style="display:flex;gap:4px;align-items:center">${chartButton}${switcher}</div></div><div class="forecast-content">${content}</div></div>`;
    }
    _editorialForecast(items,tz,code){const vals=items.map(r=>r.temperature).filter(num);if(!vals.length)return '';
      const bottom=Math.min(...vals)-3,max=Math.max(...vals)+2,range=Math.max(1,max-bottom);
      return `<div style="display:grid;grid-template-columns:repeat(${items.length},minmax(0,1fr));gap:6px;align-items:end;min-height:107px">${items.map((r,i)=>{
        const pct=num(r.temperature)?clamp((r.temperature-bottom)/range*100,8,100):0;
        return `<div style="text-align:center;min-width:0;font-size:10px"><b style="color:${i===0?'#ff5526':'var(--ink)'}">${fmt(r.temperature)}°</b>
          <div style="height:63px;display:flex;align-items:end;justify-content:center;margin:6px 0"><i style="display:block;width:16px;height:${pct}%;background:${i===0?'#ff5526':'var(--ink)'};opacity:.85;border-radius:2px"></i></div>
          <b>${escapeHtml(compactDate(r.datetime,tz,code,this._tab).split(',')[0])}</b>
          <div style="font-size:9px;color:var(--muted)">${this._tab==='daily'&&num(r.templow)?fmt(r.templow)+'°':fmt(r.precipitation_probability)+'%'}</div></div>`;}).join('')}</div>`;
    }
    _render(){if(!this.shadowRoot||!this._hasSetConfig)return;
      const {t,code}=this._tr(),s=this._hass?.states?.[this._config.entity],a=s?.attributes||{};
      const tz=a.time_zone||this._hass?.config?.time_zone||undefined,w=s?.state||'';
      const present=!!s&&w!=='unknown'&&w!=='unavailable';
      const title=this._config.name||a.friendly_name||this._config.entity||'My Home';
      const desc=t.condition[w]||w.replaceAll('-',' ')||'—';
      const phase=this._phase(a,w,tz),unit=unitFrom(s,'temperature_unit','°C');
      const daily=this._upcoming('daily'),today=daily[0]||{};
      const high=num(a.forecast_high)?a.forecast_high:today.temperature;
      const low=num(a.forecast_low)?a.forecast_low:today.templow;
      const temp=num(a.temperature)?`${fmt(a.temperature,1)}<small>${escapeHtml(unit)}</small>`:`—<small>${escapeHtml(unit)}</small>`;
      const info=`<div class="temp-pills"><span class="temp-pill temp-feels">${escapeHtml(t.feels)} ${fmt(a.apparent_temperature,1)}°</span>
        <span class="temp-pill temp-hi">↑ ${fmt(high)}°</span><span class="temp-pill temp-lo">↓ ${fmt(low)}°</span></div>`;
      const date=this._config.show_date?`<div class="date">${CALENDAR_ICON}<span>${escapeHtml(headerDate(new Date(),tz,code))}</span></div>`:'';
      const bgOpacity=((100-this._config.background_transparency)/100).toFixed(2);
      const design=this._design||this._config.design;
      const style=`--alpha:${bgOpacity}`;
      const controls=`<div class="buttons">${design==='editorial-swiss'?`<button class="material-toggle" type="button" data-action="material" title="Alabaster / Carbon"><span></span>${this._editorialCarbon?'Carbon':'Alabaster'}</button>`:''}
        ${this._config.show_design_switch!==false?`<button class="round-btn" type="button" data-action="switch" aria-label="Đổi giao diện kế tiếp" title="Đổi giao diện (${escapeHtml(DESIGNS.find(([id])=>id===design)?.[1]||design)})">${uiIcon('change')}</button>`:''}
        <button type="button" class="round-btn" data-action="collapse" aria-label="${this._collapsed?'Mở rộng':'Thu gọn'}" aria-expanded="${!this._collapsed}" title="${this._collapsed?'Mở rộng':'Thu gọn'}">${uiIcon('arrow')}</button></div>`;
      const hero=`<div class="hero" data-action="more" role="button" tabindex="0" aria-label="Chi tiết thời tiết">
        <div class="hero-copy"><div class="temperature">${temp}</div><div class="description">${escapeHtml(desc)}</div>${info}</div>
        <div class="hero-icon">${weatherIcon(w,true,phase==='night')}</div></div>`;
      const src=a.data_source?`<div class="footer">${escapeHtml(t.source)}: ${escapeHtml(sourceTitle(a.data_source))}</div>`:'';
      const html=`<style>${CSS}</style><ha-card class="design-${design} weather-${this._weatherKind(w)} phase-${phase} effect-${this._config.effects} ${this._collapsed?'collapsed':''} ${this._editorialCarbon&&design==='editorial-swiss'?'is-carbon':''}" style="${style}"><div class="sky-fx" aria-hidden="true"></div>
        <div class="main"><header class="header"><div class="header-copy"><div class="eyebrow">${escapeHtml(t.weather)}</div><div class="name">${escapeHtml(title)}</div>${date}</div>${controls}</header>
        ${present?`${hero}${this._sun(a,tz,code)}${this._metrics(a,s,t)}${this._config.show_forecast!==false?this._forecast(t,tz,code):''}`:`<div class="empty">${escapeHtml(this._config.entity?t.empty:t.choose)}</div>`}
        ${a.is_stale?`<div class="notice">${escapeHtml(t.stale)}</div>`:''}${this._config.show_source?src:''}</div>
      </ha-card>`;
      // Do not rebuild the tree on every HASS assignment if its presentation is identical.
      if(html!==this._lastHTML){this.shadowRoot.innerHTML=html;this._lastHTML=html;}
    }
  }

  class VNWeatherHACardEditor extends HTMLElement {
    constructor(){super();this.attachShadow({mode:'open'});this._config={};this._hass=null;this._ready=false;
      this.shadowRoot.addEventListener('change',e=>this._changed(e));
      this.shadowRoot.addEventListener('input',e=>{const input=e.target;if(input?.type==='range'){
        this.shadowRoot.querySelector('[data-output="'+input.name+'"]').textContent=input.value+'%';this._changed(e);
      }});
    }
    setConfig(config){this._config={...(config||{})};this._makeForm();this._sync();}
    set hass(v){this._hass=v;this._makeForm();this._sync();}
    _changed(ev){const el=ev.target;if(!el.name)return;
      const value=el.type==='checkbox'?el.checked:['background_transparency','forecast_slots'].includes(el.name)?Number(el.value):el.value;
      if(this._config[el.name]===value)return;
      this._config={...this._config,[el.name]:value};
      this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this._config}},bubbles:true,composed:true}));
    }
    _makeForm(){if(this._ready)return;this._ready=true;this.shadowRoot.innerHTML=`<style>
      :host{font-family:var(--primary-font-family,system-ui);color:var(--primary-text-color)}.form{display:grid;gap:12px;padding:5px}.group{border:1px solid var(--divider-color,#ddd);padding:12px;border-radius:12px;display:grid;gap:12px}.group>strong{font-size:13px}
      label{display:grid;gap:5px;font-size:12px;font-weight:600}select,input:not([type=checkbox]):not([type=range]){background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border:1px solid var(--divider-color,#ccc);border-radius:8px;padding:10px;width:100%;font:inherit}
      label.check{display:flex;align-items:center;gap:8px}.check input{width:17px;height:17px}.hint{font-size:11px;line-height:1.5;color:var(--secondary-text-color,#888)}input[type=range]{width:100%;accent-color:var(--primary-color,#0284c7)}output{float:right;color:var(--primary-color,#0284c7)}</style>
      <div class="form"><div class="group"><strong>1. Giao diện thời tiết</strong>
        <label>Weather entity <select name="entity"></select></label>
        <label>Địa điểm <input name="name" placeholder="My Home" /></label>
        <label>Kiểu giao diện <select name="design">${DESIGNS.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
        <label>Chế độ mặc định <select name="mode"><option value="detailed">Mở rộng</option><option value="compact">Thu gọn</option></select></label>
        <label>Dự báo mặc định <select name="forecast_type"><option value="daily">Theo ngày</option><option value="hourly">Theo giờ</option></select></label>
        <label>Số mốc dự báo <select name="forecast_slots">${[3,4,5,6,7,8].map(v=>`<option value="${v}">${v}</option>`).join('')}</select></label>
        <label>Ngôn ngữ <select name="language"><option value="auto">Theo Home Assistant</option><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
      </div><div class="group"><strong>2. Hiển thị</strong>
        <label class="check"><input type="checkbox" name="show_design_switch" />Cho phép đổi giao diện nhanh</label>
        <label class="check"><input type="checkbox" name="show_date" />Hiển thị thứ/ngày/tháng/năm</label>
        <label class="check"><input type="checkbox" name="show_forecast" />Hiển thị dự báo</label>
        <label class="check"><input type="checkbox" name="show_source" />Hiển thị nguồn dữ liệu</label>
        <label class="check"><input type="checkbox" name="auto_day_night" />Theo giờ ngày/đêm</label>
        <label>Hiệu ứng icon <select name="effects"><option value="off">Tắt</option><option value="subtle">Nhẹ</option><option value="full">Đầy đủ</option></select></label>
        <label>Độ trong suốt nền <output data-output="background_transparency">0%</output><input type="range" name="background_transparency" min="0" max="100" step="1" /></label>
        <p class="hint">Các thẻ tự điều chỉnh khoảng đệm theo chiều rộng; bình minh và hoàng hôn luôn hiển thị ngay cả khi thu gọn. Thay đổi độ trong suốt không làm mờ chữ và biểu đồ.</p>
      </div></div>`;}
    _sync(){if(!this._ready||typeof this.shadowRoot.querySelector!=='function')return;const opts={...DEFAULTS,...this._config};
      const entity=this.shadowRoot.querySelector('select[name=entity]');
      if(this._hass&&entity&&this.shadowRoot.activeElement!==entity){
        const ids=Object.keys(this._hass.states||{}).filter(k=>k.startsWith('weather.')).sort();
        if(this._config.entity&&!ids.includes(this._config.entity))ids.push(this._config.entity);
        entity.innerHTML=`<option value="">-- Chọn weather entity --</option>`+ids.map(id=>`<option value="${escapeHtml(id)}">${escapeHtml(this._hass.states?.[id]?.attributes?.friendly_name||id)} (${escapeHtml(id)})</option>`).join('');
      }
      for(const el of this.shadowRoot.querySelectorAll('[name]')){
        if(el===this.shadowRoot.activeElement)continue;
        const v=opts[el.name];if(el.type==='checkbox')el.checked=Boolean(v);else el.value=String(v??'');
        if(el.type==='range')this.shadowRoot.querySelector('[data-output="'+el.name+'"]').textContent=el.value+'%';
      }
    }
  }
  if(!customElements.get('vn-weather-ha-card'))customElements.define('vn-weather-ha-card',VNWeatherHACard);
  if(!customElements.get('vn-weather-ha-card-editor'))customElements.define('vn-weather-ha-card-editor',VNWeatherHACardEditor);
  globalThis.customCards=globalThis.customCards||[];
  if(!globalThis.customCards.some(x=>x.type==='vn-weather-ha-card'))globalThis.customCards.push({
    type:'vn-weather-ha-card',name:'VN Weather HA · Six Compact Editions',description:'Six responsive no-photo weather dashboards with compact spacing and dual temperature chart',preview:true,
    documentationURL:'https://github.com/khaisilk1910/VN-Weather-HA',
    getEntitySuggestion:(_hass,entityId)=>entityId.startsWith('weather.')?{config:{type:'custom:vn-weather-ha-card',entity:entityId,design:'liquid-glass'}}:null
  });
})();
