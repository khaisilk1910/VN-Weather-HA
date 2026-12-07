/* Offline card smoke tests. DOM-less fallback and Home Assistant wiring. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const elementMap = new Map();
global.customElements = {get(name){return elementMap.get(name)}, define(name, ctor){elementMap.set(name, ctor)}};
global.CustomEvent = class {constructor(type, options){this.type=type;this.detail=options.detail;this.bubbles=options.bubbles;this.composed=options.composed}};
global.HTMLElement = class {
  constructor(){this.isConnected=true;this.events=[]}
  attachShadow(){this.shadowRoot={innerHTML:'',addEventListener(){}};return this.shadowRoot}
  dispatchEvent(e){this.events.push(e);return true}
};
global.document = {createElement(tag){const Constructor=elementMap.get(tag);return Constructor?new Constructor():{}}};
require(path.resolve(__dirname,'../custom_components/vn_weather_ha/frontend/vn-weather-ha-card.js'));
const Card=elementMap.get('vn-weather-ha-card'),Editor=elementMap.get('vn-weather-ha-card-editor');
assert(Card && Editor);
const cardSource=require('fs').readFileSync(path.resolve(__dirname,'../custom_components/vn_weather_ha/frontend/vn-weather-ha-card.js'),'utf8');
assert.match(cardSource,/class="collapse-button" data-action="mode"><svg class="collapse-arrow"/);
assert.match(cardSource,/class="design-cycle" data-action="design-cycle"/);
assert.doesNotMatch(cardSource,/class="collapse-label"|class="collapse-icon-wrap"/);
assert.match(cardSource,/collapseButton.setAttribute\('aria-label'/);
assert.match(cardSource,/collapseButton.setAttribute\('aria-expanded'/);
assert(global.customCards.some(c=>c.type==='vn-weather-ha-card' && c.getEntitySuggestion));
let calls=0,unsub=0;const callbacks={};
const connection={subscribeMessage(fn,msg){calls++;callbacks[msg.forecast_type]=fn;return Promise.resolve(()=>unsub++)}};
const hass={language:'vi',config:{time_zone:'Asia/Ho_Chi_Minh'},connection,states:{
  'weather.vn_ha':{state:'partlycloudy',attributes:{friendly_name:'Hà Nội',temperature:29.5,temperature_unit:'°C',humidity:82,
    pressure:1007,pressure_unit:'hPa',wind_speed:12,wind_speed_unit:'km/h',wind_bearing:135,visibility:10,visibility_unit:'km',
    uv_index:4,apparent_temperature:32,cloud_coverage:33,wind_gust_speed:19,dew_point:23,
    forecast_high:31,forecast_low:22,data_source:'open_meteo',model:'best_match',last_refresh:'2026-11-06T08:00:00+00:00',
    sunrise:'2026-11-06T06:00:00+07:00',sunset:'2026-11-06T17:30:00+07:00',time_zone:'Asia/Ho_Chi_Minh'}}
}};
const card=new Card();
card.setConfig({entity:'weather.vn_ha',design:'liquid-glass',mode:'detailed',forecast_type:'hourly'});
card.hass=hass;card.connectedCallback();
assert.match(card.shadowRoot.innerHTML,/Hà Nội/);
assert.match(card.shadowRoot.innerHTML,/Open-Meteo/);
assert.match(card.shadowRoot.innerHTML,/29,5|29\.5/);
assert.match(card.shadowRoot.innerHTML,/Bình minh/);
assert.match(card.shadowRoot.innerHTML,/design-liquid-glass/);
assert.match(card.shadowRoot.innerHTML,/sun-path/);
assert.match(card.shadowRoot.innerHTML,/class="panel sun-overview"/);
assert.match(card.shadowRoot.innerHTML,/summary-feels/);
assert.match(card.shadowRoot.innerHTML,/summary-high/);
assert.match(card.shadowRoot.innerHTML,/summary-low/);
assert.match(card.shadowRoot.innerHTML,/vnh-icon-sun/);
assert.match(card.shadowRoot.innerHTML,/--vnh-bg-opacity:1/);
assert.doesNotMatch(card.shadowRoot.innerHTML,/<img\b/);
assert.equal(card.getCardSize(),6);
const mode={dataset:{action:'mode'}};
card._click({target:{closest:sel=>sel==='button[data-action]'?mode:null}});
assert.equal(card.getCardSize(),3);
// The one-tap button changes to the NEXT design and wraps round, without exiting compact mode.
const nextButton={dataset:{action:'design-cycle'}};
for(const name of ['bento-grid','dynamic-sky','obsidian-luxury','spatial-visionos','editorial-swiss','liquid-glass']){
  card._click({target:{closest:sel=>sel==='button[data-action]'?nextButton:null}});
  assert.equal(card._activeDesign,name);
  assert.match(card.shadowRoot.innerHTML,new RegExp('design-'+name));
  assert.equal(card.getCardSize(),3);
  assert.match(card.shadowRoot.innerHTML,/class="panel sun-overview/);
  assert.match(card.shadowRoot.innerHTML,/Bình minh <b>06:00<\/b>/);
  assert.match(card.shadowRoot.innerHTML,/Hoàng hôn <b>17:30<\/b>/);
}
assert.match(card.shadowRoot.innerHTML,/data-action="design-cycle"/);
// Solar markup is a direct dashboard child, not nested within the hidden .details block.
for(const design of ['liquid-glass','bento-grid','dynamic-sky','obsidian-luxury','spatial-visionos','editorial-swiss']){
  for(const mode of ['detailed','compact']){
    card.setConfig({entity:'weather.vn_ha',design,mode,show_forecast:false});
    const markup=card.shadowRoot.innerHTML;
    const solar=markup.indexOf('class="panel sun-overview');
    const details=markup.indexOf('class="details');
    assert(solar>=0,`${design} ${mode}: missing solar overview`);
    assert(details>solar,`${design} ${mode}: solar overview must be outside .details`);
    assert.equal((markup.match(/class="panel sun-overview/g)||[]).length,1);
    assert.match(markup,/Bình minh <b>06:00<\/b>/);
    assert.match(markup,/Hoàng hôn <b>17:30<\/b>/);
  }
}
// Missing solar times must be shown as placeholders, never fake defaults.
const originalWeather=hass.states['weather.vn_ha'];
hass.states['weather.vn_ha']={...originalWeather,attributes:{...originalWeather.attributes,sunrise:null,sunset:null}};
card.hass=hass;
assert.match(card.shadowRoot.innerHTML,/sun-unavailable/);
assert.match(card.shadowRoot.innerHTML,/Bình minh <b>—<\/b>/);
assert.match(card.shadowRoot.innerHTML,/Hoàng hôn <b>—<\/b>/);
hass.states['weather.vn_ha']=originalWeather;
card.setConfig({entity:'weather.vn_ha',design:'liquid-glass',mode:'compact',forecast_type:'hourly',show_forecast:true});
card.hass=hass;
assert.match(card.shadowRoot.innerHTML,/forecast-shell/);
card.hass=hass;card.hass=hass;
setImmediate(()=>{
  assert.equal(calls,2,'Do not subscribe multiple times for hass state updates');
  callbacks.hourly({forecast:[{datetime:'2099-01-01T00:00:00Z',temperature:29,condition:'sunny'}]});
  assert.match(card.shadowRoot.innerHTML,/weather-symbol-small/);
  card.setConfig({entity:'weather.vn_ha',design:'bento-grid',mode:'detailed',forecast_type:'hourly',show_chart:true});
  assert.match(card.shadowRoot.innerHTML,/design-bento-grid/);
  assert.match(card.shadowRoot.innerHTML,/uv-dial/);
  assert.match(card.shadowRoot.innerHTML,/chart-svg/);
  card.setConfig({entity:'weather.vn_ha',design:'dynamic-sky',mode:'detailed',forecast_type:'hourly'});
  assert.match(card.shadowRoot.innerHTML,/design-dynamic-sky/);
  assert.match(card.shadowRoot.innerHTML,/hud-stats/);
  card.setConfig({entity:'weather.vn_ha',design:'obsidian-luxury',mode:'detailed',forecast_type:'hourly'});
  assert.match(card.shadowRoot.innerHTML,/obsidian-gauges/);
  assert.match(card.shadowRoot.innerHTML,/luxury-sun-track/);
  card.setConfig({entity:'weather.vn_ha',design:'spatial-visionos',mode:'detailed',forecast_type:'hourly'});
  assert.match(card.shadowRoot.innerHTML,/spatial-capsules/);
  assert.match(card.shadowRoot.innerHTML,/class="panel sun-overview/);
  card.setConfig({entity:'weather.vn_ha',design:'editorial-swiss',mode:'detailed',forecast_type:'hourly'});
  assert.match(card.shadowRoot.innerHTML,/editorial-dots/);
  assert.match(card.shadowRoot.innerHTML,/luxury-sun-track/);
  card._click({target:{closest:sel=>sel==='button[data-action]'?{dataset:{action:'material'}}:null}});
  assert.equal(card._editorialCarbon,true);
  card.setConfig({entity:'weather.vn_ha',design:'liquid-glass',background_transparency:75});
  assert.match(card.shadowRoot.innerHTML,/--vnh-bg-opacity:0.25/);
  card.setConfig({entity:'weather.vn_ha',design:'liquid-glass',background_transparency:125});
  assert.match(card.shadowRoot.innerHTML,/--vnh-bg-opacity:0/);
  card.setConfig({entity:'weather.vn_ha',design:'liquid-glass',mode:'detailed',show_date:false,
    theme:'aurora',background_style:'photos',panel_style:'pearl'});
  assert.doesNotMatch(card.shadowRoot.innerHTML,/class="date-line"/);
  assert.throws(()=>card.setConfig({design:'invalid'}),/Invalid design/);
  card._moreInfo();assert.equal(card.events.at(-1).detail.entityId,'weather.vn_ha');
  const editor=new Editor();editor.setConfig({entity:'weather.vn_ha'});editor.hass=hass;
  assert.match(editor.shadowRoot.innerHTML,/Select weather entity/);
  assert.match(editor.shadowRoot.innerHTML,/liquid-glass/);
  assert.match(editor.shadowRoot.innerHTML,/bento-grid/);
  assert.match(editor.shadowRoot.innerHTML,/dynamic-sky/);
  assert.match(editor.shadowRoot.innerHTML,/obsidian-luxury/);
  assert.match(editor.shadowRoot.innerHTML,/spatial-visionos/);
  assert.match(editor.shadowRoot.innerHTML,/editorial-swiss/);
  assert.match(editor.shadowRoot.innerHTML,/name="show_design_switch" type="checkbox"/);
  assert.match(editor.shadowRoot.innerHTML,/type="range" min="0" max="100" step="5"/);
  assert.match(editor.shadowRoot.innerHTML,/transparency-value/);
  assert.doesNotMatch(editor.shadowRoot.innerHTML,/background_base_url/);
  editor._onChange({target:{name:'design',type:'select',value:'dynamic-sky'}});
  assert.equal(editor.events.at(-1).detail.config.design,'dynamic-sky');
  editor._onChange({target:{name:'background_transparency',type:'range',value:'65'}});
  assert.equal(editor.events.at(-1).detail.config.background_transparency,65);
  card.disconnectedCallback();assert.equal(unsub,2);
  console.log('VN Weather HA 6-design card smoke: OK');
});
