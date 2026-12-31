/*
 * Mirador Dashboard v0.37.10-preview — Energy and modular cards.
 * Copyright (C) 2026 Shaulo (to the extent of applicable rights).
 * SPDX-License-Identifier: GPL-3.0-only
 * Distributed under the GNU General Public License, version 3 only.
 * License and notices: https://github.com/shaulo/mirador-dashboard/tree/v0.37.10-preview
 * Corresponding source, bundled assets and build instructions:
 * https://github.com/shaulo/mirador-dashboard/tree/v0.37.10-preview
 */
const VERSION = '0.37.10-preview';
const ATLAS = new URL('./assets/power-atlas.png', import.meta.url).href;
const MICRO_ART = new URL('./assets/microinverter.png', import.meta.url).href;
const POWER_FIELDS = ['solar','battery','grid','home','inverter_power','generator'];
const DAILY = [['solar_today','Solar principal'],['micro_today','Microinversores'],['generator_today','Generador'],['home_today','Casa'],['grid_import_today','Importada'],['grid_export_today','Exportada'],['battery_charge_today','Cargada'],['battery_discharge_today','Descargada']];
const ICON = {solar:'mdi:solar-power',battery:'mdi:battery-charging',inverter:'mdi:solar-power-variant',micro:'mdi:solar-power-variant-outline',generator:'mdi:engine-outline',grid:'mdi:transmission-tower',home:'mdi:home-lightning-bolt'};
const TILE = {solar:0,battery:1,home:2,inverter:3};
const label = {solar:'Solar principal',battery:'Batería',grid:'Red',home:'Casa',inverter:'Inversor principal',micro:'Microinversores',generator:'Generador'};
const fmt = new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// A card can inherit the principal preference; auto respects browser accessibility live.
export function motionMode(value){return ['auto','on','off'].includes(value)?value:'auto';}
const motionChoices=[['auto','Automático · respetar dispositivo'],['on','Activadas'],['off','Desactivadas']];
const cardMotionChoices=[['inherit','Heredar del panel (automático si independiente)'],...motionChoices];
const motionValue=v=>['auto','on','off'].includes(v)?{motion:v}:{};
const setMotion=(el,v)=>el.setAttribute?.('data-mirador-motion',motionMode(v==='inherit'||v==null?el.getAttribute?.('data-mirador-parent-motion'):v));
function motionRules(rules,enabled=false){
 const scope=state=>rules.replace(/([^{}]+)\{/g,(_,selectors)=>selectors.split(',').map(s=>`:host(${state}) ${s.trim()}`).join(',')+'{');
 return scope(enabled?'[data-mirador-motion=on]':'[data-mirador-motion=off]')+`@media(prefers-reduced-motion:${enabled?'no-preference':'reduce'}){${scope(enabled?':not([data-mirador-motion=off])':':not([data-mirador-motion=on])')}}`;
}
const validId = v => typeof v === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(v);
// Reject path traversal (including encoded separators/dot segments) before browser normalization.
function safeImagePath(v){
 if(typeof v!=='string'||v.length>4096||/[\x00-\x1f\x7f\\]/.test(v)||v!==v.trim())return false;
 let path=v.split(/[?#]/,1)[0];
 try{for(let i=0;i<4;i++){if(/%(?:2f|5c|00|0a|0d)/i.test(path))return false;const decoded=decodeURIComponent(path);if(decoded===path)break;path=decoded;}}catch{return false;}
 return !/[\x00-\x1f\x7f\\]/.test(path)&&!path.split('/').some(part=>part==='.'||part==='..')&&!/%(?:2e|2f|5c)/i.test(path);
}
const imagePath = v => safeImagePath(v)&&(v.startsWith('/local/')||v.startsWith('/api/image/serve/')||v.startsWith('media-source://'))?v:'';
// UI safety latch, not an HA authorization boundary. Never disable native HA permissions.
const controlsLocked=host=>host.controlsLocked===true;
const preventControl=(host,el)=>{if(controlsLocked(host)){el.disabled=true;el.title='Mandos bloqueados · revisa la copia importada';}};
const numeric = s => s && s.state!=null && String(s.state).trim()!=='' && !['unknown','unavailable',''].includes(s.state) && Number.isFinite(Number(s.state)) ? Number(s.state) : null;
export function power(state) { const n=numeric(state); if(n===null)return null; const u=state.attributes?.unit_of_measurement; return u==='W'?n:u==='kW'?n*1000:u==='MW'?n*1e6:null; }
export function energy(state) { const n=numeric(state); if(n===null||n<0)return null; const u=state.attributes?.unit_of_measurement; return u==='Wh'?n/1000:u==='kWh'?n:u==='MWh'?n*1000:null; }
const total = a => a.length && a.every(v=>v!==null) ? a.reduce((x,y)=>x+y,0):null;
const pos = v => v===null||v<0?null:v;
const signed = (v,negative) => v===null?null:negative?-v:v;
const reading = (v,u) => v===null?'—':`${fmt.format(v)} ${u}`;
const watts = v => v===null?'—':Math.abs(v)>=1000 ? reading(Math.abs(v)/1000,'kW'):reading(Math.round(Math.abs(v)),'W');
export function normalizeConfig(input={}) {
  const c={...input, type:'custom:mirador-energy-card', title:typeof input.title==='string'?input.title:'Potencia ahora', show_inverter:input.show_inverter===true||(input.show_inverter!==false&&(validId(input.inverter_power)||input.estimate_inverter===true)), solar_sign:input.solar_sign==='negative'?'negative':'positive', battery_sign:input.battery_sign==='discharge_positive'?'discharge_positive':'charge_positive', grid_sign:input.grid_sign==='export_positive'?'export_positive':'import_positive', inverter_sign:input.inverter_sign==='ac_to_inverter_positive'?'ac_to_inverter_positive':'inverter_to_ac_positive', generator_sign:input.generator_sign==='negative'?'negative':'positive', solar_includes_micro:input.solar_includes_micro===true, estimate_inverter:input.estimate_inverter===true};
  for(const k of [...POWER_FIELDS,'soc',...DAILY.map(([k])=>k)]) if(!validId(c[k])) delete c[k];
  if(c.generator===c.solar)delete c.generator;
  const seen=new Set([c.solar,c.generator].filter(Boolean));
  c.microinverters=(Array.isArray(input.microinverters)?input.microinverters:[]).filter(m=>m&&validId(m.entity)&&!seen.has(m.entity)&&seen.add(m.entity)).map(m=>({entity:m.entity,name:typeof m.name==='string'?m.name:'',sign:m.sign==='negative'?'negative':'positive',daily:validId(m.daily)?m.daily:undefined,image:imagePath(m.image)}));
  const owners={solar_today:!!c.solar,micro_today:!!c.microinverters.length,generator_today:!!c.generator,home_today:!!c.home,grid_import_today:!!c.grid,grid_export_today:!!c.grid,battery_charge_today:!!(c.battery||c.soc),battery_discharge_today:!!(c.battery||c.soc)};
  for(const [k,present] of Object.entries(owners))if(!present)delete c[k];
  c.images=Object.fromEntries(Object.keys(ICON).map(k=>[k,imagePath(input.images?.[k])]).filter(([,v])=>v));
  return c;
}
export function model(config,states={}) {
  const c=normalizeConfig(config), p=k=>power(states[c[k]]), d=k=>energy(states[c[k]]);
  const micro=c.microinverters.map(m=>({...m,name:m.name||states[m.entity]?.attributes?.friendly_name||m.entity,power:pos(signed(power(states[m.entity]),m.sign==='negative')),daily:energy(states[m.daily])}));
  const microPower=total(micro.map(m=>m.power));
  let solar=c.solar?pos(signed(p('solar'),c.solar_sign==='negative')):null;
  if(c.solar_includes_micro&&c.solar&&micro.length) solar=solar===null||microPower===null||solar<microPower?null:solar-microPower;
  const battery=c.battery?signed(p('battery'),c.battery_sign==='charge_positive'):null;
  const grid=c.grid?signed(p('grid'),c.grid_sign==='export_positive'):null;
  const home=c.home?pos(p('home')):null;
  const soc=numeric(states[c.soc]);
  const generation=total([...(c.solar?[solar]:[]),...micro.map(m=>m.power)]);
  const generator=c.generator?pos(signed(p('generator'),c.generator_sign==='negative')):null;
  const allGeneration=total([...(c.solar||micro.length?[generation]:[]),...(c.generator?[generator]:[])]);
  // Optional rough DC balance, explicitly identified as estimated, never used for total generation.
  const inverterEstimated=!c.inverter_power&&c.estimate_inverter&&c.show_inverter;
  const inverter=c.inverter_power?signed(p('inverter_power'),c.inverter_sign==='ac_to_inverter_positive'):inverterEstimated?total([...(c.solar?[solar]:[]),...(c.battery?[battery]:[])]):null;
  const daily=Object.fromEntries(DAILY.map(([k])=>[k,d(k)]));
  if(!c.micro_today&&micro.length&&micro.every(m=>m.daily!==null))daily.micro_today=total(micro.map(m=>m.daily));
  return {c,solar,micro,microPower,generator,allGeneration,battery,grid,home,soc:soc!==null&&soc>=0&&soc<=100?soc:null,generation,inverter,inverterEstimated,daily};
}
const integratedCardCSS=`:host([data-mirador-integrated])>ha-card,:host([data-mirador-integrated]) ha-card{background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important;padding:0!important}
:host([data-mirador-integrated]) [data-feedback]:empty{display:none}
:host([data-mirador-integrated][data-mirador-hide-title]) ha-card>h2:first-child{display:none}
`;
export function mainPresentation(mode){return mode==='integrated'?'integrated':'independent';}
export function integratedEnergyLayout(c){return !!(c.solar&&(c.battery||c.soc)&&c.home&&c.grid&&c.show_inverter&&!c.generator&&!(c.microinverters||[]).length);}
// Narrow complex diagrams use horizontal source lanes into one continuous AC bus.
export function needsSourceLanes(c){
 const battery=!!(c.battery||c.soc),hybrid=!!(c.show_inverter&&(c.solar||battery||c.inverter_power)),bare=!hybrid;
 const branches=Number(hybrid)+Number(bare&&!!c.solar)+Number(bare&&battery)+Number(!!c.microinverters?.length)+Number(!!c.generator);
 return branches>=3||(branches>=2&&hybrid&&!!c.solar&&battery)||(branches>=2&&(c.microinverters?.length||0)>=3);
}
const css=`
:host{display:block;color:var(--primary-text-color,#edf0f5);font:14px/1.35 system-ui,sans-serif;--surface:var(--ha-card-background,var(--card-background-color,#141b23));--muted:var(--secondary-text-color,#a0acb9);--edge:var(--divider-color,#52617345);--solar:#e8a82f;--micro:#e0bb58;--battery:#45bf92;--grid:#9387ef;--home:#55aee9;--inverter:#a49ce4;--generator:#f08b62;--accent:var(--primary-color,#58aee5)}
*{box-sizing:border-box}ha-card{display:block;container-type:inline-size;background:var(--surface);border:1px solid var(--ha-card-border-color,var(--edge));border-radius:var(--ha-card-border-radius,17px);padding:clamp(10px,2.4vw,18px);overflow:hidden}.header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}h2,h3,p{margin:0}h2{font-size:clamp(15px,3vw,20px);font-weight:650}h3{font-size:12px;font-weight:600;color:var(--muted)}.production{text-align:right;font-size:12px;color:var(--muted);white-space:nowrap}.production b{display:block;font-size:19px;color:var(--solar);font-variant-numeric:tabular-nums}.diagram{display:grid;gap:0;max-width:660px;margin:auto}.branches,.loads{display:grid;grid-template-columns:repeat(var(--cols,2),minmax(0,1fr));gap:10px;align-items:stretch}.branch{display:flex;flex-direction:column;min-width:0;align-items:center;justify-content:flex-end;gap:0}.branch>.device-column{width:100%}.hybrid-devices,.micro-devices{display:grid;grid-template-columns:repeat(var(--cols,1),minmax(0,1fr));gap:6px;align-items:stretch;width:100%;margin:auto 0 0}.hybrid-devices[data-dual=true]{position:relative;padding-bottom:12px}
.hybrid-devices[data-dual=true]:before{content:'';position:absolute;bottom:11px;left:calc(25% - 1.5px);right:calc(25% - 1.5px);height:2px;background:var(--inverter);opacity:.6;border-radius:4px}
.hybrid-devices[data-dual=true]:after{content:'';position:absolute;bottom:0;left:50%;height:12px;width:2px;transform:translateX(-50%);background:var(--inverter);opacity:.6}
.micro-devices{grid-template-columns:repeat(auto-fit,minmax(min(88px,100%),1fr))}.device-column{display:flex;flex-direction:column;align-items:center;min-width:0;justify-content:flex-end}.node{--tone:var(--inverter);width:100%;min-width:0;min-height:108px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:6px 4px 8px;color:inherit;font:inherit;text-align:center;border:1px solid var(--edge);background:color-mix(in srgb,var(--surface),var(--tone) 7%);border-radius:13px;overflow:hidden}.node[data-entity]{cursor:pointer}.node[data-entity]:focus-visible{outline:2px solid var(--accent)}.node[data-kind=solar]{--tone:var(--solar)}.node[data-kind=micro]{--tone:var(--micro)}.node[data-kind=battery]{--tone:var(--battery)}.node[data-kind=generator]{--tone:var(--generator)}.node[data-kind=grid]{--tone:var(--grid)}.node[data-kind=home]{--tone:var(--home)}.node[data-kind=inverter]{--tone:var(--inverter)}.node[data-active=true]{border-color:color-mix(in srgb,var(--tone),var(--edge) 32%);box-shadow:inset 0 0 15px color-mix(in srgb,var(--tone),transparent 91%)}.art{width:clamp(35px,13cqi,75px);aspect-ratio:1;background-repeat:no-repeat;background-size:contain;background-position:center;display:grid;place-items:center;flex:none}.art ha-icon{--mdc-icon-size:clamp(35px,12cqi,70px);color:var(--tone)}.art[data-illustrated=true] ha-icon{display:none}.node-heading{display:contents}.node-label{font-size:11px;font-weight:650;color:var(--muted);line-height:1.12;overflow-wrap:anywhere;max-width:100%}.value{font-size:clamp(14px,4cqi,22px);font-weight:750;line-height:1.1;white-space:nowrap;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.mode{font-size:10px;color:var(--muted);text-align:center;min-height:14px}.battery-sub{font-size:11px;color:var(--muted)}.inverter{min-height:60px;max-width:128px;margin:auto;padding:3px;gap:2px}.inverter .art{width:36px}.inverter .art ha-icon{--mdc-icon-size:36px}.inverter.unmeasured .value{display:none}.inverter .mode{min-height:0;font-size:9px}.micro-total{font-size:11px;color:var(--muted);padding:3px 4px;text-align:center}.micro-total b{color:var(--micro)}.wire{--tone:var(--inverter);position:relative;width:28px;height:29px;display:grid;place-items:center;color:var(--tone);flex:none}.wire[data-kind=solar]{--tone:var(--solar)}.wire[data-kind=micro]{--tone:var(--micro)}.wire[data-kind=battery]{--tone:var(--battery)}.wire[data-kind=generator]{--tone:var(--generator)}.wire[data-kind=grid]{--tone:var(--grid)}.wire[data-kind=home]{--tone:var(--home)}.wire{overflow:hidden;--flow-duration:1.7s;--flow-half:-.85s;--flow-ink:color-mix(in srgb,var(--tone),var(--primary-text-color) 20%);height:34px}
.wire:before{content:'';position:absolute;top:0;bottom:0;left:50%;width:3px;transform:translateX(-50%);border-radius:8px;background:var(--tone);opacity:.62;box-shadow:0 0 7px color-mix(in srgb,var(--tone),transparent 50%)}
.wire[data-axis=x]:before{inset:50% 0 auto;width:auto;height:3px;transform:translateY(-50%)}
.wire .charge{position:absolute;width:12px;height:9px;left:50%;top:-12px;transform:translateX(-50%);background:var(--flow-ink);clip-path:polygon(0 0,50% 54%,100% 0,100% 40%,50% 100%,0 40%);filter:drop-shadow(0 0 3px var(--tone));animation:mirador-flow-y var(--flow-duration) linear infinite}
.wire .charge:nth-child(2){animation-delay:var(--flow-half)}
.wire[data-dir=up] .charge{transform:translateX(-50%) rotate(180deg);animation-direction:reverse}
.wire[data-axis=x] .charge{left:-12px;top:50%;transform:translateY(-50%) rotate(-90deg);animation-name:mirador-flow-x}
.wire[data-axis=x][data-dir=up] .charge{transform:translateY(-50%) rotate(90deg)}
.wire[data-dir=idle] .charge,.wire[data-dir=unknown] .charge{display:none;animation:none}
.wire[data-dir=idle]:before,.wire[data-dir=unknown]:before{opacity:.23;background:var(--muted);box-shadow:none}
@keyframes mirador-flow-y{0%{top:-12px;opacity:.7}15%,85%{opacity:1}100%{top:100%;opacity:.7}}
@keyframes mirador-flow-x{0%{left:-12px;opacity:.7}15%,85%{opacity:1}100%{left:100%;opacity:.7}}
${motionRules(`.wire .charge{animation:none!important;top:50%;transform:translate(-50%,-50%)}.wire .charge:nth-child(2){display:none}.wire[data-dir=up] .charge{transform:translate(-50%,-50%) rotate(180deg)}.wire[data-axis=x] .charge{left:50%;transform:translate(-50%,-50%) rotate(-90deg)}.wire[data-axis=x][data-dir=up] .charge{transform:translate(-50%,-50%) rotate(90deg)}`)}
.bus{height:9px;border-radius:20px;background:color-mix(in srgb,var(--accent),var(--surface) 30%);box-shadow:0 0 13px color-mix(in srgb,var(--accent),transparent 70%);margin:0 3%;opacity:.9}.bus-label{text-align:center;color:var(--muted);font-size:10px;margin:2px 0}.loads .node{min-height:110px}.daily{margin-top:12px;border-top:1px solid var(--edge);padding-top:10px}.daily-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(82px,1fr));gap:5px;margin-top:6px}.daily-cell{border:1px solid var(--edge);border-radius:8px;padding:5px 6px;min-width:0}.daily-cell span{display:block;font-size:10px;color:var(--muted)}.daily-cell strong{display:block;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}.empty{padding:18px;text-align:center;color:var(--muted)}[hidden]{display:none!important}@container(max-width:390px){.branches{gap:6px}.hybrid-devices{gap:4px}.hybrid-devices .wire{height:22px}.node{min-height:89px;padding:3px}.node-label{font-size:10px}.art{width:min(100%,48px)}.value{font-size:14px}.mode{font-size:9px}.micro-devices{gap:4px}.inverter .art{width:42px}}
/* Responsive AC topology: each source uses a horizontal feeder into the same bus.
   The original cross and simple wide diagrams are unaffected. */
@container(max-width:570px){
 .branches[data-lanes=true]{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;border-right:3px solid color-mix(in srgb,var(--accent),var(--surface) 30%);padding:0 0 10px 0}
 .branches[data-lanes=true] .branch{display:grid;grid-template-columns:minmax(0,1fr) 32px;align-items:center;gap:0;min-width:0}
 .branches[data-lanes=true] .branch>.device-column{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 32px;align-items:center}
 .branches[data-lanes=true] .branch>.hybrid-devices,.branches[data-lanes=true] .branch>.micro-devices{grid-column:1;align-self:stretch}
 .branches[data-lanes=true] .branch>.inverter,.branches[data-lanes=true] .branch>.micro-total{grid-column:1}
 .branches[data-lanes=true] .branch>.wire,.branches[data-lanes=true] .branch>.device-column>.wire{grid-column:2;width:100%;height:24px;align-self:center;justify-self:stretch}
 .branches[data-lanes=true] .branch:has(>.inverter)>.wire{grid-row:2}
 .branches[data-lanes=true] .branch:has(>.micro-total)>.wire{grid-row:2}
 .branches[data-lanes=true] .branch>.wire:before,.branches[data-lanes=true] .branch>.device-column>.wire:before{inset:50% 0 auto;width:auto;height:3px;transform:translateY(-50%)}
 .branches[data-lanes=true] .branch>.wire .charge,.branches[data-lanes=true] .branch>.device-column>.wire .charge{left:-12px;top:50%;transform:translateY(-50%) rotate(-90deg);animation-name:mirador-flow-x}
 .branches[data-lanes=true] .branch>.wire[data-dir=up] .charge,.branches[data-lanes=true] .branch>.device-column>.wire[data-dir=up] .charge{transform:translateY(-50%) rotate(90deg)}
 .branches[data-lanes=true] .node:not(.inverter){min-height:84px;gap:3px;padding:5px}
 .branches[data-lanes=true] .art{width:clamp(35px,12cqi,55px)}
 .branches[data-lanes=true] .value{font-size:clamp(15px,4cqi,22px)}
 .branches[data-lanes=true] .inverter{justify-self:stretch;max-width:none;width:100%}
 .branches[data-lanes=true]+.bus{margin:0;border-top-right-radius:0}
 ${motionRules(`.branches[data-lanes=true] .branch>.wire .charge,.branches[data-lanes=true] .branch>.device-column>.wire .charge{left:50%;transform:translate(-50%,-50%) rotate(-90deg)}.branches[data-lanes=true] .branch>.wire[data-dir=up] .charge,.branches[data-lanes=true] .branch>.device-column>.wire[data-dir=up] .charge{transform:translate(-50%,-50%) rotate(90deg)}`)}
}
ha-card.compact{padding:10px}.compact .header{margin-bottom:5px}.compact .node{min-height:84px;padding:4px 3px;gap:2px}.compact .art{width:clamp(30px,8cqi,51px)}.compact .art ha-icon{--mdc-icon-size:clamp(30px,8cqi,51px)}.compact .inverter{min-height:47px}.compact .inverter .art{width:28px}.compact .wire{height:27px}.compact .bus{height:5px}.compact .daily{margin-top:5px;padding-top:5px}.compact .daily-grid{margin-top:4px}.compact .daily-cell{padding:3px 4px}.compact .value{font-size:clamp(14px,3.8cqi,21px)}

${integratedCardCSS}
:host([data-mirador-integrated]) .diagram.vistazo-flow{display:grid;grid-template-columns:minmax(0,1fr) minmax(9px,.22fr) minmax(9px,.23fr) clamp(56px,15cqi,74px) minmax(9px,.23fr) minmax(9px,.22fr) minmax(0,1fr);grid-template-rows:auto 20px minmax(8px,1fr) auto minmax(8px,1fr) 20px auto;gap:0;max-width:460px;margin:6px auto}
.vistazo-flow [data-node=solar]{grid-area:1/3/2/6}.vistazo-flow [data-wire=solar]{grid-area:2/4/4/5}
.vistazo-flow [data-node=battery]{grid-area:3/1/6/2}.vistazo-flow [data-wire=battery]{grid-area:4/2/5/4}
.vistazo-flow [data-node=inverter]{grid-area:4/4/5/5}.vistazo-flow [data-node=grid]{grid-area:3/7/6/8}.vistazo-flow [data-wire=grid]{grid-area:4/5/5/7}
.vistazo-flow [data-wire=home]{grid-area:5/4/7/5}.vistazo-flow [data-node=home]{grid-area:7/3/8/6}
.vistazo-flow .node{min-height:0;padding:4px 3px;gap:1px;border-radius:10px;background:color-mix(in srgb,var(--surface),var(--primary-text-color) 4%)}
.vistazo-flow .node-heading{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;max-width:100%;order:0}
.vistazo-flow .value{order:1}.vistazo-flow .battery-sub{order:2}.vistazo-flow .mode{order:3}
.vistazo-flow [data-node=home] .mode{display:none}
.vistazo-flow [data-node=home]{background:color-mix(in srgb,var(--surface),var(--home) 14%)}
.vistazo-flow [data-node=inverter]{align-self:center;justify-self:stretch;min-height:44px;padding:3px 1px;gap:1px;border-color:color-mix(in srgb,var(--grid),var(--edge) 55%);margin:0;box-shadow:0 2px 6px color-mix(in srgb,var(--inverter),transparent 82%)}
:host([data-mirador-integrated]) ha-card:has(.vistazo-flow){border:1px solid var(--edge)!important;border-radius:14px!important;padding:9px 10px!important;background:var(--surface)!important}
ha-card:has(.vistazo-flow) .header h2{font-size:14px}
ha-card:has(.vistazo-flow) .production{display:none}
.grid-status{font-size:11px;color:var(--muted);text-align:right}

.vistazo-flow .node[data-kind=battery] .value{color:var(--battery);font-size:clamp(19px,4.7cqi,26px)}
.vistazo-flow .art{width:clamp(40px,10cqi,54px)}.vistazo-flow .inverter .art{width:clamp(24px,6cqi,32px)}.vistazo-flow .inverter .art ha-icon{--mdc-icon-size:clamp(24px,6cqi,32px)}.vistazo-flow .inverter .node-heading{flex-direction:column;gap:1px}.vistazo-flow .inverter .node-label{font-size:9px}.vistazo-flow .inverter .value{font-size:12px}.vistazo-flow .inverter .mode{font-size:8px;line-height:1.04}
.vistazo-flow .art ha-icon{--mdc-icon-size:clamp(40px,10cqi,54px)}
.vistazo-flow .value{font-size:clamp(14px,3.8cqi,20px)}
.vistazo-flow .node-label{font-size:10px;color:color-mix(in srgb,var(--tone),var(--primary-text-color) 50%);max-width:100%}.vistazo-flow .mode{font-size:9px;min-height:10px}.vistazo-flow .battery-sub{font-size:10px}
.compact .vistazo-flow .wire,.vistazo-flow .wire{width:20px;height:auto;justify-self:center;align-self:stretch;min-height:20px}
.compact .vistazo-flow .wire[data-axis=x],.vistazo-flow .wire[data-axis=x]{width:100%;height:22px;align-self:center;justify-self:stretch;min-height:0}
.vistazo-flow .inverter{max-width:none}.vistazo-flow .inverter.unmeasured .value,.vistazo-flow .inverter.unmeasured .mode{display:none}
:host([data-mirador-integrated]) .daily{margin-top:5px;padding-top:5px}
:host([data-mirador-integrated]) .daily-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
:host([data-mirador-integrated]) .daily-cell{padding:3px 0;border:none;border-radius:0}


`;
const wire = (id,kind,axis="y") => `<span class="wire" data-wire="${esc(id)}" data-kind="${kind}" data-axis="${axis}" data-dir="unknown" aria-hidden="true"><i class="charge"></i><i class="charge"></i></span>`;
export function flowDuration(value){const w=Math.abs(value??0);return w>=3000?.9:w>=1000?1.2:w>=300?1.6:2.1;}
const nodeHtml=(id,kind,name,entity,extra='')=>`<${entity?'button':'div'} ${entity?'type="button" data-entity="'+esc(entity)+'"':''} class="node ${kind==='inverter'?'inverter':''}" data-node="${esc(id)}" data-kind="${kind}"><span class="node-heading"><span class="art" data-art="${esc(id)}" aria-hidden="true"><ha-icon icon="${ICON[kind]}"></ha-icon></span><span class="node-label">${esc(name)}</span></span><strong class="value">—</strong><span class="mode"></span>${extra}</${entity?'button':'div'}>`;
const direction=(v,positive='down')=>v===null?'unknown':Math.abs(v)<5?'idle':v>0?positive:positive==='down'?'up':'down';
const status=(v,a,b)=>v===null?'Sin datos':Math.abs(v)<5?'En reposo':v>0?a:b;
class MiradorEnergy extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'}); this._images=new Map();this._signature='';}
  static getConfigElement(){return document.createElement('mirador-energy-editor');}
  static getStubConfig(){return {type:'custom:mirador-energy-card',title:'Potencia ahora',show_inverter:false,battery_sign:'charge_positive',grid_sign:'import_positive',microinverters:[]};}
  getCardSize(){return 7;}
  getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
  setConfig(config){this._c=normalizeConfig(config);setMotion(this,config.motion);this._signature='';this._images.clear();this._render();this._update();}
  set hass(hass){this._hass=hass;if(this._c)this._update();}
  _render(){const c=this._c; const hasBattery=Boolean(c.battery||c.soc), hybrid=Boolean(c.solar||hasBattery||c.inverter_power), micro=c.microinverters.length>0, outputs=[c.home&&'home',c.grid&&'grid'].filter(Boolean), hasHybrid=c.show_inverter&&hybrid;
    const col=(id,kind,name,entity,extra='')=>`<div class="device-column">${nodeHtml(id,kind,name,entity,extra)}${wire(id,kind)}</div>`;
    const cross=this.hasAttribute?.('data-mirador-integrated')&&integratedEnergyLayout(c);
    const crossMarkup=()=>'<div class="diagram vistazo-flow">'+nodeHtml('solar','solar','Solar',c.solar)+wire('solar','solar')+nodeHtml('battery','battery',label.battery,c.battery||c.soc,'<span class="battery-sub" data-battery-extra></span>')+wire('battery','battery','x')+nodeHtml('inverter','inverter','Inversor',c.inverter_power).replace('class="node inverter"','class="node inverter'+(!c.inverter_power&&!c.estimate_inverter?' unmeasured':'')+'"')+wire('grid','grid','x')+nodeHtml('grid','grid',label.grid,c.grid)+wire('home','home')+nodeHtml('home','home',label.home,c.home)+'</div>';
    const bare=hybrid&&!hasHybrid;const branches=Number(hasHybrid)+Number(bare&&Boolean(c.solar))+Number(bare&&hasBattery)+Number(micro)+Number(Boolean(c.generator));
    this.shadowRoot.innerHTML=`<style>${css}</style><ha-card class="${c.compact?'compact':''}"><div class="header"><h2>${esc(c.title)}</h2>${cross?'<span class="grid-status" data-grid-status></span>':''}${c.solar||micro||c.generator?`<div class="production">${c.generator?'Producción total':'Producción solar'}<b data-total>—</b>${c.generator&&(c.solar||micro)?'<span>Solar <strong data-solar-total>—</strong></span>':''}</div>`:''}</div>${!branches&&!outputs.length?'<p class="empty">Selecciona los sensores de energía en el editor de la tarjeta.</p>':cross?crossMarkup():`<div class="diagram">${branches?`<div class="branches" data-lanes="${needsSourceLanes(c)}" style="--cols:${Math.max(1,Math.min(4,branches))}">${hasHybrid?`<div class="branch"><div class="hybrid-devices" data-dual="${!!(c.solar&&hasBattery)}" style="--cols:${Math.max(1,Number(Boolean(c.solar))+Number(hasBattery))}">${c.solar?col('solar','solar',label.solar,c.solar):''}${hasBattery?col('battery','battery',label.battery,c.battery||c.soc,'<span class="battery-sub" data-battery-extra></span>'):''}</div>${nodeHtml('inverter','inverter',label.inverter,c.inverter_power).replace('class="node inverter"','class="node inverter'+(!c.inverter_power&&!c.estimate_inverter?' unmeasured':'')+'"')}${wire('inverter','inverter')}</div>`:''}${bare&&c.solar?`<div class="branch">${col('solar','solar',label.solar,c.solar)}</div>`:''}${bare&&hasBattery?`<div class="branch">${col('battery','battery',label.battery,c.battery,'<span class="battery-sub" data-battery-extra></span>')}</div>`:''}${micro?`<div class="branch"><div class="micro-devices">${c.microinverters.map((m,i)=>nodeHtml('micro'+i,'micro',m.name||`Microinversor ${i+1}`,m.entity)).join('')}</div>${c.microinverters.length>1?'<div class="micro-total">Microinversores · <b data-micro-total>—</b></div>':''}${wire('micro-all','micro')}</div>`:''}${c.generator?`<div class="branch">${col('generator','generator',label.generator,c.generator)}</div>`:''}</div>`:''}<div class="bus"></div><div class="bus-label">Circuito eléctrico · CA</div>${outputs.length?`<div class="loads" style="--cols:${outputs.length}">${outputs.map(k=>`<div class="device-column">${wire(k,k)}${nodeHtml(k,k,label[k],c[k])}</div>`).join('')}</div>`:''}</div>`}${DAILY.some(([k])=>c[k])||c.microinverters.some(m=>m.daily)?`<section class="daily"><h3>Energía acumulada hoy</h3><div class="daily-grid">${DAILY.filter(([k])=>c[k]||k==='micro_today'&&c.microinverters.some(m=>m.daily)).map(([k,l])=>`<div class="daily-cell"><span>${esc(l)}</span><strong data-daily="${k}">—</strong></div>`).join('')}</div></section>`:''}</ha-card>`;
    for(const button of this.shadowRoot.querySelectorAll('button[data-entity]')){preventControl(this,button);button.addEventListener('click',()=>{if(!this._hass?.states?.[button.dataset.entity]||this.preview||controlsLocked(this))return;this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:button.dataset.entity},bubbles:true,composed:true}));});}
    for(const art of this.shadowRoot.querySelectorAll('[data-art]')){const id=art.dataset.art, kind=id.startsWith('micro')?'micro':id; const custom=kind==='micro'?c.microinverters[Number(id.slice(5))]?.image||c.images.micro:c.images[kind];this._setImage(art,kind,custom);}
  }
  _setImage(el,kind,source){if(source){if(source.startsWith('media-source://')){el.dataset.media=source;return;}el.style.backgroundImage=`url(${JSON.stringify(source)})`;el.dataset.illustrated='true';return;}if(kind==='micro'){el.style.backgroundImage=`url(${JSON.stringify(MICRO_ART)})`;el.dataset.illustrated='true';return;}if(TILE[kind]!==undefined){const i=TILE[kind];el.style.backgroundImage=`url(${JSON.stringify(ATLAS)})`;el.style.backgroundSize='200% 200%';el.style.backgroundPosition=`${(i%2)*100}% ${Math.floor(i/2)*100}%`;el.dataset.illustrated='true';}}
  _resolveImages(){if(!this._hass?.callWS)return;for(const el of this.shadowRoot.querySelectorAll('[data-media]')){const src=el.dataset.media;if(this._images.has(src))continue;this._images.set(src,null);this._hass.callWS({type:'media_source/resolve_media',media_content_id:src}).then(({url})=>{if(!this.isConnected||!this._images.has(src)||typeof url!=='string')return;const path=this._hass.hassUrl?this._hass.hassUrl(url):url;this._images.set(src,path);for(const target of this.shadowRoot.querySelectorAll('[data-media]'))if(target.dataset.media===src){target.style.backgroundImage=`url(${JSON.stringify(path)})`;target.dataset.illustrated='true';}}).catch(()=>{});}}
  _update(){if(!this._c)return;const m=model(this._c,this._hass?.states||{});this._resolveImages();const root=this.shadowRoot;
    const set=(id,v,mode,dir,display=watts(v))=>{const el=root.querySelector(`[data-node="${id}"]`);if(el){const value=el.querySelector('.value'),modeEl=el.querySelector('.mode');if(value.textContent!==display)value.textContent=display;if(modeEl.textContent!==mode)modeEl.textContent=mode;el.dataset.active=String(v!==null&&Math.abs(v)>=5); }const w=root.querySelector(`[data-wire="${id}"]`);if(w){w.dataset.dir=dir;const t=flowDuration(v);w.style.setProperty("--flow-duration",t+"s");w.style.setProperty("--flow-half",(-t/2)+"s");}};
    set('solar',m.solar,m.solar===null?'Sin datos':m.solar<5?'Sin producción':'Producción',direction(m.solar));
    set('battery',m.battery,m.c.battery?status(m.battery,'Descargando','Cargando'):'Nivel de carga',direction(m.battery),m.soc===null?watts(m.battery):reading(m.soc,'%'));
    const extra=root.querySelector('[data-battery-extra]');if(extra)extra.textContent=m.soc!==null&&m.c.battery?watts(m.battery):'';
    set('inverter',m.inverter,m.inverterEstimated?(m.inverter===null?'Estimación sin datos':'Estimación · '+status(m.inverter,'Hacia CA','Desde CA')):m.c.inverter_power?status(m.inverter,'Hacia CA','Desde CA'):'Flujo CA sin sensor',direction(m.inverter));
    m.micro.forEach((v,i)=>{set('micro'+i,v.power,v.power===null?'Sin datos':v.power<5?'Sin producción':'Producción',direction(v.power));const el=root.querySelector(`[data-node="micro${i}"] .node-label`);if(el)el.textContent=v.name;});
    set('generator',m.generator,m.generator===null?'Sin datos':m.generator<5?'Parado':'Generando',direction(m.generator));
    set('grid',m.grid,status(m.grid,'Importando','Exportando'),direction(m.grid,'up'));const gs=root.querySelector('[data-grid-status]');if(gs)gs.textContent=status(m.grid,'Tomando de la red','Vertiendo a la red');set('home',m.home,m.home===null?'Sin datos':'Consumo',direction(m.home));
    const microWire=root.querySelector('[data-wire="micro-all"]');if(microWire){microWire.dataset.dir=direction(m.microPower);const t=flowDuration(m.microPower);microWire.style.setProperty("--flow-duration",t+"s");microWire.style.setProperty("--flow-half",(-t/2)+"s");}const a=root.querySelector('[data-total]');if(a)a.textContent=watts(m.allGeneration);const st=root.querySelector('[data-solar-total]');if(st)st.textContent=watts(m.generation);const all=root.querySelector('[data-micro-total]');if(all)all.textContent=watts(m.microPower);
    for(const el of root.querySelectorAll('[data-daily]'))el.textContent=reading(m.daily[el.dataset.daily],'kWh');
  }
}

// Only persisted image references; ephemeral authenticated URLs never enter the config.
export function collectImageRefs(config){
 const found=new Set();const walk=(v,depth=0)=>{if(depth>32||found.size>=250)return;if(typeof v==='string'){if(imagePath(v))found.add(v);return;}if(v&&typeof v==='object')for(const val of Object.values(v))walk(val,depth+1);};walk(config);return [...found];
}
export function normalizeImageSelection(value){
 return imagePath(typeof value==='string'?value:value?.media_content_id)||'';
}
function imageEditor(host,div,label,value,onChange){
 const wrapper=document.createElement('div');wrapper.className='image-editor';
 const preview=document.createElement('div');preview.className='image-preview';const image=document.createElement('img');image.alt='Vista previa de '+label;image.hidden=true;
 const status=document.createElement('span');status.setAttribute('role','status');preview.append(image,status);
 const actions=document.createElement('div');actions.className='image-actions';
 const remove=document.createElement('button');remove.type='button';remove.textContent='Quitar imagen';remove.title='Solo quita la referencia, no borra el archivo';actions.append(remove);
 const advanced=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Ruta de imagen (opcional)';const input=document.createElement('input');input.type='text';input.placeholder='/local/imagen.jpg';input.setAttribute('aria-label',label+' · ruta');advanced.append(summary,input);
 let path=imagePath(value)||'',generation=0,selector;
 const refs=[...new Set([...(host._imageRefs||[]),...collectImageRefs(host._draft)])];
 const reuse=document.createElement('select');reuse.setAttribute('aria-label','Reutilizar imagen para '+label);
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Reutilizar una imagen…';reuse.append(placeholder);
 for(const ref of refs){const opt=document.createElement('option');opt.value=ref;try{opt.textContent=decodeURIComponent(ref.split('/').pop()||ref);}catch{opt.textContent=ref.split('/').pop()||ref;}opt.title=ref;reuse.append(opt);}
 if(refs.length)actions.prepend(reuse);
 const update=async()=>{const token=++generation;input.value=path;remove.disabled=!path;reuse.value=refs.includes(path)?path:'';image.hidden=true;image.removeAttribute('src');status.textContent=path?'Cargando vista previa…':'Sin imagen propia';
 if(!path)return;
 try{let url=path;if(path.startsWith('media-source://')){if(!host._hass?.callWS)throw Error('Sin conexión');const result=await host._hass.callWS({type:'media_source/resolve_media',media_content_id:path});if(!result?.url)throw Error('Sin imagen');url=host._hass.hassUrl?host._hass.hassUrl(result.url):result.url;}
 if(token!==generation||!wrapper.isConnected)return;image.onload=()=>{if(token===generation){image.hidden=false;status.textContent='';}};image.onerror=()=>{if(token===generation){image.hidden=true;status.textContent='No se pudo mostrar la imagen';}};image.src=url;
 }catch{if(token===generation)status.textContent='No se pudo mostrar la imagen';}};
 const choose=(next)=>{if(next===path)return;path=next;if(selector)selector.value=path.startsWith('media-source://')?{media_content_id:path,media_content_type:'image'}:undefined;void update();onChange(path);};
 if(customElements.get('ha-selector')&&host._hass){selector=document.createElement('ha-selector');selector.hass=host._hass;selector.selector={media:{accept:['image/*'],image_upload:true}};selector.label='Elegir o subir imagen';selector.required=false;
 if(path.startsWith('media-source://'))selector.value={media_content_id:path,media_content_type:'image'};
 selector.addEventListener('value-changed',ev=>{ev.stopPropagation();const next=normalizeImageSelection(ev.detail?.value);if(next||ev.detail?.value==null||ev.detail?.value==='')choose(next);});if(path){wrapper.append(selector);}else{const picker=document.createElement('details');const heading=document.createElement('summary');heading.textContent='Elegir o subir imagen';picker.append(heading,selector);wrapper.append(picker);}
 }else{const note=document.createElement('span');note.className='image-hint';note.textContent='El selector multimedia estará disponible en Home Assistant.';wrapper.append(note);advanced.open=true;}
 reuse.onchange=()=>{if(reuse.value)choose(reuse.value);};remove.onclick=()=>choose('');
 input.onchange=()=>{const next=input.value.trim();if(next&&!imagePath(next)){input.setCustomValidity('Selecciona una imagen de Home Assistant o una ruta /local/.');input.reportValidity();return;}input.setCustomValidity('');choose(next);};
 wrapper.append(preview,actions,advanced);div.append(wrapper);queueMicrotask(()=>{if(wrapper.isConnected)void update();});
}
const editorCss=`:host{display:block;color:var(--primary-text-color,#263238);font:14px/1.45 system-ui,sans-serif}*{box-sizing:border-box}section{border-bottom:1px solid var(--divider-color,#8883);padding:12px 0}h3{margin:0 0 8px;font-size:15px}p{color:var(--secondary-text-color,#77818b);font-size:12px;margin:6px 0 10px}.field{display:grid;gap:4px;margin:8px 0}label{font-size:12px;font-weight:600}input:not([type=checkbox]),select{font:inherit;color:inherit;background:var(--card-background-color,#ffffff);border:1px solid var(--divider-color,#9ba5ae);border-radius:8px;padding:8px;width:100%;min-width:0}input:focus,select:focus{outline:2px solid var(--primary-color,#2885c5)}.row{display:flex;align-items:center;gap:8px;margin:8px 0}.row input{width:auto}.micro{border:1px solid var(--divider-color,#8883);border-radius:10px;padding:10px;margin:8px 0}.micro-head{display:flex;align-items:center;justify-content:space-between}button{font:inherit;font-weight:600;padding:7px 12px;color:var(--primary-color,#2885c5);border:1px solid var(--divider-color,#8885);background:var(--card-background-color,#fff);border-radius:9px;cursor:pointer}details{margin:8px 0}summary{cursor:pointer;font-weight:600;padding:7px 0}ha-selector{display:block}.warning{color:var(--warning-color,#a75e00)}.compact{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}`;
const imageEditorCss=`.polygon-board{position:relative;aspect-ratio:3/2;overflow:hidden;cursor:crosshair;background:var(--secondary-background-color,#8882);border:1px solid var(--divider-color,#8885);border-radius:8px}.polygon-board img,.polygon-board svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;object-fit:fill}.polygon-board img[hidden]{display:none}.polygon-rows{display:grid;gap:4px;margin:6px 0}.polygon-row{display:grid;grid-template-columns:1fr 1fr auto;gap:5px}.polygon-editor{display:grid;gap:6px}.image-editor{display:grid;gap:7px}.image-preview{display:grid;place-items:center;min-height:62px;background:var(--secondary-background-color,#8881);border:1px dashed var(--divider-color,#8885);border-radius:8px;overflow:hidden;padding:5px;color:var(--secondary-text-color);font-size:12px}.image-preview img{max-width:100%;max-height:155px;object-fit:contain;display:block;border-radius:6px}.image-preview img[hidden]{display:none}.image-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.image-actions select{flex:1;min-width:120px}.image-actions button{white-space:nowrap}.image-hint{font-size:12px;color:var(--secondary-text-color)}.image-editor details{margin:0}.image-editor summary{font-size:12px;cursor:pointer}.image-editor button:disabled{opacity:.5;cursor:default}`;
const field=(key,title,kind='entity')=>`<div class="field"><label for="f-${key}">${esc(title)}</label><div data-selector="${key}" data-kind="${kind}"></div></div>`;
const select=(key,title,options)=>`<div class="field"><label for="f-${key}">${esc(title)}</label><select data-key="${key}" id="f-${key}">${options.map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></div>`;
const check=(key,title)=>`<label class="row"><input type="checkbox" data-key="${key}">${esc(title)}</label>`;
class MiradorEnergyEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'}); this._draft={microinverters:[],images:{}};}
  setConfig(config){this._draft={...config,images:{...config.images},microinverters:(config.microinverters||[]).map(m=>({...m}))};if(this.isConnected)this._render();}
  connectedCallback(){this._render();}
  set hass(v){this._hass=v;if(this._native!==Boolean(customElements.get('ha-selector')&&v))this._render();else{for(const el of this.shadowRoot.querySelectorAll('ha-selector'))el.hass=v;this._fillDatalists();}}
  _render(){const r=this.shadowRoot,c=this._draft;const native=Boolean(customElements.get('ha-selector')&&this._hass);this._native=native;
    r.innerHTML=`<style>${editorCss}${imageEditorCss}</style><section><h3>Potencia instantánea</h3><p>Solo selecciona los equipos que tienes. Los sensores vacíos no aparecen.</p>${field('title','Título','text')}${check('compact','Diseño compacto')}${select('motion','Animaciones',cardMotionChoices)}${field('solar','Producción solar principal')}${field('generator','Potencia generador de gasoil (opcional)')}${select('generator_sign','Signo del generador',[['positive','Positivo = producir'],['negative','Negativo = producir']])}${field('home','Consumo de la casa')}${field('grid','Intercambio con la red')}${select('grid_sign','Signo del sensor de red',[['import_positive','Positivo = importar'],['export_positive','Positivo = exportar']])}${field('battery','Potencia de batería (opcional)')}${field('soc','Porcentaje de batería (opcional)')}${select('battery_sign','Signo del sensor de batería',[['charge_positive','Positivo = cargar'],['discharge_positive','Positivo = descargar']])}${check('show_inverter','Mostrar inversor principal')}${field('inverter_power','Potencia AC del inversor (opcional)')}${check('estimate_inverter','Estimar flujo si no tengo sensor AC')}${select('inverter_sign','Signo del inversor',[['inverter_to_ac_positive','Positivo = hacia casa/red'],['ac_to_inverter_positive','Positivo = hacia inversor']])}${select('solar_sign','Signo de producción principal',[['positive','Positivo = producir'],['negative','Negativo = producir']])}</section><section><h3>Microinversores</h3><p>Conectados al bus de corriente alterna, de forma independiente de las placas del inversor principal. Puedes añadir varios.</p>${(c.microinverters||[]).map((m,i)=>`<div class="micro"><div class="micro-head"><b>Microinversor ${i+1}</b><button type="button" data-remove="${i}">Quitar</button></div>${field('micro.'+i+'.name','Nombre','text')}${field('micro.'+i+'.entity','Sensor de potencia')}${select('micro.'+i+'.sign','Signo',[['positive','Positivo = producir'],['negative','Negativo = producir']])}${field('micro.'+i+'.daily','Sensor de energía diaria (opcional)')}${field('micro.'+i+'.image','Imagen propia (opcional)','image')}</div>`).join('')}<button type="button" data-add>＋ Añadir microinversor</button>${check('solar_includes_micro','Mi sensor solar principal ya incluye los microinversores')}<p>Marca esta casilla únicamente si el sensor total incluye la producción de todos los microinversores configurados. Mirador restará esa parte; si falta un dato no inventará un total.</p></section><section><details><summary>Energía acumulada hoy</summary>${DAILY.map(([k,l])=>field(k,l)).join('')}</details><details><summary>Imágenes personalizadas</summary><p>Utiliza una imagen subida a Home Assistant o una ruta /local/. Si se deja vacío, se utiliza la ilustración incluida.</p>${Object.keys(ICON).map(k=>field('images.'+k,label[k],'image')).join('')}</details></section><p>Mirador ${VERSION} · Solo visualización. Los sensores deben medir W/kW, y los acumulados Wh/kWh.</p>`;
    const defaults={motion:'inherit',show_inverter:normalizeConfig(c).show_inverter,battery_sign:'charge_positive',grid_sign:'import_positive',inverter_sign:'inverter_to_ac_positive',solar_sign:'positive',generator_sign:'positive'};
    const current=k=>this._get(k)??defaults[k]??'';
    for(const input of r.querySelectorAll('[data-key]')){const value=current(input.dataset.key);if(input.type==='checkbox')input.checked=Boolean(value);else input.value=value||'positive';input.addEventListener('change',()=>this._change(input.dataset.key,input.type==='checkbox'?input.checked:input.value));}
    for(const div of r.querySelectorAll('[data-selector]'))this._renderField(div,div.dataset.selector,div.dataset.kind,current(div.dataset.selector));
    r.querySelector('[data-add]').addEventListener('click',()=>{this._draft={...this._draft,microinverters:[...(this._draft.microinverters||[]),{entity:'',name:'',sign:'positive'}]};this._render();});
    for(const button of r.querySelectorAll('[data-remove]'))button.addEventListener('click',()=>{this._draft={...this._draft,microinverters:this._draft.microinverters.filter((_,i)=>i!==Number(button.dataset.remove))};this._emit();this._render();});this._listSig=undefined;this._fillDatalists();
  }
  _get(k){const p=k.split('.');return p[0]==='micro'?this._draft.microinverters?.[Number(p[1])]?.[p[2]]:p[0]==='images'?this._draft.images?.[p[1]]:this._draft[k];}
  _change(k,v){const p=k.split('.');if(p[0]==='micro'){const arr=this._draft.microinverters.map(m=>({...m}));arr[Number(p[1])][p[2]]=v;this._draft={...this._draft,microinverters:arr};}else if(p[0]==='images')this._draft={...this._draft,images:{...this._draft.images,[p[1]]:v}};else this._draft={...this._draft,[k]:v};this._emit();}
  _emit(){const next={...this._draft,microinverters:this._draft.microinverters.map(m=>({...m}))};this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:next},bubbles:true,composed:true}));}
  _renderField(div,k,kind,value){if(kind==='image'){imageEditor(this,div,div.previousElementSibling?.textContent||'Imagen',value,v=>{this._change(k,v);if(this.kind==='facade'&&['image_day','image_night'].includes(k))this._render();});return;}if(kind==='entity'&&this._native){const sel=document.createElement('ha-selector');sel.hass=this._hass;sel.selector={entity:{filter:[{domain:['sensor','input_number','number']}]}};sel.value=value||undefined;sel.label='';sel.required=false;sel.addEventListener('value-changed',ev=>{ev.stopPropagation();this._change(k,ev.detail.value||'');});div.append(sel);return;}
    const input=document.createElement('input'); input.id='f-'+k;input.value=typeof value==='string'?value:'';input.placeholder=kind==='image'?'/local/imagen.png':kind==='entity'?'sensor…':'';input.setAttribute('aria-label',div.previousElementSibling?.textContent||k); if(kind==='entity'){input.setAttribute('list','entities-'+k);const list=document.createElement('datalist');list.id='entities-'+k;div.append(list);}input.addEventListener('change',()=>this._change(k,input.value.trim()));div.append(input);}
  _fillDatalists(){const sig=Object.keys(this._hass?.states||{}).join('|');if(this._listSig===sig)return;this._listSig=sig;for(const list of this.shadowRoot.querySelectorAll('datalist')){list.replaceChildren();for(const [id,s] of Object.entries(this._hass?.states||{})){if(!/^(sensor|input_number|number)\./.test(id))continue;const option=document.createElement('option');option.value=id;option.label=s.attributes?.friendly_name||id;list.append(option);}}}
}
if(!customElements.get('mirador-energy-card'))customElements.define('mirador-energy-card',MiradorEnergy);
if(!customElements.get('mirador-energy-editor'))customElements.define('mirador-energy-editor',MiradorEnergyEditor);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='mirador-energy-card'))window.customCards.push({type:'mirador-energy-card',name:'Mirador · Energía',description:'Solar, microinversores, generador y flujos de energía. Batería y red opcionales.',preview:true});

// Independent cards. All entity mappings belong to each card's configuration.
const MODULES={
 facade:{name:'Fachada',list:'points',fields:[['image_day','Imagen de día','image'],['image_night','Imagen de noche','image'],['sun','Sol (opcional)','entity'],['weather','Meteorología (opcional)','entity'],['weather_effects','Efectos meteorológicos','bool']],item:[['name','Nombre','text'],['entity','Sensor o luz','entity'],['opener','Mando (opcional)','entity'],['access_mode','Tipo de mando (requiere confirmación)','access-mode'],['x','Posición horizontal %','number'],['y','Posición vertical %','number'],['open_day_image','Imagen completa con puerta abierta de día','image'],['open_night_image','Imagen completa con puerta abierta de noche','image'],['width','Ancho del área abierta %','number'],['height','Alto del área abierta %','number'],['aperture','Contorno poligonal opcional','polygon']]},
 lights:{name:'Luces',list:'items',fields:[],item:[['name','Nombre','text'],['entity','Luz','entity'],['temperature','Temperatura de habitación (opcional)','entity'],['group','Grupo (opcional)','text'],['art','Ilustración incluida','art'],['image','Imagen propia (opcional)','image'],['image_on','Imagen encendida (opcional)','image'],['start','Mostrar desde MM-DD (opcional)','text'],['end','Mostrar hasta MM-DD (opcional)','text']]},
 climate:{name:'Clima',list:'items',fields:[['average','Sensor de temperatura media (opcional)','entity']],item:[['name','Nombre','text'],['entity','Sensor, clima o script','entity'],['group','Grupo de temperatura (opcional)','text'],['role','Tipo de elemento','climate-role'],['average_room','Incluir en media alternativa','optbool'],['timer','Temporizador (opcional)','entity'],['action_1h','Script o botón de 1 hora (opcional)','entity'],['action_2h','Script o botón de 2 horas (opcional)','entity'],['action_off','Script o botón de apagar (opcional)','entity'],['art','Ilustración incluida','art'],['image','Imagen propia (opcional)','image']]},
 consumption:{name:'Consumos',list:'items',fields:[],item:[['name','Nombre','text'],['entity','Potencia','entity'],['daily','Energía hoy','entity'],['total','Contador acumulado (si no hay sensor diario)','entity'],['role','Tipo de lectura','consumption-role'],['switch','Interruptor (opcional)','entity'],['group','Grupo','text'],['art','Ilustración incluida','art'],['image','Imagen propia (opcional)','image']]},
 tank:{name:'Depósito',fields:[['percent','Sensor de porcentaje','entity'],['liters','Sensor de litros','entity'],['capacity','Capacidad en litros (opcional)','number'],['level_colors','Colores según nivel de llenado','bool'],['warning_percent','Amarillo por debajo de % (20 por defecto)','number'],['low_percent','Naranja por debajo de % (10 por defecto)','number'],['critical_percent','Rojo por debajo de % (5 por defecto)','number'],['image','Imagen de fondo (opcional)','image']]},
 running:{name:'En marcha',list:'items',fields:[],item:[['name','Nombre','text'],['entity','Sensor, temporizador o dispositivo','entity'],['active_state','Estado activo (opcional)','text'],['power_sensor','Sensor de potencia (opcional)','entity'],['power_threshold','Mostrar si potencia supera W (opcional; prevalece sobre estado)','number'],['started_at','Sensor fecha/hora de inicio (opcional)','entity'],['status_label','Texto de actividad (opcional)','text']]},
 'active-lights':{name:'Luces encendidas',list:'items',fields:[],item:[['name','Nombre','text'],['entity','Luz','entity']]},
 switches:{name:'Interruptores ilustrados',list:'items',fields:[],item:[['name','Nombre','text'],['entity','Interruptor o luz','entity'],['image','Imagen','image'],['image_on','Imagen activa (opcional)','image'],['art','Ilustración incluida','art']]},
 frigate:{name:'Último evento de Frigate',fields:[['frigate_camera','Cámara de la integración Frigate','frigate-camera']]},
 cameras:{name:'Cámaras',list:'items',fields:[['camera_size','Tamaño de las cámaras','camera-size'],['camera_view','Visualización de las cámaras','camera-view'],['birdseye','Birdseye antiguo · Advanced Camera Card (compatibilidad)','bool'],['event','Último evento (entidad imagen/cámara)','entity'],['event_time','Fecha o sensor del evento (opcional)','entity']],item:[['name','Nombre','text'],['entity','Cámara','entity']]},
};
const ART_GROUPS=[
 ['luces-mirador.jpg',5,4,['Colgante','Cocina','Farol de fuego','TV RGB','Acuario','Lámpara de salón','Espejo','Aplique','Escalera','Mesilla','Dormitorio','Escritorio RGB','Colgante cálida','Cabecero RGB','Flexo','Monitor RGB','Lámpara de pie','Porche','Garaje','Jardín']],
 ['vistazo-clima-anime.jpg',2,1,['Calefacción','Aire acondicionado']],
 ['vistazo-consumos-electrodomesticos.jpg',3,3,['Termo','Horno','Lavadora','Lavavajillas','Secadora','Frigorífico','Tostadora','Aire','Caldera']],
 ['vistazo-consumos-equipos.jpg',4,2,['Servidor','Mini PC','NAS','PC','Televisión','Impresora 3D','Consola y TV','Piscina']],
 ['vistazo-navidad.jpg',3,1,['Luces navideñas','Árbol de Navidad','Matriz LED navideña']]
];
const ART=Object.fromEntries(ART_GROUPS.flatMap(([file,cols,rows,names],g)=>names.map((name,i)=>[g+'-'+i,{name,url:new URL('./assets/'+file,import.meta.url).href,cols,rows,i}])));
const artHtml=key=>{const a=ART[key];return a?`<span class="atlas" style="background-image:url(${esc(a.url)});background-size:${a.cols*100}% ${a.rows*100}%;background-position:${a.cols===1?0:a.i%a.cols/(a.cols-1)*100}% ${a.rows===1?0:Math.floor(a.i/a.cols)/(a.rows-1)*100}%"></span>`:'';};
export function christmasDecorationActive(id,states,date=new Date()){return validId(id)&&states[id]?.state==='on'&&seasonal({start:'12-05',end:'01-09'},date);}
export function birdseyeConfig(items=[]){return {type:'custom:advanced-camera-card',view:{default:'live',camera_select:'live'},menu:{buttons:{snapshots:{enabled:false},image:{enabled:false},timeline:{enabled:false},camera_ui:{enabled:false},iris:{enabled:false},cameras:{permanent:false,enabled:true}}},live:{preload:true,controls:{thumbnails:{mode:'none'},next_previous:{style:'none'}},lazy_load:true,draggable:true,show_image_during_load:true},cameras:[{frigate:{camera_name:'birdseye'},dependencies:{all_cameras:true},live_provider:'auto'},...items.filter(i=>validId(i.entity)&&i.entity.startsWith('camera.')).map(i=>({camera_entity:i.entity,live_provider:'auto'}))],status_bar:{}};}
// Coordinates are percentages of the original photograph; no service calls or inferred entities.
const DECOR_COLORS={warm:['#fff3d0','#ffa928'],cool:['#effbff','#8acbff'],blue:['#aadeff','#2380ff'],red:['#ffd1bd','#ff383e'],green:['#caffc6','#42ee55'],violet:['#f3c1ff','#bf42ff'],gold:['#fff1c4','#ffa928'],white:['#fffdf2','#fff1bd'],dark:['#d9b4a1','#592b39']};
const decorPoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100);
function validFacadeBulb(b){return b&&typeof b==='object'&&decorPoint([b.x,b.y])&&Object.hasOwn(DECOR_COLORS,b.color)&&typeof b.size==='number'&&Number.isFinite(b.size)&&b.size>=.1&&b.size<=3&&typeof b.delay==='number'&&Number.isFinite(b.delay)&&b.delay>=0&&b.delay<=60;}
export function normalizeWeatherSky(points){return Array.isArray(points)&&points.length>=3&&points.length<=32&&points.every(decorPoint)?points.map(p=>p.slice()):null;}
export function moveFacadeBulbs(input,x,y){const c=normalizeFacadeDecoration(input);if(c?.shape!=='bulbs'||!c.bulbs.length||!decorPoint([x,y]))return null;const xs=c.bulbs.map(b=>b.x),ys=c.bulbs.map(b=>b.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),dx=Math.max(-minX,Math.min(100-maxX,x-(minX+maxX)/2)),dy=Math.max(-minY,Math.min(100-maxY,y-(minY+maxY)/2));return c.bulbs.map(b=>({...b,x:b.x+dx,y:b.y+dy}));}
const decorDate=(v)=>{if(typeof v!=='string'||!/^\d{2}-\d{2}$/.test(v))return false;const [m,d]=v.split('-').map(Number);return m>=1&&m<=12&&d>=1&&d<=new Date(2024,m,0).getDate();};
export function normalizeFacadeDecoration(input={}){
 if(!input||typeof input!=='object')return null;
 const shape=['matrix','garland','bulbs'].includes(input.shape)?input.shape:null;if(!shape)return null;
 const points=(Array.isArray(input.points)?input.points:[]).filter(decorPoint).slice(0,shape==='matrix'?2:32).map(p=>p.slice());
 const bulbs=shape==='bulbs'?(Array.isArray(input.bulbs)?input.bulbs:[]).slice(0,600).filter(validFacadeBulb).map(b=>({x:b.x,y:b.y,color:b.color,size:b.size,delay:b.delay})):undefined;
 const skew=typeof input.skew==='number'&&Number.isFinite(input.skew)?Math.max(-15,Math.min(15,input.skew)):0;
 return {name:typeof input.name==='string'?input.name.trim().slice(0,100):'',shape,points,...(shape==='bulbs'?{bulbs}:{}),...(shape==='matrix'&&skew?{skew}:{}),
 entity:validId(input.entity)&&/^(light|switch)\./.test(input.entity)?input.entity:'',
 color:input.color==='rgb'||Object.hasOwn(DECOR_COLORS,input.color)?input.color:'rgb',
 rows:Math.max(2,Math.min(32,Math.round(Number(input.rows)||14))),cols:Math.max(2,Math.min(32,Math.round(Number(input.cols)||14))),
 seasonal:input.seasonal!==false,start:typeof input.start==='string'?input.start:'12-05',end:typeof input.end==='string'?input.end:'01-09'};
}
export function facadeDecorationGeometry(input){
 const c=normalizeFacadeDecoration(input);if(!c)return null;if(c.shape==='bulbs')return c.bulbs.length?c.bulbs:null;if(c.points.length<2)return null;
 if(c.shape==='matrix'){const [[a,b],[x,y]]=c.points;return Math.abs(a-x)>=.1&&Math.abs(b-y)>=.1?{left:Math.min(a,x),top:Math.min(b,y),width:Math.abs(a-x),height:Math.abs(b-y)}:null;}
 const dots=[];for(let i=1;i<c.points.length;i++){const [x,y]=c.points[i-1],[a,b]=c.points[i],steps=Math.min(32,Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/1.8)));for(let j=0;j<steps&&dots.length<159;j++)dots.push([x+(a-x)*j/steps,y+(b-y)*j/steps]);}
 dots.push(c.points[c.points.length-1]);return dots;
}
export function facadeDecorationActive(input,states={},date=new Date()){
 const c=normalizeFacadeDecoration(input);return !!(c&&c.entity&&states[c.entity]?.state==='on'&&facadeDecorationGeometry(c)&&(!c.seasonal||(decorDate(c.start)&&decorDate(c.end)&&seasonal(c,date))));
}
const decorationMarkup=(input,states={},date=new Date(),preview=false)=>{
 const c=normalizeFacadeDecoration(input),g=facadeDecorationGeometry(c);if(!c||!g||(!preview&&!facadeDecorationActive(c,states,date)))return '';
 const color=c.color==='rgb'?null:DECOR_COLORS[c.color];
 if(c.shape==='bulbs')return `<span class="portable-bulbs" role="img" aria-label="${esc(c.name||'Diseño de luces')}">${g.map(b=>{const [core,glow]=DECOR_COLORS[b.color];return `<i class="custom-led-bulb" style="left:${b.x}%;top:${b.y}%;--size:${b.size}%;--core:${core};--glow:${glow};--delay:-${b.delay}s"></i>`;}).join('')}</span>`;
 if(c.shape==='matrix')return `<span class="custom-led-matrix" role="img" aria-label="${esc(c.name||'Matriz LED')}" style="left:${g.left}%;top:${g.top}%;width:${g.width}%;height:${g.height}%;--cols:${c.cols};--rows:${c.rows};${c.skew?'transform:skewY('+c.skew+'deg);':''}${color?'--matrix-gradient:linear-gradient(125deg,'+color[1]+','+color[0]+','+color[1]+')':''}"></span>`;
 const palette=Object.values(DECOR_COLORS).slice(0,6);return `<span role="img" aria-label="${esc(c.name||'Guirnalda LED')}">${g.map(([x,y],i)=>{const [core,glow]=color||palette[i%palette.length];return `<i class="custom-led-bulb" style="left:${x}%;top:${y}%;--core:${core};--glow:${glow};--delay:-${(i*.17)%4}s"></i>`;}).join('')}</span>`;
};
const customDecorCSS=`.facade[data-period=day] .custom-decorations{opacity:.83}.facade[data-period=day] .custom-led-bulb{box-shadow:0 0 2px var(--glow)}.custom-decorations{position:absolute;inset:0;pointer-events:none;z-index:3}.custom-led-bulb{position:absolute;width:var(--size,.75%);min-width:1px;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:var(--core);box-shadow:0 0 3px 1px var(--glow)}.custom-led-matrix{position:absolute;filter:drop-shadow(0 0 3px #56cfff)}.custom-led-matrix::before{content:"";position:absolute;inset:0;background:var(--matrix-gradient,linear-gradient(164deg,#04ffa7,#045fa9 22%,#151052 32%,#0bdfff 46%,#ff7ac4 56%,#ffae46 68%,#5326ab 79%,#527eff 89%,#29e9a1));background-size:175% 220%;background-position:0 40%;mask:radial-gradient(circle,#000 0 35%,transparent 73%) 0 0/calc(100% / var(--cols)) calc(100% / var(--rows)) repeat}${motionRules(`.custom-led-matrix::before{animation:mirador-led-wave 7s ease-in-out infinite alternate}.custom-led-bulb:nth-child(3n){animation:mirador-led-glint 3.8s ease-in-out infinite alternate;animation-delay:var(--delay)}`,true)}@keyframes mirador-led-wave{to{background-position:100% 100%}}@keyframes mirador-led-glint{from{opacity:.55}to{opacity:1}}`;
export function seasonalArt(item){if(item.art||item.image||!item.start||!item.end)return item.art;const name=String(item.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return /arbol|christmas tree/.test(name)?'4-1':/matrix|matriz|wled|ventana|window/.test(name)?'4-2':/navidad|christmas|naviden/.test(name)?'4-0':undefined;}
const clamp=(v,d=50)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Math.max(0,Math.min(100,Number(v))):d;
const dateKey=d=>String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export function seasonal(item,date=new Date()){const a=item.start,b=item.end; if(!/^\d\d-\d\d$/.test(a||'')||!/^\d\d-\d\d$/.test(b||''))return true;const d=dateKey(date);return a<=b?d>=a&&d<=b:d>=a||d<=b;}
const known=s=>s&&!['unknown','unavailable',''].includes(s.state);
const on=s=>known(s)&&['on','open','opening','unlocked'].includes(s.state);
export function facadeAccessCommand(point,states={}){
 if(!point||!['open_pulse','garage_pulse'].includes(point.access_mode)||!validId(point.entity)||!point.entity.startsWith('binary_sensor.')||!validId(point.opener))return null;
 const contact=states[point.entity],actuator=states[point.opener],domain=point.opener.split('.')[0];
 if(!known(contact)||!['off','on'].includes(contact.state)||!known(actuator))return null;
 if(domain!=='switch'&&domain!=='button')return null;
 if(domain==='switch'&&actuator.state!=='off')return null;
 if(contact.state==='on'&&point.access_mode!=='garage_pulse')return null;
 return {action:contact.state==='off'?'open':'close',domain,service:domain==='switch'?'turn_on':'press',entity:point.opener};
}
export function facadeClip(point){
 const a=point.aperture;
 if(Array.isArray(a)&&a.length>=3&&a.length<=32&&a.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100)))return 'polygon('+a.map(([x,y])=>x+'% '+y+'%').join(',')+')';
 const x=clamp(point.x),y=clamp(point.y),w=clamp(point.width,12),h=clamp(point.height,20);
 return 'inset('+[Math.max(0,y-h/2),Math.max(0,100-x-w/2),Math.max(0,100-y-h/2),Math.max(0,x-w/2)].map(v=>v+'%').join(' ')+')';
}
export function atmosphere(weather){if(!known(weather))return '';return ({rainy:'rain',pouring:'pouring',lightning:'storm', 'lightning-rainy':'storm-rain',hail:'hail',snowy:'snow','snowy-rainy':'sleet',fog:'fog',cloudy:'cloud',partlycloudy:'partlycloud',windy:'wind','windy-variant':'wind'})[weather.state]||'';}
// Weather scene: deterministic procedural particles and soft, multiscale cloud textures.
// Isolated canvas; no external resources, requests, services or device actions.
export function weatherSceneMode(weather,night=false){
 const effect=atmosphere(weather);
 if(effect)return effect;
 if(weather?.state==='sunny'&&!night)return 'sunlight';
 if(weather?.state==='clear-night'&&night)return 'starlight';
 return '';
}
function weatherRng(seed=0x5ca1ab1e){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const weatherMix=(a,b,t)=>a+(b-a)*t;
function weatherTexture(seed,flavor){
 const random=weatherRng(seed),w=256,h=128,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');const image=ctx.createImageData(w,h);
 const octaves=[5,10,20,40,80].map((n,i)=>({n,m:Math.max(3,Math.floor(n/2)),weight:[.46,.25,.15,.09,.05][i],grid:Float32Array.from({length:(n+1)*(Math.max(3,Math.floor(n/2))+1)},random)}));
 function sample(o,x,y){const X=x*o.n,Y=y*o.m,ix=Math.floor(X),iy=Math.floor(Y),u=X-ix,v=Y-iy,s=u*u*(3-2*u),t=v*v*(3-2*v),stride=o.n+1;return weatherMix(weatherMix(o.grid[iy*stride+ix],o.grid[iy*stride+ix+1],s),weatherMix(o.grid[(iy+1)*stride+ix],o.grid[(iy+1)*stride+ix+1],s),t);}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),i=4*(y*w+x);let n=0;
  // Avoid the final sample straddling an octave boundary.
  for(const o of octaves)n+=sample(o,Math.min(.999999,u),Math.min(.999999,v))*o.weight;
  const edge=Math.pow(Math.max(0,Math.sin(Math.PI*u)*Math.sin(Math.PI*v)),.55);
  const a=flavor==='mist'?Math.pow(Math.max(0,n-.22)*1.6,1.3)*edge:Math.min(1,Math.max(0,(n-.35)*3.25))*edge;
  const shade=flavor==='storm'?weatherMix(70,174,n):flavor==='mist'?weatherMix(185,235,n):weatherMix(124,250,n);
  image.data[i]=shade;image.data[i+1]=Math.min(255,shade+7);image.data[i+2]=Math.min(255,shade+15);image.data[i+3]=255*Math.min(1,a);
 }
 ctx.putImageData(image,0,0);return canvas;
}
const weatherProfiles={
 rain:{rain:134,dark:.12,cloud:.48,ground:.23},pouring:{rain:260,dark:.29,cloud:.84,ground:.5},'storm-rain':{rain:242,dark:.38,cloud:.93,ground:.45,storm:true},
 storm:{dark:.28,cloud:.98,storm:true},snow:{snow:112,dark:.06,cloud:.35},sleet:{rain:104,snow:56,dark:.18,cloud:.63,ground:.16},
 hail:{hail:110,dark:.16,cloud:.69,ground:.16},fog:{fog:true,dark:.02},cloud:{cloud:.98,dark:.14},partlycloud:{cloud:.55,dark:.025},wind:{cloud:.45,wind:true,dark:.035},sunlight:{sun:true},starlight:{stars:true}
};
class MiradorWeatherScene extends HTMLElement{
 static get observedAttributes(){return ['effect','period','motion','sky'];}
 constructor(){super();this.attachShadow({mode:'open'});this.shadowRoot.innerHTML='<style>:host{display:block;position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}canvas{display:block;width:100%;height:100%}</style><canvas width="900" height="600" aria-hidden="true"></canvas>';this.canvas=this.shadowRoot.querySelector('canvas');this.ctx=this.canvas.getContext('2d',{alpha:true});this.visible=true;this.frame=0;this.elapsed=0;this._onVisibility=()=>this._schedule();this._motionChange=()=>this._schedule();}
 connectedCallback(){this.media=window.matchMedia?.('(prefers-reduced-motion: reduce)');this.media?.addEventListener?.('change',this._motionChange);document.addEventListener('visibilitychange',this._onVisibility);if(typeof IntersectionObserver!=='undefined'){this.observer=new IntersectionObserver(entries=>{this.visible=entries[0]?.isIntersecting??true;this._schedule();},{threshold:.01});this.observer.observe(this);}this._configure();}
 disconnectedCallback(){this.observer?.disconnect();this.observer=null;this.media?.removeEventListener?.('change',this._motionChange);document.removeEventListener('visibilitychange',this._onVisibility);this._stop();}
 attributeChangedCallback(name,oldValue,newValue){if(oldValue!==newValue&&this.isConnected){if(name==='motion')this._schedule();else this._configure();}}
 _stop(){if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;this.last=null;}
 _schedule(){this._stop();if(!this.ctx||!this.isConnected||!this.visible||document.hidden)return;this._draw(0);const mode=this.getAttribute('motion');if(mode!=='off'&&(mode==='on'||!this.media?.matches))this.frame=requestAnimationFrame(t=>this._step(t));}
 _step(time){this.frame=0;if(!this.isConnected||document.hidden||!this.visible)return;const dt=this.last==null?0:Math.min(.05,(time-this.last)/1000);this.last=time;this.elapsed+=dt;this._draw(dt);this.frame=requestAnimationFrame(t=>this._step(t));}
 _configure(){
  this.effect=this.getAttribute('effect');this.profile=weatherProfiles[this.effect]||{};this.night=this.getAttribute('period')==='night';this.elapsed=0;
  const rnd=weatherRng(61853),w=this.canvas.width,h=this.canvas.height;this.rnd=rnd;
  this.particles=[];this.splashes=[];this.clouds=[];this.leaves=[];this.gusts=[];this.stars=[];
  const add=(type,count)=>{for(let i=0;i<count;i++){const depth=rnd(),x=rnd()*w,y=rnd()*h,p={type,x,y,depth,phase:rnd()*6.28,spin:rnd()*4-2};if(type==='rain'){p.len=weatherMix(7,this.night?43:53,depth)*(0.65+rnd()*.7);p.v=weatherMix(260,1050,depth);p.drift=weatherMix(-95,-310,depth);p.size=weatherMix(.35,this.night?1.5:2.0,depth);p.alpha=weatherMix(.10,.48,depth)*(this.night?1.18:1.55);}
    if(type==='snow'){p.size=weatherMix(.9,5.4,depth*depth)*(0.6+rnd()*.8);p.v=weatherMix(25,112,depth);p.drift=weatherMix(-18,20,rnd());p.alpha=weatherMix(.3,.88,depth);}
    if(type==='hail'){p.size=weatherMix(1.0,3.8,depth);p.v=weatherMix(310,820,depth);p.drift=-90-depth*130;p.alpha=.45+depth*.45;}
    this.particles.push(p);}};
  add('rain',Math.round((this.profile.rain||0)*(this.night?1:1.38)));add('snow',this.profile.snow||0);add('hail',this.profile.hail||0);
  if(this.profile.cloud||this.profile.fog){const mist=!!this.profile.fog;const count=mist?5:3;
   for(let i=0;i<count;i++){this.clouds.push({texture:weatherTexture(2718+i*3141,mist?'mist':this.profile.storm?'storm':'cloud'),x:w*(-.65+i*.48),y:mist?h*(.36+i*.1):h*(-.17+i*.035),width:w*(mist?1.35:1.15),height:h*(mist?.52:.47),speed:((mist?4:6)+(i+1)*3)*(this.profile.wind?2.45:1),opacity:mist?.59:.70});}}
  if(this.profile.wind){
    for(let i=0;i<38;i++){const depth=.15+rnd()*.85;this.leaves.push({x:rnd()*w,y:h*(.18+.71*rnd()),v:125+depth*260,size:2.3+depth*5.2,phase:rnd()*6.28,alpha:.38+depth*.45,spin:-3+rnd()*6,depth,color:i%3});}
    for(let i=0;i<24;i++)this.gusts.push({x:rnd()*(w+240)-120,y:h*(.18+.72*rnd()),v:140+rnd()*200,length:75+rnd()*150,depth:.3+rnd()*.7,phase:rnd()*6.28,alpha:.36+rnd()*.39});
  }
  if(this.profile.stars){for(let i=0;i<30;i++)this.stars.push({x:rnd()*w,y:rnd()*h*.24,size:.35+rnd()*.85,alpha:.10+rnd()*.38,phase:rnd()*6.28});}
  this.sky=null;try{const p=JSON.parse(this.getAttribute('sky')||'null');if(Array.isArray(p)&&p.length>=3&&p.length<=32&&p.every(q=>Array.isArray(q)&&q.length===2&&q.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))this.sky=p;}catch{}
  // Feather the skyline, so procedural clouds merge with the existing photograph.
  if(this.profile.cloud){this.cloudLayer=document.createElement('canvas');this.cloudLayer.width=w;this.cloudLayer.height=h;this.cloudMask=document.createElement('canvas');this.cloudMask.width=w;this.cloudMask.height=h;const m=this.cloudMask.getContext('2d');m.fillStyle='#fff';if(this.sky){m.filter='blur(8px)';m.beginPath();this.sky.forEach(([x,y],i)=>i?m.lineTo(w*x,h*y):m.moveTo(w*x,h*y));m.closePath();m.fill();m.filter='none';}else{const g=m.createLinearGradient(0,0,0,h*.36);g.addColorStop(0,'#fff');g.addColorStop(.58,'#fff');g.addColorStop(1,'#ffffff00');m.fillStyle=g;m.fillRect(0,0,w,h*.36);}}else{this.cloudLayer=null;this.cloudMask=null;}
  this._schedule();
 }
 _clipSky(ctx,w,h){ctx.beginPath();if(this.sky){this.sky.forEach(([x,y],i)=>i?ctx.lineTo(w*x,h*y):ctx.moveTo(w*x,h*y));ctx.closePath();}else{ctx.rect(0,0,w,h*.34);}ctx.clip();}
 _draw(dt){
  const c=this.ctx;if(!c)return;const w=this.canvas.width,h=this.canvas.height,P=this.profile||{},t=this.elapsed||0,night=this.night;c.clearRect(0,0,w,h);
  if(P.dark){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(24,43,64,'+P.dark+')');g.addColorStop(.55,'rgba(36,55,72,'+P.dark*.62+')');g.addColorStop(1,'rgba(20,40,57,'+P.dark*.25+')');c.fillStyle=g;c.fillRect(0,0,w,h);}
  if(P.cloud||P.fog){
   const skyLayer=P.cloud&&this.cloudLayer?this.cloudLayer.getContext('2d'):c;skyLayer.save();if(skyLayer!==c)skyLayer.clearRect(0,0,w,h);
   for(const layer of this.clouds){const x=((layer.x+t*layer.speed+w*2.7)%(w*2.7))-w*.75;const y=layer.y+Math.sin(t*.09+layer.speed)*h*.014;skyLayer.globalAlpha=layer.opacity*(P.fog?1:P.cloud)*(night&&!P.fog?.57:1);skyLayer.drawImage(layer.texture,x,y,layer.width,layer.height);skyLayer.drawImage(layer.texture,x-w*1.35,y,layer.width,layer.height);skyLayer.drawImage(layer.texture,x+w*1.35,y,layer.width,layer.height);}
   skyLayer.restore();if(skyLayer!==c){skyLayer.globalCompositeOperation='destination-in';skyLayer.drawImage(this.cloudMask,0,0);skyLayer.globalCompositeOperation='source-over';c.drawImage(this.cloudLayer,0,0);}if(P.fog){const g=c.createLinearGradient(0,h*.25,0,h);g.addColorStop(0,'rgba(198,213,220,0)');g.addColorStop(.65,'rgba(198,213,220,.25)');g.addColorStop(1,'rgba(205,219,225,.43)');c.fillStyle=g;c.fillRect(0,h*.25,w,h*.75);}
  }
  if(P.sun){const x=w*.83,y=h*.04,r=w*.59;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,227,169,'+(.085+Math.sin(t*.28)*.013)+')');g.addColorStop(.6,'rgba(255,224,172,.018)');g.addColorStop(1,'rgba(255,224,172,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}
  if(P.stars){c.save();this._clipSky(c,w,h);for(const s of this.stars){c.globalAlpha=s.alpha*(.70+.30*Math.sin(t*.72+s.phase));c.fillStyle='#f4f6ff';c.beginPath();c.arc(s.x,s.y,s.size,0,6.283);c.fill();}c.restore();}
  if(P.ground){const g=c.createLinearGradient(0,h*.87,0,h);g.addColorStop(0,'rgba(130,183,220,0)');g.addColorStop(1,'rgba(154,199,230,'+P.ground*.13+')');c.fillStyle=g;c.fillRect(0,h*.87,w,h*.13);}
  // Slow, distant sky illumination only: no sharp full-screen flashes.
  if(P.storm){const cycle=(t+3)%18,flash=cycle>0&&cycle<1.6?Math.sin(Math.PI*cycle/1.6)*.16:0;if(flash>0){c.save();this._clipSky(c,w,h);const g=c.createRadialGradient(w*.62,h*.015,0,w*.62,h*.015,w*.38);g.addColorStop(0,'rgba(201,221,255,'+flash+')');g.addColorStop(1,'rgba(201,221,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);c.restore();}}
  for(const p of this.particles){
   const drift=p.type==='snow'?p.drift+Math.sin(t*(.7+p.depth)+p.phase)*(11+24*p.depth):p.drift+Math.sin(t*.85+p.phase)*18;
   p.x+=drift*dt;p.y+=p.v*dt;
   if(p.y>h+45){if(P.ground&&this.rnd()<.42&&this.splashes.length<42)this.splashes.push({x:((p.x%w)+w)%w,y:h*(.90+this.rnd()*.095),age:0,size:2+this.rnd()*7});p.y=-45-this.rnd()*70;p.x=this.rnd()*(w+160)-40;}
   if(p.x<-100)p.x=w+75;if(p.x>w+120)p.x=-75;
   if(p.type==='rain'){const dx=drift/p.v*p.len;c.lineCap='round';
    const trace=(ox=0,oy=0)=>{c.beginPath();c.moveTo(p.x-dx+ox,p.y-p.len+oy);c.lineTo(p.x+ox,p.y+oy);c.stroke();};
    if(!night){c.globalAlpha=p.alpha*.77;c.strokeStyle='#34495d';c.lineWidth=p.size+1.15;trace(.45,.30);}
    c.globalAlpha=p.alpha;c.strokeStyle=night?'#c5deff':'#f1f8ff';c.lineWidth=p.size;trace();}
   else if(p.type==='snow'){c.globalAlpha=p.alpha;c.fillStyle=night?'#f0f7ff':'#fff';const r=p.size;c.beginPath();c.ellipse(p.x,p.y,r,r*(.62+.25*Math.sin(t+p.phase)),p.phase+t*p.spin*.35,0,Math.PI*2);c.fill();if(p.depth>.78){c.globalAlpha=p.alpha*.17;c.beginPath();c.arc(p.x,p.y,r*1.9,0,6.283);c.fill();}}
   else {c.globalAlpha=p.alpha;c.fillStyle='#e7f2fe';c.beginPath();c.ellipse(p.x,p.y,p.size,p.size*.76,-.28,0,6.283);c.fill();c.globalAlpha=p.alpha*.4;c.fillStyle='#7fa0bf';c.beginPath();c.ellipse(p.x+.5,p.y+1,p.size*.45,p.size*.32,0,0,6.283);c.fill();}
  }
  c.globalAlpha=1;
  for(let i=this.splashes.length-1;i>=0;i--){const s=this.splashes[i];s.age+=dt;if(s.age>.52){this.splashes.splice(i,1);continue;}const e=s.age/.52;c.globalAlpha=(1-e)*(night?.37:.55);c.strokeStyle=night?'#e5f1ff':'#758c9e';c.lineWidth=night?.85:1.15;c.beginPath();c.ellipse(s.x,s.y,s.size*(.35+e),s.size*(.12+e*.32),0,0,6.283);c.stroke();if(e<.35){for(let j=0;j<3;j++){c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x+(j-1)*s.size*e,s.y-5*e);c.stroke();}}}
  // Air streams appear as intermittent tapered, curved wisps, not precipitation.
  for(const g of this.gusts){const gust=.80+Math.sin(t*1.25+g.phase)*.20;g.x+=g.v*gust*dt;g.y+=Math.sin(t*1.7+g.phase)*12*dt;if(g.x>w+g.length+20){g.x=-30;g.y=h*(.18+this.rnd()*.72);}
    const x=g.x,y=g.y,L=g.length,dy=Math.sin(t*1.6+g.phase)*10;
    const curve=(shift=0)=>{c.beginPath();c.moveTo(x-L,y+dy+shift);c.bezierCurveTo(x-L*.72,y-dy*.7+shift,x-L*.28,y+dy*.5+shift,x,y-dy*.25+shift);c.stroke();};
    c.save();const fade=c.createLinearGradient(x-L,y,x,y);fade.addColorStop(0,'rgba(200,218,227,0)');fade.addColorStop(.6,night?'rgba(225,240,255,.82)':'rgba(62,84,108,.70)');fade.addColorStop(1,'rgba(200,218,227,0)');c.globalAlpha=g.alpha*gust;c.strokeStyle=fade;c.lineWidth=1.4+g.depth*1.9;c.lineCap='round';curve();if(!night){const shine=c.createLinearGradient(x-L,y,x,y);shine.addColorStop(0,'rgba(250,254,255,0)');shine.addColorStop(.6,'rgba(250,254,255,.84)');shine.addColorStop(1,'rgba(250,254,255,0)');c.strokeStyle=shine;c.lineWidth=1.15;curve(-1.1);}c.restore();
  }
  for(const l of this.leaves){const gust=.78+.22*Math.sin(t*1.6+l.phase);l.x+=l.v*gust*dt;l.y+=Math.sin(t*2.7+l.phase)*(20+30*l.depth)*dt;if(l.x>w+24){l.x=-24;l.y=h*(.18+this.rnd()*.71);}c.save();c.translate(l.x,l.y);c.rotate(l.phase+t*l.spin+Math.sin(t*2+l.phase)*.8);const flip=.42+.58*Math.abs(Math.sin(t*3+l.phase));c.scale(1,flip);const S=l.size;c.globalAlpha=l.alpha;c.beginPath();c.moveTo(-S,0);c.bezierCurveTo(-S*.40,-S*.70,S*.55,-S*.64,S,0);c.bezierCurveTo(S*.48,S*.58,-S*.45,S*.72,-S,0);c.closePath();c.fillStyle=(night?['#c4a06a','#bc7b46','#a5ac6d']:['#96743e','#bd7939','#6c8139'])[l.color];c.fill();c.strokeStyle=night?'rgba(235,211,167,.50)':'rgba(53,42,19,.65)';c.lineWidth=.65;c.stroke();c.beginPath();c.moveTo(-S*.72,0);c.lineTo(S*.75,0);c.stroke();c.restore();
  }
  c.globalAlpha=1;
 }
}
if(!customElements.get('mirador-weather-scene'))customElements.define('mirador-weather-scene',MiradorWeatherScene);

export function climateActions(item,states={}){return [['action_1h','1 hora'],['action_2h','2 horas'],['action_off','Apagar']].filter(([key])=>validId(item[key])&&/^(script|button)\./.test(item[key])).map(([key,label])=>({id:item[key],label,enabled:!!known(states[item[key]])}));}
const temp=s=>known(s)&&['°C','°F','K'].includes(s.attributes?.unit_of_measurement)?numeric(s):null;
export function tankModel(c,states){const p=states[c.percent],l=states[c.liters],cap=Number(c.capacity);let pct=p?.attributes?.unit_of_measurement==='%'?numeric(p):null;let liters=['L','l','liters','litres'].includes(l?.attributes?.unit_of_measurement)?numeric(l):null;if(liters!==null&&liters<0)liters=null;if(pct===null&&liters!==null&&cap>0)pct=liters/cap*100;if(pct!==null&&(pct<0||pct>100))pct=null;return {pct,liters};}
export function tankSeverity(pct,config={}){
 if(!Number.isFinite(pct)||pct<0||pct>100)return 'unknown';
 if(config.level_colors===false)return 'fixed';
 const val=(v,def)=>v!==undefined&&v!==null&&String(v).trim()!==''?Number(v):def;
 let w=val(config.warning_percent,20),l=val(config.low_percent,10),c=val(config.critical_percent,5);
 if(!(c>=0&&c<l&&l<w&&w<=100)){w=20;l=10;c=5;}
 return pct<c?'critical':pct<l?'low':pct<w?'warning':'normal';
}
const TANK_LABELS={normal:'Nivel normal',warning:'Reserva',low:'Nivel bajo',critical:'Nivel crítico',unknown:'Sin lectura válida',fixed:'Nivel del depósito'};
const runningStateValues=['on','active','running','printing','playing','cleaning','washing','drying','heating','cooling'];
const runningActions=['heating','cooling','drying','fan','fan_only'];
function runningPower(i,states){
 const id=validId(i.power_sensor)?i.power_sensor:i.entity;
 const value=power(states[id]);
 return {id,value:value!==null&&value>=0?value:null};
}
function thresholdConfigured(i){return i.power_threshold!==undefined&&i.power_threshold!==null&&String(i.power_threshold).trim()!=='';}
function runningActive(i,states){
 const x=states[i.entity];
 if(thresholdConfigured(i)){
  const threshold=Number(i.power_threshold),v=runningPower(i,states).value;
  return known(x)&&Number.isFinite(threshold)&&threshold>=0&&v!==null&&v>threshold;
 }
 if(!known(x))return false;
 if(typeof i.active_state==='string'&&i.active_state.trim())return x.state===i.active_state.trim();
 return runningStateValues.includes(x.state)||runningActions.includes(x.attributes?.hvac_action);
}
export function activeSummary(items,states={},lightsOnly=false){
 return (Array.isArray(items)?items:[]).filter(i=>i&&validId(i.entity)&&(!lightsOnly||i.entity.startsWith('light.'))).filter(i=>lightsOnly?known(states[i.entity])&&states[i.entity].state==='on':runningActive(i,states));
}
const activityLabels={on:'Encendido',active:'Activo',running:'En funcionamiento',printing:'Imprimiendo',playing:'Reproduciendo',cleaning:'Limpiando',washing:'Lavando',drying:'Secando',heating:'Calentando',cooling:'Enfriando',fan:'Ventilando',fan_only:'Ventilando'};
export function runningSummary(items,states={},now=Date.now()){
 const active=activeSummary(items,states),seen=new Set();let sum=0,measured=0;
 const rows=active.map(i=>{
  const x=states[i.entity],p=runningPower(i,states),action=x.attributes?.hvac_action;
  const byAttribute=!i.active_state?.trim?.()&&runningActions.includes(action);
  const label=i.status_label?.trim?.()||(thresholdConfigured(i)?'En funcionamiento':activityLabels[byAttribute?action:x.state]||x.state);
  const since=validId(i.started_at)?states[i.started_at]?.state:(!thresholdConfigured(i)&&!byAttribute?x.last_changed:null);
  const start=typeof since==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(since)?Date.parse(since):NaN;
  const elapsed=Number.isFinite(start)&&start<=now?Math.floor((now-start)/60000):null;
  if(p.value!==null&&!seen.has(p.id)){seen.add(p.id);sum+=p.value;measured++;}
  const domain=i.entity.split('.')[0];
  const icon=x.state==='printing'?'mdi:printer-3d':x.state==='cleaning'?'mdi:robot-vacuum':domain==='climate'?'mdi:thermostat':domain==='timer'?'mdi:timer-outline':domain==='switch'?'mdi:power-plug':thresholdConfigured(i)?'mdi:flash':'mdi:check-circle-outline';
  return {entity:i.entity,name:named(i,x),label,power:p.value,elapsed,icon};
 });
 return {rows,total:measured?sum:null,measured};
}
function runningDuration(min){return min<1?'Menos de 1 min':min<60?min+' min':min<1440?Math.floor(min/60)+' h '+(min%60)+' min':Math.floor(min/1440)+' d '+Math.floor(min%1440/60)+' h';}
function runningMarkup(rows,total,measured){
 if(!rows.length)return '<p class="empty">Nada en marcha</p>';
 return '<div class="summarychips running-list">'+rows.map(r=>{const elapsed=r.elapsed!==null?runningDuration(r.elapsed):'',watts=r.power!==null?reading(Math.round(r.power),'W'):'',description=[r.name,r.label,elapsed,watts].filter(Boolean).join(' · ');return `<button type="button" class="summarychip running-row" data-info="${esc(r.entity)}" title="${esc(description)}" aria-label="${esc(description)}"><ha-icon icon="${esc(r.icon)}"></ha-icon><strong class="running-name">${esc(r.name)}</strong>${elapsed?'<small class="running-time">'+esc(elapsed)+'</small>':''}${watts?'<strong class="running-watts">'+esc(watts)+'</strong>':''}</button>`;}).join('')+`<div class="running-total"><span>${rows.length} ${rows.length===1?'equipo':'equipos'}${total!==null?' · '+(measured===rows.length?'Potencia total':'Potencia medida'):''}</span>${total!==null?'<strong>'+esc(reading(Math.round(total),'W'))+'</strong>':''}</div></div>`;
}
const named=(item,s)=>item.name||s?.attributes?.friendly_name||item.entity||'';
export function climateAverage(config,states={}){
 const unitOf=s=>s?.attributes?.unit_of_measurement;
 const convert=(v,from,to)=>{if(v===null||!['°C','°F','K'].includes(from)||!['°C','°F','K'].includes(to))return null;const c=from==='°F'?(v-32)*5/9:from==='K'?v-273.15:v;return to==='°F'?c*9/5+32:to==='K'?c+273.15:c;};
 const average=states[config.average], unit=['°C','°F','K'].includes(unitOf(average))?unitOf(average):'°C';
 const direct=temp(average);
 if(direct!==null)return {value:direct,unit,source:'',configured:1,available:1};
 const selected=[...new Set((config.items||[]).filter(i=>i.average_room===true&&validId(i.entity)).map(i=>i.entity))];
 const vals=selected.map(id=>convert(temp(states[id]),unitOf(states[id]),unit)).filter(v=>v!==null);
 return {value:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,unit,source:vals.length?'Media de '+vals.length+' de '+selected.length+' estancias':'',configured:selected.length,available:vals.length};
}
export function climateSystem(item,state){
 if(item.role==='sensor')return false;if(item.role==='heating'||item.role==='air')return true;
 return /^(climate|script)\./.test(item.entity)||Boolean(item.action_1h||item.action_2h||item.action_off);
}
function climateRole(i){return i.role==='heating'||i.role==='air'?i.role:i.art==='1-0'||i.action_1h||i.action_2h?'heating':'air';}
function climateStatus(v){
 if(!known(v))return 'No disponible';
 const actions={heating:'Calentando',cooling:'Enfriando',drying:'Deshumidificando',fan:'Ventilando',idle:'En espera',off:'Apagado',heat:'Calefacción',cool:'Refrigeración',auto:'Automático',heat_cool:'Automático',on:'Activo'};
 return actions[v.attributes?.hvac_action]||actions[v.state]||v.state;
}
function climateTimer(v){if(!known(v))return 'No disponible';if(v.state==='idle')return 'Inactivo';if(v.state==='paused')return 'En pausa'+(v.attributes?.remaining?' · '+v.attributes.remaining:'');if(v.state==='active'){const end=Date.parse(v.attributes?.finishes_at);if(Number.isFinite(end)){const min=Math.max(0,Math.ceil((end-Date.now())/60000));return 'Activo · '+(min>=60?Math.floor(min/60)+' h ':'')+min%60+' min';}return 'Activo';}return v.state;}
function climateMarkup(c,items,states,hass){
 const avg=climateAverage(c,states),systems=items.filter(i=>climateSystem(i,states[i.entity])),sensors=items.filter(i=>!climateSystem(i,states[i.entity]));
 const average=validId(c.average)||avg.configured?'<div class="climate-average"><div><b>Temperatura media de la casa</b>'+(avg.source?'<small>'+esc(avg.source)+'</small>':'')+'</div><strong>'+esc(reading(avg.value,avg.unit))+'</strong></div>':'';
 const cards=systems.map(i=>{const v=states[i.entity],a=v?.attributes||{},role=climateRole(i),unit=a.temperature_unit||hass?.config?.unit_system?.temperature||'°C';
 const art=ART[i.art|| (role==='heating'?'1-0':'1-1')],custom=imgTag(i.image),background=art?'<div class="climate-picture atlas-climate" data-art="'+esc(i.art||(role==='heating'?'1-0':'1-1'))+'" style="background-image:url(&quot;'+esc(art.url)+'&quot;);background-size:'+art.cols*100+'% '+(art.rows===1?'auto':art.rows*100+'%')+';background-position:'+(art.cols===1?0:art.i%art.cols/(art.cols-1)*100)+'% '+(art.rows===1?(role==='heating'?66:22):Math.floor(art.i/art.cols)/(art.rows-1)*100)+'%"></div>':'';
 const val=[climateStatus(v)];if(known(v)&&Number.isFinite(a.current_temperature))val.push('Actual '+reading(a.current_temperature,unit));if(known(v)&&Number.isFinite(a.temperature))val.push('Objetivo '+reading(a.temperature,unit));
 const actions=climateActions(i,states);
 return '<section class="climate-unit" data-system="'+role+'">'+(custom?'<div class="climate-picture">'+custom+'</div>':background||'<div class="climate-picture"><ha-icon icon="mdi:'+(role==='heating'?'radiator':'air-conditioner')+'"></ha-icon></div>')+'<div class="climate-body"><div class="climate-heading"><h3>'+esc(named(i,v))+'</h3>'+infoBtn(i.entity,'Ajustar')+'</div><p>'+esc(val.join(' · '))+'</p>'+(validId(i.timer)?'<p>Temporizador · '+esc(climateTimer(states[i.timer]))+'</p>':'')+(actions.length?'<div class="quick climate-quick">'+actions.map(a=>'<button data-script="'+esc(a.id)+'" '+(a.enabled?'':'disabled')+'>'+esc(a.label)+'</button>').join('')+'</div>':'')+'</div></section>';}).join('');
 const groups=[...new Set(sensors.map(i=>i.group||'Temperaturas'))];
 return '<div class="climate-dock">'+average+cards+groups.map(g=>'<section class="temperature-section"><h3>'+esc(g)+'</h3><div class="temperature-grid">'+sensors.filter(i=>(i.group||'Temperaturas')===g).map(i=>{const v=states[i.entity];return '<button class="temperature-tile" data-info="'+esc(i.entity)+'" '+(!v?'disabled':'')+'><span>'+esc(named(i,v))+'</span><strong>'+esc(reading(temp(v),v?.attributes?.unit_of_measurement||'°C'))+'</strong></button>';}).join('')+'</div></section>').join('')+'</div>';
}

const modCSS=`
.camera-tools[hidden],.camera-tools button[hidden]{display:none!important}.camera-tools{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin:0 0 6px;font-size:12px}.camera-tools button{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;border:1px solid var(--divider-color,#8885);background:var(--card-background-color,transparent);color:var(--primary-text-color);cursor:pointer}.camera-tools ha-icon{--mdc-icon-size:16px}.camera-tools span{color:var(--secondary-text-color);font-size:11px}
.summarychips{display:flex;flex-wrap:wrap;gap:7px}.summarychip{display:flex;align-items:center;gap:6px;border:1px solid var(--edge);border-radius:20px;padding:8px 11px;color:inherit;background:color-mix(in srgb,var(--surface),var(--accent) 10%);cursor:pointer;font:inherit}.summarychip ha-icon{--mdc-icon-size:16px;color:var(--accent)}.summarychip[data-off]{background:color-mix(in srgb,var(--surface),#e9ad52 18%)}.summarychip[data-off] ha-icon{color:#e9ad52}.summarychip:focus-visible{outline:2px solid var(--accent)}
.running-list{display:grid;grid-template-columns:minmax(0,1fr);gap:5px}.summarychip.running-row{width:100%;border-radius:9px;text-align:left;min-height:30px;padding:4px 8px;display:flex;flex-wrap:nowrap;gap:6px;white-space:nowrap}.running-row ha-icon{flex:none}.running-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.running-time{flex:none;white-space:nowrap;opacity:.82;font-size:11px;font-variant-numeric:tabular-nums}.running-watts{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--primary-text-color)}.running-total{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:5px 3px 0;border-top:1px solid var(--edge);font-size:11px}

:host{display:block;color:var(--primary-text-color,#eaf1f7);font:14px/1.35 system-ui,sans-serif;--surface:var(--ha-card-background,var(--card-background-color,#141b23));--muted:var(--secondary-text-color,#9ba9b7);--edge:var(--divider-color,#8899aa40);--accent:var(--primary-color,#53aee6)}*{box-sizing:border-box}ha-card{display:block;background:var(--surface);border:1px solid var(--ha-card-border-color,var(--edge));border-radius:var(--ha-card-border-radius,17px);padding:13px;overflow:hidden}h2{font-size:17px;margin:0 0 11px}h3{font-size:12px;margin:14px 0 7px;color:var(--muted)}p{margin:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:8px}.tile{position:relative;display:grid;grid-template-rows:1fr auto;min-height:110px;overflow:hidden;background:color-mix(in srgb,var(--surface),var(--accent) 5%);border:1px solid var(--edge);border-radius:12px;color:inherit;text-align:center;padding:0;cursor:pointer;font:inherit}.tile[data-active=true]{border-color:var(--light,#f5bd5c);box-shadow:inset 0 0 30px color-mix(in srgb,var(--light,#f5bd5c),transparent 65%)}.visual{min-height:80px;display:grid;place-items:center;position:relative;overflow:hidden}.visual .atlas{position:absolute;inset:0;background-repeat:no-repeat}.visual img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover}.visual ha-icon{--mdc-icon-size:39px;color:var(--muted)}[data-active=true] .visual ha-icon{color:var(--light,#f5bd5c);filter:drop-shadow(0 0 10px var(--light,#f5bd5c))}.light .visual img,.light .visual .atlas{filter:brightness(.5) saturate(.55)}.light[data-active=true] .visual img,.light[data-active=true] .visual .atlas{filter:brightness(1.05) saturate(1.25)}.light[data-active=true] .visual:after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,color-mix(in srgb,var(--light,#f5bd5c),transparent 55%),transparent 74%);pointer-events:none}.caption{position:relative;z-index:1;padding:8px 5px;font-weight:650;overflow-wrap:anywhere}.light .caption{margin-top:-35px;background:linear-gradient(transparent,#000b);color:white;text-shadow:0 1px 3px #000}.details{font-size:21px;font-weight:750}.muted{color:var(--muted);font-size:12px}.facade{position:relative;aspect-ratio:16/9;background:color-mix(in srgb,var(--surface),#497ca0 17%);overflow:hidden;border-radius:12px;display:grid;place-items:center}.facade img{position:absolute;width:100%;height:100%;inset:0;object-fit:fill}.facade .overlay{pointer-events:none}.facade .overlay[hidden]{display:none!important}.facade button.pin{touch-action:manipulation;user-select:none;-webkit-touch-callout:none}.facade button.pin>ha-icon{pointer-events:none}.pin{position:absolute;transform:translate(-50%,-50%);z-index:4;border:1px solid #fff9;border-radius:24px;padding:5px 8px;font:600 11px system-ui;background:#182230dd;color:white;cursor:pointer;box-shadow:0 2px 6px #0007;max-width:65%;white-space:nowrap}.pin[data-active=true]{background:#c86b20;color:white;box-shadow:0 0 14px #fbbf24}.pin[data-known=false]{background:#606570} .atmosphere{position:absolute;inset:0;pointer-events:none;z-index:1}.atmosphere.night{background:linear-gradient(#17274088,#08112144)}.controlgroup{display:grid;grid-template-rows:1fr auto;gap:6px;min-width:0}.quick{display:flex;flex-wrap:wrap;gap:4px}.quick button{flex:1;min-width:max-content;border:1px solid var(--edge);background:var(--surface);color:var(--accent);border-radius:8px;padding:7px 5px;font:600 11px system-ui;cursor:pointer}.quick button:disabled{opacity:.45;cursor:default}.eventpreview{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#0b152080;border-radius:10px}.eventwrap{border:0;background:transparent;color:inherit;display:block;width:100%;padding:0;cursor:pointer}.weather{position:absolute;top:8px;left:8px;background:#172331c9;color:white;font-size:12px;border-radius:8px;padding:5px 8px;z-index:3;pointer-events:none}.tank{height:170px;max-width:300px;position:relative;border:3px solid var(--tank-edge,#9faab4);border-radius:36px 36px 24px 24px;overflow:hidden;margin:5px auto;background:var(--tank-bg,#6c768b25);display:grid;place-items:center}.liquid{position:absolute;bottom:0;left:0;right:0;background:linear-gradient(var(--tank-light,#edba4c),var(--tank-dark,#b87b2e));transition:height 1s,background .25s;opacity:.9}.liquid:before{content:'';position:absolute;top:-5px;height:12px;left:-15%;width:130%;background:var(--tank-wave,#ffe5a0);border-radius:50%;animation:slosh 4s ease-in-out infinite alternate}.tank>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tanktext{position:relative;z-index:1;text-align:center;color:#fff;text-shadow:0 1px 2px #17202c,0 0 3px #17202c;-webkit-text-stroke:.35px #17202c;paint-order:stroke fill;background:transparent;padding:0 4px;font-weight:650;font-variant-numeric:tabular-nums}.tanktext strong{font-size:31px;display:block;line-height:1.05;-webkit-text-stroke:.8px #17202c}.tanktext span{font-size:12px;line-height:1.2}
${customDecorCSS}

.tank[data-level=normal]{--tank-edge:#4cae82;--tank-bg:#4cae8218;--tank-light:#79db9e;--tank-dark:#268454;--tank-wave:#c1f4c9}
.tank[data-level=warning]{--tank-edge:#d6ad37;--tank-bg:#eac34c20;--tank-light:#f8df72;--tank-dark:#bf8b24;--tank-wave:#fff0ac}
.tank[data-level=low]{--tank-edge:#dc8538;--tank-bg:#e9823520;--tank-light:#ffb260;--tank-dark:#d46620;--tank-wave:#ffe0a6}
.tank[data-level=critical]{--tank-edge:#e05454;--tank-bg:#e0545420;--tank-light:#ff8580;--tank-dark:#ba303f;--tank-wave:#ffc5bd}
.tank[data-level=unknown]{--tank-edge:#8796a3;--tank-bg:#9aa8b21a}
.row{display:flex;align-items:center;justify-content:space-between;gap:6px;border-bottom:1px solid var(--edge);padding:8px 0}.row button,.info{font:inherit;background:var(--surface);color:var(--accent);border:1px solid var(--edge);padding:6px 9px;border-radius:8px;cursor:pointer}.row .name{flex:1}.row small{color:var(--muted)}.cameraframe{min-height:110px;border:1px solid var(--edge);border-radius:10px;overflow:hidden;display:grid;place-items:center}.empty{padding:25px;text-align:center;color:var(--muted)}button:focus-visible{outline:2px solid var(--accent)}@keyframes slosh{to{transform:translateX(10%) scaleY(.5)}}${motionRules(`.liquid:before{animation:none}.liquid{transition:none}`)}
ha-card{container-type:inline-size}
.climate-dock{display:flex;flex-wrap:wrap;gap:10px}
.climate-average,.temperature-section{flex:1 1 100%;min-width:0}
.climate-unit{flex:1 1 min(var(--climate-min,300px),100%)}
.climate-average{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--edge);border-radius:11px;background:color-mix(in srgb,var(--surface),var(--accent) 10%)}
.climate-average strong{font-size:clamp(23px,4cqi,31px);color:var(--accent);white-space:nowrap;line-height:1.15}
.climate-average small{display:block;color:var(--muted)}
.climate-unit{min-width:0;background:var(--surface);border:1px solid var(--edge);border-radius:12px;overflow:hidden}
.climate-picture{height:clamp(var(--climate-pic-min,118px),var(--climate-pic-height,19cqi),var(--climate-pic-max,188px));background-repeat:no-repeat;background-color:color-mix(in srgb,var(--surface),var(--accent) 6%);position:relative;display:grid;place-items:center}
.climate-picture img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover}.climate-picture ha-icon{--mdc-icon-size:58px;color:var(--accent)}
.climate-body{padding:9px 11px 11px}.climate-heading{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.climate-heading h3{margin:0;color:inherit;font-size:16px;font-weight:650}.climate-body p{color:var(--muted);font-size:12px;margin:4px 0 0}.climate-quick{margin-top:8px}.climate-quick button{flex:0 1 auto;padding:5px 10px}
.temperature-section h3{margin:2px 0 5px;color:var(--muted);font-size:12px}.temperature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(var(--temperature-min,122px),100%),1fr));gap:6px}
.temperature-tile{min-width:0;text-align:left;background:var(--surface);border:1px solid var(--edge);border-radius:9px;padding:7px 9px;color:inherit;font:inherit;cursor:pointer}.temperature-tile span,.temperature-tile strong{display:block;overflow-wrap:anywhere}.temperature-tile span{font-size:11px;color:var(--muted)}.temperature-tile strong{font-size:15px;font-variant-numeric:tabular-nums}


${integratedCardCSS}
 
/* Visual parity with the original dashboard; shared by standalone and integrated modules. */
.light.tile{width:100%;aspect-ratio:1.65;min-height:63px;max-height:123px;display:flex;align-items:flex-end;text-align:left;isolation:isolate;border-radius:11px}
.light .visual{position:absolute;inset:0;min-height:0;z-index:-1}
.light .visual .atlas{aspect-ratio:1;top:50%;bottom:auto;transform:translateY(-50%)}
.light .visual img,.light .visual .atlas{filter:grayscale(.85) brightness(.56)}
.light[data-active=true] .visual img,.light[data-active=true] .visual .atlas{filter:none}
.light .caption{width:100%;margin:0;padding:16px 7px 6px;display:flex;align-items:flex-end;justify-content:space-between;gap:4px;line-height:1.15;font-size:12px;background:linear-gradient(transparent,#101215ef);color:#fff8ee}
.light .caption .details{flex:none;padding:2px 4px;border-radius:6px;color:#fff4db;background:#1a1c20d9;font-size:10px;white-space:nowrap}
.light[data-active=true][data-rgb=true] .visual:after{background:radial-gradient(ellipse at 50% 40%,var(--light),color-mix(in srgb,var(--light),transparent 50%) 55%,transparent 100%);mix-blend-mode:color}
.light[data-active=true]{box-shadow:0 0 8px color-mix(in srgb,var(--light),transparent 55%)}
.lights-grid{--light-min:156px;grid-template-columns:repeat(auto-fit,minmax(min(var(--light-min),100%),1fr));gap:7px}
.lights-grid[data-light-density=small]{--light-min:100px}
.lights-grid[data-light-density=half]{--light-min:132px}
.lights-grid[data-light-density=large]{--light-min:170px}
.lights-grid[data-light-density=full]{--light-min:196px}
.lights-grid .light.tile{min-width:0}
.lights-grid .light .caption{overflow-wrap:normal;word-break:normal}
.lights-grid .light .caption .light-name{min-width:0;overflow-wrap:break-word}
.lights-grid[data-light-density=small] .light .caption:has(.details){display:grid;grid-template-columns:minmax(0,1fr);gap:1px;padding:8px 6px 4px;line-height:1.13}
.lights-grid[data-light-density=small] .light .caption .details{justify-self:end;padding:1px 3px}
.facade{border:1px solid var(--edge);border-radius:13px;aspect-ratio:3/2}.facade:has(img:not(.overlay)[src]){aspect-ratio:auto}.facade img:not(.overlay):not([src]){aspect-ratio:3/2}.facade img:not(.overlay){position:relative;display:block;width:100%;height:auto;object-fit:contain}
.pin{display:grid;place-items:center;width:34px;height:34px;max-width:none;padding:0;border-radius:50%;background:#213040d9}
.access-dialog{width:min(90vw,360px);max-width:90vw;border:1px solid var(--edge);border-radius:14px;padding:18px;color:inherit;background:var(--surface);font:inherit}.access-dialog h2{margin:0 0 10px;font-size:17px;font-weight:700;color:inherit}.access-dialog p{font-size:14px;color:inherit;margin:0 0 14px}.access-dialog::backdrop,.frigate-dialog::backdrop{background:#08090bc8}.access-actions{display:flex;gap:8px;justify-content:flex-start;flex-wrap:wrap}.access-actions button,.frigate-dialog button{border:1px solid var(--edge);border-radius:20px;background:var(--surface);color:inherit;font:inherit;padding:8px 12px;cursor:pointer}.access-actions button:disabled{opacity:.5;cursor:default}.access-dialog [data-garage-status][hidden]{display:none}.access-actions [data-confirm]{border-color:var(--accent);background:color-mix(in srgb,var(--surface),var(--accent) 18%);font-weight:650}
.frigate-event{display:flex;align-items:center;text-align:left;width:100%;gap:10px;padding:6px;border:1px solid var(--edge);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}.frigate-event:disabled{cursor:default}.frigate-event img[hidden]{display:none}.frigate-event img{width:88px;aspect-ratio:4/3;object-fit:cover;border-radius:7px}.frigate-event span{display:grid;min-width:0;gap:4px}.frigate-event time{font-size:11px;color:var(--muted)}.frigate-event ha-icon{color:var(--accent);margin-left:auto}.frigate-dialog{width:min(92vw,900px);max-height:92dvh;border:1px solid var(--edge);border-radius:14px;background:var(--surface);color:inherit;padding:16px;box-sizing:border-box}.frigate-dialog img{display:block;max-width:100%;max-height:70dvh;margin:12px auto;object-fit:contain}.frigate-dialog h2{font-size:17px;margin:0 0 8px}.consumption-wide{grid-column:1/-1}.consumption-note{font-size:11px;color:var(--muted);margin:0 4px}

.pin ha-icon{--mdc-icon-size:20px}.pin[data-active=true]{background:#e8a64d;color:#181d25;box-shadow:0 0 13px #fbbf24}
.consumption-layout{display:flex;flex-wrap:wrap;gap:8px}
.consumption-layout>section{flex:1 1 min(var(--consumption-min,320px),100%);min-width:0}
.consumption-layout>.consumption-wide{flex-basis:100%}
.consumption-group{min-width:0;padding:8px 10px 4px;border:1px solid var(--edge);border-radius:11px;background:var(--surface)}
.consumption-group h3{margin:0 0 4px}.power-bubbles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(var(--bubble-min,76px),100%),1fr));gap:8px;margin:9px 0 7px}
.power-bubble{min-width:0;display:grid;justify-items:center;align-content:start;gap:4px;padding:3px 1px;border:0;background:none;color:inherit;font:inherit;font-size:11px;text-align:center;cursor:pointer}
.power-circle{position:relative;display:grid;place-items:center;align-content:center;gap:2px;width:min(var(--bubble-size,72px),100%);aspect-ratio:1;border:1px solid var(--edge);border-radius:12%;overflow:hidden;background:color-mix(in srgb,var(--surface),var(--accent) 5%)}
.power-circle .atlas,.power-circle img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background-repeat:no-repeat;filter:saturate(.75) brightness(.75)}
.power-bubble>span:last-child{min-width:0;max-width:100%;overflow-wrap:anywhere}.power-circle strong{font-size:11px;z-index:1;white-space:nowrap}.power-circle.illustrated strong{position:absolute;bottom:4px;padding:2px 6px;border-radius:20px;background:#151d2bef;color:#fff}
[data-drawing=true] .power-circle{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent),transparent 65%)}
[data-drawing=true] .power-circle img,[data-drawing=true] .power-circle .atlas{filter:none}
.daily-reading{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:1;min-width:0;text-align:left}
.row .daily-reading{border:none;background:none;color:inherit;padding:3px 0;font-size:12px}.daily-reading span{color:var(--muted);overflow-wrap:anywhere}.daily-reading strong{white-space:nowrap}
.row .consumption-switch{width:34px;height:20px;padding:2px;border-radius:20px;display:grid;align-items:center;background:var(--surface)}
.consumption-switch::before{content:'';width:13px;height:13px;border-radius:50%;background:var(--muted)}
.consumption-switch[aria-checked=true]{justify-items:end;border-color:var(--accent);background:color-mix(in srgb,var(--surface),var(--accent) 22%)}
.consumption-switch[aria-checked=true]::before{background:var(--accent)}.consumption-switch:disabled{opacity:.5;cursor:default}
@container(min-width:900px){.consumption-layout>section.consumption-wide{flex-basis:var(--consumption-min,320px)}}
:host([data-mirador-overview]) ha-card>h2{font-size:12px;margin:0 0 6px}
:host([data-mirador-overview]) ha-card:has(.summarychips),:host([data-mirador-overview]) ha-card:has(.empty){padding:9px 10px!important;border:1px solid var(--edge)!important;border-radius:11px!important;background:color-mix(in srgb,var(--surface),var(--accent) 4%)!important}
:host([data-mirador-overview]) .summarychips{gap:4px}
:host([data-mirador-overview]) .summarychip{padding:3px 7px;min-height:26px;font-size:11px}:host([data-mirador-overview]) .summarychip.running-row{min-height:30px;padding:4px 8px;font-size:12px}
:host([data-mirador-overview]) .empty{padding:0;text-align:left;font-size:11px}
:host([data-mirador-overview]) .tank{width:130px;height:76px;margin:5px auto 10px;border:3px solid var(--tank-edge,#9faab4);border-radius:20px 20px 15px 15px;box-shadow:inset 0 0 0 2px #a5aebb80}
:host([data-mirador-overview]) .tanktext{padding:0 4px;background:transparent}
:host([data-mirador-overview]) .tanktext strong{font-size:20px}
:host([data-mirador-overview]) ha-card:has(.light) .grid{grid-template-columns:minmax(0,1fr)}
:host([data-mirador-overview]) .light.tile{aspect-ratio:1.9;max-height:110px}:host([data-mirador-overview]) .switch-tile .caption .details{background:none;font-size:12px}:host([data-mirador-overview]) ha-card:has(.switch-tile)>h2{display:none}

.tank-button{display:block;width:min(100%,128px);margin:0 auto;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:center;cursor:pointer}
.tank-assembly{display:block;position:relative;padding:6px 0}
.tank-assembly::before{content:"";position:absolute;top:2px;left:62%;width:18%;height:8px;border:1px solid #71818d;border-radius:4px 4px 0 0;background:#9aa8b2}
.tank-assembly::after{content:"";position:absolute;bottom:2px;left:16%;right:16%;height:8px;border-radius:0 0 5px 5px;background:#71818d}
.tank-assembly .tank,:host([data-mirador-overview]) .tank-assembly .tank{display:grid;place-items:center;position:relative;z-index:1;overflow:hidden;width:100%;height:70px;margin:0;border:2px solid var(--tank-edge,#83949f);border-radius:17px;background:var(--tank-bg,#9aa8b21a);box-shadow:inset 0 0 0 2px #71818d77}
.tank-assembly .tank::after{content:"";position:absolute;inset:5px 10px;border-radius:17px;background:repeating-linear-gradient(0deg,#a5b7c348 0 1px,transparent 1px 24.5%);pointer-events:none}
.tank-assembly .liquid{position:absolute;inset:auto 0 0;height:var(--fill,0%);overflow:hidden;background:linear-gradient(180deg,var(--tank-light,#f9c451),var(--tank-dark,#c77922));transition:height .7s ease;opacity:1}
.tank-assembly .liquid::before{content:"";position:absolute;top:0;left:-32px;width:calc(100% + 32px);height:9px;border-radius:0;background:radial-gradient(ellipse at 50% 0,var(--tank-wave,#ffe9ab) 0 51%,transparent 55%) 0 0/32px 8px repeat-x;animation:mirador-tank-wave 3s linear infinite}
@keyframes mirador-tank-wave{to{transform:translateX(32px)}}
.tank[data-empty-reading] .liquid{visibility:hidden}
.tank-assembly .tanktext{position:relative;z-index:2}
.tank-assembly .tanktext strong,:host([data-mirador-overview]) .tank-assembly .tanktext strong{font-size:19px;line-height:1.1}
.tank-assembly .tanktext span{display:block;font-size:11px;white-space:nowrap}
${motionRules(`.tank-assembly .liquid{transition:none}.tank-assembly .liquid::before{animation:none}`)}
.birdseye-frame{display:block;width:100%;overflow:hidden;border-radius:10px}.birdseye-frame:not(:has(advanced-camera-card)){display:none}.birdseye-frame:has(advanced-camera-card)+.camera-grid{display:none}

:host([data-mirador-density=small]){--temperature-min:95px;--climate-min:210px;--climate-pic-min:92px;--climate-pic-height:12cqi;--climate-pic-max:120px;--consumption-min:235px;--bubble-min:62px;--bubble-size:56px;--switch-min:100px}
:host([data-mirador-density=half]){--switch-min:126px}
:host([data-mirador-density=large]){--temperature-min:150px;--climate-min:350px;--climate-pic-max:210px;--consumption-min:365px;--bubble-min:88px;--bubble-size:82px;--switch-min:170px}
:host([data-mirador-density=full]){--temperature-min:174px;--climate-min:420px;--climate-pic-max:230px;--consumption-min:420px;--bubble-min:100px;--bubble-size:94px;--switch-min:196px}
:host([data-mirador-density]) .grid:has(.switch-tile){grid-template-columns:repeat(auto-fit,minmax(min(var(--switch-min,126px),100%),1fr))}
:host([data-mirador-density=small]) .climate-body{padding:7px 9px}
:host([data-mirador-density=small]) .temperature-tile{padding:5px 7px}
.camera-grid{display:grid;--camera-min:260px;grid-template-columns:repeat(auto-fit,minmax(min(var(--camera-min),100%),1fr));gap:8px;align-items:start}
.camera-grid[data-camera-size=compact]{--camera-min:180px}
.camera-grid[data-camera-size=large]{--camera-min:380px}
.camera-grid[data-camera-size=maximum]{grid-template-columns:minmax(0,1fr)}
.cameraframe{width:100%;min-width:0;place-items:stretch}.cameraframe>hui-picture-entity-card,.cameraframe>ha-card{display:block;width:100%;min-width:0}
:host([data-mirador-overview]) .cameraframe{aspect-ratio:16/9;min-height:0}
:host([data-mirador-overview]) .eventpreview{width:80px;aspect-ratio:4/3;object-fit:cover}
:host([data-mirador-overview]) .eventwrap{width:auto;text-align:left}
:host([data-mirador-overview]) ha-card:has(.eventwrap){padding:9px 10px!important;border:1px solid var(--edge)!important;border-radius:11px!important}

`;
const imgTag=(path,cls='')=>imagePath(path)?`<img alt="" class="${cls}" data-src="${esc(path)}">`:'';
const infoBtn=(id,label='Más información')=>validId(id)?`<button class="info" data-info="${esc(id)}">${esc(label)}</button>`:'';
// Local midnight in the timezone configured in Home Assistant, including DST.
export function consumptionDayStart(now,timeZone){
 const options={timeZone,year:'numeric',month:'2-digit',day:'2-digit'};
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',options).formatToParts(now).map(p=>[p.type,p.value]));
 const midnight=Date.UTC(+parts.year,+parts.month-1,+parts.day);
 const fmt=new Intl.DateTimeFormat('en',{timeZone,timeZoneName:'longOffset'});
 const offset=at=>{const m=fmt.formatToParts(new Date(at)).find(p=>p.type==='timeZoneName')?.value?.match(/GMT([+-])(\d{2}):(\d{2})/);return m?(m[1]==='-'?-1:1)*(+m[2]*60 + +m[3])*60000:0;};
 return new Date(midnight-offset(midnight-offset(midnight)));
}
export function dailyStatistic(rows,start){
 if(!Array.isArray(rows)||!rows.length||rows[0].start!==+start||!rows.every(r=>Number.isFinite(r.change)))return null;
 const n=rows.reduce((a,r)=>a+r.change,0);return n>=0?n:null;
}
export function frigateEvent(response,states={},timeZone,instance){
 try{const data=typeof response==='string'?JSON.parse(response):response,e=Array.isArray(data)?data[0]:null;
 if(!e||typeof e.id!=='string'||!e.id||typeof e.camera!=='string'||typeof e.label!=='string'||!Number.isFinite(e.start_time))return null;
 const label={person:'Persona',car:'Coche',dog:'Perro',cat:'Gato',bicycle:'Bicicleta'}[e.label]||e.label;
 const camera=Object.entries(states).find(([id,st])=>id.startsWith('camera.')&&st.attributes?.camera_name===e.camera&&(!instance||st.attributes?.client_id===instance))?.[1]?.attributes?.friendly_name||e.camera.replaceAll('_',' ');
 const date=new Date(e.start_time*1000);return {id:e.id,title:label+' · '+camera,time:new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone}).format(date)};
 }catch{return null;}
}
export function cameraGridSize(value){
 return ['original','large','maximum','compact'].includes(value)?value:'original';
}
export function cameraView(value){return value==='live'?'live':'auto';}
export function nativeBirdseye(id,st){return validId(id)&&id.startsWith('camera.')&&!!st&&(/(?:^|_)birdseye$/i.test(id.split('.')[1])||String(st.attributes?.camera_name||'').toLowerCase()==='birdseye');}
export function nativeBirdseyeChoices(states={}){return Object.keys(states||{}).filter(id=>nativeBirdseye(id,states[id])).sort();}
const CAMERA_VIEWS=[['auto','Automática · imagen actualizada'],['live','En directo · vídeo continuo']];
export function isFrigateCamera(id,st){const client=st?.attributes?.client_id;return validId(id)&&id.startsWith('camera.')&&typeof client==='string'&&!!client.trim()&&client!=='None';}
export function frigateCameraChoices(states={}){return Object.entries(states||{}).filter(([id,st])=>isFrigateCamera(id,st)).map(([id,st])=>({id,name:String(st.attributes?.friendly_name||id),available:known(st)})).sort((a,b)=>a.name.localeCompare(b.name,'es')||a.id.localeCompare(b.id));}
// State updates must not detach the card, images or the button under a finger.
const moduleActionKeys=['data-toggle','data-off','data-access','data-facade-overlay','data-info','data-script','data-camera','data-birdseye','data-camera-render','data-camera-retry','data-device','data-plan-entity','data-feedback','data-camera-status'];
function sameModuleNode(a,b){
 if(!a||a.nodeType!==b.nodeType||a.nodeName!==b.nodeName)return false;
 return a.nodeType!==1||(moduleActionKeys.every(k=>a.getAttribute(k)===b.getAttribute(k))&&(a.localName!=='img'||a.classList.contains('overlay')===b.classList.contains('overlay')));
}
export function patchModuleDOM(parent,desired){
 let node=parent.firstChild;
 for(const next of Array.from(desired.childNodes)){
  if(!sameModuleNode(node,next)){
   let match=node?.nextSibling;
   while(match&&!sameModuleNode(match,next))match=match.nextSibling;
   if(match){while(node!==match){const after=node.nextSibling;node.remove();node=after;}}
   else{parent.insertBefore(next,node);continue;}
  }
  if(node.nodeType===3||node.nodeType===8){if(node.nodeValue!==next.nodeValue)node.nodeValue=next.nodeValue;}
  else if(node.nodeType===1){
   const image=node.localName==='img'&&next.hasAttribute('data-src');
   for(const a of Array.from(node.attributes))if(!next.hasAttribute(a.name)&&!(image&&a.name==='src'))node.removeAttribute(a.name);
   for(const a of Array.from(next.attributes))if(node.getAttribute(a.name)!==a.value)node.setAttribute(a.name,a.value);
   if(!node.hasAttribute('data-feedback')&&!node.hasAttribute('data-camera-status')&&!((node.hasAttribute('data-camera')&&node.firstElementChild?.localName==='hui-picture-entity-card')||(node.hasAttribute('data-birdseye')&&node.firstElementChild?.localName==='advanced-camera-card')))patchModuleDOM(node,next);
  }
  node=node.nextSibling;
 }
 while(node){const after=node.nextSibling;node.remove();node=after;}
}
class ModuleCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this._sig='';this._media=new Map();this._accessBusy=new Map();this._daily=new Map();this._generation=0;this._bound=new WeakSet();this._cameraAvailability=new Map();this._cameraPending=null;this._cameraBackoff=0;this._cameraLegacyWait=new WeakSet();this._cameraHealth=new Map();this._cameraMessage='';this._cameraManual=false;}
 getCardSize(){return 4;}
 getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
 setConfig(c){if(this._c&&JSON.stringify(this._c)===JSON.stringify(c))return;this._generation++;if(this._cameraRetryTimer)clearTimeout(this._cameraRetryTimer);this._cameraRetryTimer=null;this._cameraPending=null;this._cameraBackoff=0;this._cameraAvailability.clear();this._cameraHealth.clear();this._cameraMessage='';this._cameraManual=false;this._daily.clear();this._statsAt=0;this._statsDay=null;this._statsRequest=null;this._eventAt=0;this._eventRequest=null;this._event=null;this._eventInstance=null;if(this.kind==='frigate')this.shadowRoot.innerHTML='';this._c={...c};setMotion(this,c.motion);this._sig='';this._update();}
 set hass(h){this._hass=h;if(this.kind==='cameras'){
  const connected=h?.connected!==false&&h?.connection?.connected!==false&&globalThis.navigator?.onLine!==false;
  const wasConnected=this._cameraConnected;this._cameraConnected=connected;
  for(const el of this.shadowRoot.querySelectorAll('[data-camera],[data-birdseye]')){
   const id=el.dataset.camera,available=id?!!known(h?.states?.[id])&&h.states[id].state!=='off':connected;
   const previous=id?this._cameraAvailability.get(id):undefined;if(id)this._cameraAvailability.set(id,available);
   if(connected&&(wasConnected===false||previous===false&&available)){this._cameraHealth.delete(el);this._resetCameraFrame(el);}
   if(['hui-picture-entity-card','advanced-camera-card'].includes(el.firstElementChild?.localName))el.firstElementChild.hass=h;
  }
 }this._update();if(this.kind==='facade')this._syncGarageDialog();if(this.kind==='cameras')this._cameras();}
 connectedCallback(){this._sig='';this._update();if(['frigate','consumption','running'].includes(this.kind))this._refreshTimer=setInterval(()=>this._update(),60000);
 if(this.kind==='cameras'&&!this.preview){this._cameraOnline=()=>{if(this._cameraConnected===false){this._cameraConnected=true;this._retryCameras();}};this._cameraOffline=()=>{this._cameraConnected=false;this._cameraStatus('Sin conexión');};this._cameraWatchTimer=setInterval(()=>this._watchCameraStreams(),5000);window.addEventListener?.('online',this._cameraOnline);window.addEventListener?.('offline',this._cameraOffline);}
 }
 disconnectedCallback(){clearInterval(this._refreshTimer);clearInterval(this._cameraWatchTimer);this._cameraHealth.clear();this._generation++;this._statsRequest=null;this._eventRequest=null;this._eventAt=0;if(this._cameraRetryTimer)clearTimeout(this._cameraRetryTimer);this._cameraRetryTimer=null;this._cameraPending=null;this._cameraBackoff=0;
 if(this._cameraOnline)window.removeEventListener?.('online',this._cameraOnline);if(this._cameraOffline)window.removeEventListener?.('offline',this._cameraOffline);
 }
 async _refreshStats(){
  if(!this.isConnected||this.preview||!this._hass?.callWS||this._statsRequest)return;
  const ids=[...new Set(this._items().filter(i=>i.role!=='reading'&&!validId(i.daily)&&validId(i.total)).map(i=>i.total))];if(!ids.length)return;
  const now=new Date();let start;try{start=consumptionDayStart(now,this._hass.config?.time_zone);}catch{return;}
  if(this._statsDay===+start&&Date.now()-this._statsAt<300000)return;
  if(this._statsDay!==+start){this._daily.clear();this._statsDay=+start;this._sig='';}
  this._statsAt=Date.now();const generation=this._generation,request=Symbol();this._statsRequest=request;
  try{const stats=await this._hass.callWS({type:'recorder/statistics_during_period',start_time:start.toISOString(),end_time:now.toISOString(),statistic_ids:ids,period:'5minute',types:['change'],units:{energy:'kWh'}});if(generation===this._generation)for(const id of ids)this._daily.set(id,dailyStatistic(stats?.[id],start));}catch{}finally{if(this._statsRequest===request){this._statsRequest=null;this._sig='';this._update();}}
 }
 async _frigateUrl(instance,id,kind){const hass=this._hass;const path='/api/frigate/'+encodeURIComponent(instance)+'/'+kind+'/'+encodeURIComponent(id);const signed=await hass.callWS({type:'auth/sign_path',path,expires:300});if(typeof signed?.path!=='string'||!signed.path.startsWith(path+'?'))throw Error('Ruta inválida');return hass.hassUrl?hass.hassUrl(signed.path):signed.path;}
 _frigateRender(){
  const root=this.shadowRoot,c=this._c;if(!root.querySelector('[data-frigate]')){root.innerHTML='<style>'+modCSS+'</style><ha-card><h2>'+esc(c.title??MODULES.frigate.name)+'</h2><button class="frigate-event" data-frigate disabled><img alt="" hidden><span><strong>Consultando Frigate…</strong><time></time></span><ha-icon icon="mdi:image-search-outline"></ha-icon></button></ha-card>';const b=root.querySelector('[data-frigate]');if(b)b.onclick=()=>this._showFrigate();}
  const b=root.querySelector('[data-frigate]');if(!b)return;const instance=this._hass?.states?.[c.frigate_camera]?.attributes?.client_id;
  if(!this.isConnected||!this._hass)return;
  if(this.preview){b.querySelector('strong').textContent='Ejemplo · Persona en el porche';return;}
  const reset=()=>{this._event=null;this._eventAt=0;this._eventRequest=null;b.disabled=true;b.removeAttribute('aria-label');b.querySelector('time').textContent='';const img=b.querySelector('img');img.onload=null;img.onerror=null;img.hidden=true;img.removeAttribute('src');};
  if(instance!==this._eventInstance){reset();this._eventInstance=instance;}
  if(!instance||instance==='None'){reset();b.querySelector('strong').textContent='Frigate no disponible';return;}
  if(this._eventRequest||Date.now()-this._eventAt<55000)return;
  this._eventAt=Date.now();const request=Symbol(),generation=this._generation;this._eventRequest=request;
  const current=()=>this._generation===generation&&this._eventRequest===request&&this._eventInstance===instance&&this.isConnected&&root.contains(b);
  (async()=>{try{const response=await this._hass.callWS({type:'frigate/events/get',instance_id:instance,limit:1});if(!current())return;const event=frigateEvent(response,this._hass.states,this._hass.config?.time_zone,instance);const image=b.querySelector('img');if(!event){this._event=null;b.disabled=true;b.querySelector('strong').textContent='Sin eventos recientes';b.querySelector('time').textContent='';image.hidden=true;image.removeAttribute('src');b.removeAttribute('aria-label');return;}
   const prior=this._event;this._event={...event,instance};b.disabled=false;b.querySelector('strong').textContent=event.title;b.querySelector('time').textContent=event.time;b.setAttribute('aria-label','Ver imagen · '+event.title+' · '+event.time);
   if(prior?.id!==event.id||image.hidden){image.hidden=true;const url=await this._frigateUrl(instance,event.id,'thumbnail');if(!current())return;image.onload=()=>{if(this._event?.id===event.id&&this._eventInstance===instance)image.hidden=false;};image.onerror=()=>{image.hidden=true;};image.src=url;}
  }catch{if(current()){if(!this._event)b.querySelector('strong').textContent='No se pudo consultar Frigate';else b.querySelector('time').textContent=this._event.time+' · Sin actualizar';}}finally{if(this._eventRequest===request)this._eventRequest=null;}})();
 }
 async _showFrigate(){
  const event=this._event,root=this.shadowRoot;if(!event||this.preview||root.querySelector('dialog[open]'))return;
  const dialog=document.createElement('dialog');dialog.className='frigate-dialog';dialog.setAttribute('aria-label','Imagen del último evento de Frigate');
  dialog.innerHTML='<h2>'+esc(event.title)+'</h2><p>'+esc(event.time)+'</p><p data-photo-status role="status">Cargando imagen…</p><div data-photo></div><button autofocus>Cerrar</button>';
  root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal();
  const status=dialog.querySelector('[data-photo-status]');for(const kind of ['snapshot','thumbnail']){if(!dialog.open)return;try{const image=new Image();image.alt='Imagen del evento de Frigate';image.src=await this._frigateUrl(event.instance,event.id,kind);await image.decode();if(!dialog.open)return;dialog.querySelector('[data-photo]').replaceChildren(image);status.textContent=kind==='thumbnail'?'Miniatura · captura completa no disponible':'';return;}catch{}}
  if(dialog.open)status.textContent='No se pudo cargar la imagen del evento.';
 }
 _info(id){if(this.preview||controlsLocked(this)||!this._hass?.states?.[id])return;this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));}
 _toggle(id){const s=this._hass?.states?.[id];if(this.preview||controlsLocked(this)||!known(s)||!['on','off'].includes(s.state)||! /^(light|switch)\./.test(id))return;this._hass.callService(id.split('.')[0],s.state==='on'?'turn_off':'turn_on',{entity_id:id});}
 async _script(id,label){if(this.preview||controlsLocked(this)||!known(this._hass?.states?.[id])||!validId(id)||!/^(script|button)\./.test(id))return;const domain=id.split('.')[0];if(!window.confirm('¿Ejecutar «'+label+'»?'))return;try{await this._hass.callService(domain,domain==='script'?'turn_on':'press',{entity_id:id});}catch{const el=this.shadowRoot.querySelector('[data-feedback]');if(el)el.textContent='No se pudo ejecutar el mando.';}}
 _syncGarageDialog(){
  const dialog=this.shadowRoot.querySelector('dialog[data-garage][open]');if(!dialog)return;
  const point=this._items()[Number(dialog.dataset.garage)],states=this._hass?.states||{};
  const confirm=dialog.querySelector('[data-confirm]'),status=dialog.querySelector('[data-garage-status]');
  const command=point&&point.access_mode==='garage_pulse'?facadeAccessCommand(point,states):null;
  const waiting=!!point&&((this._accessBusy.get(point.opener)||0)>Date.now()||states[point.opener]?.state==='on');
  confirm.disabled=this.preview||controlsLocked(this)||waiting||!command;
  status.textContent=waiting?'Esperando al relé…':command?'':'Mando no disponible';status.hidden=!status.textContent;
 }
 _accessDialog(index){
  if(this.preview||controlsLocked(this)||this.kind!=='facade')return;const point=this._items()[index];if(!point)return;
  const states=this._hass?.states||{},command=facadeAccessCommand(point,states),root=this.shadowRoot;
  if(root.querySelector('dialog[open]'))return;
  const name=named(point,states[point.entity]),busy=(this._accessBusy.get(point.opener)||0)>Date.now(),garage=point.access_mode==='garage_pulse';
  const dialog=document.createElement('dialog');dialog.className='access-dialog';dialog.setAttribute('aria-label',name);
  if(garage){
   dialog.dataset.garage=String(index);
   dialog.innerHTML='<h2>'+esc(name)+'</h2><p>¿Accionar la puerta? Un pulso para abrir, parar o cerrar. Comprueba visualmente el movimiento y el paso libre.</p><p data-garage-status role="status" hidden></p><div class="access-actions"><button type="button" data-cancel autofocus>Cancelar</button><button type="button" data-confirm>Confirmar</button></div>';
  }else{
   const prompt=busy?'Espera a que termine la orden anterior.':!command?'Mando no disponible o puerta en un estado que no permite esta orden.':'¿Confirmas que quieres abrir esta puerta?';
   dialog.innerHTML='<h2>'+esc(name)+'</h2><p>'+esc(prompt)+'</p><div class="access-actions"><button type="button" data-cancel autofocus>'+(command&&!busy?'Cancelar':'Cerrar ventana')+'</button>'+(command&&!busy?'<button type="button" data-confirm>Confirmar apertura</button>':'')+'</div>';
  }
  root.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  const confirm=dialog.querySelector('[data-confirm]');if(confirm)confirm.onclick=()=>{
   if(!dialog.open||!dialog.isConnected||confirm.disabled)return;
   const current=garage?facadeAccessCommand(point,this._hass?.states||{}):command;
   if(!current){if(garage)this._syncGarageDialog();return;}
   if((this._accessBusy.get(point.opener)||0)>Date.now()){if(garage)this._syncGarageDialog();return;}
   dialog.close();dialog.remove();void this._sendAccess(index,point,current);
  };
  dialog.showModal();if(garage)this._syncGarageDialog();
 }
 async _sendAccess(index,point,expected){
  if(this.preview||controlsLocked(this)||this.kind!=='facade'||!this.isConnected||!expected)return;
  const current=this._items()[index];if(current!==point||(this._accessBusy.get(point.opener)||0)>Date.now())return;
  const garage=point.access_mode==='garage_pulse',now=facadeAccessCommand(current,this._hass?.states||{});
  const matches=now&&(garage?now.domain===expected.domain&&now.service===expected.service&&now.entity===expected.entity:JSON.stringify(now)===JSON.stringify(expected));
  if(!matches){const el=this.shadowRoot.querySelector('[data-feedback]');if(el)el.textContent='Ha cambiado el estado del mando. Vuelve a pulsar para confirmar.';return;}
  this._accessBusy.set(point.opener,Infinity);if(garage)this._syncGarageDialog();
  try{await this._hass.callService(now.domain,now.service,{entity_id:now.entity});const el=this.shadowRoot.querySelector('[data-feedback]');if(el)el.textContent=garage?'Pulso enviado. Comprueba visualmente el movimiento.':'Orden de apertura enviada.';}
  catch{const el=this.shadowRoot.querySelector('[data-feedback]');if(el)el.textContent='No se pudo enviar la orden.';}
  finally{if(garage){this._accessBusy.delete(point.opener);this._syncGarageDialog();}else this._accessBusy.set(point.opener,Date.now()+5000);}
 }
 _items(){return (Array.isArray(this._c[MODULES[this.kind].list])?this._c[MODULES[this.kind].list]:[]).filter(i=>i&&validId(i.entity));}
 _update(){if(!this._c)return;if(this.kind==='frigate'){this._frigateRender();return;}if(this.kind==='consumption')void this._refreshStats();const c=this._c,states=this._hass?.states||{},items=this._items(),s=id=>states[id];const ids=[...Object.values(c).filter(validId),...items.flatMap(i=>Object.values(i).filter(validId)),...(Array.isArray(c.decorations)?c.decorations.map(d=>d?.entity).filter(validId):[])];const sig=this.kind==='cameras'?JSON.stringify([c,!!this._hass,s(c.event)?.state,s(c.event)?.attributes?.entity_picture,s(c.event_time)?.state]):JSON.stringify([dateKey(new Date()),this.kind==='running'?Math.floor(Date.now()/60000):null,...ids.map(id=>[id,s(id)?.state,s(id)?.attributes,this.kind==='running'?s(id)?.last_changed:null])]);if(sig===this._sig)return;this._sig=sig;const title=c.title??(this.kind==='cameras'&&!items.length&&validId(c.event)?'Último evento':MODULES[this.kind].name);let body='';
 const tile=(i,icon,value='',active=false,cls='',action='info')=>{const state=s(i.entity),rgb=state?.attributes?.rgb_color;const color=Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isFinite(n))?'rgb('+rgb.map(n=>Math.max(0,Math.min(255,n))).join(',')+')':'#f5bd5c';return `<button class="tile ${cls}" data-${action}="${esc(i.entity)}" data-active="${active}" data-rgb="${Array.isArray(rgb)&&rgb.length===3&&rgb.every(Number.isFinite)}" style="--light:${color}" aria-label="${esc(named(i,state))}"><span class="visual">${imgTag(active&&i.image_on?i.image_on:i.image)||artHtml(i.art)||`<ha-icon icon="${icon}"></ha-icon>`}</span><span class="caption">${cls==='light'?'<span class="light-name">'+esc(named(i,state))+'</span>':esc(named(i,state))}${value?'<span class="details">'+esc(value)+'</span>':''}</span></button>`;};
 if(this.kind==='facade'){const night=s(c.sun)?.state==='below_horizon';const src=night?c.image_night||c.image_day:c.image_day||c.image_night;const w=s(c.weather);const effect=c.weather_effects===false?'':weatherSceneMode(w,night);const weatherNames={sunny:'Soleado','clear-night':'Noche despejada',cloudy:'Nublado',partlycloudy:'Parcialmente nublado',rainy:'Lluvia',pouring:'Lluvia intensa',snowy:'Nieve',fog:'Niebla',lightning:'Tormenta','lightning-rainy':'Tormenta con lluvia',hail:'Granizo','snowy-rainy':'Aguanieve',windy:'Viento','windy-variant':'Viento y nubes'};body=`<div class="facade" data-period="${night?'night':'day'}">${imgTag(src)||'<p class="empty">Selecciona la imagen de tu casa.</p>'}${night&&!c.image_night?'<div class="atmosphere night" aria-hidden="true"></div>':''}${effect&&src?`<mirador-weather-scene effect="${effect}" period="${night?'night':'day'}" motion="${this.getAttribute('data-mirador-motion')||'auto'}" ${normalizeWeatherSky(c.weather_sky)?'sky="'+esc(JSON.stringify(c.weather_sky.map(([x,y])=>[x/100,y/100])))+'"':''} aria-hidden="true"></mirador-weather-scene>`:''}${known(w)?`<span class="weather">${esc(weatherNames[w.state]||w.state)} ${w.attributes?.temperature!=null?esc(w.attributes.temperature)+'°':''}</span>`:''}${items.map((i,index)=>{const source=night?i.open_night_image:i.open_day_image;return imagePath(source)?`<img alt="" class="overlay" data-facade-overlay="${index}" data-src="${esc(source)}" ${on(s(i.entity))?'':'hidden'} style="clip-path:${facadeClip(i)}">`:'';}).join('')}${items.map((i,index)=>{const state=s(i.entity),x=clamp(i.x),y=clamp(i.y),open=on(state);return `<button type="button" class="pin" ${['open_pulse','garage_pulse'].includes(i.access_mode)?'data-access="'+index+'" aria-haspopup="dialog"':'data-info="'+esc(i.entity)+'"'} data-active="${!!open}" data-known="${!!known(state)}" style="left:${x}%;top:${y}%" title="${esc(named(i,state))} · ${!known(state)?'Sin datos':open?'Abierto o activo':'Cerrado o inactivo'}" aria-label="${esc(named(i,state))} · ${!known(state)?'Sin datos':open?'Abierto o activo':'Cerrado o inactivo'}"><ha-icon icon="mdi:${i.entity.startsWith('light.')?'lightbulb':(/garaje|garage/i.test(named(i,state))?(open?'garage-open':'garage'):(open?'door-open':'door-closed'))}"></ha-icon></button>`;}).join('')}</div>`;}
 if(this.kind==='lights'){const visible=items.filter(i=>seasonal(i));const groups=[...new Set(visible.map(i=>i.group||''))];body=groups.map(g=>(g?`<h3>${esc(g)}</h3>`:'')+'<div class="grid lights-grid" data-light-density="'+(['small','half','large','full'].includes(c.light_density)?c.light_density:'auto')+'">'+visible.filter(i=>(i.group||'')===g).map(i=>{const t=s(i.temperature);return tile({...i,art:seasonalArt(i)},'mdi:lightbulb',temp(t)===null?'':reading(temp(t),t.attributes.unit_of_measurement),!!on(s(i.entity)),'light','toggle');}).join('')+'</div>').join('');}
 if(this.kind==='climate')body=climateMarkup(c,items,states,this._hass);
 if(this.kind==='consumption'){const devices=items.filter(i=>i.role!=='reading'),extra=items.filter(i=>i.role==='reading');const groups=[...new Set(devices.map(i=>i.group||'Otros consumos'))];const members=g=>devices.filter(i=>(i.group||'Otros consumos')===g);body='<div class="consumption-layout">'+groups.map(g=>`<section class="consumption-group consumption-wide"><h3>${esc(g)}</h3><div class="power-bubbles">${members(g).map(i=>{const state=s(i.entity),p=pos(power(state)),art=imgTag(i.image)||artHtml(i.art);return `<button class="power-bubble" data-info="${esc(i.entity)}" data-drawing="${p!==null&&p>5}"><span class="power-circle ${art?'illustrated':''}">${art||'<ha-icon icon="mdi:flash"></ha-icon>'}<strong>${watts(p)}</strong></span><span>${esc(named(i,state))}</span></button>`;}).join('')}</div></section>`).join('')+groups.map(g=>`<section class="consumption-group"><h3>Hoy · ${esc(g)}</h3>${members(g).map(i=>{const v=s(i.switch),available=known(v)&&['on','off'].includes(v.state);return `<div class="row"><button class="daily-reading" data-info="${esc(validId(i.daily)?i.daily:validId(i.total)?i.total:i.entity)}"><span>${esc(named(i,s(i.entity)))}</span><strong>${reading(validId(i.daily)?energy(s(i.daily)):this._daily.get(i.total)??null,'kWh')}</strong></button>${validId(i.switch)&&i.switch.startsWith('switch.')?`<button class="consumption-switch" role="switch" aria-label="Interruptor de ${esc(named(i,s(i.entity)))}" aria-checked="${available&&v.state==='on'}" data-toggle="${esc(i.switch)}" ${available?'':'disabled'}></button>`:''}</div>`;}).join('')}</section>`).join('')+(devices.some(i=>!validId(i.daily)&&validId(i.total))?'<p class="consumption-note consumption-wide">Los totales calculados utilizan las estadísticas de Home Assistant y pueden llevar unos minutos de retraso.</p>':'')+[...new Set(extra.map(i=>i.group||'Otros datos'))].map(g=>'<section class="consumption-group"><h3>'+esc(g)+'</h3>'+extra.filter(i=>(i.group||'Otros datos')===g).map(i=>{const st=s(i.entity);return '<div class="row"><button class="daily-reading" data-info="'+esc(i.entity)+'"><span>'+esc(named(i,st))+'</span><strong>'+esc(known(st)?(numeric(st)===null?st.state:new Intl.NumberFormat('es-ES',{maximumFractionDigits:4}).format(numeric(st)))+(st.attributes?.unit_of_measurement?' '+st.attributes.unit_of_measurement:''):'—')+'</strong></button></div>';}).join('')+'</section>').join('')+'</div>'; }
 if(this.kind==='running'){const summary=runningSummary(items,states);body=runningMarkup(summary.rows,summary.total,summary.measured);}
 if(this.kind==='active-lights'){const active=activeSummary(items,states,true);body=active.length?'<div class="summarychips">'+active.map(i=>`<button class="summarychip" data-off="${esc(i.entity)}"><ha-icon icon="mdi:lightbulb-on"></ha-icon>${esc(named(i,s(i.entity)))}</button>`).join('')+'</div>':'<p class="empty">Ninguna encendida</p>';}
 if(this.kind==='switches'){body='<div class="grid">'+items.filter(i=>/^(switch|light)\./.test(i.entity)).map(i=>tile(i,'mdi:power',known(s(i.entity))?(s(i.entity).state==='on'?'Activo':'Inactivo'):'No disponible',s(i.entity)?.state==='on','light switch-tile','toggle')).join('')+'</div>';}
 if(this.kind==='tank'){const {pct,liters}=tankModel(c,states),level=tankSeverity(pct,c),label=TANK_LABELS[level]+' · '+reading(pct,'%')+' · '+reading(liters,'L'),existing=this.shadowRoot.querySelector('.tank-assembly .tank');if(existing&&this._tankConfig===c){existing.dataset.level=level;existing.toggleAttribute('data-empty-reading',pct===null);existing.style.setProperty('--fill',(pct??0)+'%');existing.querySelector('strong').textContent=reading(pct,'%');existing.querySelector('.tanktext span').textContent=reading(liters,'L');existing.closest('button').setAttribute('aria-label',label);return;}this._tankConfig=c;body=`<button class="tank-button" type="button" data-info="${esc(c.percent||c.liters||'')}" aria-label="${esc(label)}"><span class="tank-assembly"><span class="tank" data-level="${level}" ${pct===null?'data-empty-reading':''} style="--fill:${pct??0}%">${imgTag(c.image)}<span class="liquid" aria-hidden="true"></span><span class="tanktext"><strong>${reading(pct,'%')}</strong><span>${reading(liters,'L')}</span></span></span></span></button>`;}

 if(this.kind==='cameras'){body=(items.length&&!this.preview?'<div class="camera-tools" hidden><button type="button" data-camera-retry hidden aria-label="Reconectar cámaras" title="Reconectar cámaras"><ha-icon icon="mdi:refresh"></ha-icon> Reconectar</button><span data-camera-status role="status"></span></div>':'')+(c.birdseye&&!controlsLocked(this)&&!items.some(i=>i.entity?.split('.')[1]==='birdseye'||nativeBirdseye(i.entity,this._hass?.states?.[i.entity]))?'<div class="birdseye-frame" data-birdseye data-camera-render="'+esc(JSON.stringify(items.map(i=>i.entity)))+'"></div>':'')+(items.length?'<div class="camera-grid" data-camera-size="'+cameraGridSize(c.camera_size)+'">'+items.map(i=>`<div class="cameraframe" data-camera="${esc(i.entity)}" data-camera-render="${esc(JSON.stringify([cameraView(c.camera_view),i.name||'']))}">${infoBtn(i.entity,named(i,s(i.entity)))}</div>`).join('')+'</div>':'')+(validId(c.event)?`${items.length?'<h3>Último evento</h3>':''}${validId(c.event_time)&&known(s(c.event_time))?`<p class="muted">${esc(s(c.event_time).state)}</p>`:''}${typeof s(c.event)?.attributes?.entity_picture==='string'&&/^\/api\/(image_proxy|camera_proxy|image\/serve)\//.test(s(c.event).attributes.entity_picture)?`<button class="eventwrap" data-info="${esc(c.event)}" aria-label="Ver última imagen"><img class="eventpreview" alt="Último evento" src="${esc(s(c.event).attributes.entity_picture)}"></button>`:infoBtn(c.event,'Ver última imagen')}`:'');}
 if(this.kind==='facade'&&Array.isArray(c.decorations)){const markup=c.decorations.slice(0,16).map(d=>decorationMarkup(d,states)).join('');if(markup)body=body.replace(/<\/div>$/, '<span class="custom-decorations">'+markup+'</span></div>');}
 
 const html=`<style>${modCSS}</style><ha-card>${title?'<h2>'+esc(title)+'</h2>':''}${body||'<p class="empty">Configura tus entidades.</p>'}<p class="muted" data-feedback role="status"></p></ha-card>`;
 const root=this.shadowRoot,stable=typeof document!=='undefined'&&root.querySelector('ha-card');
 if(stable){
  const next=document.createElement('template');next.innerHTML=html;patchModuleDOM(root.querySelector('ha-card'),next.content.querySelector('ha-card'));
 }else root.innerHTML=html;
 // Bind each live control once; retained controls preserve their hold timer and focus.
 const unbound=selector=>Array.from(root.querySelectorAll(selector)).filter(el=>!this._bound.has(el));

 for(const el of unbound('[data-camera-retry]')){el.addEventListener('click',()=>this._retryCameras());this._bound.add(el);}
 for(const el of unbound('[data-off]'))el.addEventListener('click',()=>{const id=el.dataset.off;if(!this.preview&&!controlsLocked(this)&&id.startsWith('light.')&&this._hass?.states?.[id]?.state==='on')this._hass.callService('light','turn_off',{entity_id:id});});
 for(const el of unbound('[data-access]')){el.addEventListener('contextmenu',ev=>ev.preventDefault());el.addEventListener('click',()=>this._accessDialog(Number(el.dataset.access)));}
 for(const el of unbound('[data-script]'))el.addEventListener('click',()=>this._script(el.dataset.script,el.textContent));
 for(const el of unbound('[data-info]'))el.addEventListener('click',()=>this._info(el.dataset.info));
 for(const el of unbound('[data-toggle]')){let timer,held=false;const cancel=()=>clearTimeout(timer);el.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;this._info(el.dataset.toggle);},550);});for(const ev of ['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,cancel);el.addEventListener('contextmenu',ev=>{ev.preventDefault();cancel();held=true;this._info(el.dataset.toggle);});el.addEventListener('click',()=>{if(!held){if(/^(light|switch)\./.test(el.dataset.toggle))this._toggle(el.dataset.toggle);else this._info(el.dataset.toggle);}held=false;});}
for(const el of root.querySelectorAll('[data-off],[data-access],[data-script],[data-info],[data-toggle]')){preventControl(this,el);this._bound.add(el);}
 this._images();if(this.kind==='cameras')this._cameras();
 }
 _images(){for(const el of this.shadowRoot.querySelectorAll('img[data-src]')){const path=el.dataset.src;if(!path.startsWith('media-source://')){if(el.getAttribute('src')!==path)el.src=path;continue;}if(!this._hass?.callWS)continue;if(!this._media.has(path))this._media.set(path,this._hass.callWS({type:'media_source/resolve_media',media_content_id:path}).then(r=>r.url).catch(()=>null));this._media.get(path).then(url=>{if(url&&el.isConnected&&el.dataset.src===path){const resolved=this._hass.hassUrl?this._hass.hassUrl(url):url;if(el.getAttribute('src')!==resolved)el.src=resolved;}});}}
 _cameraStatus(text,manual=false){this._cameraMessage=text;this._cameraManual=manual;this._renderCameraStatus();}
 _renderCameraStatus(){const root=this.shadowRoot,tools=root.querySelector('.camera-tools'),button=root.querySelector('[data-camera-retry]'),el=root.querySelector('[data-camera-status]');if(!tools||!button||!el)return;
  const offline=this._cameraConnected===false||this._hass?.connected===false||this._hass?.connection?.connected===false||globalThis.navigator?.onLine===false;
  const health=[...this._cameraHealth.entries()].filter(([frame])=>frame.isConnected).map(([,value])=>value);
  const manual=!offline&&(this._cameraManual||health.some(v=>v.manual));
  const text=offline?'Sin conexión':manual?'No se ha podido recuperar el vídeo':this._cameraMessage|| (health.some(v=>v.recovering)?'Recuperando vídeo…':'');
  if(el.textContent!==text)el.textContent=text;button.hidden=!manual;tools.hidden=!text&&!manual;
 }
 _watchCameraStreams(now=Date.now()){
  if(this.preview||!this.isConnected||!this._hass||document.hidden||this._cameraConnected===false||this._hass.connected===false||this._hass.connection?.connected===false||navigator.onLine===false)return;
  const frames=[...this.shadowRoot.querySelectorAll('[data-camera],[data-birdseye]')],visible=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<window.innerHeight&&r.right>0&&r.left<window.innerWidth;};
  for(const [frame] of this._cameraHealth)if(!frames.includes(frame))this._cameraHealth.delete(frame);
  // Inspect real media only through open shadow roots; do not infer an error from inaccessible or paused streams.
  const videos=(el)=>{const out=[];if(el.localName==='video')out.push(el);for(const child of el.children||[])out.push(...videos(child));if(el.shadowRoot)for(const child of el.shadowRoot.children)out.push(...videos(child));return out;};
  for(const frame of frames){
   if(!visible(frame)){this._cameraHealth.delete(frame);continue;}
   const prior=this._cameraHealth.get(frame),media=videos(frame);
   // HA may hide the failed video while presenting its own media error. A visible,
   // active healthy player takes precedence over obsolete hidden error elements.
   const video=media.find(v=>visible(v)&&!v.error&&!v.paused&&!v.ended&&!v.seeking)
    ||media.find(v=>visible(v)&&v.error)
    ||(frame.dataset.camera&&cameraView(this._c.camera_view)==='live'&&!media.some(v=>visible(v)&&!v.error)?media.find(v=>v.error):undefined);
   const state=this._hass.states?.[frame.dataset.camera],unavailable=state?.state==='unavailable';
   if(unavailable){
    const sample=prior?.unavailable?prior:{unavailable:true,since:now,attempts:0,recovering:true,manual:false};
    if(now-sample.since>=15000){sample.manual=true;sample.recovering=false;}
    this._cameraHealth.set(frame,sample);continue;
   }
   if(!video){
    if(prior?.recovering&&!prior.unavailable){if(now-prior.since>=25000){prior.manual=true;prior.recovering=false;}this._cameraHealth.set(frame,prior);}
    else if(!prior?.manual||prior.unavailable)this._cameraHealth.delete(frame);
    continue;
   }
   const time=Number(video.currentTime)||0,failed=!!video.error;
   if(prior?.video===video&&!failed&&time>prior.time+.05){this._cameraHealth.set(frame,{video,time,since:now,attempts:0,recovering:false,manual:false});continue;}
   const sample=prior&&!prior.unavailable?prior:{since:now,attempts:0,recovering:false,manual:false};
   if(sample.video!==video){sample.video=video;sample.since=now;}
   sample.time=time;
   if(!sample.manual&&(failed||now-sample.since>=15000)){
    if(sample.attempts<2){sample.attempts++;sample.recovering=true;sample.since=now;this._cameraHealth.set(frame,sample);this._resetCameraFrame(frame);this._cameras();continue;}
    sample.manual=true;sample.recovering=false;
   }
   this._cameraHealth.set(frame,sample);
  }
  this._renderCameraStatus();
 }
 _resetCameraFrame(el){if(!el)return;el.replaceChildren();if(el.dataset.camera)el.textContent='Conectando…';}
 _retryCameras(){if(this.preview||!this.isConnected)return;this._generation++;this._cameraPending=null;if(this._cameraRetryTimer)clearTimeout(this._cameraRetryTimer);this._cameraRetryTimer=null;this._cameraBackoff=0;this._cameraHealth.clear();for(const el of this.shadowRoot.querySelectorAll('[data-camera],[data-birdseye]'))this._resetCameraFrame(el);this._cameraStatus('Reconectando…');this._cameras();}
 _scheduleCameraRetry(){if(this._cameraRetryTimer||!this.isConnected)return;const delay=Math.min(30000,2000*2**Math.min(this._cameraBackoff++,4));this._cameraRetryTimer=setTimeout(()=>{this._cameraRetryTimer=null;this._cameras();},delay);this._cameraStatus('Reintentando conexión…',this._cameraBackoff>=2);}
 async _cameras(){
  if(this.preview||!this.isConnected||!this._hass)return;
  this._renderCameraStatus();
  if(this._hass.connected===false||this._hass.connection?.connected===false||globalThis.navigator?.onLine===false){this._cameraStatus('Sin conexión');return;}
  if(this._cameraPending||this._cameraRetryTimer)return;
  const bird=this.shadowRoot.querySelector('[data-birdseye]');
  if(bird&&customElements.get('advanced-camera-card')){if(bird.firstElementChild?.localName==='advanced-camera-card'){this._cameraStatus('');return;}try{const card=document.createElement('advanced-camera-card');card.setConfig(birdseyeConfig(this._items()));card.hass=this._hass;bird.replaceChildren(card);this._cameraStatus('');return;}catch{bird.replaceChildren();}}
  else if(bird&&!this._cameraLegacyWait.has(bird)){this._cameraLegacyWait.add(bird);customElements.whenDefined('advanced-camera-card').then(()=>{if(bird.isConnected&&this._c.birdseye)this._cameras();});}
  const frames=Array.from(this.shadowRoot.querySelectorAll('[data-camera]')).filter(el=>el.dataset.camera.startsWith('camera.')&&el.firstElementChild?.localName!=='hui-picture-entity-card');
  if(!frames.length){this._cameraBackoff=0;this._cameraStatus('');return;}
  if(!window.loadCardHelpers){this._scheduleCameraRetry();return;}
  const generation=this._generation,token={};this._cameraPending=token;let failed=false;
  try{const helpers=await window.loadCardHelpers();if(generation!==this._generation||!this.isConnected)return;
   for(const el of frames){if(!el.isConnected||el.firstElementChild?.localName==='hui-picture-entity-card')continue;
    try{const card=helpers.createCardElement({type:'picture-entity',entity:el.dataset.camera,name:this._items().find(i=>i.entity===el.dataset.camera)?.name,camera_view:cameraView(this._c.camera_view),aspect_ratio:'16:9',fit_mode:'contain',show_state:false,tap_action:{action:controlsLocked(this)?'none':'more-info'},hold_action:{action:'none'},double_tap_action:{action:'none'}});card.hass=this._hass;el.replaceChildren(card);}catch{el.textContent='No se pudo cargar la cámara';failed=true;}
   }
  }catch{failed=true;}
  finally{if(this._cameraPending===token){this._cameraPending=null;if(this.isConnected){if(failed)this._scheduleCameraRetry();else{this._cameraBackoff=0;this._cameraStatus('');if(generation!==this._generation)queueMicrotask(()=>this._cameras());}}}}
 }
}
export function editorDomains(kind,key){const k=key.split('.').pop();if(kind==='running'&&k==='power_sensor')return ['sensor','number','input_number'];if(kind==='running'&&k==='started_at')return ['sensor','input_datetime'];if(kind==='printer'){if(k==='power_switch')return ['switch'];if(k==='camera'||k==='camera_detail'||k==='thumbnail')return ['camera','image'];if(k==='led')return ['light'];if(k==='target'||k==='bed_target'||k==='chamber_target')return ['number','input_number','sensor'];return ['sensor','binary_sensor','number','input_number'];}if(k==='temperature'||k==='average'||k==='daily'||k==='total'||k==='percent'||k==='liters')return ['sensor','input_number','number'];if(k.startsWith('action_'))return ['script','button'];if(k==='timer')return ['timer'];if(k==='sun')return ['sun'];if(k==='weather')return ['weather'];if(k==='frigate_camera')return ['camera'];if(k==='event')return ['camera','image'];if(k==='event_time')return ['sensor','input_datetime'];if(k==='switch')return ['switch'];if(k==='opener')return ['button','switch'];if(k==='entity'&&kind==='facade'&&key.startsWith('decorations.'))return ['light','switch'];if(k==='entity'){if(['lights','active-lights'].includes(kind))return ['light'];if(kind==='switches')return ['switch','light'];if(kind==='cameras')return ['camera'];if(kind==='climate')return ['sensor','climate','script'];if(kind==='consumption')return ['sensor','input_number','number'];if(kind==='facade')return ['binary_sensor','light','sensor','cover','lock'];}return [];}
function polygonEditor(host,div,key,value){
 let points=Array.isArray(value)?value.filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=100)).map(p=>p.slice()):[];
 const wrap=document.createElement('div');wrap.className='polygon-editor';
 const board=document.createElement('div');board.className='polygon-board';board.setAttribute('aria-label','Pulsa para dibujar el contorno');
 const image=document.createElement('img');image.alt='Imagen de la fachada';image.hidden=true;board.append(image);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');board.append(svg);
 const rows=document.createElement('div');rows.className='polygon-rows';
 const actions=document.createElement('div');actions.className='image-actions';
 const makeButton=(label)=>{const b=document.createElement('button');b.type='button';b.textContent=label;actions.append(b);return b;};
 const add=makeButton('Añadir punto'),undo=makeButton('Deshacer punto'),clear=makeButton('Quitar contorno'),apply=makeButton('Aplicar contorno');
 const status=document.createElement('p');status.setAttribute('role','status');
 const draw=()=>{svg.replaceChildren();if(points.length){const p=document.createElementNS(svg.namespaceURI,points.length>=3?'polygon':'polyline');p.setAttribute('points',points.map(a=>a.join(',')).join(' '));p.setAttribute('fill',points.length>=3?'#19a8e94d':'none');p.setAttribute('stroke','#19a8e9');p.setAttribute('stroke-width','.7');svg.append(p);for(const [x,y] of points){const c=document.createElementNS(svg.namespaceURI,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r','1.3');c.setAttribute('fill','#fff');c.setAttribute('stroke','#176f8f');c.setAttribute('stroke-width','.5');svg.append(c);}}
 apply.disabled=points.length>0&&(points.length<3||!facadeClip({aperture:points}).startsWith('polygon('));add.disabled=points.length>=32;undo.disabled=!points.length;status.textContent=points.length?points.length+' puntos · pulsa Aplicar para guardar el contorno':'Sin contorno personalizado';};
 const render=()=>{rows.replaceChildren();points.forEach((point,i)=>{const row=document.createElement('div');row.className='polygon-row';for(const [axis,j] of [['X',0],['Y',1]]){const input=document.createElement('input');input.type='number';input.min='0';input.max='100';input.step='.1';input.value=point[j];input.setAttribute('aria-label','Punto '+(i+1)+' '+axis+' %');input.onchange=()=>{if(input.value===''||!Number.isFinite(+input.value)){input.value=point[j];return;}point[j]=Math.max(0,Math.min(100,+input.value));input.value=point[j];draw();};row.append(input);}const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','Quitar punto '+(i+1));del.onclick=()=>{points.splice(i,1);render();};row.append(del);rows.append(row);});draw();};
 add.onclick=()=>{if(points.length<32){points.push([50,50]);render();}};undo.onclick=()=>{points.pop();render();};clear.onclick=()=>{points=[];render();};apply.onclick=()=>{if(!apply.disabled){host._change(key,points.map(p=>p.slice()));status.textContent='Contorno aplicado';}};
 board.onclick=ev=>{if(points.length>=32)return;const b=board.getBoundingClientRect();if(!b.width||!b.height)return;points.push([Math.round(clamp((ev.clientX-b.left)/b.width*100)*10)/10,Math.round(clamp((ev.clientY-b.top)/b.height*100)*10)/10]);render();};
 const src=imagePath(host._draft.image_day||host._draft.image_night);if(src){const load=url=>{image.onload=()=>{image.hidden=false;board.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;};image.src=url;};if(src.startsWith('media-source://'))host._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(r=>{if(board.isConnected&&r.url)load(host._hass.hassUrl?host._hass.hassUrl(r.url):r.url);}).catch(()=>{});else load(src);}
 wrap.append(board,rows,actions,status);div.append(wrap);render();
}
function facadeDecorationEditor(host,container){
 const items=()=>Array.isArray(host._draft.decorations)?host._draft.decorations:[];
 let index=Math.min(host._decorIndex||0,Math.max(0,items().length-1));let previousBulbs=null;
 container.innerHTML=`<h3>Decoraciones sobre tu fachada</h3><p>Elige una entidad y dibuja luces sobre la foto. La vista previa nunca activa dispositivos.</p><div class="decor-actions"><button data-new-garland>＋ Guirnalda</button><button data-new-matrix>＋ Matriz LED</button></div><div data-decor-form></div>`;
 const add=shape=>{if(items().length>=16)return;host._decorIndex=items().length;host._change('decorations',[...items(),normalizeFacadeDecoration({shape,name:shape==='matrix'?'Matriz LED':'Guirnalda'})]);host._render();};
 container.querySelector('[data-new-garland]').onclick=()=>add('garland');container.querySelector('[data-new-matrix]').onclick=()=>add('matrix');
 if(!items().length)return;
 const root=container.querySelector('[data-decor-form]');
 root.innerHTML=`<label>Decoración<select data-decor-select>${items().map((d,i)=>`<option value="${i}">${esc(d.name||'Decoración '+(i+1))}</option>`).join('')}</select></label><div data-decor-fields></div><label>Foto de referencia<select data-decor-period><option value="day">Día</option><option value="night">Noche</option></select></label><div class="placement decor-board" data-decor-board aria-label="Zona de dibujo de la decoración"><img alt="Fachada" hidden><div class="custom-decorations" data-decor-preview></div><div data-decor-vertices></div></div><div class="decor-actions"><button data-decor-undo>Deshacer punto</button><button data-decor-clear>Volver a dibujar</button><button data-decor-delete>Quitar decoración</button></div><p data-decor-status role="status"></p>`;
 const select=root.querySelector('[data-decor-select]'),board=root.querySelector('[data-decor-board]'),period=root.querySelector('[data-decor-period]'),image=board.querySelector('img');
 select.value=String(index);period.value=host._decorPeriod||'day';
 const active=()=>normalizeFacadeDecoration(items()[index]||{});const update=(key,v)=>{host._change('decorations.'+index+'.'+key,v);draw();};
 const draw=()=>{const c=active();if(!c)return;board.querySelector('[data-decor-preview]').innerHTML=items().map(d=>decorationMarkup(d,{},new Date(),true)).join('');
 board.querySelector('[data-decor-vertices]').innerHTML=c.points.map(([x,y],i)=>`<span style="left:${x}%;top:${y}%">${i+1}</span>`).join('');
 const ok=facadeDecorationGeometry(c),dateOK=!c.seasonal||decorDate(c.start)&&decorDate(c.end);
 root.querySelector('[data-decor-status]').textContent=(c.shape==='bulbs'?'Dibujo importado · pulsa para recolocar el conjunto. '+c.bulbs.length+' luces':(c.shape==='matrix'?'Pulsa dos esquinas opuestas de la ventana.':'Pulsa los puntos que debe seguir la guirnalda.')+' '+c.points.length+' puntos')+' · '+(!ok?'Dibujo incompleto':!c.entity?'Falta entidad':!dateOK?'Fechas inválidas: no se mostrará':'Decoración configurada');
 root.querySelector('[data-decor-undo]').disabled=c.shape==='bulbs'?!previousBulbs:!c.points.length;root.querySelector('[data-decor-clear]').disabled=c.shape==='bulbs';};
 const load=()=>{const src=imagePath(period.value==='night'?host._draft.image_night||host._draft.image_day:host._draft.image_day||host._draft.image_night);image.hidden=true;image.removeAttribute('src');if(!src)return;const set=url=>{image.onload=()=>{if(image.naturalWidth){image.hidden=false;board.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;}};image.src=url;};if(src.startsWith('media-source://'))host._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(v=>{if(image.isConnected&&v.url)set(host._hass.hassUrl?host._hass.hassUrl(v.url):v.url);}).catch(()=>{});else set(src);};
 const renderFields=()=>{const c=active();if(!c)return;const f=root.querySelector('[data-decor-fields]');f.innerHTML=`<label>Nombre<input data-decor-key="name" value="${esc(c.name)}"></label>${field('decorations.'+index+'.entity','Entidad que enciende la decoración')}${c.shape==='bulbs'?'':`<label>Color<select data-decor-key="color">${Object.entries({rgb:'Multicolor',warm:'Cálido',cool:'Blanco frío',blue:'Azul',red:'Rojo',green:'Verde',violet:'Violeta',gold:'Dorado',white:'Blanco',dark:'Oscuro'}).map(([v,n])=>`<option value="${v}" ${c.color===v?'selected':''}>${n}</option>`).join('')}</select></label>`}${c.shape==='matrix'?'<div class="decor-actions"><label>Filas<input type="number" min="2" max="32" data-decor-key="rows" value="'+c.rows+'"></label><label>Columnas<input type="number" min="2" max="32" data-decor-key="cols" value="'+c.cols+'"></label></div>':''}<label><input type="checkbox" data-decor-key="seasonal" ${c.seasonal?'checked':''}>Solo durante una temporada</label><div class="decor-actions"><label>Desde (MM-DD)<input data-decor-key="start" value="${esc(c.start)}"></label><label>Hasta (MM-DD)<input data-decor-key="end" value="${esc(c.end)}"></label></div>`;
 const ent=f.querySelector('[data-selector]');host._renderField(ent,ent.dataset.selector,'entity',c.entity);ent.addEventListener('change',()=>queueMicrotask(draw));ent.querySelector('ha-selector')?.addEventListener('value-changed',()=>queueMicrotask(draw));
 for(const el of f.querySelectorAll('[data-decor-key]'))el.onchange=()=>{const k=el.dataset.decorKey;let v=el.type==='checkbox'?el.checked:el.type==='number'?Math.max(2,Math.min(32,Math.round(Number(el.value)||14))):el.value;if(el.type==='number')el.value=v;update(k,v);if(k==='name')select.options[index].textContent=v||'Decoración '+(index+1);};host._listSig=undefined;host._fillDatalists();draw();};
 select.onchange=()=>{index=Number(select.value);previousBulbs=null;host._decorIndex=index;renderFields();};period.onchange=()=>{host._decorPeriod=period.value;load();};
 board.onclick=ev=>{const c=active(),box=board.getBoundingClientRect();if(!c||!box.width||!box.height)return;const xy=[(ev.clientX-box.left)/box.width*100,(ev.clientY-box.top)/box.height*100].map(v=>Math.round(clamp(v)*10)/10);if(c.shape==='bulbs'){const moved=moveFacadeBulbs(c,...xy);if(moved){previousBulbs=c.bulbs;update('bulbs',moved);}return;}let points=c.points.slice();if(c.shape==='matrix'&&points.length>=2)points=[];if(points.length<32)points.push(xy);update('points',points);};
 root.querySelector('[data-decor-undo]').onclick=()=>{if(active().shape==='bulbs'){if(previousBulbs){const prior=previousBulbs;previousBulbs=null;update('bulbs',prior);}}else update('points',active().points.slice(0,-1));};root.querySelector('[data-decor-clear]').onclick=()=>{if(active().shape!=='bulbs')update('points',[]);};
 root.querySelector('[data-decor-delete]').onclick=()=>{host._change('decorations',items().filter((_,i)=>i!==index));host._decorIndex=Math.max(0,index-1);host._render();};renderFields();load();
}
function facadeSkyEditor(host,container){
 let points=normalizeWeatherSky(host._draft.weather_sky)||[];let editing=false;
 container.innerHTML=`<h3>Contorno del cielo</h3><p>Opcional. Dibuja el límite del cielo sobre la foto para que las nubes permanezcan detrás de la casa.</p><div class="placement decor-board" data-sky-board aria-label="Zona de dibujo del cielo"><img alt="Fachada" hidden><div data-sky-area style="position:absolute;inset:0;background:#80b8e566;pointer-events:none"></div><div data-sky-points></div></div><div class="decor-actions"><button data-sky-edit>Dibujar de nuevo</button><button data-sky-undo>Deshacer punto</button><button data-sky-apply>Usar contorno</button><button data-sky-clear>Usar cielo automático</button></div><p data-sky-status role="status"></p>`;
 const q=x=>container.querySelector(x),board=q('[data-sky-board]'),image=board.querySelector('img');const draw=()=>{q('[data-sky-area]').style.clipPath=points.length>=3?'polygon('+points.map(([x,y])=>x+'% '+y+'%').join(',')+')':'polygon(0 0,0 0,0 0)';q('[data-sky-points]').innerHTML=points.map(([x,y],i)=>`<span style="left:${x}%;top:${y}%">${i+1}</span>`).join('');q('[data-sky-undo]').disabled=!editing||!points.length;q('[data-sky-apply]').disabled=!editing||!normalizeWeatherSky(points);q('[data-sky-status]').textContent=editing?'Pulsa el perímetro del cielo, de 3 a 32 puntos. '+points.length+'/32':points.length?'Contorno configurado · '+points.length+' puntos':'Cielo automático';};
 q('[data-sky-edit]').onclick=()=>{editing=true;points=[];draw();};q('[data-sky-undo]').onclick=()=>{points.pop();draw();};q('[data-sky-apply]').onclick=()=>{const v=normalizeWeatherSky(points);if(v){host._change('weather_sky',v);editing=false;draw();}};q('[data-sky-clear]').onclick=()=>{points=[];editing=false;host._change('weather_sky',[]);draw();};
 board.onclick=e=>{if(!editing||points.length>=32)return;const b=board.getBoundingClientRect();if(!b.width||!b.height)return;points.push([Math.round(clamp((e.clientX-b.left)/b.width*100)*10)/10,Math.round(clamp((e.clientY-b.top)/b.height*100)*10)/10]);draw();};
 const src=imagePath(host._draft.image_day||host._draft.image_night);if(src){const load=url=>{image.onload=()=>{if(image.naturalWidth){image.hidden=false;board.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;}};image.src=url;};if(src.startsWith('media-source://'))host._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(r=>{if(board.isConnected&&r.url)load(host._hass.hassUrl?host._hass.hassUrl(r.url):r.url);}).catch(()=>{});else load(src);}draw();
}
class MiradorModuleEditor extends MiradorEnergyEditor{
 setConfig(c){this._draft={...c};this.kind=c.type?.replace('custom:mirador-','').replace('-card','')||this.kind;if(this.isConnected)this._render();}
 _get(k){const p=k.split('.');return p.length===3?this._draft[p[0]]?.[Number(p[1])]?.[p[2]]:this._draft[k];}
 _change(k,v){const p=k.split('.');if(p.length===3){const a=(this._draft[p[0]]||[]).map(i=>({...i}));a[Number(p[1])][p[2]]=v;this._draft={...this._draft,[p[0]]:a};}else this._draft={...this._draft,[k]:v};this._emit();}
 _emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:{...this._draft}},bubbles:true,composed:true}));}
 _render(){const def=MODULES[this.kind];if(!def)return;const r=this.shadowRoot,c=this._draft;this._native=Boolean(customElements.get('ha-selector')&&this._hass);r.innerHTML=`<style>${editorCss}${imageEditorCss}${customDecorCSS}.decor-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.decor-actions label{flex:1;min-width:90px}.placement.decor-board{aspect-ratio:3/2}.decor-board img[hidden]{display:none}.decor-board .custom-decorations span{position:static;transform:none;border:0;padding:0;background:none}.decor-board .custom-decorations .custom-led-matrix{position:absolute;transform:var(--matrix-transform,none)}.placement{position:relative;aspect-ratio:16/9;overflow:hidden;border:1px solid var(--divider-color,#8899aa);border-radius:8px;cursor:crosshair;background:#52708633}.placement img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}.placement span{position:absolute;transform:translate(-50%,-50%);background:#243244;color:white;border:2px solid white;padding:4px 7px;border-radius:20px;font-size:11px;pointer-events:none}</style><section>${field('title','Título','text')}${['tank','facade','printer'].includes(this.kind)?field('motion','Animaciones','motion'):''}${def.fields.filter(([key])=>key!=='birdseye'||c.birdseye===true).map(f=>field(...f)).join('')}</section>${this.kind==='facade'&&(c.points||[]).length?`<section><label>Selecciona un punto y pulsa su posición en la imagen</label><select data-place-select>${c.points.map((i,n)=>`<option value="${n}">${esc(i.name||i.entity||'Punto '+(n+1))}</option>`).join('')}</select><div class="placement" data-place>${imgTag(c.image_day||c.image_night)}${c.points.map((i,n)=>`<span style="left:${clamp(i.x)}%;top:${clamp(i.y)}%">${n+1}</span>`).join('')}</div><p>También puedes introducir coordenadas exactas en los campos de cada punto.</p></section>`:''}${this.kind==='facade'?'<section data-decor-editor></section><section data-sky-editor></section>':''}${def.list?`<section><h3>Elementos</h3>${(c[def.list]||[]).map((_,i)=>`<div class="micro"><div class="micro-head"><b>Elemento ${i+1}</b><button data-remove="${i}">Quitar</button></div>${def.item.map(([k,l,t])=>field(def.list+'.'+i+'.'+k,l,t)).join('')}</div>`).join('')}<button data-add>＋ Añadir elemento</button></section>`:''}`;
 for(const div of r.querySelectorAll('[data-selector]'))this._renderField(div,div.dataset.selector,div.dataset.kind,this._get(div.dataset.selector));
 const place=r.querySelector('[data-place]'),choose=r.querySelector('[data-place-select]');if(place&&choose){choose.value=String(Math.min(this._placeIndex||0,(c.points||[]).length-1));choose.addEventListener('change',()=>{this._placeIndex=Number(choose.value);});const image=place.querySelector('img[data-src]');if(image){image.onload=()=>{if(image.naturalWidth)place.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight;};const src=image.dataset.src;if(src.startsWith('media-source://')){this._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(v=>{if(image.isConnected&&v.url)image.src=this._hass.hassUrl?this._hass.hassUrl(v.url):v.url;}).catch(()=>{});}else image.src=src;}place.addEventListener('click',ev=>{const box=place.getBoundingClientRect();if(!box.width||!box.height)return;const points=(this._draft.points||[]).map(i=>({...i}));const index=Number(choose.value);if(!points[index])return;points[index].x=Math.round(clamp((ev.clientX-box.left)/box.width*100));points[index].y=Math.round(clamp((ev.clientY-box.top)/box.height*100));this._draft={...this._draft,points};this._emit();this._render();});}

 if(this.kind==='facade'){facadeDecorationEditor(this,r.querySelector('[data-decor-editor]'));facadeSkyEditor(this,r.querySelector('[data-sky-editor]'));}
 r.querySelector('[data-add]')?.addEventListener('click',()=>{this._draft={...this._draft,[def.list]:[...(this._draft[def.list]||[]),{}]};this._emit();this._render();});for(const el of r.querySelectorAll('[data-remove]'))el.addEventListener('click',()=>{this._draft={...this._draft,[def.list]:this._draft[def.list].filter((_,i)=>i!==Number(el.dataset.remove))};this._emit();this._render();});this._listSig=undefined;this._fillDatalists();}
 _renderField(div,k,kind,value){if(kind==='frigate-camera'){const input=document.createElement('select');input.id='f-'+k;input.dataset.frigatePicker=k;input.onchange=()=>this._change(k,input.value);div.append(input);const msg=document.createElement('small');msg.dataset.frigateHelp='';msg.textContent='Selecciona una cámara de Frigate para identificar su instancia. El último evento puede proceder de cualquiera de sus cámaras.';div.append(msg);this._fillFrigatePickers();return;}if(kind==='printer-media-size'){const select=document.createElement('select');select.id='f-'+k;select.innerHTML=PRINTER_MEDIA_SIZES.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join('');select.value=printerMediaSize(value);select.onchange=()=>this._change(k,select.value);div.append(select);return;}if(kind==='camera-view'){const input=document.createElement('select');input.id='f-'+k;input.innerHTML=CAMERA_VIEWS.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join('');input.value=this.kind==='printer'&&value==null?'live':cameraView(value);input.onchange=()=>this._change(k,input.value);div.append(input);const msg=document.createElement('small');msg.textContent='En directo utiliza más recursos y depende de la transmisión de Home Assistant. Para Birdseye selecciona su entidad camera y el modo en directo.';div.append(msg);return;}if(kind==='motion'){const input=document.createElement('select');input.innerHTML=cardMotionChoices.map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('');input.value=value||'inherit';input.onchange=()=>this._change(k,input.value);div.append(input);return;}if(kind==='camera-size'){const select=document.createElement('select');select.innerHTML='<option value="original">Estándar · 3 por fila</option><option value="large">Grande · 2 por fila</option><option value="maximum">Máxima · 1 por fila</option><option value="compact">Compacta · 4 por fila</option>';select.value=cameraGridSize(value);select.onchange=()=>this._change(k,select.value);div.append(select);return;}if(kind==='consumption-role'){const input=document.createElement('select');input.innerHTML='<option value="">Dispositivo (potencia y energía diaria)</option><option value="reading">Lectura adicional</option>';input.value=value||'';input.onchange=()=>this._change(k,input.value);div.append(input);return;}if(kind==='access-mode'){const input=document.createElement('select');input.innerHTML='<option value="">Solo información</option><option value="open_pulse">Pulso de apertura (botón o relé autoapagado)</option><option value="garage_pulse">Mismo pulso de apertura/cierre (garaje)</option>';input.value=value||'';input.addEventListener('change',()=>this._change(k,input.value));div.append(input);const msg=document.createElement('small');msg.textContent='Usa un contacto binario (on = abierta) y un mando de impulso ya configurado. No se genera el impulso en software ni se programa el cierre automático.';div.append(msg);return;}if(kind==='polygon'){polygonEditor(this,div,k,value);return;}if(kind==='climate-role'){const input=document.createElement('select');input.innerHTML='<option value="">Automático</option><option value="sensor">Sensor de temperatura</option><option value="heating">Calefacción</option><option value="air">Aire acondicionado</option>';input.value=value||'';input.addEventListener('change',()=>this._change(k,input.value));div.append(input);return;}if(kind==='optbool'){const input=document.createElement('input');input.type='checkbox';input.checked=value===true;input.addEventListener('change',()=>this._change(k,input.checked));div.append(input);return;}if(kind==='bool'){const input=document.createElement('input');input.type='checkbox';input.checked=k==='birdseye'?value===true:value!==false;input.addEventListener('change',()=>this._change(k,input.checked));div.append(input);return;}if(kind==='art'){const sel=document.createElement('select');sel.innerHTML='<option value="">Icono por defecto</option>'+Object.entries(ART).map(([k,a])=>'<option value="'+esc(k)+'">'+esc(a.name)+'</option>').join('');sel.value=value||'';sel.addEventListener('change',()=>this._change(k,sel.value));div.append(sel);return;}if(kind==='entity'&&this._native){const sel=document.createElement('ha-selector');sel.hass=this._hass;const domains=editorDomains(this.kind,k);sel.selector={entity:domains.length?{filter:[{domain:domains}]}:{}};sel.value=value||undefined;sel.addEventListener('value-changed',ev=>{ev.stopPropagation();this._change(k,ev.detail.value||'');});div.append(sel);return;}if(kind==='number'){const input=document.createElement('input');input.type='number';input.step='any';input.value=value??'';input.addEventListener('change',()=>this._change(k,input.value===''?'':Number(input.value)));div.append(input);return;}super._renderField(div,k,kind,value);}
 _fillFrigatePickers(){const entries=frigateCameraChoices(this._hass?.states);for(const select of this.shadowRoot.querySelectorAll('[data-frigate-picker]')){const value=this._get(select.dataset.frigatePicker)||'',sig=JSON.stringify([value,entries]);if(select.dataset.signature===sig)continue;select.dataset.signature=sig;select.replaceChildren();const add=(id,label)=>{const option=document.createElement('option');option.value=id;option.textContent=label;select.append(option);};add('',entries.length?'Selecciona una cámara Frigate':'No se detectan cámaras Frigate');if(value&&!entries.some(e=>e.id===value))add(value,value+' · no detectada');for(const e of entries)add(e.id,e.name+' ('+e.id+')'+(e.available?'':' · sin datos'));select.value=value;}}
 _fillDatalists(){this._fillFrigatePickers();const sig=Object.keys(this._hass?.states||{}).join('|');if(this._listSig===sig)return;this._listSig=sig;for(const list of this.shadowRoot.querySelectorAll('datalist')){list.replaceChildren();for(const [id,s] of Object.entries(this._hass?.states||{})){const domains=editorDomains(this.kind,list.id.replace(/^entities-/,''));if(domains.length&&!domains.includes(id.split('.')[0]))continue;const option=document.createElement('option');option.value=id;option.label=s.attributes?.friendly_name||id;list.append(option);}}}
}
if(!customElements.get('mirador-module-editor'))customElements.define('mirador-module-editor',MiradorModuleEditor);
for(const [kind,def] of Object.entries(MODULES)){const type='mirador-'+kind+'-card';if(!customElements.get(type))customElements.define(type,class extends ModuleCard{get kind(){return kind;}static getConfigElement(){const el=document.createElement('mirador-module-editor');el.kind=kind;return el;}static getStubConfig(){return {type:'custom:'+type,title:def.name,...(def.list?{[def.list]:[]}: {})};}});if(!window.customCards.some(c=>c.type===type))window.customCards.push({type,name:'Mirador · '+def.name,description:'Tarjeta independiente configurable',preview:true});}

// Mirador · Plano 3D. A dependency-free, orthographic dollhouse renderer.
// All geometry is user-owned and stored inside the Lovelace card config.
const PLAN_KINDS={sofa:'Sofá',bed:'Cama',table:'Mesa con sillas',chair:'Silla',kitchen:'Cocina',wardrobe:'Armario',desk:'Escritorio',tv:'Televisión',car:'Coche',bath:'Bañera',toilet:'Inodoro',plant:'Planta',block:'Mueble'};
const planNum=(v,fallback,min,max)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):fallback;
const planText=(v,fallback='')=>typeof v==='string'?v.slice(0,100):fallback;
const planColor=(v,fallback)=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v)?v:fallback;
const arr=(v,n)=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object').slice(0,n):[];
// Image-based reference scenes contain only user-owned geometry, never embedded private floor data.
export function normalizeReferencePlan(input){
 const bad=()=>{throw Error('Plano de referencia inválido o sin geometría portable. Conserva el recurso original para convertirlo.');};
 const image=imagePath(input?.image),scene=input?.scene;
 const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const tuple=(v,n,min,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>num(x,min,max));
 const list=(v,max,fn)=>Array.isArray(v)&&v.length<=max&&v.every(fn);
 const bounds=v=>tuple(v,4,0,100)&&v[2]>v[0]&&v[3]>v[1];
 const color=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v);
 if(!image||!scene||!tuple(scene.reference_size,2,1,10000)||!Array.isArray(scene.floors)||!scene.floors.length||scene.floors.length>12||!Array.isArray(input.devices)||input.devices.length>1000)bad();
 const max=Math.max(...scene.reference_size)*2,ids=new Set();let cost=0;
 const floors=scene.floors.map(f=>{
  if(!f||typeof f.id!=='string'||!/^[-a-zA-Z0-9_]{1,60}$/.test(f.id)||ids.has(f.id)||!bounds(f.bounds)||typeof f.name!=='string'||f.name.length>100)bad();ids.add(f.id);
  if(!list(f.walls,240,w=>tuple(w,4,0,100))||!list(f.zones,160,bounds)||!list(f.models,600,m=>m&&list(m.bottom,32,v=>tuple(v,3,-max,max))&&m.bottom.length>=3&&list(m.top,32,v=>tuple(v,3,-max,max))&&m.top.length===m.bottom.length&&list(m.colors,3,color)&&m.colors.length===3&&(m.texture==null||tuple(m.texture,5,0,max)))||!list(f.patches,300,p=>p&&[p.x,p.y,p.w,p.h].every(v=>num(v,0,max))&&(p.sample==null||tuple(p.sample,2,0,max))))bad();
  cost+=f.models.reduce((n,m)=>n+m.top.length,0);if(cost>9000)bad();
  return {id:f.id,name:f.name,bounds:f.bounds,walls:f.walls,zones:f.zones,exterior:f.exterior===true,models:f.models,patches:f.patches};
 });
 if(!input.devices.every(d=>d&&validId(d.entity)&&ids.has(d.floor)&&num(d.x,0,100)&&num(d.y,0,100)&&typeof d.name==='string'&&d.name.length<=100&&(d.season==null||d.season==='christmas')))bad();
 return {image,scene:{reference_size:scene.reference_size,floors},devices:input.devices.map(d=>({entity:d.entity,name:d.name,floor:d.floor,x:d.x,y:d.y,toggle:d.toggle===true,...(d.season?{season:d.season}:{})}))};
}
(() => {
  const TAG = "mirador-reference-renderer";
  if (customElements.get(TAG)) return;

  const ACTIONS = { light: "toggle", switch: "toggle" };
  const ICONS = {
    light:"lightbulb-outline", switch:"power", camera:"cctv", binary_sensor:"access-point",
    sensor:"thermometer", climate:"thermostat", media_player:"television",
  };
  const SYMBOLS = { light:"☀", switch:"⏻", camera:"◉", binary_sensor:"◇", sensor:"°", climate:"≋", media_player:"▣" };
  const STYLES = `
:host{display:block;color-scheme:inherit;font:14px/1.35 system-ui,sans-serif}
*,*::before,*::after{box-sizing:border-box}
.wrap{--ink:var(--primary-text-color,#eff4f5);--dim:var(--secondary-text-color,#b3c2c7);--surface:var(--ha-card-background,var(--card-background-color,#151c21));--edge:var(--ha-card-border-color,var(--divider-color,#3c4b50));--brand:var(--primary-color,#e8c994);--raised:color-mix(in srgb,var(--surface),var(--ink) 6%);max-width:1220px;margin:auto;padding:clamp(10px,2.5vw,25px);background:var(--surface);color:var(--ink);border:1px solid var(--edge);border-radius:var(--ha-card-border-radius,20px);container-type:inline-size}
header{display:flex;align-items:end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
h1,h2,p{margin:0}h1{font:400 clamp(30px,5vw,53px)/.95 Georgia,serif;letter-spacing:-.06em}h2{font-size:13px;font-weight:650}
.toolbar,.floors{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
button{color:inherit;font:inherit;cursor:pointer;background:var(--raised);border:1px solid var(--edge)}
button:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
button:disabled{opacity:.55;cursor:default}
.pill{border-radius:20px;padding:5px 10px;font-size:12px}
.pill[aria-pressed=true]{background:color-mix(in srgb,var(--surface),var(--brand) 22%);border-color:var(--brand);font-weight:650}
.stage{position:relative;overflow:hidden;isolation:isolate;border:1px solid var(--edge);border-radius:14px;background:radial-gradient(ellipse at 50% 42%,color-mix(in srgb,var(--surface),var(--brand) 12%),var(--raised));height:clamp(340px,56vw,570px)}
canvas,.markers{position:absolute;inset:0;width:100%;height:100%}.markers{pointer-events:none}
.marker{position:absolute;display:grid;place-items:center;pointer-events:auto;transform:translate(-50%,-50%);padding:0;width:24px;height:24px;border-radius:50%;background:#202c33;color:#eff4f5;border-color:#4a6068;box-shadow:0 3px 7px #000b}
.marker ha-icon{--mdc-icon-size:15px;display:grid;place-items:center}
.marker[data-category=light]{background:#333028;color:#ffdd9e;border-color:#a37a44}
.marker[data-category=light][data-active=true]{background:#6b461c;color:#ffe4a3;border-color:#ffc46d;box-shadow:0 0 15px #f7a444}
.marker[data-active=true][data-rgb=true]{color:rgb(var(--light-rgb));background:#222630;border-color:rgb(var(--light-rgb));box-shadow:0 0 15px rgba(var(--light-rgb),.75)}

.marker:hover,.marker:focus-visible{z-index:5}
footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:12px 0 7px}
.legend,.status{font-size:11px;color:var(--dim)}.status:empty,[hidden]{display:none}
.devices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.item{border-radius:8px;text-align:left;padding:6px 8px;display:grid;gap:2px;min-width:0}
.item span{font-size:12px;font-weight:630;overflow-wrap:anywhere}
.item small{font-size:10px;color:var(--dim)}
.item[data-category=light][data-active=true]{border-color:#d1a462;background:color-mix(in srgb,var(--surface),#d1a462 16%)}
.item[data-active=true][data-rgb=true]{border-color:rgb(var(--light-rgb));background:color-mix(in srgb,var(--surface),rgb(var(--light-rgb)) 14%)}
.status{margin-top:7px}
@container(max-width:650px){.devices{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;

  function bindLightHold(root, identify, openDetails) {
    const held = new WeakSet();
    let pending;
    const cancel = () => {
      if (pending) clearTimeout(pending.timer);
      pending = undefined;
    };
    const open = (button, entity) => {
      held.add(button);
      openDetails(entity);
    };
    root.addEventListener("pointerdown", (event) => {
      cancel();
      const button = event.target.closest("button");
      if (!button || button.disabled || event.button !== 0 || !event.isPrimary) return;
      const entity = identify(button);
      if (!entity) return;
      held.delete(button);
      pending = { button, id: event.pointerId, x: event.clientX, y: event.clientY,
        timer: setTimeout(() => {
          pending = undefined;
          if (button.isConnected && !button.disabled) open(button, entity);
        }, 500) };
    });
    root.addEventListener("pointermove", (event) => {
      if (pending?.id === event.pointerId &&
          Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 12) cancel();
    });
    for (const type of ["pointerup", "pointercancel"]) root.addEventListener(type, (event) => {
      if (pending?.id === event.pointerId) cancel();
    });
    root.addEventListener("pointerout", (event) => {
      if (event.pointerType === "mouse" && pending?.id === event.pointerId &&
          !pending.button.contains(event.relatedTarget)) cancel();
    });
    root.addEventListener("contextmenu", (event) => {
      const button = event.target.closest("button");
      const entity = button && !button.disabled && identify(button);
      if (!entity) return;
      event.preventDefault();
      cancel();
      if (event.pointerType === "touch" && held.has(button)) return;
      open(button, entity);
    });
    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (button && event.detail !== 0 && held.delete(button)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  const SEASON_DATE = new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid", month: "numeric", day: "numeric",
  });

  function christmasSeason(now = new Date()) {
    const parts = SEASON_DATE.formatToParts(now);
    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);
    return (month === 12 && day >= 5) || (month === 1 && day <= 9);
  }

  function activeRgb(entry) {
    if (entry?.state !== "on") return null;
    const { color_mode: mode, rgb_color: rgb } = entry.attributes ?? {};
    if (mode && !["rgb", "rgbw", "rgbww", "hs", "xy"].includes(mode)) return null;
    if (!Array.isArray(rgb) || rgb.length !== 3 ||
        !rgb.every((channel) => Number.isFinite(channel) && channel >= 0 && channel <= 255)) return null;
    return rgb.map(Math.round);
  }

  function area([x,y,right,bottom]) {
    return [[x,y,0],[right,y,0],[right,bottom,0],[x,bottom,0]];
  }

  function projection(bounds, size, angle, tilt, ratio, walls) {
    const [width,height] = size;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const raw = ([x,y,z=0]) => [cos*x - sin*y*ratio, (sin*x + cos*y*ratio)*tilt-z];
    const corners = area(bounds).flatMap(([x,y]) => [[x,y,0],[x,y,walls ? 4.4 : 0]]).map(raw);
    const xs = corners.map((p) => p[0]), ys = corners.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = Math.min(Math.max(1,width-60)/(maxX-minX), Math.max(1,height-52)/(maxY-minY));
    return (point) => {
      const [x,y] = raw(point);
      return [width/2+(x-(minX+maxX)/2)*scale, height/2+(y-(minY+maxY)/2)*scale];
    };
  }

  function footprint(x,y,w,h,z=0){return [[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]];}
  function drawRaisedPlan(ctx, project, poly, image, floor, furniture, REFERENCE) {
    const world=([x,y,z=0])=>[x*100/REFERENCE[0],y*100/REFERENCE[1],z*100/REFERENCE[0]];
    const scale = project([0,0,0])[1]-project([0,0,1])[1];
    const depth = point => project([point[0],point[1],0])[1]+point[2]*scale*.9;
    const center = vertices => vertices.reduce((sum,v)=>sum+depth(v),0)/vertices.length;
    const signedArea = vertices => {
      const points = vertices.map(project);
      return points.reduce((sum,[x,y],i)=>{
        const [nx,ny]=points[(i+1)%points.length];
        return sum+x*ny-y*nx;
      },0);
    };
    const texture = (source,destination,z=0) => {
      if (!image?.naturalWidth) return;
      const [x,y,w,h]=destination;
      const [sx,sy,sw,sh]=source;
      const origin=project(world([x,y,z])), right=project(world([x+w,y,z])), down=project(world([x,y+h,z]));
      ctx.save();
      ctx.transform(right[0]-origin[0],right[1]-origin[1],down[0]-origin[0],down[1]-origin[1],...origin);
      ctx.drawImage(image,sx*image.naturalWidth/REFERENCE[0],sy*image.naturalHeight/REFERENCE[1],
        sw*image.naturalWidth/REFERENCE[0],sh*image.naturalHeight/REFERENCE[1],0,0,1,1);
      ctx.restore();
    };
    for (const {x,y,w,h,sample} of furniture.patches) {
      if (sample) texture([...sample,18,18],[x,y,w,h]);
      else poly(footprint(x,y,w,h).map(world),"#283237");
    }
    const faces = [];
    const addFace = (vertices,color,stroke,art) => faces.push({vertices,color,stroke,art,depth:center(vertices)});
    for (const {bottom,top,colors,texture:art} of furniture.models) {
      const b=bottom.map(world), t=top.map(world);
      const orientation=Math.sign(signedArea(t));
      for (let i=0;i<b.length;i++) {
        const j=(i+1)%b.length;
        const face=[b[i],b[j],t[j],t[i]];
        if (signedArea(face)*orientation>0) addFace(face,colors[i%2+1],"#26343a50");
      }
      addFace(t,colors[0],"#26343a38",art);
    }
    // Break long walls into short pieces so nearby furniture can obscure the
    // correct wall segment when the user rotates the scene.
    for (const [x,y,xx,yy] of floor.walls) {
      const steps=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/3));
      for (let i=0;i<steps;i++) {
        const ax=x+(xx-x)*i/steps, ay=y+(yy-y)*i/steps;
        const bx=x+(xx-x)*(i+1)/steps, by=y+(yy-y)*(i+1)/steps;
        const h=2.7;
        addFace([[ax,ay,0],[bx,by,0],[bx,by,h],[ax,ay,h]],x===xx?"#4c6267":"#65777a");
        addFace([[ax,ay,h],[bx,by,h],[bx+.25,by+.29,h],[ax+.25,ay+.29,h]],"#a5b3b0");
      }
    }
    faces.sort((a,b)=>a.depth-b.depth);
    for (const {vertices,color,stroke,art} of faces) {
      poly(vertices,color,stroke);
      if (art) {
        const [x,y,w,h,z]=art;
        ctx.save();
        poly(vertices);
        ctx.clip();
        texture([x,y,w,h],[x,y,w,h],z);
        ctx.restore();
      }
    }
  }

  class Plano3DCard extends HTMLElement {
    #config; #hass; #imagePath; #imageToken=0; #css; #canvas; #stage; #image; #observer; #frame;
    #floor = ""; #angle = -Math.PI/7; #top = false; #showDevices = true;
    #christmas = christmasSeason(); #seasonClock;
    #items = []; #strength = new Map(); #colors = new Map(); #busy = new Set();

    constructor() {
      super();
      this.attachShadow({mode:"open"});
      this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="wrap"><header><h1>Plano 3D</h1>
        <div class="toolbar"><button class="pill" data-action="top" aria-pressed="false">Vista 2D</button>
        <button class="pill" data-action="rotate" aria-label="Girar plano">Girar ↻</button>
        <button class="pill" data-action="devices" aria-pressed="true">Dispositivos</button></div></header>
        <div class="floors" role="group" aria-label="Planta del plano"></div>
        <div class="stage" style="margin-top:9px"><canvas aria-hidden="true"></canvas><div class="markers" aria-label="Dispositivos en el plano"></div></div>
        <footer><h2 data-heading></h2><span class="legend">El brillo indica el color de la luz</span></footer>
        <div class="devices"></div><p class="status" role="status"></p></div>`;
      this.#css = this.shadowRoot;
      this.#stage = this.#css.querySelector(".stage");
      this.#canvas = this.#css.querySelector("canvas");
      bindLightHold(this.#css,
        (button) => button.dataset.category === "light" ? button.dataset.entity : null,
        (entity) => this.#showDetails(entity));
      this.#css.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || button.disabled) return;
        const {floor,action,entity} = button.dataset;
        if (floor && floor !== this.#floor) {
          this.#floor = floor;
          for (const tab of this.#css.querySelectorAll("[data-floor]")) tab.setAttribute("aria-pressed", String(tab.dataset.floor === floor));
          this.#renderDevices();
        } else if (action === "top") {
          this.#top = !this.#top;
          button.setAttribute("aria-pressed", String(this.#top));
          this.#schedule();
        } else if (action === "rotate") {
          this.#angle += Math.PI/4;
          this.#schedule();
        } else if (action === "devices") {
          this.#showDevices = !this.#showDevices;
          button.setAttribute("aria-pressed", String(this.#showDevices));
          this.#renderDevices();
        } else if (entity) void this.#activate(entity);
      });
    }

    connectedCallback() {
      this.#updateSeason();
      this.#seasonClock = setInterval(() => this.#updateSeason(), 30000);
      this.#observer = new ResizeObserver(() => this.#schedule());
      this.#observer.observe(this.#stage);
      this.#schedule();
    }

    disconnectedCallback() {
      clearInterval(this.#seasonClock);
      this.#observer?.disconnect();
      if (this.#frame) cancelAnimationFrame(this.#frame);
      this.#frame = undefined;
    }

    #updateSeason() {
      const current = christmasSeason();
      if (current === this.#christmas) return;
      this.#christmas = current;
      this.#renderDevices();
    }

    setConfig(config) {
      if (!config?.image || !Array.isArray(config.devices)) throw Error("Plano 3D requiere image y devices.");
      const normalized=normalizeReferencePlan(config);this.#config=normalized;
      if(!normalized.scene.floors.some(f=>f.id===this.#floor))this.#floor=normalized.scene.floors[0].id;
      const tabs=this.#css.querySelector('.floors');tabs.replaceChildren();
      for(const f of normalized.scene.floors){const tab=document.createElement('button');tab.className='pill';tab.dataset.floor=f.id;tab.textContent=f.name;tab.setAttribute('aria-pressed',String(f.id===this.#floor));tabs.append(tab);}
      this.#strength.clear();this.#colors.clear();this.#loadImage();this.#renderDevices();
    }
    async #loadImage(){
      const path=this.#config?.image;if(!path||path===this.#imagePath)return;
      if(path.startsWith('media-source://')&&!this.#hass?.callWS)return;
      this.#imagePath=path;const token=++this.#imageToken;const status=this.#css.querySelector('.status');
      try{let url=path;if(path.startsWith('media-source://')){const result=await this.#hass.callWS({type:'media_source/resolve_media',media_content_id:path});if(!result?.url)throw Error('Imagen no disponible');url=this.#hass.hassUrl?this.#hass.hassUrl(result.url):result.url;}
        if(token!==this.#imageToken)return;const image=new Image();this.#image=image;image.onload=()=>{if(token===this.#imageToken){status.textContent='';this.#schedule();}};image.onerror=()=>{if(token===this.#imageToken){status.textContent='No se pudo cargar la imagen del plano.';}};image.src=url;
      }catch{if(token===this.#imageToken)status.textContent='No se pudo resolver la imagen del plano.';}
    }
    set hass(hass) {this.#hass=hass;this.#loadImage();this.#syncStates();this.#schedule();}

    getCardSize() { return 12; }

    #domain(entity) { return entity.split(".")[0]; }

    #state(entity) { return this.#hass?.states?.[entity]; }

    #available(entity) {
      const state = this.#state(entity)?.state;
      return Boolean(state && state !== "unavailable" && state !== "unknown");
    }

    #renderDevices() {
      if (!this.#config) return;
      const markers = this.#css.querySelector(".markers"), list = this.#css.querySelector(".devices");
      markers.replaceChildren();
      list.replaceChildren();
      this.#items = [];
      const devices = this.#config.devices.filter((item) => item.floor === this.#floor &&
        (item.season !== "christmas" || this.#christmas));
      this.#css.querySelector("[data-heading]").textContent = this.#config.scene.floors.find(f=>f.id===this.#floor).name;
      const seen = new Set();
      for (const device of devices) {
        const kind = this.#domain(device.entity);
        if (!this.#showDevices && kind !== "light") continue;
        const marker = document.createElement("button");
        marker.type = "button";
        marker.className = "marker";
        marker.dataset.entity = device.entity;
        marker.dataset.category = kind;
        const icon = document.createElement("ha-icon");
        icon.setAttribute("icon", "mdi:"+(ICONS[kind] ?? "information-outline"));
        icon.textContent = SYMBOLS[kind] ?? "·";
        marker.append(icon);
        markers.append(marker);
        this.#items.push({device, marker});
        if (seen.has(device.entity)) continue;
        seen.add(device.entity);
        const item = document.createElement("button"), name = document.createElement("span"), state = document.createElement("small");
        item.type = "button";
        item.className = "item";
        item.dataset.entity = device.entity;
        item.dataset.category = kind;
        name.textContent = device.name;
        state.dataset.state = "";
        item.append(name,state);
        list.append(item);
      }
      this.#syncStates();
      this.#schedule();
    }

    #syncStates() {
      if (!this.#config) return;
      const names = new Map(this.#config.devices.map(({entity,name})=>[entity,name]));
      for (const button of this.#css.querySelectorAll("[data-entity]")) {
        const entity = button.dataset.entity, entry = this.#state(entity);
        const valid = this.#available(entity), active = entry?.state === "on";
        const label = valid ? (this.#hass.formatEntityState?.(entry) ?? entry.state) : "No disponible";
        button.dataset.active = String(active);
        button.title = names.get(entity)+" · "+label;
        button.setAttribute("aria-label",button.title);
        button.disabled = this.preview===true || controlsLocked(this) || !valid || this.#busy.has(entity);
        if(controlsLocked(this))button.title += " · Mandos bloqueados";
        const state = button.querySelector("[data-state]");
        if (state) state.textContent = label;
        if (button.dataset.category === "light") {
          const rgb = activeRgb(entry);
          button.dataset.rgb = String(Boolean(rgb));
          if (rgb) button.style.setProperty("--light-rgb", rgb.join(","));
          else button.style.removeProperty("--light-rgb");
          button.setAttribute("aria-pressed",String(active));
        }
      }
    }

    #showDetails(entity) {
      if (this.preview || controlsLocked(this)) return;
      this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:true,composed:true,detail:{entityId:entity}}));
    }

    async #activate(entity) {
      if (this.preview || controlsLocked(this)) return;
      const device = this.#config.devices.find((item) => item.entity === entity && item.floor === this.#floor);
      if (!device || !this.#available(entity) || this.#busy.has(entity)) return;
      if (!device.toggle) {
        this.#showDetails(entity);
        return;
      }
      const domain = this.#domain(entity), service = ACTIONS[domain];
      if (!service) return;
      this.#busy.add(entity);
      this.#syncStates();
      const status = this.#css.querySelector(".status");
      status.textContent = "";
      try {
        await this.#hass.callService(domain,service,{entity_id:entity});
      } catch {
        status.textContent = "No se pudo cambiar el estado de "+device.name+".";
      } finally {
        this.#busy.delete(entity);
        this.#syncStates();
      }
    }

    #schedule() {
      if (!this.isConnected || this.#frame || !this.#config) return;
      this.#frame = requestAnimationFrame(() => { this.#frame = undefined; this.#draw(); });
    }

    #draw() {
      const width = this.#stage.clientWidth, height = this.#stage.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1,2);
      const w = Math.round(width*dpr), h = Math.round(height*dpr);
      if (this.#canvas.width !== w || this.#canvas.height !== h) {
        this.#canvas.width=w;
        this.#canvas.height=h;
      }
      const ctx = this.#canvas.getContext("2d");
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      const floor = this.#config.scene.floors.find(f=>f.id===this.#floor);
      const ratio = this.#image?.naturalHeight ? this.#image.naturalHeight/this.#image.naturalWidth : this.#config.scene.reference_size[1]/this.#config.scene.reference_size[0];
      const project = projection(floor.bounds,[width,height], this.#top ? 0 : this.#angle,
        this.#top ? 1 : .68, ratio, !this.#top && floor.walls.length > 0);
      const poly = (vertices, fill, stroke) => {
        ctx.beginPath();
        vertices.forEach((v,i) => {const [x,y]=project(v); if(i) ctx.lineTo(x,y); else ctx.moveTo(x,y);});
        ctx.closePath();
        if (fill) { ctx.fillStyle=fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=1; ctx.stroke(); }
      };
      if (!floor.exterior) {
        poly(area(floor.bounds).map(([x,y]) => [x,y,-1.2]),"#0b151a");
        poly(area(floor.bounds),"#323c40","#7c8f93");
      }
      ctx.save();
      poly(area(floor.bounds));
      ctx.clip();
      const img = this.#image;
      if (img?.naturalWidth) {
        const origin=project([0,0]), right=project([100,0]), down=project([0,100]);
        ctx.save();
        ctx.transform((right[0]-origin[0])/img.naturalWidth,(right[1]-origin[1])/img.naturalWidth,
          (down[0]-origin[0])/img.naturalHeight,(down[1]-origin[1])/img.naturalHeight,...origin);
        ctx.globalAlpha=.78;
        ctx.drawImage(img,0,0);
        ctx.restore();
      }
      ctx.restore();
      if (!this.#top) drawRaisedPlan(ctx,project,poly,img,floor,floor,this.#config.scene.reference_size);
      ctx.save();
      poly(area(floor.bounds));
      ctx.clip();
      let pending = false;
      const mode=this.getAttribute("data-mirador-motion");const reduced=mode==="off"||(mode!=="on"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      for (const {device} of this.#items) {
        if (this.#domain(device.entity) !== "light") continue;
        const entry = this.#state(device.entity);
        const target = entry?.state === "on" ? 1 : 0;
        if (target) this.#colors.set(device, activeRgb(entry));
        const old = this.#strength.get(device) ?? 0;
        const level = reduced || Math.abs(old-target)<.015 ? target : old+(target-old)*.16;
        this.#strength.set(device,level);
        pending ||= level !== target;
        if (!level) continue;
        const zone = floor.zones.find(([x,y,r,b]) => x<=device.x && device.x<=r && y<=device.y && device.y<=b);
        const [cx,cy] = project([device.x,device.y]);
        const radius = Math.max(18,Math.min(width,height)*.16);
        const rgb = this.#colors.get(device)?.join(",");
        const glow=ctx.createRadialGradient(cx,cy,1,cx,cy,radius);
        glow.addColorStop(0,`rgba(${rgb ?? "255,215,132"},${.88*level})`);
        glow.addColorStop(.42,`rgba(${rgb ?? "255,157,53"},${.50*level})`);
        glow.addColorStop(1,`rgba(${rgb ?? "255,153,42"},0)`);
        ctx.save();
        if (zone) { poly(area(zone)); ctx.clip(); }
        ctx.globalCompositeOperation="screen";
        ctx.fillStyle=glow;
        ctx.fillRect(cx-radius,cy-radius,radius*2,radius*2);
        ctx.restore();
      }
      ctx.restore();
      for (const {device,marker} of this.#items) {
        const [x,y] = project([device.x,device.y,this.#top ? 0 : 1.1]);
        marker.style.left=x+"px";
        marker.style.top=y+"px";
      }
      if (pending) this.#schedule();
    }
  }

  customElements.define(TAG,Plano3DCard);
})();

export function normalizePlan(input={}){
 const floors=arr(input.floors,12).map((f,i)=>{
  const width=planNum(f.width,12,2,100),depth=planNum(f.depth,10,2,100);
  const position=o=>({x:planNum(o.x,0,0,width),y:planNum(o.y,0,0,depth)});
  const rect=o=>{const p=position(o);p.x=Math.min(p.x,width-.1);p.y=Math.min(p.y,depth-.1);return {...p,width:planNum(o.width,Math.min(3,width-p.x),.1,width-p.x),depth:planNum(o.depth,Math.min(2,depth-p.y),.1,depth-p.y)};};
  return {name:planText(f.name,'Planta '+(i+1)),width,depth,reference:imagePath(f.reference),rooms:arr(f.rooms,80).map(r=>({...rect(r),name:planText(r.name,'Habitación'),color:planColor(r.color,'#c7b49a'),walls:r.walls!==false})),walls:arr(f.walls,240).map(w=>({...position(w),x2:planNum(w.x2,width,0,width),y2:planNum(w.y2,0,0,depth),height:planNum(w.height,1.05,.1,3.5)})).filter(w=>Math.hypot(w.x2-w.x,w.y2-w.y)>.03),furniture:arr(f.furniture,180).map(o=>({...rect(o),type:Object.hasOwn(PLAN_KINDS,o.type)?o.type:'block',rotation:[0,90,180,270].includes(Number(o.rotation))?Number(o.rotation):0,color:planColor(o.color,'#84909b'),height:planNum(o.height,.9,.15,3)})),devices:arr(f.devices,150).map(o=>({...position(o),entity:validId(o.entity)?o.entity:'',name:planText(o.name),height:planNum(o.height,.75,0,3.5)}))};
 });
 const reference=input.reference_plan?normalizeReferencePlan(input.reference_plan):null;return {type:'custom:mirador-plan-card',title:planText(input.title,'Plano 3D'),floors,angle:planNum(input.angle,38,-180,180),show_labels:input.show_labels!==false,...motionValue(input.motion),...(reference?{reference_plan:reference}:{})};
}
// Preserve the complete footprint when moving an object or wall.
export function planMove(f,key,o,x,y){
 const wall=key==='walls',rect=key==='rooms'||key==='furniture';
 const dx=wall?o.x2-o.x:rect?o.width:0,dy=wall?o.y2-o.y:rect?o.depth:0;
 const round=n=>Math.round(n*10000)/10000;
 const nx=round(planNum(x,o.x,Math.max(0,-dx),f.width-Math.max(0,dx)));
 const ny=round(planNum(y,o.y,Math.max(0,-dy),f.depth-Math.max(0,dy)));
 return {...o,x:nx,y:ny,...(wall?{x2:round(nx+dx),y2:round(ny+dy)}:{})};
}
export function planSnap(n,step,max){return Math.min(max,Math.max(0,Math.round((step?Math.round(n/step)*step:n)*100)/100));}
// Orthographic projection and invertible 2D tracing coordinates, in metres.
export function planProjection(f,width,height,angle=38,top=false,maxZ=1.6){
 const a=angle*Math.PI/180,co=Math.cos(a),si=Math.sin(a),tilt=top?1:.67,vertical=top?0:Math.sqrt(1-tilt*tilt);
 const raw=([x,y,z=0])=>[co*x-si*y,(si*x+co*y)*tilt-z*vertical,(si*x+co*y)*vertical+z*tilt];
 const corners=[[0,0],[f.width,0],[f.width,f.depth],[0,f.depth]].flatMap(p=>[[...p,0],[...p,maxZ]]).map(raw);
 const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0])),minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
 const pad=Math.min(48,width*.1,height*.1),scale=Math.min(Math.max(1,width-2*pad)/Math.max(.01,maxX-minX),Math.max(1,height-2*pad)/Math.max(.01,maxY-minY)),cx=width/2-(minX+maxX)/2*scale,cy=height/2-(minY+maxY)/2*scale;
 const project=p=>{const [x,y,z]=raw(p);return [cx+x*scale,cy+y*scale,z];};
 project.unproject=(x,y)=>{const u=(x-cx)/scale,v=(y-cy)/scale/tilt;return [co*u+si*v,-si*u+co*v];};project.scale=scale;return project;
}
function shade(hex,k){const v=parseInt(hex.slice(1),16);return '#'+[v>>16&255,v>>8&255,v&255].map(n=>Math.max(0,Math.min(255,Math.round(n*k))).toString(16).padStart(2,'0')).join('');}
const footprint3=(x,y,w,d,z=0)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
function prismFaces(base,h,color){const t=base.map(([x,y,z])=>[x,y,z+h]);return [{points:t,color},...base.map((v,i)=>({points:[v,base[(i+1)%4],t[(i+1)%4],t[i]],color:shade(color,i%2?.68:.82)}))];}
export function planWalls(f){
 const out=[...f.walls],seen=new Set();for(const r of f.rooms)if(r.walls){const p=[[r.x,r.y],[r.x+r.width,r.y],[r.x+r.width,r.y+r.depth],[r.x,r.y+r.depth]];p.forEach((v,i)=>{const u=p[(i+1)%4];const key=[v.join(','),u.join(',')].sort().join('|');if(!seen.has(key)){seen.add(key);out.push({x:v[0],y:v[1],x2:u[0],y2:u[1],height:1.05});}});}return out;
}
export function furnitureFaces(o){
 const faces=[],w=o.width,d=o.depth,a=o.rotation*Math.PI/180,co=Math.cos(a),si=Math.sin(a),cx=o.x+w/2,cy=o.y+d/2,c=o.color,wood='#936d4d',white='#e5ded2',dark='#343e4a';
 const add=(x,y,z,ww,dd,h,color=c)=>{const pts=footprint3(x*w,y*d,ww*w,dd*d,z).map(([px,py,pz])=>{const u=px-w/2,v=py-d/2;return [cx+co*u-si*v,cy+si*u+co*v,pz];});faces.push(...prismFaces(pts,h,color));};
 const legs=(z=.68)=>{for(const x of [.05,.87])for(const y of [.05,.87])add(x,y,0,.08,.08,z,wood);};
 switch(o.type){
 case 'sofa':add(.02,.05,0,.96,.9,.32);add(.08,.07,.32,.84,.21,.6);for(const x of [.09,.5])add(x,.31,.32,.4,.59,.19,shade(c,1.22));add(0,.1,.32,.1,.82,.39);add(.9,.1,.32,.1,.82,.39);break;
 case 'bed':add(.01,.01,0,.98,.98,.36,wood);add(.03,.06,.36,.94,.9,.22,white);add(.04,.04,.58,.92,.07,.62,c);for(const x of [.08,.52])add(x,.13,.58,.39,.2,.13,'#f1e9dd');add(.045,.38,.58,.91,.58,.09,c);break;
 case 'chair':legs(.42);add(.02,.03,.42,.96,.94,.09,c);add(.07,.04,.5,.86,.12,.43,c);break;
 case 'table':for(const x of [.2,.72])for(const y of [.22,.7])add(x,y,0,.08,.08,.72,wood);add(.17,.18,.72,.66,.64,.08,wood);for(const [x,y] of [[.02,.37],[.83,.37],[.37,.02],[.37,.83]]){add(x,y,0,.15,.15,.44,shade(c,.85));add(x,y,.44,.15,.15,.06,c);}break;
 case 'kitchen':add(0,0,0,1,1,.87,c);add(0,0,.87,1,1,.06,'#d9d4c8');add(.12,.2,.93,.21,.55,.013,dark);add(.58,.14,.93,.29,.63,.025,'#abb8bf');add(.03,.04,0,.006,.9,.6,wood);break;
 case 'wardrobe':add(0,0,0,1,1,1.9,c);for(const x of [.46,.52])add(x,.96,.83,.025,.04,.32,white);break;
 case 'desk':legs(.7);add(0,0,.7,1,1,.08,wood);add(.45,.17,.78,.26,.18,.03,dark);add(.33,.19,.81,.5,.07,.32,dark);add(.08,.14,.78,.2,.24,.055,'#bfc4cb');break;
 case 'tv':add(.06,.12,0,.88,.76,.35,wood);add(.43,.34,.35,.14,.28,.13,dark);add(.05,.4,.46,.9,.09,.57,dark);add(.1,.49,.5,.8,.008,.47,'#46667e');break;
 case 'car':add(.08,.02,.22,.84,.96,.54,c);add(.18,.22,.76,.64,.52,.45,shade(c,1.25));add(.22,.24,1.21,.56,.11,.015,'#455d71');add(.22,.62,1.21,.56,.1,.015,'#455d71');for(const x of [.01,.88])for(const y of [.17,.69])add(x,y,0,.11,.17,.42,dark);add(.18,.005,.38,.18,.025,.1,'#eee8c0');add(.65,.005,.38,.18,.025,.1,'#eee8c0');break;
 case 'bath':add(0,0,0,1,1,.56,white);add(.12,.1,.56,.76,.8,.013,'#acc4ca');add(.12,.08,.58,.76,.08,.09,white);add(.08,.1,.58,.08,.8,.09,white);add(.84,.1,.58,.08,.8,.09,white);break;
 case 'toilet':add(.17,.22,0,.66,.7,.43,white);add(.1,.1,.43,.8,.81,.08,'#f1ece5');add(.22,.25,.51,.56,.48,.015,'#8499a8');add(.12,.04,.5,.76,.19,.38,white);break;
 case 'plant':add(.23,.23,0,.54,.54,.42,'#966f54');add(.43,.43,.42,.14,.14,.6,wood);for(const [x,y,z] of [[.1,.25,.8],[.45,.1,1],[.3,.55,.9],[.55,.47,.8]])add(x,y,z,.35,.32,.27,'#658b68');break;
 default:add(0,0,0,1,1,o.height,c);
 }return faces;
}
const planCSS=`
:host{display:block;color:var(--primary-text-color,#edf0f5);font:14px/1.35 system-ui,sans-serif;--surface:var(--ha-card-background,var(--card-background-color,#17212a));--edge:var(--divider-color,#8294a840);--accent:var(--primary-color,#53aee6);--muted:var(--secondary-text-color,#9ba9b7)}
*{box-sizing:border-box}ha-card{display:block;container-type:inline-size;border:1px solid var(--ha-card-border-color,var(--edge));background:var(--surface);border-radius:var(--ha-card-border-radius,17px);padding:12px;overflow:hidden}header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}h2{font-size:17px;margin:0}button,select,input{font:inherit;color:inherit}button{cursor:pointer;border:1px solid var(--edge);background:var(--surface);border-radius:9px;padding:7px 10px}button:focus-visible{outline:2px solid var(--accent)}button[aria-pressed=true]{color:var(--accent);border-color:var(--accent);background:color-mix(in srgb,var(--surface),var(--accent) 10%)}.floors,.tools{display:flex;gap:5px;flex-wrap:wrap}.stage{position:relative;min-height:290px;aspect-ratio:1.35;max-height:680px;background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--surface),#7799b5 13%),var(--surface));border:1px solid var(--edge);border-radius:14px;overflow:hidden}.stage canvas{width:100%;height:100%;display:block;touch-action:pan-y}.markers{position:absolute;inset:0;pointer-events:none}.pin{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;align-items:center;gap:4px;padding:4px 7px;background:#1a2535eb;color:#f4f7fc;box-shadow:0 2px 6px #0005;font-size:10px;font-weight:650;white-space:nowrap;border:1px solid #e6eef27a;max-width:145px;overflow:hidden;text-overflow:ellipsis}.pin ha-icon{--mdc-icon-size:16px;flex:none}.pin[data-on=true]{color:#fff;border-color:var(--glow,#f3bd68);box-shadow:0 0 11px var(--glow,#f3bd68);animation:planPulse 2.4s ease-in-out infinite}.pin[data-unknown=true]{opacity:.66}.pin span{overflow:hidden;text-overflow:ellipsis}.devices{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.devices button{font-size:12px;display:flex;align-items:center;gap:5px}.devices ha-icon{--mdc-icon-size:17px}.devices [data-on=true]{border-color:var(--glow,#f3bd68);color:var(--primary-text-color)}.tools button{padding:5px 8px;font-size:12px}.empty{padding:25px;text-align:center;color:var(--muted)}@keyframes planPulse{50%{box-shadow:0 0 4px var(--glow,#f3bd68)}}${motionRules(`.pin[data-on=true]{animation:none}`)}@container(max-width:450px){.stage{min-height:325px;aspect-ratio:.96}.pin{padding:3px 4px;font-size:9px}.pin ha-icon{--mdc-icon-size:13px}}
@container(min-width:451px){
 :host([data-mirador-density=small]) .stage{max-height:360px;aspect-ratio:2}
 :host([data-mirador-density=half]) .stage{max-height:480px;aspect-ratio:1.75}
 :host([data-mirador-density=large]) .stage{max-height:580px;aspect-ratio:1.5}
}
${integratedCardCSS}
`;
const planIcon=id=>({light:'mdi:lightbulb',switch:'mdi:power',sensor:'mdi:thermometer',binary_sensor:'mdi:door',camera:'mdi:cctv',climate:'mdi:thermostat',media_player:'mdi:television',cover:'mdi:garage'}[id.split('.')[0]]||'mdi:circle-small');
function planDevice(d,states){const s=states[d.entity],active=!!on(s),rgb=s?.attributes?.rgb_color;return {active,unknown:!known(s),color:Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isFinite(n))?'rgb('+rgb.map(n=>Math.max(0,Math.min(255,Math.round(n)))).join(',')+')':'#f3bd68',name:d.name||s?.attributes?.friendly_name||d.entity,value:known(s)?(s.attributes?.unit_of_measurement?s.state+' '+s.attributes.unit_of_measurement:['on','off','open','closed'].includes(s.state)?'':s.state):'—'};}
function canvasPoly(ctx,points,fill,stroke){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();}}
export function paintPlan(ctx,f,project,states,top,labels=true,wallMode=true){
 const p=project;
 // Horizontal surfaces first; render raised geometry back-to-front.
 canvasPoly(ctx,footprint3(0,0,f.width,f.depth,-.12).map(p),'#59646d','#394653');
 for(const r of f.rooms){const outline=footprint3(r.x,r.y,r.width,r.depth,0).map(p);canvasPoly(ctx,outline,r.color,'#7d756b');
 // Only configured and currently active lights create a projected, clipped glow.
 const lights=f.devices.filter(d=>d.entity.startsWith('light.')&&d.x>=r.x&&d.x<=r.x+r.width&&d.y>=r.y&&d.y<=r.y+r.depth&&planDevice(d,states).active);
 if(lights.length){ctx.save();canvasPoly(ctx,outline,null,null);ctx.clip();for(const d of lights){const {color}=planDevice(d,states),[x,y]=p([d.x,d.y,.02]),rad=Math.max(15,p.scale*2.4),g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,color);g.addColorStop(1,'#ffffff00');ctx.globalAlpha=.42;ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);}ctx.restore();}
 }
 const faces=f.furniture.flatMap(furnitureFaces);
 for(const w of planWalls(f)){const dx=w.x2-w.x,dy=w.y2-w.y,len=Math.hypot(dx,dy);if(!len)continue;const nx=-dy/len*.075,ny=dx/len*.075;const base=[[w.x+nx,w.y+ny,0],[w.x2+nx,w.y2+ny,0],[w.x2-nx,w.y2-ny,0],[w.x-nx,w.y-ny,0]];faces.push(...prismFaces(base,wallMode?w.height:.08,'#e1e4e3'));}
 const projected=faces.map(face=>({color:face.color,points:face.points.map(p)}));projected.sort((a,b)=>a.points.reduce((s,v)=>s+v[2],0)/a.points.length-b.points.reduce((s,v)=>s+v[2],0)/b.points.length);for(const face of projected)canvasPoly(ctx,face.points,face.color,'#45505b35');
 if(labels){ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';for(const r of f.rooms){const [x,y]=p([r.x+r.width/2,r.y+r.depth/2,0]);ctx.fillStyle='#182331c4';const label=r.name.slice(0,23),ww=ctx.measureText(label).width+10;ctx.fillRect(x-ww/2,y-8,ww,16);ctx.fillStyle='#fff';ctx.fillText(label,x,y);}}
}
class MiradorPlanCard extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this._floor=0;this._angle=38;this._top=false;this._wall=true;this._markerBound=new WeakSet();}
 static getConfigElement(){return document.createElement('mirador-plan-editor');}
 static getStubConfig(){return {type:'custom:mirador-plan-card',title:'Plano 3D',floors:[]};}
 getCardSize(){return this._c?.reference_plan?12:8;}
 getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
 setConfig(c){this._c=normalizePlan(c);setMotion(this,c.motion);this._floor=Math.min(this._floor,Math.max(0,this._c.floors.length-1));this._angle=this._c.angle;this._render();}
 set hass(h){this._hass=h;if(this._reference){this._reference.hass=h;return;}const f=this._c?.floors[this._floor];if(!f)return;const sig=JSON.stringify(f.devices.map(d=>[d.entity,planDevice(d,h?.states||{})]));if(sig!==this._stateSig){this._stateSig=sig;this._draw();}}
 connectedCallback(){if(this._c)this._render();}
 disconnectedCallback(){this._resize?.disconnect();}
 _render(){const r=this.shadowRoot,c=this._c,f=c.floors[this._floor];this._resize?.disconnect();if(c.reference_plan){const key=JSON.stringify(c.reference_plan);if(this._reference&&this._referenceKey===key&&r.contains(this._reference))return;const child=document.createElement('mirador-reference-renderer');child.preview=this.preview;child.controlsLocked=controlsLocked(this);child.setAttribute('data-mirador-motion',this.getAttribute('data-mirador-motion')||'auto');child.setConfig(c.reference_plan);this._reference=child;this._referenceKey=key;r.replaceChildren(child);if(this._hass)child.hass=this._hass;return;}this._reference=null;r.innerHTML=`<style>${planCSS}</style><ha-card><header><h2>${esc(c.title)}</h2>${f?`<div class="tools"><button data-angle="-45" aria-label="Girar a la izquierda">↶</button><button data-angle="45" aria-label="Girar a la derecha">↷</button><button data-top aria-pressed="${this._top}">2D</button><button data-wall aria-pressed="${this._wall}">Muros</button></div>`:''}</header>${f?`<div class="floors">${c.floors.map((v,i)=>`<button data-floor="${i}" aria-pressed="${i===this._floor}">${esc(v.name)}</button>`).join('')}</div><div class="stage"><canvas aria-label="Maqueta tridimensional de la planta"></canvas><div class="markers"></div></div><div class="devices"></div>`:'<div class="empty">Añade una planta desde el editor para empezar a dibujar.</div>'}</ha-card>`;
 if(!f)return;
 for(const el of r.querySelectorAll('[data-floor]'))el.addEventListener('click',()=>{this._floor=Number(el.dataset.floor);this._render();});
 for(const el of r.querySelectorAll('[data-angle]'))el.addEventListener('click',()=>{this._angle=(this._angle+Number(el.dataset.angle)+360)%360;this._top=false;r.querySelector('[data-top]')?.setAttribute('aria-pressed','false');this._draw();});
 r.querySelector('[data-top]')?.addEventListener('click',e=>{this._top=!this._top;e.currentTarget.setAttribute('aria-pressed',String(this._top));this._draw();});
 r.querySelector('[data-wall]')?.addEventListener('click',e=>{this._wall=!this._wall;e.currentTarget.setAttribute('aria-pressed',String(this._wall));this._draw();});
 const stage=r.querySelector('.stage');if(stage&&typeof ResizeObserver==='function'){this._resize=new ResizeObserver(()=>this._draw());this._resize.observe(stage);}this._draw();}
 _draw(){const r=this.shadowRoot,f=this._c?.floors[this._floor],canvas=r.querySelector('canvas');if(!f||!canvas)return;const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);const states=this._hass?.states||{},maxZ=Math.max(1.6,...f.walls.map(w=>w.height),...f.furniture.map(o=>o.height),...f.devices.map(d=>d.height),2);const p=planProjection(f,rect.width,rect.height,this._top?0:this._angle,this._top,maxZ);paintPlan(ctx,f,p,states,this._top,this._c.show_labels,this._wall);
 const marker=r.querySelector('.markers'),list=r.querySelector('.devices');if(!marker||!list)return;const devices=f.devices.filter(d=>validId(d.entity));const make=(d,i,pin)=>{const v=planDevice(d,states),pt=p([d.x,d.y,this._top?0:d.height]);return `<button class="${pin?'pin':''}" data-device="${i}" data-plan-entity="${esc(d.entity)}" data-on="${v.active}" data-unknown="${v.unknown}" style="${pin?'left:'+pt[0]+'px;top:'+pt[1]+'px;':''}--glow:${v.color}" aria-label="${esc(v.name+(v.value?' '+v.value:''))}"><ha-icon icon="${planIcon(d.entity)}"></ha-icon><span>${esc(v.name)}${v.value?' · '+esc(v.value):''}</span></button>`;};
 // Keep DOM stable during state updates when possible, especially for touch and hold.
 const sig=JSON.stringify(devices.map((d,i)=>[d.entity,planDevice(d,states),p([d.x,d.y,this._top?0:d.height])]));
 if(this._markerSig!==sig||!marker.children.length){this._markerSig=sig;for(const [target,pin] of [[marker,true],[list,false]]){const template=document.createElement('template');template.innerHTML=devices.map((d,i)=>make(d,i,pin)).join('');patchModuleDOM(target,template.content);}for(const el of r.querySelectorAll('[data-device]'))if(!this._markerBound.has(el)){this._markerBound.add(el);preventControl(this,el);this._bind(el,devices[Number(el.dataset.device)]);}}
 }
 _bind(el,d){let timer,held=false;const cancel=()=>clearTimeout(timer);el.addEventListener('pointerdown',()=>{held=false;timer=setTimeout(()=>{held=true;this._info(d.entity);},550);});for(const ev of ['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,cancel);el.addEventListener('contextmenu',ev=>{ev.preventDefault();cancel();held=true;this._info(d.entity);});el.addEventListener('click',()=>{if(!held){const state=this._hass?.states?.[d.entity];if(!this.preview&&!controlsLocked(this)&&typeof this._hass?.callService==='function'&&/^(light|switch)\./.test(d.entity)&&['on','off'].includes(state?.state))Promise.resolve(this._hass.callService(d.entity.split('.')[0],state.state==='on'?'turn_off':'turn_on',{entity_id:d.entity})).catch(()=>this._info(d.entity));else this._info(d.entity);}held=false;});}
 _info(id){if(this.preview||controlsLocked(this)||!this._hass?.states?.[id])return;this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));}
}
const planEditorCSS=`
:host{display:block;color:var(--primary-text-color,#263238);font:14px/1.45 system-ui,sans-serif;--edge:var(--divider-color,#8899aa50);--surface:var(--card-background-color,#fff);--accent:var(--primary-color,#2885c5)}*{box-sizing:border-box}button,input,select{font:inherit;color:inherit;min-width:0}button{background:var(--surface);border:1px solid var(--edge);border-radius:8px;padding:7px 10px;cursor:pointer}button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:color-mix(in srgb,var(--surface),var(--accent) 10%)}label{display:grid;gap:3px;font-size:12px;font-weight:600}input:not([type=checkbox]),select{background:var(--surface);border:1px solid var(--edge);padding:7px;border-radius:8px;width:100%}input:focus-visible,select:focus-visible,button:focus-visible{outline:2px solid var(--accent)}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px}.wide{grid-column:1/-1}.section{border-bottom:1px solid var(--edge);padding:12px 0}.bar{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:6px 0}.bar button{font-size:12px}h3{margin:0 0 7px;font-size:15px}p{margin:5px 0;color:var(--secondary-text-color,#697682);font-size:12px}.map{position:relative;width:100%;background-color:color-mix(in srgb,var(--surface),#668aa5 15%);background-image:linear-gradient(to right,#8499a53b 1px,transparent 1px),linear-gradient(to bottom,#8499a53b 1px,transparent 1px);border:1px solid var(--edge);border-radius:8px;overflow:hidden;touch-action:manipulation;cursor:crosshair;margin:8px 0}.map img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;opacity:var(--reference-opacity,.65);pointer-events:none}.map[data-grid=false]{background-image:none}.bar button:disabled{opacity:.42;cursor:default}.map .shape{position:absolute;border:1px solid #536676;padding:0;color:#151c25;background:#c4b39b9c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:grid;place-items:center;font-size:10px;font-weight:600;border-radius:0;cursor:pointer}.map .furniture{background:#7c94b0cb;color:#13212c;border:1px solid #43566c}.map .wall{height:6px;background:#374756;border:0;transform-origin:0 50%;border-radius:2px}.map .device{transform:translate(-50%,-50%);border-radius:50%;width:21px;height:21px;padding:0;background:#152838;color:#fff;border:1px solid white;z-index:3;font-size:10px}.map .selected{outline:2px solid #ffab40;z-index:4}.map[data-mode=select] .shape{touch-action:none;cursor:grab}.map[data-mode=select] .shape:active{cursor:grabbing}.plan-preview{width:100%;height:auto;aspect-ratio:1.55;border:1px solid var(--edge);border-radius:8px;display:block;background:color-mix(in srgb,var(--surface),#668aa5 12%)}.map[data-mode]:not([data-mode=select]) .shape{pointer-events:none}.measure-line{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:visible}.measure-line line{stroke:#ffab40;stroke-width:3;stroke-dasharray:6 4}.anchor{position:absolute;transform:translate(-50%,-50%);width:13px;height:13px;background:#ffb13c;border:2px solid #fff;border-radius:50%;pointer-events:none;z-index:5}.danger{color:#bd4d4d}.swatch{padding:3px!important;height:33px}.mini-list{display:flex;gap:4px;flex-wrap:wrap}.mini-list button{font-size:11px;padding:4px 7px}.empty{padding:16px;text-align:center;color:var(--secondary-text-color)}ha-selector{display:block}
`;
const EDIT_COLLECTIONS={rooms:'Habitaciones',walls:'Muros',furniture:'Muebles',devices:'Dispositivos'};
const editorName=(o,key,i)=>key==='rooms'?o.name:key==='furniture'?PLAN_KINDS[o.type]:key==='devices'?o.name||o.entity||'Dispositivo '+(i+1):'Muro '+(i+1);
const defaultPlanFloor=()=>({name:'Planta nueva',width:12,depth:10,reference:'',rooms:[],walls:[],furniture:[],devices:[]});
class MiradorPlanEditor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this._draft=normalizePlan({});this._floor=0;this._mode='select';this._selected=null;this._anchor=null;this._nextFurniture='sofa';this._snap=.1;this._preview=false;this._undo=[];this._redo=[];this._committed=JSON.stringify(this._draft);this._referenceOpacity=.65;this._grid=true;this._previewAngle=38;this._previewTop=false;this._measurement=null;}
 setConfig(c){const next=normalizePlan(c),signature=JSON.stringify(next);if(signature===this._committed)return;this._measurement=null;this._draft=next;this._committed=signature;this._undo=[];this._redo=[];this._previewAngle=next.angle;this._floor=Math.min(this._floor,Math.max(0,next.floors.length-1));this._selected=null;this._anchor=null;this._mode='select';if(this.isConnected)this._render();}
 connectedCallback(){this._render();}
 set hass(h){this._hass=h;for(const el of this.shadowRoot.querySelectorAll('ha-selector'))el.hass=h;this._entities();}
 _emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:normalizePlan(this._draft)},bubbles:true,composed:true}));}
 _save(){this._measurement=null;this._draft=normalizePlan(this._draft);const signature=JSON.stringify(this._draft);if(signature!==this._committed){this._undo.push(this._committed);if(this._undo.length>40)this._undo.shift();this._redo=[];this._committed=signature;this._emit();}this._render();}
 _history(redo=false){this._measurement=null;const from=redo?this._redo:this._undo,to=redo?this._undo:this._redo;if(!from.length)return;to.push(this._committed);this._committed=from.pop();this._draft=JSON.parse(this._committed);this._previewAngle=this._draft.angle;this._previewTop=false;this._floor=Math.min(this._floor,Math.max(0,this._draft.floors.length-1));this._selected=null;this._anchor=null;this._mode='select';this._emit();this._render();}
 _drawPreview(){const preview=this.shadowRoot.querySelector('.plan-preview'),f=this._floorData();if(!preview||!f)return;const ctx=preview.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,preview.width,preview.height);const p=planProjection(f,preview.width,preview.height,this._previewTop?0:this._previewAngle,this._previewTop,Math.max(2,...f.walls.map(w=>w.height),...f.furniture.map(o=>o.height)));paintPlan(ctx,f,p,this._hass?.states||{},this._previewTop,this._draft.show_labels,true);}
 _floorData(){return this._draft.floors[this._floor];}
 _setMode(mode){this._mode=mode;this._anchor=null;this._measurement=null;this._render();}
 _entities(){const list=this.shadowRoot.querySelector('#plan-entities');if(!list)return;const sig=Object.keys(this._hass?.states||{}).join('|');if(list.dataset.sig===sig)return;list.dataset.sig=sig;list.replaceChildren();for(const id of Object.keys(this._hass?.states||{})){const option=document.createElement('option');option.value=id;option.label=this._hass.states[id]?.attributes?.friendly_name||id;list.append(option);}}
 _selectedFields(f){const a=this._selected;if(!a||!f[a.key]?.[a.i])return '<p>Selecciona un elemento del plano para ajustar medidas, color y entidad.</p>';const o=f[a.key][a.i],num=(k,l)=>`<label>${l}<input data-object="${k}" type="number" step=".1" value="${esc(o[k]??'')}"></label>`,txt=(k,l)=>`<label>${l}<input data-object="${k}" value="${esc(o[k]??'')}"></label>`,color=()=>`<label>Color<input class="swatch" data-object="color" type="color" value="${esc(o.color)}"></label>`;
 let html=num('x','X (m)')+num('y','Y (m)');
 if(a.key==='rooms')html=txt('name','Nombre')+html+num('width','Ancho (m)')+num('depth','Fondo (m)')+color()+`<label>Muros automáticos<input data-object="walls" type="checkbox" ${o.walls?'checked':''}></label>`;
 if(a.key==='walls')html+=num('x2','X final (m)')+num('y2','Y final (m)')+num('height','Altura (m)');
 if(a.key==='furniture')html=`<label>Modelo<select data-object="type">${Object.entries(PLAN_KINDS).map(([v,n])=>`<option value="${v}" ${o.type===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`+html+num('width','Ancho (m)')+num('depth','Fondo (m)')+(o.type==='block'?num('height','Altura (m)'):'')+color()+`<label>Giro<select data-object="rotation">${[0,90,180,270].map(v=>`<option value="${v}" ${o.rotation===v?'selected':''}>${v}°</option>`).join('')}</select></label>`;
 if(a.key==='devices')html=txt('name','Nombre visible')+`<label class="wide">Entidad<div data-entity-editor></div></label>`+html+num('height','Altura del marcador (m)');
 return `<div class="bar"><strong>${esc(editorName(o,a.key,a.i))}</strong><button class="danger" data-delete-object>Quitar elemento</button></div><div class="fields">${html}</div><p>Arrastra el elemento sobre el plano o ajusta sus coordenadas.</p><div class="bar"><button data-moving>↔ Mover</button>${a.key!=='devices'?'<button data-duplicate>Duplicar elemento</button>':''}</div>`;
 }

 _render(){const r=this.shadowRoot,c=this._draft,f=this._floorData();if(c.reference_plan){r.innerHTML=`<style>${imageEditorCss}${planEditorCSS}</style><section class="section"><h3>Plano de referencia</h3><p>${c.reference_plan.scene.floors.length} plantas · ${c.reference_plan.devices.length} dispositivos. Se conserva la geometría original. Puedes cambiar la imagen y revisar las entidades sin redibujar el plano.</p><div data-reference-image></div><div data-reference-devices></div></section>`;imageEditor(this,r.querySelector('[data-reference-image]'),'Imagen del plano',c.reference_plan.image,value=>{if(value){this._draft.reference_plan.image=value;this._save();}});const fields=r.querySelector('[data-reference-devices]');c.reference_plan.devices.forEach((d,i)=>{const label=document.createElement('label');label.textContent=d.name+' · '+d.floor;const sel=document.createElement('input');sel.value=d.entity;sel.setAttribute('list','plan-entities');sel.onchange=()=>{if(validId(sel.value)&&sel.value.split('.')[0]===d.entity.split('.')[0]){this._draft.reference_plan.devices[i].entity=sel.value;this._save();}else sel.value=d.entity;};label.append(sel);fields.append(label);});const list=document.createElement('datalist');list.id='plan-entities';fields.append(list);this._entities();return;}const pct=(v,n)=>v/n*100+'%';const sel=(key,i)=>this._selected?.key===key&&this._selected.i===i?'selected':'';
 const rect=(o,key,i,label)=>`<button class="shape ${key==='furniture'?'furniture':''} ${sel(key,i)}" data-select="${key}:${i}" style="left:${pct(o.x,f.width)};top:${pct(o.y,f.depth)};width:${pct(o.width,f.width)};height:${pct(o.depth,f.depth)};${key==='furniture'?'transform:rotate('+o.rotation+'deg);':'background:'+esc(o.color)+'90;'}" title="${esc(label)}">${esc(label)}</button>`;
 const wall=(o,i)=>`<button class="shape wall ${sel('walls',i)}" data-select="walls:${i}" style="left:${pct(o.x,f.width)};top:${pct(o.y,f.depth)};width:${pct(Math.hypot(o.x2-o.x,o.y2-o.y),f.width)};transform:rotate(${Math.atan2(o.y2-o.y,o.x2-o.x)*180/Math.PI}deg)" title="Muro ${i+1}"></button>`;
 const device=(o,i)=>`<button class="shape device ${sel('devices',i)}" data-select="devices:${i}" style="left:${pct(o.x,f.width)};top:${pct(o.y,f.depth)}" title="${esc(editorName(o,'devices',i))}">${i+1}</button>`;
 r.innerHTML=`<style>${imageEditorCss}${planEditorCSS}</style><section class="section"><div class="fields"><label>Título<input data-main="title" value="${esc(c.title)}"></label><label>Nombres de habitaciones<input type="checkbox" data-main="show_labels" ${c.show_labels?'checked':''}></label><label>Animaciones<select data-main="motion">${cardMotionChoices.map(([k,v])=>`<option value="${k}" ${(c.motion||'inherit')===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label></div><div class="bar">${c.floors.map((v,i)=>`<button data-floor="${i}" aria-pressed="${i===this._floor}">${esc(v.name)}</button>`).join('')}<button data-add-floor>+ Planta</button></div><div class="bar"><button data-undo ${this._undo.length?'':'disabled'}>↶ Deshacer</button><button data-redo ${this._redo.length?'':'disabled'}>↷ Rehacer</button></div></section>${f?`<section class="section"><h3>Planta y plano de referencia</h3><div class="fields"><label>Nombre<input data-floor-field="name" value="${esc(f.name)}"></label><label>Ancho (m)<input data-floor-field="width" type="number" min="2" max="100" step=".1" value="${f.width}"></label><label>Fondo (m)<input data-floor-field="depth" type="number" min="2" max="100" step=".1" value="${f.depth}"></label><label class="wide">Imagen de referencia (opcional)</label><div class="wide" data-reference-selector></div></div><div class="bar"><button data-copy-floor ${c.floors.length>=12?'disabled':''}>Duplicar planta (sin mandos)</button><button class="danger" data-delete-floor>Quitar planta</button></div></section>
 <section class="section"><h3>Dibujar planta</h3><div class="bar">${[['select','Seleccionar'],['rooms','+ Habitación'],['walls','+ Muro'],['furniture','+ Mueble'],['devices','+ Dispositivo'],['measure','Medir']].map(([key,l])=>`<button data-mode="${key}" aria-pressed="${this._mode===key}">${l}</button>`).join('')}</div>
 ${this._mode==='furniture'?`<label>Modelo a colocar<select data-furniture-kind>${Object.entries(PLAN_KINDS).map(([v,n])=>`<option value="${v}" ${this._nextFurniture===v?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}
 <p>${this._mode==='measure'?(this._anchor?'Pulsa el segundo punto para medir.':'Pulsa dos puntos para medir una distancia.') :this._mode==='rooms'||this._mode==='walls'?(this._anchor?'Pulsa el segundo extremo.':'Pulsa el primer extremo y después el segundo.') :this._mode==='move'?'Pulsa donde quieras colocar el elemento.':this._mode==='select'?'Pulsa un elemento para editarlo o arrástralo para moverlo.':'Pulsa para colocar el elemento.'}</p>
 <div class="bar"><label>Ajuste a cuadrícula<select data-snap>${[[0,'Libre'],[.1,'10 cm'],[.25,'25 cm'],[.5,'50 cm'],[1,'1 m']].map(([v,n])=>`<option value="${v}" ${this._snap===v?'selected':''}>${n}</option>`).join('')}</select></label><button data-grid aria-pressed="${this._grid}">Cuadrícula</button><button data-preview aria-pressed="${this._preview}">Vista 3D</button></div>${f.reference?`<label>Opacidad de imagen guía <input data-reference-opacity type="range" min="0" max="100" value="${Math.round(this._referenceOpacity*100)}"></label>`:''}
 <div class="map" data-map data-mode="${this._mode}" data-grid="${this._grid}" style="--reference-opacity:${this._referenceOpacity};aspect-ratio:${f.width}/${f.depth};max-width:${500*f.width/f.depth}px;background-size:${100/f.width}% ${100/f.depth}%">${imgTag(f.reference)}${f.rooms.map((o,i)=>rect(o,'rooms',i,o.name)).join('')}${f.walls.map(wall).join('')}${f.furniture.map((o,i)=>rect(o,'furniture',i,PLAN_KINDS[o.type])).join('')}${f.devices.map(device).join('')}${this._measurement?`<svg class="measure-line" viewBox="0 0 ${f.width} ${f.depth}" preserveAspectRatio="none" aria-hidden="true"><line x1="${this._measurement[0]}" y1="${this._measurement[1]}" x2="${this._measurement[2]}" y2="${this._measurement[3]}" vector-effect="non-scaling-stroke"/></svg>`:''}${this._anchor?`<span class="anchor" style="left:${pct(this._anchor[0],f.width)};top:${pct(this._anchor[1],f.depth)}"></span>`:''}</div>
 ${this._measurement?`<p role="status" data-measure-result>Distancia: ${reading(Math.hypot(this._measurement[2]-this._measurement[0],this._measurement[3]-this._measurement[1]),'m')}</p>`:''}
 ${this._preview?`<div class="bar"><button data-preview-angle="-45" aria-label="Girar vista a la izquierda">↶</button><button data-preview-angle="45" aria-label="Girar vista a la derecha">↷</button><button data-preview-top aria-pressed="${this._previewTop}">Desde arriba</button><button data-preview-save>Usar este ángulo</button></div><canvas class="plan-preview" width="640" height="410" aria-label="Vista previa 3D"></canvas>`:''}
 ${Object.entries(EDIT_COLLECTIONS).map(([key,l])=>f[key].length?`<p>${l}</p><div class="mini-list">${f[key].map((o,i)=>`<button data-select="${key}:${i}" aria-pressed="${this._selected?.key===key&&this._selected.i===i}">${esc(editorName(o,key,i))}</button>`).join('')}</div>`:'').join('')}</section>
 <section class="section"><h3>Propiedades</h3>${this._selectedFields(f)}</section>`:'<div class="empty">Crea la primera planta. Después puedes dibujar las habitaciones sobre una cuadrícula o importar una imagen como guía.</div>'}`;
 r.querySelector('[data-undo]')?.addEventListener('click',()=>this._history());r.querySelector('[data-redo]')?.addEventListener('click',()=>this._history(true));
 for(const el of r.querySelectorAll('[data-main]'))el.addEventListener('change',()=>{this._draft[el.dataset.main]=el.type==='checkbox'?el.checked:el.value;this._save();});
 for(const el of r.querySelectorAll('[data-floor]'))el.addEventListener('click',()=>{this._floor=Number(el.dataset.floor);this._selected=null;this._mode='select';this._anchor=null;this._measurement=null;this._render();});
 r.querySelector('[data-add-floor]')?.addEventListener('click',()=>{if(c.floors.length>=12)return;c.floors.push(defaultPlanFloor());this._floor=c.floors.length-1;this._selected=null;this._mode='select';this._anchor=null;this._save();});
 if(!f)return;
 for(const el of r.querySelectorAll('[data-floor-field]'))el.addEventListener('change',()=>{f[el.dataset.floorField]=el.type==='number'?Number(el.value):el.value;this._save();});
 r.querySelector('[data-copy-floor]')?.addEventListener('click',()=>{if(c.floors.length>=12)return;const clone=JSON.parse(JSON.stringify(f));clone.name=(f.name+' (copia)').slice(0,100);clone.devices=clone.devices.map(d=>({...d,entity:''}));c.floors.push(clone);this._floor=c.floors.length-1;this._selected=null;this._anchor=null;this._measurement=null;this._mode='select';this._save();});
 r.querySelector('[data-delete-floor]')?.addEventListener('click',()=>{if(!window.confirm('¿Quitar esta planta y todos sus elementos?'))return;c.floors.splice(this._floor,1);this._floor=Math.max(0,this._floor-1);this._selected=null;this._anchor=null;this._save();});
 for(const el of r.querySelectorAll('button[data-mode]'))el.addEventListener('click',()=>this._setMode(el.dataset.mode));
 const kind=r.querySelector('[data-furniture-kind]');kind?.addEventListener('change',()=>{this._nextFurniture=kind.value;});
 for(const el of r.querySelectorAll('[data-select]'))el.addEventListener('click',ev=>{ev.stopPropagation();const [key,index]=el.dataset.select.split(':');this._selected={key,i:Number(index)};this._mode='select';this._anchor=null;this._render();});
 r.querySelector('[data-snap]')?.addEventListener('change',ev=>{this._snap=Number(ev.target.value);});
 r.querySelector('[data-preview]')?.addEventListener('click',()=>{this._preview=!this._preview;this._render();});
 r.querySelector('[data-grid]')?.addEventListener('click',ev=>{this._grid=!this._grid;ev.currentTarget.setAttribute('aria-pressed',String(this._grid));r.querySelector('[data-map]').dataset.grid=String(this._grid);});
 r.querySelector('[data-reference-opacity]')?.addEventListener('input',ev=>{this._referenceOpacity=Number(ev.target.value)/100;r.querySelector('[data-map]').style.setProperty('--reference-opacity',this._referenceOpacity);});
 for(const b of r.querySelectorAll('[data-preview-angle]'))b.onclick=()=>{this._previewAngle=(this._previewAngle+Number(b.dataset.previewAngle)+540)%360-180;this._previewTop=false;r.querySelector('[data-preview-top]').setAttribute('aria-pressed','false');this._drawPreview();};
 r.querySelector('[data-preview-top]')?.addEventListener('click',ev=>{this._previewTop=!this._previewTop;ev.currentTarget.setAttribute('aria-pressed',String(this._previewTop));this._drawPreview();});
 r.querySelector('[data-preview-save]')?.addEventListener('click',()=>{this._draft.angle=this._previewAngle;this._save();});
 const map=r.querySelector('[data-map]');if(map){map.addEventListener('click',ev=>{if(this._mode==='select')return;const b=map.getBoundingClientRect();if(!b.width||!b.height)return;const x=planSnap((ev.clientX-b.left)/b.width*f.width,this._snap,f.width),y=planSnap((ev.clientY-b.top)/b.height*f.depth,this._snap,f.depth);this._place(x,y);});
 for(const shape of map.querySelectorAll('.shape')){let drag=null;
 shape.addEventListener('pointerdown',ev=>{if(this._mode!=='select'||ev.button!==0)return;const [key,index]=shape.dataset.select.split(':'),i=Number(index),o=f[key][i],b=map.getBoundingClientRect();if(!b.width||!b.height)return;drag={key,i,o,b,startX:ev.clientX,startY:ev.clientY,id:ev.pointerId,moved:false,original:shape.style.translate};shape.setPointerCapture?.(ev.pointerId);});
 shape.addEventListener('pointermove',ev=>{if(!drag||drag.id!==ev.pointerId)return;const dx=ev.clientX-drag.startX,dy=ev.clientY-drag.startY;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;const x=planSnap(drag.o.x+dx/drag.b.width*f.width,this._snap,f.width),y=planSnap(drag.o.y+dy/drag.b.height*f.depth,this._snap,f.depth);drag.next=planMove(f,drag.key,drag.o,x,y);shape.style.translate=`${(drag.next.x-drag.o.x)/f.width*drag.b.width}px ${(drag.next.y-drag.o.y)/f.depth*drag.b.height}px`;});
 shape.addEventListener('pointerup',ev=>{if(!drag||drag.id!==ev.pointerId)return;const d=drag;drag=null;if(!d.moved||!d.next)return;f[d.key][d.i]=d.next;this._selected={key:d.key,i:d.i};this._save();});
 shape.addEventListener('pointercancel',()=>{if(drag){shape.style.translate=drag.original;drag=null;}});
 }const image=map.querySelector('img[data-src]');if(image){const src=image.dataset.src;if(src.startsWith('media-source://')){this._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(v=>{if(image.isConnected&&v.url)image.src=this._hass.hassUrl?this._hass.hassUrl(v.url):v.url;}).catch(()=>{});}else image.src=src;}}
 this._drawPreview();
 const reference=r.querySelector('[data-reference-selector]');if(reference)imageEditor(this,reference,'Plano de referencia',f.reference,v=>{f.reference=v;this._save();});

 const a=this._selected;if(a&&f[a.key]?.[a.i]){const o=f[a.key][a.i];for(const el of r.querySelectorAll('[data-object]'))el.addEventListener('change',()=>{o[el.dataset.object]=el.type==='checkbox'?el.checked:el.type==='number'||el.dataset.object==='rotation'?Number(el.value):el.value;this._save();});
 r.querySelector('[data-delete-object]')?.addEventListener('click',()=>{f[a.key].splice(a.i,1);this._selected=null;this._save();});
 r.querySelector('[data-moving]')?.addEventListener('click',()=>this._setMode('move'));
 r.querySelector('[data-duplicate]')?.addEventListener('click',()=>{const limits={rooms:80,walls:240,furniture:180};if(!limits[a.key]||f[a.key].length>=limits[a.key])return;const copy=planMove(f,a.key,o,o.x+.3,o.y+.3);if(copy.x===o.x&&copy.y===o.y)Object.assign(copy,planMove(f,a.key,o,o.x-.3,o.y-.3));if(a.key==='rooms')copy.name=(o.name+' (copia)').slice(0,100);f[a.key].push(copy);this._selected={key:a.key,i:f[a.key].length-1};this._save();});
 const cell=r.querySelector('[data-entity-editor]');if(cell){if(customElements.get('ha-selector')&&this._hass){const el=document.createElement('ha-selector');el.hass=this._hass;el.selector={entity:{}};el.value=o.entity||undefined;el.addEventListener('value-changed',ev=>{ev.stopPropagation();o.entity=ev.detail.value||'';this._save();});cell.append(el);}else{const el=document.createElement('input');el.value=o.entity;el.setAttribute('list','plan-entities');el.placeholder='light.salon';el.addEventListener('change',()=>{o.entity=el.value;this._save();});const list=document.createElement('datalist');list.id='plan-entities';cell.append(el,list);this._entities();}}}
 }
 _place(x,y){const f=this._floorData(),mode=this._mode;if(!f)return;const limits={rooms:80,walls:240,furniture:180,devices:150};if(limits[mode]&&f[mode].length>=limits[mode])return;if(mode==='measure'){if(!this._anchor){this._measurement=null;this._anchor=[x,y];}else{this._measurement=[...this._anchor,x,y];this._anchor=null;}this._render();return;}if(mode==='move'){const a=this._selected,o=f[a?.key]?.[a.i];if(o)f[a.key][a.i]=planMove(f,a.key,o,x,y);this._mode='select';this._save();return;}if(mode==='rooms'||mode==='walls'){if(!this._anchor){this._anchor=[x,y];this._render();return;}const [ax,ay]=this._anchor;this._anchor=null;if(mode==='rooms'){if(Math.abs(x-ax)<.1||Math.abs(y-ay)<.1){this._render();return;}f.rooms.push({name:'Habitación '+(f.rooms.length+1),x:Math.min(ax,x),y:Math.min(ay,y),width:Math.abs(x-ax),depth:Math.abs(y-ay),color:'#c7b49a',walls:true});}else{if(Math.hypot(x-ax,y-ay)<.1){this._render();return;}f.walls.push({x:ax,y:ay,x2:x,y2:y,height:1.05});}}else if(mode==='furniture'){const sizes={sofa:[2.2,.9],bed:[1.6,2],table:[2,1.8],chair:[.5,.5],kitchen:[2.7,.65],wardrobe:[1.7,.6],desk:[1.4,.7],tv:[1.5,.45],car:[1.85,4.45],bath:[.8,1.7],toilet:[.5,.7],plant:[.55,.55],block:[1,1]};const [w,d]=sizes[this._nextFurniture]||[1,1];f.furniture.push({type:this._nextFurniture,x,y,width:w,depth:d,rotation:0,color:'#84909b',height:.9});}else if(mode==='devices')f.devices.push({entity:'',name:'',x,y,height:.75});else return;this._selected={key:mode,i:f[mode].length-1};this._mode='select';this._save();}
}
if(!customElements.get('mirador-plan-card'))customElements.define('mirador-plan-card',MiradorPlanCard);
if(!customElements.get('mirador-plan-editor'))customElements.define('mirador-plan-editor',MiradorPlanEditor);
if(!window.customCards.some(c=>c.type==='mirador-plan-card'))window.customCards.push({type:'mirador-plan-card',name:'Mirador · Plano 3D',description:'Dibuja plantas, añade muebles en volumen y coloca dispositivos sobre la maqueta.',preview:true});

// Mirador · Impresora 3D — visual monitoring, not a heater/motor controller.
const PRINTER_FIELDS=[['power_switch','Enchufe / alimentación'],['printer_state','Estado Klipper'],['print_state','Estado de impresión'],['progress','Progreso (%)'],['filename','Archivo activo'],['time_left','Tiempo restante'],['eta','Hora estimada'],['layer','Capa actual'],['total_layer','Total de capas'],['speed','Velocidad'],['power','Consumo W'],['bed','Temperatura cama'],['bed_target','Objetivo cama'],['chamber','Temperatura recinto'],['chamber_target','Objetivo recinto'],['active_tool','Herramienta seleccionada (opcional)'],['camera','Cámara principal'],['camera_detail','Segunda cámara (opcional)'],['thumbnail','Imagen de pieza (opcional)']];
const PRINTER_MEDIA_SIZES=[['100','Completo · 100 %'],['85','Grande · 85 %'],['70','Mediano · 70 %'],['55','Pequeño · 55 %']];
export function printerMediaSize(value){return PRINTER_MEDIA_SIZES.some(([k])=>k===String(value))?String(value):'100';}
MODULES.printer={name:'Impresora 3D',list:'items',fields:[...PRINTER_FIELDS.map(([k,l])=>[k,l,'entity']),['power_control','Permitir encender/apagar con confirmación','optbool'],['camera_view','Visualización de las cámaras','camera-view'],['illustration_size','Tamaño de la ilustración y animación','printer-media-size'],['printer_camera_size','Tamaño de las cámaras','printer-media-size'],['printer_sensor_size','Tamaño de los datos (respecto a la ilustración)','printer-media-size'],['image','Ilustración de la impresora','image'],['image_off','Imagen apagada (opcional)','image'],['image_printing','Imagen o GIF imprimiendo (opcional)','image']],item:[['name','Nombre del cabezal','text'],['entity','Temperatura del extrusor','entity'],['target','Temperatura objetivo','entity'],['heater','Potencia calentador (%)','entity'],['led','LED del cabezal (opcional)','entity'],['tool_id','Valor exacto de herramienta activa (opcional)','text']]};
export function normalizePrinter(input={}){
 const c={type:'custom:mirador-printer-card',title:planText(input.title,'Impresora 3D'),...motionValue(input.motion)};
 for(const [k] of PRINTER_FIELDS)if(validId(input[k]))c[k]=input[k];
 for(const k of ['image','image_off','image_printing']){const v=imagePath(input[k]);if(v)c[k]=v;}
 c.camera_view=input.camera_view==='auto'?'auto':'live';
 c.illustration_size=printerMediaSize(input.illustration_size);
 c.printer_camera_size=printerMediaSize(input.printer_camera_size);
 c.printer_sensor_size=printerMediaSize(input.printer_sensor_size);
 c.layout_density=['small','half','large','full'].includes(input.layout_density)?input.layout_density:'full';
 if(input.power_control===true)c.power_control=true;
 c.items=arr(input.items,16).filter(o=>validId(o.entity)).map((o,i)=>({name:planText(o.name,'T'+i),entity:o.entity,target:validId(o.target)?o.target:undefined,heater:validId(o.heater)?o.heater:undefined,led:validId(o.led)?o.led:undefined,tool_id:planText(o.tool_id)}));
 return c;
}
export function printerPowerCommand(input,states={}){
 const id=input?.power_switch,state=states[id]?.state;
 if(input?.power_control!==true||!validId(id)||!id.startsWith('switch.')||!['on','off'].includes(state))return null;
 return {entity:id,previous:state,service:state==='on'?'turn_off':'turn_on'};
}
const pState=s=>known(s)&&typeof s.state==='string'?s.state.trim().toLowerCase():'';
function printerTime(s){const n=numeric(s);if(n===null||n<0)return null;const u=s?.attributes?.unit_of_measurement;return u==='h'?n*60:u==='min'?n:u==='s'?n/60:null;}
const printerETA=v=>{const t=typeof v==='string'?new Date(v):null;if(!t||!Number.isFinite(t.getTime()))return '—';const now=new Date(),same=t.toDateString()===now.toDateString();return new Intl.DateTimeFormat('es-ES',{...(same?{}:{day:'numeric',month:'short'}),hour:'2-digit',minute:'2-digit'}).format(t);};
const printerMinutes=n=>n===null?'—':Math.round(n)>=60?Math.floor(Math.round(n)/60)+' h '+Math.round(n)%60+' min':Math.round(n)+' min';
const printerNum=(s,unit,min=0,max=Infinity)=>{const n=numeric(s);return (unit===undefined||s?.attributes?.unit_of_measurement===unit)&&n!==null&&n>=min&&n<=max?n:null;};
export function printerModel(input,states={}){
 const c=normalizePrinter(input),s=k=>states[c[k]],powerState=pState(s('power_switch')),printer=pState(s('printer_state')),job=pState(s('print_state'));
 let status='unknown';
 if(powerState==='off')status='off';
 else if(['error','shutdown','disconnected'].includes(printer)||job==='error')status='error';
 else if(c.printer_state&&!printer)status='unknown';
 else if(job==='printing')status='printing';
 else if(job==='paused')status='paused';
 else if(['complete','completed'].includes(job))status='complete';
 else if(['cancelled','canceled'].includes(job))status='cancelled';
 else if(['startup','starting','initializing'].includes(printer))status='starting';
 else if(['standby','idle','ready'].includes(job)||['ready','idle','standby'].includes(printer))status='idle';
 const usable=status!=='off'&&status!=='unknown'&&status!=='starting';
 const read=(k,u,min=0,max=Infinity)=>usable?printerNum(s(k),u,min,max):null;
 const active=pState(s('active_tool'));
 const items=c.items.map(i=>{
  const led=states[i.led],rgb=led?.attributes?.rgb_color,color=led?.state==='on'&&Array.isArray(rgb)&&rgb.length===3&&rgb.every(x=>Number.isFinite(x))?'rgb('+rgb.map(x=>Math.max(0,Math.min(255,Math.round(x)))).join(',')+')':null;
  const actual=usable?printerNum(states[i.entity],'°C',-50,500):null,target=usable?printerNum(states[i.target],'°C',0,500):null,heater=usable?printerNum(states[i.heater],'%',0,100):null;
  // Heating is not proof of tool selection. Mark the active tool only from a real configured entity.
  return {...i,actual,target,targetConfigured:!!i.target,heater,selected:!!(usable&&active&&i.tool_id&&active===i.tool_id.trim().toLowerCase()),color:usable?color:null};
 });
 const bed=read('bed','°C',-50,200),bed_target=read('bed_target','°C',0,200),chamber=read('chamber','°C',-50,150),chamber_target=read('chamber_target','°C',0,150);
 if(status==='idle'&&((bed!==null&&bed_target!==null&&bed_target-bed>3)||items.some(i=>i.actual!==null&&i.target!==null&&i.target-i.actual>5&&i.heater!==null&&i.heater>0)))status='heating';
 const showJob=['printing','paused','complete'].includes(status);
 return {c,status,items,bed,bed_target,chamber,chamber_target,progress:showJob?read('progress','%',0,100):null,filename:showJob&&known(s('filename'))?String(s('filename').state).split('/').pop():null,time:showJob?printerTime(s('time_left')):null,eta:showJob&&known(s('eta'))?s('eta').state:null,layer:showJob?read('layer',undefined,0):null,totalLayer:showJob?read('total_layer',undefined,1):null,speed:status==='printing'?read('speed','mm/s'):null,power:printerNum(s('power'),'W'),showJob};
}
const DEFAULT_PRINTER_ART=new URL('./assets/printer-3d.jpg',import.meta.url).href;
const PRINT_STATUS={off:['Apagada','#788495','mdi:power-off'],idle:['En espera','#67b9d1','mdi:printer-3d-nozzle'],heating:['Calentando','#f6a858','mdi:fire'],printing:['Imprimiendo','#52d5ae','mdi:printer-3d-nozzle'],paused:['En pausa','#eac06d','mdi:pause-circle'],complete:['Terminada','#52d5ae','mdi:check-circle'],cancelled:['Cancelada','#b8a6e0','mdi:stop-circle'],error:['Error de impresora','#f1848b','mdi:alert-circle'],starting:['Iniciando','#75bee5','mdi:progress-clock'],unknown:['Sin estado disponible','#8d9aac','mdi:help-circle']};
// An illustrative CoreXY scene, not telemetry for nozzle position or geometry.
export function printerSceneState(model){
 const status=model?.status||'unknown',progress=Number.isFinite(model?.progress)?Math.min(100,Math.max(0,model.progress)):null;
 return {status,progress,tools:Math.min(4,Math.max(1,model?.items?.length||1)),active:Math.max(-1,(model?.items||[]).findIndex(i=>i.selected))};
}
class MiradorPrinterScene extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.shadowRoot.innerHTML='<style>:host{display:block;width:100%;height:100%}canvas{display:block;width:100%;height:100%;object-fit:contain}</style><canvas width="840" height="520" aria-hidden="true"></canvas>';this.canvas=this.shadowRoot.querySelector('canvas');this.state={status:'unknown',progress:null,tools:1,active:-1};this.time=0;this._tick=this._tick.bind(this);this._visibility=()=>this._sync();}
 connectedCallback(){this.media=window.matchMedia?.('(prefers-reduced-motion: reduce)');this.media?.addEventListener?.('change',this._visibility);document.addEventListener('visibilitychange',this._visibility);this._sync();}
 disconnectedCallback(){cancelAnimationFrame(this.frame);this.frame=0;this.last=null;this.media?.removeEventListener?.('change',this._visibility);document.removeEventListener('visibilitychange',this._visibility);}
 setModel(model,motion){this.state=printerSceneState(model);this.motion=motion;this._sync();}
 _sync(){if(!this.isConnected)return;const animate=this.state.status==='printing'&&this.motion!=='off'&&(this.motion==='on'||!this.media?.matches)&&!document.hidden;this._draw();if(animate&&!this.frame){this.last=null;this.frame=requestAnimationFrame(this._tick);}else if(!animate&&this.frame){cancelAnimationFrame(this.frame);this.frame=0;this.last=null;}}
 _tick(now){this.frame=0;if(!this.isConnected||this.state.status!=='printing'||document.hidden)return;let dt=this.last===null?0:Math.min(.08,(now-this.last)/1000);this.last=now;this.time+=dt;this._draw();this.frame=requestAnimationFrame(this._tick);}
 _draw(){const ctx=this.canvas.getContext('2d');if(!ctx)return;const {progress,tools,active,status}=this.state,t=this.time;const W=840,H=520;ctx.clearRect(0,0,W,H);
 const grad=(x,y,x2,y2,stops)=>{const g=ctx.createLinearGradient(x,y,x2,y2);stops.forEach(([p,c])=>g.addColorStop(p,c));return g;};
 const poly=(pts,fill,stroke,width=1)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}};
 const rect=(x,y,w,h,fill,r=0,stroke)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}};
 const line=(x,y,a,b,c,w=1)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke();};
 const circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
 let bg=ctx.createRadialGradient(420,215,35,420,245,460);bg.addColorStop(0,'#2f4757');bg.addColorStop(.64,'#152630');bg.addColorStop(1,'#0c1720');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 // Workbench, soft shadow, frame depth and chamber.
 poly([[0,460],[840,460],[840,520],[0,520]],grad(0,460,0,520,[[0,'#20343c'],[1,'#0e1920']]));
 ctx.save();ctx.shadowColor='#000c';ctx.shadowBlur=18;poly([[165,462],[620,462],[741,422],[260,416]],'#091217');ctx.restore();
 poly([[179,100],[277,48],[694,48],[595,100]],'#1b2c37','#52636a',2);
 poly([[595,100],[694,48],[694,413],[595,469]],grad(595,100,694,413,[[0,'#263941'],[1,'#15232d']]),'#475661',2);
 rect(179,100,416,369,'#101d27',7,'#586b74');
 poly([[207,126],[283,86],[664,86],[571,126],[571,417],[207,417]],'#132b34');
 rect(218,133,343,280,grad(218,133,560,414,[[0,'#1c3542'],[.56,'#12252e'],[1,'#20363b']]),2);
 // Subtle chamber panels, back rail and illuminated ceiling.
 for(let x=255;x<560;x+=42)line(x,138,x,409,'#30434c',.8);
 line(223,139,554,139,'#516873',2);line(223,147,554,147,'#90eedc',4);ctx.save();ctx.shadowColor='#50ecd9';ctx.shadowBlur=18;line(235,147,543,147,'#cef9ed',2);ctx.restore();
 for(const x of [236,542]){rect(x,160,8,251,'#52616a',2);for(let y=163;y<409;y+=7)line(x,y,x+8,y+3,'#9aa7ad',.8);}
 const palette=['#e87b61','#5ab9d5','#e7b45b','#ad83d9'];
 function head(x,y,color,scale=1,selected=false){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-26,-23,52,48,'#0a1119',6,'#637580');poly([[-27,-20],[-16,-30],[20,-30],[28,-20],[28,22],[19,28],[-19,28],[-27,20]],color,'#111f28',2);rect(-19,-18,38,38,'#26343e',5,'#61737a');circle(0,1,16,'#111c25','#667780');for(let i=0;i<7;i++){const a=i*Math.PI*2/7;poly([[Math.cos(a)*4,Math.sin(a)*4],[Math.cos(a+.35)*13,Math.sin(a+.35)*13],[Math.cos(a+.85)*11,Math.sin(a+.85)*11]],'#42545e');}circle(0,1,4,'#74828b');rect(-14,21,28,5,selected?'#93ffda':'#718792',2);rect(-5,27,10,8,'#b3a5a0',1);poly([[-6,35],[6,35],[2,43],[-2,43]],'#eec379','#7d542d');ctx.restore();}
 // Parked heads. A fourth tool is only drawn when configured; active tool is not inferred.
 const moving=active>=0&&active<tools?active:0;
 for(let i=0;i<tools;i++){if(i===moving)continue;const x=310+i*65;rect(x-25,153,50,53,'#15222c',4,'#384a52');head(x,174,palette[i],.67,false);}
 // Layer height follows the job percentage, without claiming the actual printed geometry.
 const p=progress===null?0.12:progress/100;const partHeight=12+94*p;const bedY=334+68*p;const topY=bedY-partHeight;
 // XY gantry follows a raster path on the illustrative top layer.
 const cycle=(t%5.6)/5.6,sweep=cycle*8,row=Math.min(7,Math.floor(sweep)),fraction=sweep-row;
 const nozzleX=319+(row%2?1-fraction:fraction)*146;const nozzleY=topY+row*2.7;
 const railY=nozzleY-42;
 poly([[235,bedY],[548,bedY],[592,bedY-33],[274,bedY-33]],grad(0,bedY-35,0,bedY,[[0,'#33464d'],[1,'#566267']]),'#8a999b',1.8);
 poly([[235,bedY],[548,bedY],[548,bedY+9],[235,bedY+9]],'#26323a','#68757d',1);
 poly([[548,bedY],[592,bedY-33],[592,bedY-24],[548,bedY+9]],'#162730');
 for(let i=0;i<8;i++){const xx=246+i*39;line(xx,bedY-1,xx+40,bedY-32,'#6a7b7f55',.7);}
 // Printed part: rounded rectangular layer stack, visible extruded traces.
 const x0=315,x1=470,depth=25;
 poly([[x0,bedY-8],[x1,bedY-8],[x1,topY],[x0,topY]],grad(x0,0,x1,0,[[0,'#168f91'],[.48,'#43cdbc'],[1,'#187e82']]),'#83f3db',1);
 poly([[x1,bedY-8],[x1+depth,bedY-22],[x1+depth,topY-14],[x1,topY]],'#106568','#50cbb9',1);
 for(let y=topY+4;y<bedY-8;y+=4){line(x0+2,y,x1-2,y,'#073e4277',1);line(x1+2,y,x1+depth-2,y-13,'#0b383caa',.8);}
 poly([[x0,topY],[x1,topY],[x1+depth,topY-14],[x0+depth,topY-14]],'#72ddc9','#adffe8',1.5);
 for(let i=0;i<7;i++)line(x0+4+i*22,topY-1,x0+24+i*22,topY-13,'#1b8c89',1.1);
 if(status==='printing'){ctx.save();ctx.shadowColor='#70ffdc';ctx.shadowBlur=8;line(Math.min(nozzleX,465),nozzleY,Math.max(320,nozzleX-17),nozzleY,'#b7ffe3',2);ctx.restore();}
 // Front crossbar and toolhead: the nozzle visibly moves over the growing part.
 rect(215,railY-7,355,12,grad(0,railY-7,0,railY+5,[[0,'#79858d'],[.5,'#303b44'],[1,'#0d1822']]),3,'#82909a');
 line(227,railY-4,558,railY-4,'#b8c4c6',1.2);
 ctx.beginPath();ctx.moveTo(500,151);ctx.bezierCurveTo(560,169,nozzleX+66,railY-65,nozzleX,railY-31);ctx.strokeStyle='#101822';ctx.lineWidth=10;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#79b8b9';ctx.stroke();
 head(nozzleX,nozzleY-43,palette[moving%4],1,status==='printing');
 // Dark aluminium extrusions, corner accents, fasteners, feet and glass highlights.
 for(const [x,y,w,h] of [[179,99,416,20],[179,100,19,369],[576,100,19,369],[179,449,416,20]]){rect(x,y,w,h,grad(x,y,x+w,y+h,[[0,'#53636c'],[.23,'#25323c'],[.65,'#111b24'],[1,'#43525c']]),3,'#75818a');}
 for(const [x,y] of [[189,108],[585,108],[189,459],[585,459]]){rect(x-8,y-8,16,16,'#bf5b49',3,'#ed9378');circle(x,y,2.4,'#26323a');}
 poly([[596,101],[694,48],[694,65],[596,119]],'#293743','#6e7c84');
 poly([[595,449],[694,396],[694,413],[595,469]],'#26343d','#69767d');
 rect(195,475,29,8,'#111b22',3);rect(554,475,29,8,'#111b22',3);
 line(386,120,386,443,'#cedfe61f',2);rect(379,261,8,39,'#9aaab0aa',2);rect(392,261,8,39,'#9aaab0aa',2);
 line(205,123,238,123,'#ffffff28',2);line(204,123,204,182,'#ffffff30',2);
 rect(304,452,163,13,'#0b151d',3);rect(310,456,63,5,'#31484e',2);rect(310,456,63*p,5,'#63ddbf',2);
 ctx.font='600 12px system-ui';ctx.fillStyle='#92aab1';ctx.textAlign='center';ctx.fillText('CORE XY',386,496);
 }
}
if(!customElements.get('mirador-printer-scene'))customElements.define('mirador-printer-scene',MiradorPrinterScene);

const printerCss=`
:host{display:block;color:var(--primary-text-color,#eaf1f7);font:14px/1.35 system-ui,sans-serif;--surface:var(--ha-card-background,var(--card-background-color,#151e28));--edge:var(--divider-color,#8198a940);--muted:var(--secondary-text-color,#a0acb9);--accent:var(--primary-color,#53aee6)}*{box-sizing:border-box}ha-card{display:block;container-type:inline-size;background:var(--surface);border:1px solid var(--ha-card-border-color,var(--edge));border-radius:var(--ha-card-border-radius,17px);padding:11px;overflow:hidden}header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px}h2{font-size:17px;margin:0;font-weight:700}button{font:inherit;color:inherit;cursor:pointer;background:var(--surface);border:1px solid var(--edge);border-radius:9px;padding:6px 9px}button:focus-visible{outline:2px solid var(--accent)}.power{font-size:12px;color:var(--muted);white-space:nowrap;display:flex;align-items:center;gap:4px}.power ha-icon{--mdc-icon-size:16px}.hero{position:relative;min-height:180px;aspect-ratio:1.75;background:radial-gradient(ellipse at 68% 47%,#324254,#101923 68%);border-radius:13px;overflow:hidden;isolation:isolate;color:#f0f3f5}.hero [hidden]{display:none!important}.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:filter .6s ease}.hero .placeholder{position:absolute;inset:0;display:grid;place-items:center;opacity:.65}.hero .placeholder ha-icon{--mdc-icon-size:120px;color:#90b3cc}.hero:not([data-status=printing]) img{filter:saturate(.85)}.hero[data-status=off] img{filter:brightness(.37) saturate(.16)}.hero[data-status=idle] img{filter:brightness(.79) saturate(.75)}.hero[data-status=paused] img{filter:brightness(.77) saturate(.7)}.hero[data-status=unknown] img{filter:brightness(.45) saturate(.2)}.hero:after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,#07101990,transparent 35%,transparent 57%,#081018c9)}.hero[data-status=printing] .scan{position:absolute;z-index:1;inset:0;pointer-events:none;background:linear-gradient(to bottom,transparent 43%,#56dab62a 49%,#58e2be65 50%,transparent 52%);background-size:100% 160%;animation:printerScan 5s linear infinite;opacity:.55}.hero[data-status=heating] .scan{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 70%,#eeb05533,transparent 60%);animation:warmth 2s ease-in-out infinite alternate}.badge{position:absolute;z-index:2;top:10px;left:10px;display:flex;align-items:center;gap:5px;border:1px solid color-mix(in srgb,var(--state),transparent 25%);color:var(--state);background:#121c28e9;border-radius:20px;padding:5px 9px;font-size:12px;font-weight:700;box-shadow:0 2px 6px #0005}.badge ha-icon{--mdc-icon-size:16px}.job{position:absolute;z-index:2;bottom:10px;left:10px;right:10px;display:grid;gap:6px}.jobline{display:flex;justify-content:space-between;align-items:end;gap:8px}.file{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:70%}.progress{font-size:24px;line-height:1;font-weight:800;letter-spacing:-.03em;color:#eef6f4}.track{height:6px;border-radius:7px;background:#d1dee644;overflow:hidden}.track span{display:block;height:100%;background:var(--state);border-radius:7px;transition:width .5s}.track[hidden]{display:none}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr));gap:6px;margin-top:8px}.metric{border:1px solid var(--edge);border-radius:10px;padding:7px;min-width:0}.metric small{display:flex;align-items:center;gap:4px;color:var(--muted);font-size:10px;white-space:nowrap}.metric ha-icon{--mdc-icon-size:14px}.metric strong{display:block;font-size:16px;line-height:1.2;margin-top:3px;white-space:nowrap;font-variant-numeric:tabular-nums}.metric em{font-size:10px;font-style:normal;color:var(--muted);white-space:nowrap}.toolbank{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(96px,100%),1fr));gap:6px;margin:8px 0 0}.tool{--heater:#efb16b;position:relative;border:1px solid var(--edge);border-radius:10px;padding:7px 6px 6px;min-width:0;display:grid;grid-template-columns:26px minmax(0,1fr);gap:5px;align-items:center;background:color-mix(in srgb,var(--surface),var(--accent) 4%)}.tool[data-selected=true]{border:1px solid #53d5a8;background:color-mix(in srgb,var(--surface),#53d5a8 13%)}.tool[data-warming=true] .nozzle{color:var(--heater);filter:drop-shadow(0 0 6px #ffae62aa)}.nozzle{color:var(--muted);display:grid;place-items:center;position:relative}.nozzle ha-icon{--mdc-icon-size:27px}.led{position:absolute;width:7px;height:7px;top:0;right:0;border-radius:50%;background:var(--led);box-shadow:0 0 6px var(--led)}.tool strong{font-size:15px;display:block;font-variant-numeric:tabular-nums;white-space:nowrap}.tool small{font-size:10px;color:var(--muted);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tool .heatbar{grid-column:1/-1;height:3px;background:var(--edge);border-radius:4px;overflow:hidden}.heatbar span{display:block;height:100%;background:var(--heater);border-radius:4px}.cameras{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cameras button{display:flex;gap:5px;align-items:center;font-size:12px;flex:1;justify-content:center}.cameras ha-icon{--mdc-icon-size:17px}.empty{color:var(--muted);font-size:12px}@keyframes printerScan{from{background-position:0 -80%}to{background-position:0 160%}}@keyframes warmth{to{opacity:.3}}${motionRules(`.scan{animation:none!important}.hero img,.track span{transition:none}`)}@media(max-width:420px){.hero{aspect-ratio:1.45;min-height:160px}.toolbank{grid-template-columns:repeat(auto-fit,minmax(71px,1fr))}.tool{grid-template-columns:20px 1fr;padding:6px 4px;gap:3px}.nozzle ha-icon{--mdc-icon-size:20px}.tool strong{font-size:13px}.metric strong{font-size:14px}.progress{font-size:21px}}
.printer-top{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:10px;align-items:stretch}.printer-top:not(:has(.cameras button)){grid-template-columns:1fr}.printer-top .hero{aspect-ratio:auto;min-height:290px}.printer-top .cameras{display:grid;grid-template-rows:repeat(2,minmax(0,1fr));gap:8px;margin:0;min-width:0}.printer-top .cameras:has(button:only-child){grid-template-rows:1fr}.cameras button{position:relative;display:grid;place-items:center;overflow:hidden;padding:0;min-height:115px;isolation:isolate;border-radius:12px;background:#14212b;color:#e9f4f7}.cam-image{display:block;width:100%;height:100%;position:absolute;inset:0;object-fit:cover}.cam-image[hidden]{display:none}.cam-placeholder{display:grid;justify-items:center;gap:4px;padding:12px;color:#a7bac7;font-size:11px;text-align:center}.cam-placeholder[hidden]{display:none}.cam-placeholder ha-icon{--mdc-icon-size:30px}.cam-label{position:absolute;z-index:2;bottom:0;left:0;right:0;padding:16px 8px 7px;background:linear-gradient(transparent,#07131bd9);font-size:11px;text-align:left;font-weight:650}.cam-label ha-icon{--mdc-icon-size:14px;margin-right:4px}.job{bottom:12px;left:12px;right:12px;gap:8px}.jobline{align-items:center}.progress{font-size:clamp(28px,5vw,47px);color:#e8fff7;text-shadow:0 2px 8px #000b}.jobtimes{display:flex;gap:8px;flex-wrap:wrap}.jobtime{padding:7px 10px;background:#0a1823df;border:1px solid #ffffff27;border-radius:9px;min-width:0;flex:1}.jobtime small{color:#b4cad5;display:block;font-size:10px}.jobtime strong{display:block;font-size:clamp(16px,2.4vw,25px);white-space:nowrap;line-height:1.15;font-variant-numeric:tabular-nums}.hero[data-status=printing] .badge ha-icon{animation:printerPulse 1.8s ease-in-out infinite}.hero[data-status=printing] .track span{background:repeating-linear-gradient(110deg,#3ab99b 0 12px,#8cf5d8 12px 23px);background-size:46px 100%;animation:printerFlow 1.6s linear infinite}.hero[data-status=printing] .scan{opacity:.75}.hero[data-status=printing] .badge{box-shadow:0 0 14px #52d5ae55}.piece-link{margin-top:8px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px}.piece-link[hidden]{display:none!important}.piece-link ha-icon{--mdc-icon-size:16px}@keyframes printerPulse{50%{opacity:.45;transform:scale(.85)}}@keyframes printerFlow{to{background-position:46px 0}}${motionRules(`.hero .badge ha-icon,.hero .track span{animation:none!important}`)}@container(max-width:600px){.printer-top{grid-template-columns:minmax(0,1fr)}.printer-top .hero{min-height:210px;aspect-ratio:1.4}.printer-top .cameras{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto}.cameras button{min-height:100px;aspect-ratio:1.65}.jobtime strong{font-size:18px}.progress{font-size:34px}}

.printer-top{align-items:start;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr)}
.printer-top:not(:has(.cam-frame)){grid-template-columns:minmax(0,1fr)}
.printer-top .hero{display:flex;flex-direction:column;aspect-ratio:auto;min-height:0;background:#101b24}
.hero:after{display:none}.printer-picture{position:relative;aspect-ratio:1400/788;overflow:hidden;background:radial-gradient(ellipse,#314450,#101923);isolation:isolate}
.hero .printer-picture img{object-fit:contain;inset:0}.hero .placeholder{inset:0}.hero .scan{display:none!important}
.printer-picture mirador-printer-scene{position:absolute;inset:0;display:block}.printer-picture mirador-printer-scene[hidden]{display:none}
.printer-power-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}.printer-power-button{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--edge);border-radius:8px;background:var(--secondary-background-color,#23343c);color:var(--primary-text-color,#e4f0f3);padding:7px 10px;font-size:12px;cursor:pointer}.printer-power-button[hidden]{display:none}.printer-power-button:disabled{opacity:.5;cursor:default}.printer-power-button ha-icon{--mdc-icon-size:16px}.printer-power-feedback:empty{display:none}.printer-power-feedback{font-size:12px;padding:3px 0 7px;color:var(--secondary-text-color,#9baeb8)}
.scene-label{position:absolute;right:9px;bottom:7px;z-index:2;border-radius:6px;padding:4px 7px;background:#0a1c24dc;color:#b9d1d6;font-size:10px;pointer-events:none}
.hero .job{position:relative;inset:auto;padding:10px 12px 12px;min-height:0;background:#101b24}.hero .job:empty{display:none}.hero .badge{top:8px;left:8px}
.printer-top .cameras{display:grid;grid-template-rows:none;grid-auto-rows:auto;gap:8px;margin:0;min-width:0}
.cam-frame{position:relative;min-width:0;overflow:hidden;border:1px solid var(--edge);border-radius:11px;background:#14212b;color:#e9f4f7}
.cam-frame .cam-live{display:block;width:100%;min-width:0}.cam-live:empty{display:none}.cam-live>hui-picture-entity-card{display:block;width:100%;min-width:0}
.cam-frame .cam-fallback{display:grid;place-items:center;position:relative;width:100%;min-width:0;aspect-ratio:16/9;border:0;border-radius:0;padding:0;overflow:hidden;background:#14212b;color:#e9f4f7}.cam-frame .cam-fallback[hidden]{display:none}
.cam-frame .cam-image{object-fit:contain}.cam-frame .cam-label{position:relative;display:flex;justify-content:space-between;align-items:center;padding:6px 9px;background:#14212b;gap:5px}.cam-mode{font-size:10px;color:#a6c4ca;font-weight:400}
@container(max-width:600px){.printer-top{grid-template-columns:minmax(0,1fr)}.printer-top .hero{min-height:0;aspect-ratio:auto}.printer-top .cameras{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none}.printer-top .cameras:has(.cam-frame:only-child){grid-template-columns:minmax(0,1fr)}.cam-frame .cam-fallback{min-height:0}}
@container(max-width:330px){.printer-top .cameras{grid-template-columns:1fr}}
/* Readings stay under the illustration; cameras occupy their own column. */
.printer-top{justify-content:stretch;column-gap:0;row-gap:8px;grid-template-areas:". art . cams ." ". job . cams ." ". details . cams .";grid-template-rows:min-content min-content 1fr;grid-template-columns:minmax(0,1fr) minmax(0,var(--printer-art-track)) 10px minmax(0,var(--printer-cam-track)) minmax(0,1fr)}
.printer-top .hero{display:contents}
.printer-top .printer-picture{grid-area:art;min-width:0;border-radius:13px}
.printer-top .hero .job{grid-area:job;border-radius:12px;min-width:0}
.printer-top .cameras{grid-area:cams}
.printer-details{grid-area:details;min-width:0}
.printer-top .hero .job,.printer-top .printer-details{width:var(--printer-sensors-width);min-width:min(230px,100%);max-width:100%;justify-self:center}
.printer-top .jobtimes{gap:6px}.printer-top .jobtime{flex:1 1 105px}.printer-top .jobtime strong,.printer-top .metric strong,.printer-top .metric small,.printer-top .metric em,.printer-top .tool strong{white-space:normal;overflow-wrap:anywhere}.printer-details:not(:has(.metric,.tool,.piece-link:not([hidden]))){display:none}
.printer-top:not(:has(.cam-frame)){grid-template-columns:minmax(0,1fr);grid-template-areas:"art" "job" "details";grid-template-rows:auto auto auto}
.printer-top:not(:has(.cam-frame)) .printer-picture{width:var(--printer-alone-width);justify-self:center}
.printer-top:not(:has(.cam-frame)) .hero .job,.printer-top:not(:has(.cam-frame)) .printer-details{width:var(--printer-alone-sensor-width);min-width:min(230px,var(--printer-alone-width));max-width:var(--printer-alone-width)}
.printer-top:not(:has(.cam-frame)) .cameras{display:none}
.printer-top .jobline .file{min-width:0;flex:1}
.printer-top .jobline .progress{flex:none}
.printer-top .cam-label{flex-wrap:wrap}
.printer-top .printer-details .metrics{margin-top:0}
@container(max-width:600px){
 .printer-top,.printer-top:not(:has(.cam-frame)){grid-template-columns:minmax(0,1fr);grid-template-areas:"art" "cams" "job" "details";grid-template-rows:auto auto auto auto}
 .printer-top:not(:has(.cam-frame)){grid-template-areas:"art" "job" "details"}
 .printer-top .printer-picture,.printer-top:not(:has(.cam-frame)) .printer-picture,.printer-top .cameras{width:100%}
 .printer-top:not(:has(.cam-frame)) .hero .job,.printer-top:not(:has(.cam-frame)) .printer-details{width:var(--printer-sensors-width);min-width:min(230px,100%);max-width:100%}
 .printer-top .jobline{flex-wrap:wrap}
 .printer-top .progress{font-size:clamp(22px,7cqi,34px)}
}
${integratedCardCSS}
`;
class MiradorPrinter extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this._sig='';this._src='';}
 static getConfigElement(){const el=document.createElement('mirador-module-editor');el.kind='printer';return el;}
 static getStubConfig(){return {type:'custom:mirador-printer-card',title:'Impresora 3D',items:[]};}
 getCardSize(){return 5;}
 getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
 setConfig(c){this._c=normalizePrinter(c);const density={small:.55,half:.70,large:.85,full:1}[this._c.layout_density],art=Number(this._c.illustration_size)/100*density,cam=Number(this._c.printer_camera_size)/100*density,a=art*9/14,b=cam*5/14,sensors=Number(this._c.printer_sensor_size)/100;setMotion(this,c.motion);this._sig='';this._src='';this._camKey='';this._camGeneration=(this._camGeneration||0)+1;this._camPending=null;this.shadowRoot.innerHTML=`<style>${printerCss}</style><ha-card><header><h2>${esc(this._c.title)}</h2><div class="printer-power-actions"><span class="power" data-power></span><button type="button" class="printer-power-button" data-power-control hidden></button></div></header><div class="printer-power-feedback" role="status" data-power-feedback></div><div class="printer-top" style="--printer-art-track:calc(${100*a}% - ${10*a}px);--printer-cam-track:calc(${100*b}% - ${10*b}px);--printer-alone-width:${100*art}%;--printer-sensors-width:${100*sensors}%;--printer-alone-sensor-width:${100*art*sensors}%"><div class="hero" data-status="unknown"><div class="printer-picture"><span class="placeholder"><ha-icon icon="mdi:printer-3d-nozzle"></ha-icon></span><img alt="" hidden><mirador-printer-scene hidden></mirador-printer-scene><span class="scene-label" hidden>Simulación visual</span><span class="badge" data-badge></span></div><div class="job" data-job></div></div><div class="cameras" data-cameras data-size="${this._c.printer_camera_size}"></div><div class="printer-details"><div class="metrics" data-metrics></div><div class="toolbank" data-tools></div><button class="piece-link" data-piece hidden><ha-icon icon="mdi:cube-outline"></ha-icon>Ver pieza</button></div></div></ha-card>`;this._update();}
 set hass(h){this._hass=h;this._update();}
 connectedCallback(){this._motionMedia=window.matchMedia?.('(prefers-reduced-motion: reduce)');this._motionChange=()=>{this._sig='';this._update();};this._motionMedia?.addEventListener?.('change',this._motionChange);this._sig='';this._update();}
 disconnectedCallback(){this._motionMedia?.removeEventListener?.('change',this._motionChange);this._camGeneration=(this._camGeneration||0)+1;this._camPending=null;this._camKey='';}
 _info(id){if(this.preview||controlsLocked(this)||!this._hass?.states?.[id])return;this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));}
 _syncPowerControl(){
  const button=this.shadowRoot.querySelector('[data-power-control]');if(!button)return;
  const c=this._c,cmd=printerPowerCommand(c,this._hass?.states||{});
  if(this._pendingPower&&(!cmd||cmd.entity!==this._pendingPower.entity||cmd.previous!==this._pendingPower.previous))this._pendingPower=null;
  button.hidden=c?.power_control!==true||!c.power_switch?.startsWith('switch.');
  button.disabled=!!(this.preview||controlsLocked(this)||!cmd||this._powerBusy||this._pendingPower||typeof this._hass?.callService!=='function');
  button.innerHTML='<ha-icon icon="mdi:power"></ha-icon>'+(cmd?cmd.service==='turn_on'?'Encender':'Apagar':'Sin conexión');
  button.title=controlsLocked(this)?'Mandos bloqueados':cmd?'Requiere confirmación':'Estado del enchufe no disponible';
  button.onclick=()=>this._confirmPower();
 }
 async _confirmPower(){
  const c=this._c,h=this._hass,cmd=printerPowerCommand(c,h?.states||{});
  if(this.preview||controlsLocked(this)||!cmd||this._powerBusy||this._pendingPower||typeof h?.callService!=='function')return;
  const model=printerModel(c,h.states),off=cmd.service==='turn_off';
  const warning=off?(['printing','paused','heating'].includes(model.status)?'\n\nLa impresora está imprimiendo, en pausa o calentando. Cortar la alimentación interrumpirá el trabajo y la refrigeración.': '\n\nComprueba que la impresora ha terminado y se ha enfriado antes de cortar la alimentación.'): '';
  if(!window.confirm((off?'¿Apagar la impresora 3D?':'¿Encender la impresora 3D?')+warning))return;
  const current=printerPowerCommand(this._c,this._hass?.states||{});
  if(this.preview||controlsLocked(this)||this._c!==c||!current||current.entity!==cmd.entity||current.previous!==cmd.previous||this._powerBusy||this._pendingPower||printerModel(c,this._hass.states).status!==model.status)return;
  this._powerBusy=true;this._pendingPower=cmd;this._syncPowerControl();
  const feedback=this.shadowRoot.querySelector('[data-power-feedback]');if(feedback)feedback.textContent='';
  try{await this._hass.callService('switch',cmd.service,{entity_id:cmd.entity});if(feedback)feedback.textContent='Orden enviada al enchufe.';}
  catch{this._pendingPower=null;if(feedback)feedback.textContent='No se pudo enviar la orden al enchufe.';}
  finally{this._powerBusy=false;this._syncPowerControl();setTimeout(()=>{if(this._pendingPower===cmd){this._pendingPower=null;this._syncPowerControl();}},10000);}
 }
 _update(){if(!this._c)return;const states=this._hass?.states||{},m=printerModel(this._c,states);this._syncPowerControl();this._updateCameras(m,states);const sig=JSON.stringify(m);if(sig===this._sig)return;this._sig=sig;const r=this.shadowRoot,c=m.c,hero=r.querySelector('.hero');if(!hero)return;const [status,color,icon]=PRINT_STATUS[m.status];hero.dataset.status=m.status;hero.style.setProperty('--state',color);const badge=r.querySelector('[data-badge]');badge.innerHTML=`<ha-icon icon="${icon}"></ha-icon>${esc(status)}`;const power=r.querySelector('[data-power]');power.innerHTML=c.power?`<ha-icon icon="mdi:lightning-bolt"></ha-icon>${watts(m.power)}`:'';
 const scene=hero.querySelector('mirador-printer-scene'),label=hero.querySelector('.scene-label'),picture=hero.querySelector('img'),placeholder=hero.querySelector('.placeholder');
 const motion=this.getAttribute?.('data-mirador-motion');const allowMotion=motion!=='off'&&(motion==='on'||!this._motionMedia?.matches);
 const customAnimation=m.status==='printing'&&allowMotion&&!!c.image_printing;
 const animated=['printing','paused'].includes(m.status)&&!c.image_printing;
 scene.hidden=!animated;label.hidden=!(animated||customAnimation);scene.setModel(animated?m:{...m,status:'off'},this.getAttribute?.('data-mirador-motion'));
 if(animated){picture.hidden=true;placeholder.hidden=true;this._src='';}
 let src=(m.status==='off'?c.image_off:customAnimation?c.image_printing:null)||c.image||c.image_off||DEFAULT_PRINTER_ART;if(this.preview){const art=customAnimation?this.previewPrintingArt||this.previewArt:this.previewArt;if(typeof art==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/.test(art))src=art;}
 if(!animated&&(src!==this._src||(src.startsWith('media-source://')&&!this._mediaRequested&&this._hass?.callWS))){this._src=src;this._mediaRequested=!!this._hass?.callWS;const img=hero.querySelector('img'),placeholder=hero.querySelector('.placeholder');img.hidden=true;placeholder.hidden=false;const assign=url=>{if(this._src!==src||!url)return;img.onload=()=>{if(this._src!==src)return;img.hidden=false;placeholder.hidden=true;};img.onerror=()=>{if(this._src!==src)return;img.hidden=true;placeholder.hidden=false;};img.src=url;};if(src.startsWith('media-source://'))this._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:src}).then(v=>assign(this._hass.hassUrl?this._hass.hassUrl(v.url):v.url)).catch(()=>{});else if(src)assign(src);}
 const job=r.querySelector('[data-job]');const eta=(printerETA(m.eta)!=='—'?m.eta:null)||(m.status==='printing'&&m.time!==null?new Date(Date.now()+m.time*60000).toISOString():null);const timings=m.showJob&&(c.time_left||c.eta)?`<div class="jobtimes">${c.time_left?`<span class="jobtime"><small>Tiempo restante</small><strong>${esc(printerMinutes(m.time))}</strong></span>`:''}${c.eta||m.time!==null?`<span class="jobtime"><small>Fin previsto</small><strong>${esc(printerETA(eta))}</strong></span>`:''}</div>`:'';job.innerHTML=m.showJob?`<div class="jobline"><span class="file">${esc(m.filename||'Trabajo actual')}</span>${c.progress?`<strong class="progress">${m.progress===null?'—':fmt.format(m.progress)+'%'}</strong>`:''}</div>${m.progress!==null?`<div class="track"><span style="width:${m.progress}%"></span></div>`:''}${timings}`:'';
 const metric=(label,icon,value,secondary='')=>`<div class="metric"><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><strong>${esc(value)}</strong>${secondary?`<em>${esc(secondary)}</em>`:''}</div>`;
 const temp=(value,target)=>reading(value,'°C'),goal=(v,configured)=>configured?'Objetivo '+reading(v,'°C'):'';
 r.querySelector('[data-metrics]').innerHTML=[c.bed?metric('Cama','mdi:heating-coil',temp(m.bed,m.bed_target),goal(m.bed_target,c.bed_target)):'',c.chamber?metric('Recinto','mdi:thermometer',temp(m.chamber,m.chamber_target),goal(m.chamber_target,c.chamber_target)):'',m.showJob&&c.layer?metric('Capa','mdi:layers-triple',m.layer===null?'—':fmt.format(m.layer)+(m.totalLayer===null?'':' / '+fmt.format(m.totalLayer))):'',m.status==='printing'&&c.speed?metric('Velocidad','mdi:speedometer',reading(m.speed,'mm/s')):''].join('');
 r.querySelector('[data-tools]').innerHTML=m.items.map(i=>`<div class="tool" data-selected="${i.selected}" data-warming="${i.heater!==null&&i.heater>0}" title="${esc(i.selected?'Herramienta activa':i.heater!==null&&i.heater>0?'Calentador activo':i.name)}"><span class="nozzle"><ha-icon icon="mdi:printer-3d-nozzle"></ha-icon>${i.color?`<span class="led" style="--led:${i.color}"></span>`:''}</span><span><small>${esc(i.name)}${i.selected?' · Activo':''}</small><strong>${esc(reading(i.actual,'°'))}</strong><small>${i.targetConfigured?'Obj. '+esc(reading(i.target,'°')):''}</small></span>${i.heater!==null?`<div class="heatbar" title="Calentador ${i.heater}%"><span style="width:${i.heater}%"></span></div>`:''}</div>`).join('');
 const piece=r.querySelector('[data-piece]');piece.hidden=!c.thumbnail||!m.showJob;preventControl(this,piece);piece.onclick=()=>this._info(c.thumbnail);}
 _updateCameras(m,states){
  const cams=this.shadowRoot.querySelector('[data-cameras]');if(!cams)return;
  const entries=[['camera','Vista general'],['camera_detail','Detalle']].filter(([k])=>validId(m.c[k])).map(([k,label])=>{
   const id=m.c[k],state=states[id],picture=state?.attributes?.entity_picture;
   const available=m.status!=='off'&&known(state)&&state.state!=='off';
   const path=available&&typeof picture==='string'&&/^\/api\/(camera_proxy|image_proxy)\//.test(picture)&&safeImagePath(picture)?picture:null;
   return {id,label,path,available,native:available&&id.startsWith('camera.')&&!this.preview};
  });
  const key=JSON.stringify([m.status==='off',m.c.camera_view,controlsLocked(this),entries.map(({path,...e})=>e)]);
  if(key!==this._camKey){
   this._camKey=key;this._camGeneration=(this._camGeneration||0)+1;this._camPending=null;this._camRetryAt=0;this._camTick=-1;
   cams.innerHTML=entries.map(e=>`<div class="cam-frame"><div class="cam-live"></div><button class="cam-fallback" data-info="${esc(e.id)}" aria-label="${esc(e.label)}"><img class="cam-image" alt="" hidden><span class="cam-placeholder"><ha-icon icon="mdi:cctv"></ha-icon><span>${m.status==='off'?'Impresora apagada':e.native?'Conectando cámara…':e.path?'Cargando imagen':'Sin señal'}</span></span></button><span class="cam-label"><span><ha-icon icon="mdi:cctv"></ha-icon>${esc(e.label)}</span><span class="cam-mode"></span></span></div>`).join('');
   cams.querySelectorAll('button').forEach(el=>{preventControl(this,el);el.onclick=()=>this._info(el.dataset.info);});
  }
  const tick=Math.floor(Date.now()/15000);
  entries.forEach((e,i)=>{
   const el=cams.children[i],live=el.querySelector('.cam-live'),fallback=el.querySelector('.cam-fallback'),mode=el.querySelector('.cam-mode');
   if(live.firstElementChild){live.firstElementChild.hass=this._hass;return;}
   if(!e.path)return;const img=fallback.querySelector('img'),placeholder=fallback.querySelector('.cam-placeholder');
   if(tick!==this._camTick||!img.getAttribute('src')){
    img.onload=()=>{if(!el.isConnected||live.firstElementChild)return;img.hidden=false;placeholder.hidden=true;mode.textContent='Imagen actualizada';};
    img.onerror=()=>{if(!el.isConnected||live.firstElementChild)return;img.hidden=true;placeholder.hidden=false;placeholder.querySelector('span').textContent='Sin imagen';mode.textContent='';};
    img.src=e.path+(e.path.includes('?')?'&':'?')+'_v='+tick;
   }
  });
  this._camTick=tick;
  if(this.preview||!this.isConnected||this._hass?.connected===false||this._hass?.connection?.connected===false||!window.loadCardHelpers||this._camPending||Date.now()<(this._camRetryAt||0))return;
  const missing=entries.map((e,i)=>({e,el:cams.children[i]})).filter(({e,el})=>e.native&&!el.querySelector('.cam-live').firstElementChild);
  if(!missing.length)return;
  const gen=this._camGeneration,token={};this._camPending=token;
  Promise.resolve().then(()=>window.loadCardHelpers()).then(helpers=>{
   if(gen!==this._camGeneration||!this.isConnected)return;
   for(const {e,el} of missing){
    if(!el.isConnected||gen!==this._camGeneration)continue;const live=el.querySelector('.cam-live');
    if(live.firstElementChild)continue;
    try{const locked=controlsLocked(this);const card=helpers.createCardElement({type:'picture-entity',entity:e.id,camera_view:m.c.camera_view,aspect_ratio:'16:9',fit_mode:'contain',show_name:false,show_state:false,tap_action:{action:locked?'none':'more-info'},hold_action:{action:'none'},double_tap_action:{action:'none'}});card.hass=this._hass;live.replaceChildren(card);el.querySelector('.cam-fallback').hidden=true;el.querySelector('.cam-mode').textContent=m.c.camera_view==='live'?'Modo directo':'Automática';}catch{this._camRetryAt=Date.now()+10000;}
   }
  }).catch(()=>{this._camRetryAt=Date.now()+10000;}).finally(()=>{if(this._camPending===token)this._camPending=null;});
 }


}

if(!customElements.get('mirador-printer-card'))customElements.define('mirador-printer-card',MiradorPrinter);
if(!window.customCards.some(c=>c.type==='mirador-printer-card'))window.customCards.push({type:'mirador-printer-card',name:'Mirador · Impresora 3D',description:'Estado, trabajo actual, cabezales, temperaturas y cámaras de la impresora.',preview:true});

// Main dashboard: a container for the same independent cards, without implicit controls.
const MAIN_TYPES = {
  energy:'Energía',facade:'Fachada',lights:'Luces',climate:'Clima',consumption:'Consumos',
  cameras:'Cámaras',frigate:'Último evento de Frigate',tank:'Depósito',running:'En marcha','active-lights':'Luces encendidas',
  switches:'Interruptores',plan:'Plano 3D',printer:'Impresora 3D'
};
const MAIN_ICONS={inicio:'mdi:home-outline',lights:'mdi:lightbulb-outline',climate:'mdi:thermometer',consumption:'mdi:flash-outline',cameras:'mdi:cctv',printer:'mdi:printer-3d',plan:'mdi:floor-plan'};
const mainType=k=>'custom:mirador-'+k+'-card';
const mainKind=c=>typeof c?.type==='string'?c.type.replace(/^custom:mirador-/,'').replace(/-card$/,''):'';
const SINGLE_DENSITY_KINDS=new Set(['lights','climate','consumption','switches','printer','plan']);
const singleSizeKind=(card,section)=>!card.pinned&&section.cards.filter(x=>!x.pinned).length===1?(SINGLE_DENSITY_KINDS.has(mainKind(card))?mainKind(card):mainKind(card)==='cameras'&&(card.items||[]).length?'cameras':'width'):'width';
const densityLabel=k=>({lights:'Tamaño de luces',climate:'Tamaño de clima',consumption:'Tamaño de consumos',switches:'Tamaño de interruptores',printer:'Tamaño de impresora',plan:'Altura del plano',cameras:'Tamaño de las cámaras'}[k]||'Anchura');
// Only reorganize a recognizable overview; arbitrary combinations keep their chosen grid.
export function overviewColumns(cards,layout='auto'){
 if(layout==='grid'||!cards.length||cards.some(c=>c.span&&c.span!=='half'))return null;
 const groups={camera:['cameras'],tools:['tank','switches'],summary:['running','active-lights','event','frigate']};
 const group=c=>mainKind(c)==='cameras'&&validId(c.event)&&!(c.items||[]).length?'summary':Object.keys(groups).find(k=>groups[k].includes(mainKind(c)));
 if(cards.some(c=>!group(c))||!cards.some(c=>group(c)==='camera')||!cards.some(c=>group(c)==='summary'))return null;
 return Object.entries(groups).map(([key])=>({key,cards:cards.filter(c=>group(c)===key)})).filter(g=>g.cards.length);
}
export function normalizeMain(input={}){
  const sections=(Array.isArray(input.sections)?input.sections:[]).filter(s=>s&&typeof s==='object').map((s,i)=>({
    id:typeof s.id==='string'&&s.id.trim()?s.id:'section-'+(i+1),
    name:typeof s.name==='string'&&s.name.trim()?s.name.trim():'Sección '+(i+1),
    icon:typeof s.icon==='string'&&/^mdi:[a-z0-9-]+$/.test(s.icon)?s.icon:'mdi:view-grid-outline',layout:s.layout==='grid'?'grid':'auto',
    cards:(Array.isArray(s.cards)?s.cards:[]).filter(c=>c&&Object.hasOwn(MAIN_TYPES,mainKind(c))&&c.type===mainType(mainKind(c))).map(c=>({...c,span:['small','half','large','full'].includes(c.span)?c.span:mainKind(c)==='printer'?'full':'half',pinned:c.pinned===true}))
  }));
  const used=new Set();for(const section of sections){const base=section.id;let n=1;while(used.has(section.id))section.id=base+'-'+(++n);used.add(section.id);}
  return {...input,type:'custom:mirador-main-card',title:typeof input.title==='string'?input.title:'',presentation:mainPresentation(input.presentation),motion:motionMode(input.motion),sections};
}
// A portable configuration backup, deliberately independent of HA's storage and credentials.
const BACKUP_FORMAT='mirador-dashboard-backup',BACKUP_SCHEMA=1,BACKUP_MAX=2*1024*1024;
const plainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function backupTree(value){
 let nodes=0;
 function walk(v,depth){if(++nodes>100000||depth>32)throw Error('La copia es demasiado compleja.');
  if(typeof v==='string'&&v.length>16384)throw Error('Texto demasiado largo en la copia.');
  if(v&&typeof v==='object')for(const [k,item] of Object.entries(v)){
   if(['__proto__','constructor','prototype'].includes(k))throw Error('La copia contiene una propiedad no admitida.');walk(item,depth+1);
  }
 }
 walk(value,0);
}
export function lockImportedControls(config){return normalizeMain({...config,controls_locked:true});}
function backupConfig(config){
 if(!plainObject(config)||config.type!=='custom:mirador-main-card'||!Array.isArray(config.sections))throw Error('La copia debe contener una tarjeta principal de Mirador.');
 backupTree(config);let count=0;if(config.sections.length>100)throw Error('La copia contiene demasiadas secciones.');
 for(const section of config.sections){
  if(!plainObject(section)||!Array.isArray(section.cards))throw Error('Hay una sección inválida.');
  for(const card of section.cards){if(++count>300)throw Error('La copia contiene demasiadas tarjetas.');
   if(!plainObject(card)||!Object.hasOwn(MAIN_TYPES,mainKind(card))||card.type!==mainType(mainKind(card)))throw Error('La copia contiene una tarjeta no compatible.');
   for(const key of ['items','points','microinverters','decorations','floors'])if(card[key]!=null&&(!Array.isArray(card[key])||card[key].some(item=>!plainObject(item))))throw Error('Hay una lista de tarjeta inválida: '+key+'.');
   if(mainKind(card)==='plan')normalizePlan(card); // validate reference geometry before import
   if(mainKind(card)==='facade'){
    if(card.weather_sky!=null&&(!Array.isArray(card.weather_sky)||card.weather_sky.length!==0&&!normalizeWeatherSky(card.weather_sky)))throw Error('El contorno de cielo de la fachada no es válido.');
    if(Array.isArray(card.decorations)&&card.decorations.length>16)throw Error('Demasiadas decoraciones de fachada.');
    for(const d of card.decorations||[]){if(d.shape==='bulbs'&&(!Array.isArray(d.bulbs)||!d.bulbs.length||d.bulbs.length>600||!d.bulbs.every(validFacadeBulb)))throw Error('El dibujo de luces importado no es válido.');}
   }
  }
 }
 return normalizeMain(config);
}
function backupEntityKeys(){const keys=new Set([...POWER_FIELDS,'soc',...DAILY.map(([k])=>k),'entity','daily','led','heater','target']);
 for(const mod of Object.values(MODULES))for(const [key,,kind] of [...(mod.fields||[]),...(mod.item||[])])if(kind==='entity'||kind==='frigate-camera')keys.add(key);return keys;}
export function remapBackupImages(config,changes){
 const copy=JSON.parse(JSON.stringify(config));
 function walk(v){if(v&&typeof v==='object')for(const [k,item] of Object.entries(v)){
  if(imagePath(item)&&Object.hasOwn(changes,item)&&imagePath(changes[item]))v[k]=changes[item];
  else if(item&&typeof item==='object')walk(item);
 }}
 walk(copy);return backupConfig(copy);
}
const BACKUP_READONLY_DOMAINS=new Set(['sensor','binary_sensor','camera','image','sun','weather','input_datetime','timer','input_number','number']);
export function remapBackupEntities(config,changes,states){
 const keys=backupEntityKeys(),copy=JSON.parse(JSON.stringify(config));
 function walk(v){if(v&&typeof v==='object')for(const [k,item] of Object.entries(v)){
  if(keys.has(k)&&validId(item)&&Object.hasOwn(changes,item)){const replacement=changes[item],domain=item.split('.')[0];if(BACKUP_READONLY_DOMAINS.has(domain)&&validId(replacement)&&replacement.split('.')[0]===domain&&states&&Object.hasOwn(states,replacement)&&(k!=='frigate_camera'||isFrigateCamera(replacement,states[replacement])))v[k]=replacement;}
  else if(item&&typeof item==='object')walk(item);
 }}walk(copy);return backupConfig(copy);
}
export function backupReport(config,states){
 const entityKeys=backupEntityKeys(),hasStates=!!states&&Object.keys(states).length>0;
 const collect=value=>{const refs=new Set(),images=new Set(),frigateRefs=new Set();
  function walk(v,key){if(typeof v==='string'){if(entityKeys.has(key)&&validId(v)){refs.add(v);if(key==='frigate_camera')frigateRefs.add(v);}if(imagePath(v))images.add(v);}
   else if(v&&typeof v==='object')for(const [k,val] of Object.entries(v))walk(val,k);
  }walk(value,'');const ids=[...refs].sort();return {entities:ids,frigate:[...frigateRefs],images:[...images],missing:hasStates?ids.filter(id=>!Object.hasOwn(states,id)):null,unavailable:hasStates?ids.filter(id=>Object.hasOwn(states,id)&&!known(states[id])):null};
 };
 const all=collect(config);return {sections:config.sections.length,cards:config.sections.reduce((n,s)=>n+s.cards.length,0),...all,bySection:config.sections.map(s=>({name:s.name,cards:s.cards.length,...collect(s)}))};
}
export function backupReadingCandidates(id,report,states={}){
 if(!validId(id)||!BACKUP_READONLY_DOMAINS.has(id.split('.')[0]))return [];
 return Object.keys(states||{}).filter(x=>validId(x)&&x.startsWith(id.split('.')[0]+'.')&&(!report.frigate.includes(id)||isFrigateCamera(x,states[x]))).sort((a,b)=>Number(!!known(states[b]))-Number(!!known(states[a]))||a.localeCompare(b));
}
// Only legacy single-camera cards are eligible. Never change a multi-camera grid.
export function backupLegacyPrimaryCameras(config){
 return config.sections.flatMap((s,si)=>s.cards.flatMap((c,ci)=>mainKind(c)==='cameras'&&c.birdseye===true&&Array.isArray(c.items)&&c.items.length===1&&validId(c.items[0].entity)&&!/(?:^|_)birdseye$/i.test(c.items[0].entity.split('.')[1])?[{key:si+':'+ci,section:s.name,title:c.title||'Cámara',entity:c.items[0].entity}]:[]));
}
export function upgradeBackupBirdseye(config,choices,states={}){
 const copy=JSON.parse(JSON.stringify(config));
 for(const item of backupLegacyPrimaryCameras(copy)){const id=choices[item.key];if(!nativeBirdseye(id,states[id]))continue;const [si,ci]=item.key.split(':').map(Number),c=copy.sections[si].cards[ci];c.items=[{...c.items[0],entity:id,name:states[id].attributes?.friendly_name||'Birdseye'}];delete c.birdseye;c.camera_view='live';}
 return backupConfig(copy);
}
export function serializeBackup(config){
 const normalized=backupConfig(JSON.parse(JSON.stringify(config)));
 const result=JSON.stringify({format:BACKUP_FORMAT,schema:BACKUP_SCHEMA,mirador_version:VERSION,config:normalized},null,2);
 if(new Blob([result]).size>BACKUP_MAX)throw Error('La copia supera 2 MB.');return result;
}
export function parseBackup(text,states){
 if(typeof text!=='string'||new Blob([text]).size>BACKUP_MAX)throw Error('La copia supera 2 MB.');
 let data;try{data=JSON.parse(text);}catch{throw Error('El archivo no es un JSON válido.');}
 if(!plainObject(data)||data.format!==BACKUP_FORMAT||data.schema!==BACKUP_SCHEMA)throw Error('Formato o versión de copia no compatible.');
 backupTree(data);const config=backupConfig(data.config);return {config,version:typeof data.mirador_version==='string'?data.mirador_version.slice(0,40):'Desconocida',report:backupReport(config,states)};
}
// Downloads only an explicitly chosen raster image on this HA instance.
export function backupImageUrl(raw,origin){
 if(!safeImagePath(raw))throw Error('Ruta de imagen no admitida para descargar.');
 const url=new URL(raw,origin);
 if(url.origin!==origin||url.username||url.password||!['http:','https:'].includes(url.protocol)||!/^\/(?:local|api\/(?:image|media_source|media))\//.test(url.pathname))throw Error('Ruta de imagen no admitida para descargar.');
 return url.href;
}
async function downloadBackupImage(host,path,index){
 let raw=path;
 if(path.startsWith('media-source://')){
  const result=await host._hass?.callWS?.({type:'media_source/resolve_media',media_content_id:path});
  if(!result?.url)throw Error('No se pudo resolver la imagen.');
  raw=host._hass?.hassUrl?host._hass.hassUrl(result.url):result.url;
 }
 const url=backupImageUrl(raw,location.origin);
 const response=await fetch(url,{credentials:'same-origin',redirect:'error'});
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif'}[response.headers.get('content-type')?.split(';')[0]?.toLowerCase()];
 if(!response.ok||!ext)throw Error('No se pudo descargar una imagen compatible.');
 const max=12*1024*1024;
 if(Number(response.headers.get('content-length'))>max)throw Error('La imagen supera 12 MB.');
 const reader=response.body?.getReader();if(!reader)throw Error('No hay datos de imagen.');
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error('La imagen supera 12 MB.');}chunks.push(value);}}finally{reader.releaseLock();}
 if(!size)throw Error('La imagen está vacía.');
 const blob=URL.createObjectURL(new Blob(chunks,{type:'image/'+(ext==='jpg'?'jpeg':ext)})),a=document.createElement('a');
 a.href=blob;a.download='mirador-imagen-'+String(index+1).padStart(2,'0')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(blob),2000);
}
function renderBackupEditor(host,root){
 const report=backupReport(host._draft,host._hass?.states);
 const summary=r=>`${r.sections} secciones · ${r.cards} tarjetas · ${r.entities.length} entidades · ${r.images.length} imágenes referenciadas`;
 const list=(items,label)=>items?.length?`<details><summary>${esc(label)} (${items.length})</summary><ul class="backup-list">${items.slice(0,200).map(x=>'<li>'+esc(x)+'</li>').join('')}${items.length>200?'<li>… y '+(items.length-200)+' más</li>':''}</ul></details>`:'';
 root.innerHTML=`<style>${editorCss}${imageEditorCss}.backup-list{max-height:160px;overflow:auto;overflow-wrap:anywhere;padding-left:22px}.backup-summary{padding:10px;border:1px solid var(--divider-color,#8885);border-radius:8px}.backup-file{display:block;width:100%;margin:12px 0}.backup-actions{display:flex;flex-wrap:wrap;gap:8px;background:var(--card-background-color,#fff);padding:8px 0}.backup-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:10px 0}.backup-stat{border:1px solid var(--divider-color,#8883);border-radius:8px;padding:8px;min-width:0}.backup-stat strong{display:block;font-size:19px}.backup-stat small{color:var(--secondary-text-color);font-size:11px}.backup-group{margin:8px 0;padding:8px;border:1px solid var(--divider-color,#8884);border-radius:8px}.backup-group summary{cursor:pointer;overflow-wrap:anywhere}.backup-group label{overflow-wrap:anywhere}.backup-rows{display:grid;gap:5px;margin:7px 0}.backup-row{padding:6px;border-bottom:1px solid var(--divider-color,#8883);overflow-wrap:anywhere}.backup-row small{display:block;color:var(--secondary-text-color)}.backup-filter{width:100%;margin:7px 0}.backup-pager{display:flex;gap:6px;align-items:center;justify-content:space-between}.backup-pager span{font-size:12px}.backup-manual{color:var(--secondary-text-color);font-size:12px}button:disabled{opacity:.5;cursor:default}</style><section><button data-backup-back>Volver al editor</button><h3>Copia y restauración · Mirador ${esc(VERSION)}</h3><p>Guarda o recupera la configuración de esta tarjeta principal, sin YAML. La copia contiene nombres, entidades y rutas de imágenes: no la compartas públicamente.</p><div class="backup-summary"><strong>Configuración actual</strong><p>${esc(summary(report))}</p>${report.missing===null?'<p>Sin conexión: no se pueden comprobar entidades.</p>':list(report.missing,'Entidades que no existen en esta instancia')}<button data-backup-export>Descargar copia JSON</button><div data-backup-image-downloads></div></div></section><section><h3>Restaurar desde un archivo</h3><p>Selecciona una copia de Mirador. El JSON guarda las referencias de imágenes. Puedes descargar las originales en el origen y volver a subirlas aquí una sola vez por imagen. Conserva el JSON y las imágenes en privado.</p><input class="backup-file" type="file" accept=".json,application/json" aria-label="Seleccionar copia de Mirador" data-backup-file><p role="status" data-backup-status></p><div class="backup-actions"><button data-backup-apply disabled>Sustituir borrador</button><button data-backup-cancel>Cancelar</button></div><p>La restauración sustituye solo el borrador y deja los mandos bloqueados. No crea entidades ni ejecuta servicios.</p><div data-backup-review></div></section>`;
 const q=s=>root.querySelector(s),status=q('[data-backup-status]'),review=q('[data-backup-review]'),apply=q('[data-backup-apply]');let imported=null,serial=0,remaps={},imageRemaps={},birdRemaps={};
 const downloadBox=q('[data-backup-image-downloads]');
 if(report.images.length){
  const details=document.createElement('details'),heading=document.createElement('summary');heading.textContent='Descargar imágenes propias ('+report.images.length+')';details.append(heading);
  const hint=document.createElement('p');hint.textContent='Cada nombre numerado corresponde a la referencia en la lista. Guarda las imágenes junto al JSON. Solo se descargan imágenes de esta instancia.';details.append(hint);
  report.images.forEach((path,index)=>{const row=document.createElement('div');row.className='field';const label=document.createElement('label');label.textContent='Imagen '+(index+1)+' · '+path;const btn=document.createElement('button');btn.type='button';btn.textContent='Descargar imagen '+(index+1);btn.onclick=async()=>{btn.disabled=true;try{await downloadBackupImage(host,path,index);status.textContent='Descarga de imagen '+(index+1)+' preparada.';}catch(e){status.textContent=e.message;}finally{btn.disabled=false;}};row.append(label,btn);details.append(row);});downloadBox.append(details);
 }
 const back=()=>{serial++;host._backup=false;host._render();};q('[data-backup-back]').onclick=back;q('[data-backup-cancel]').onclick=back;
 q('[data-backup-export]').onclick=()=>{try{const text=serializeBackup(host._draft),url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='mirador-config-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent='Copia de configuración preparada.';}catch(e){status.textContent=e.message;}};
 q('[data-backup-file]').onchange=async e=>{const token=++serial,file=e.target.files?.[0];imported=null;remaps={};imageRemaps={};birdRemaps={};apply.disabled=true;review.replaceChildren();status.textContent='';if(!file)return;
  try{if(file.size>BACKUP_MAX)throw Error('La copia supera 2 MB.');const text=await file.text();if(token!==serial||!host._backup||!review.isConnected)return;imported=parseBackup(text,host._hass?.states);const r=imported.report;
  review.innerHTML=`<div class="backup-summary"><strong>Copia lista para revisar</strong><p>Mirador ${esc(imported.version)} · ${esc(summary(r))}</p><div class="backup-stats"><div class="backup-stat"><strong data-backup-found>${r.missing===null?'—':r.entities.length-r.missing.length}</strong><small>Encontradas en la copia</small></div><div class="backup-stat"><strong data-backup-missing>${r.missing===null?'—':r.missing.length}</strong><small>No encontradas en la copia</small></div><div class="backup-stat"><strong>${r.unavailable===null?'—':r.unavailable.length}</strong><small>Sin datos ahora</small></div><div class="backup-stat"><strong>${r.images.length}</strong><small>Imágenes</small></div></div><p data-backup-progress role="status"></p><details class="backup-group"><summary>Resumen por sección (${r.bySection.length})</summary>${r.bySection.map(s=>'<div class="backup-row"><strong>'+esc(s.name)+'</strong><small>'+s.cards+' tarjetas · '+s.entities.length+' entidades'+(s.missing===null?' · Sin conexión':' · '+s.missing.length+' no encontradas · '+s.unavailable.length+' sin datos')+'</small></div>').join('')}</details>${r.missing===null?'<p>No se pudo verificar si existen las entidades.</p>':list(r.missing,'Entidades no encontradas')}${list(r.unavailable,'Entidades encontradas sin datos')}${r.images.length?list(r.images,'Referencias a imágenes · verificar en destino'):''}<div data-backup-bird></div><div data-backup-map></div><div data-backup-image-map></div></div>`;
  const updateProgress=()=>{const mapped=Object.keys(remaps).length,birds=Object.keys(birdRemaps).length,images=Object.keys(imageRemaps).length;review.querySelector('[data-backup-progress]').textContent=(r.missing===null?'No se han verificado las entidades.':mapped+' referencias de lectura reasignadas · '+r.missing.length+' no encontradas originalmente')+' · '+birds+' Birdseye adaptados · '+images+' imágenes reasignadas';};
  const birdBox=review.querySelector('[data-backup-bird]'),legacy=backupLegacyPrimaryCameras(imported.config),birdChoices=nativeBirdseyeChoices(host._hass?.states);
  if(legacy.length&&birdChoices.length){const group=document.createElement('details');group.className='backup-group';group.innerHTML='<summary>Actualizar Birdseye antiguo ('+legacy.length+')</summary><p>Opcional. Cambia una cámara principal antigua por una entidad Birdseye nativa en directo. No se modifican las cuadrículas de cámaras.</p>';for(const item of legacy){const label=document.createElement('label');label.className='field';label.textContent=item.section+' · '+item.title;const sel=document.createElement('select');sel.dataset.backupBird=item.key;sel.append(new Option('Mantener '+item.entity,''));for(const id of birdChoices)sel.append(new Option((host._hass.states[id].attributes?.friendly_name||id)+' · '+id+(known(host._hass.states[id])?'':' · sin datos'),id));sel.onchange=()=>{if(sel.value)birdRemaps[item.key]=sel.value;else delete birdRemaps[item.key];updateProgress();};label.append(sel);group.append(label);}birdBox.append(group);}
  const mapBox=review.querySelector('[data-backup-map]'),ids=(r.missing||[]).filter(id=>BACKUP_READONLY_DOMAINS.has(id.split('.')[0]));
  const manual=(r.missing||[]).filter(id=>!ids.includes(id));
  if(ids.length){const group=document.createElement('details');group.className='backup-group';group.innerHTML=`<summary>Reasignar referencias de lectura (${ids.length})</summary><p>Busca la entidad antigua. Elige otra del mismo dominio solo si mide o muestra lo mismo. No se reasignan mandos automáticamente.</p><input class="backup-filter" data-backup-search type="search" placeholder="Buscar referencia antigua" aria-label="Buscar entidad antigua"><label>Tipo<select data-backup-domain><option value="">Todos los tipos</option>${[...new Set(ids.map(id=>id.split('.')[0]))].map(id=>'<option>'+esc(id)+'</option>').join('')}</select></label><div class="backup-rows" data-backup-rows></div><div class="backup-pager"><button data-backup-prev>Anterior</button><span data-backup-page></span><button data-backup-next>Siguiente</button></div>`;mapBox.append(group);
   let page=0;const limit=15,search=group.querySelector('[data-backup-search]'),domain=group.querySelector('[data-backup-domain]'),rows=group.querySelector('[data-backup-rows]'),prev=group.querySelector('[data-backup-prev]'),next=group.querySelector('[data-backup-next]');
   const renderRows=()=>{const needle=wizardSearch(search.value).trim(),filtered=ids.filter(id=>(!domain.value||id.startsWith(domain.value+'.'))&&wizardSearch(id).includes(needle));page=Math.max(0,Math.min(page,Math.ceil(filtered.length/limit)-1));rows.replaceChildren();for(const id of filtered.slice(page*limit,(page+1)*limit)){const label=document.createElement('label');label.className='field';label.textContent=id;const sel=document.createElement('select');sel.dataset.backupMap=id;sel.append(new Option('Mantener referencia original',''));for(const candidate of backupReadingCandidates(id,r,host._hass?.states)){const st=host._hass.states[candidate];sel.append(new Option((st.attributes?.friendly_name||candidate)+' · '+candidate+(known(st)?'':' · sin datos'),candidate));}sel.value=remaps[id]||'';sel.onchange=()=>{if(sel.value)remaps[id]=sel.value;else delete remaps[id];updateProgress();};label.append(sel);rows.append(label);}if(!filtered.length)rows.textContent='Ninguna referencia coincide.';group.querySelector('[data-backup-page]').textContent=filtered.length?(page*limit+1)+'–'+Math.min(filtered.length,(page+1)*limit)+' de '+filtered.length:'0 resultados';prev.disabled=page===0;next.disabled=(page+1)*limit>=filtered.length;};search.oninput=domain.onchange=()=>{page=0;renderRows();};prev.onclick=()=>{page--;renderRows();};next.onclick=()=>{page++;renderRows();};group.ontoggle=()=>{if(group.open&&!rows.childNodes.length)renderRows();};
  }
  if(manual.length){const group=document.createElement('details');group.className='backup-group';group.innerHTML='<summary>Entidades de control · revisión manual ('+manual.length+')</summary><p class="backup-manual">Se conservan sin cambios. Revisa cada mando en su tarjeta antes de desbloquear.</p><ul class="backup-list">'+manual.map(id=>'<li>'+esc(id)+'</li>').join('')+'</ul>';mapBox.append(group);}
  const imageBox=review.querySelector('[data-backup-image-map]');
  if(r.images.length){const group=document.createElement('details');group.className='backup-group';group.innerHTML='<summary>Reasignar imágenes ('+r.images.length+')</summary><p>Elige o sube una imagen en el destino. Se sustituirá esa referencia donde se utilice. Si no eliges otra, se conserva la referencia original.</p>';imageBox.append(group);
   r.images.forEach((path,index)=>{const row=document.createElement('details'),head=document.createElement('summary');head.textContent='Imagen '+(index+1)+' · '+path;row.append(head);row.dataset.backupImage=String(index);row.ontoggle=()=>{if(!row.open||row.dataset.loaded)return;row.dataset.loaded='1';const area=document.createElement('div');row.append(area);imageEditor(host,area,'Imagen '+(index+1)+' en destino','',next=>{if(next)imageRemaps[path]=next;else delete imageRemaps[path];updateProgress();});};group.append(row);});
  }
  updateProgress();
  apply.disabled=false;status.textContent='Archivo válido. Revisa antes de aplicar.';}catch(err){if(token===serial)status.textContent=err.message||'No se pudo leer la copia.';}
 };
 apply.onclick=()=>{if(!imported)return;host._draft=lockImportedControls(upgradeBackupBirdseye(remapBackupImages(remapBackupEntities(imported.config,remaps,host._hass?.states),imageRemaps),birdRemaps,host._hass?.states));host._selection=0;host._card=-1;host._backup=false;host._emit();host._render();};
}
const mainCss=`
[data-current][hidden]{display:none!important}

:host{display:block;color:var(--primary-text-color);font-family:var(--primary-font-family,system-ui,sans-serif);container-type:inline-size}
*{box-sizing:border-box} .shell{background:transparent;display:grid;gap:10px;width:100%;min-width:0;margin:0;padding:8px}
h2{font-size:clamp(20px,3vw,28px);margin:0 2px 6px;font-weight:650}
nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:5px;border:1px solid var(--divider-color,#8883);border-radius:18px;background:var(--card-background-color,var(--ha-card-background,#fff));box-shadow:var(--ha-card-box-shadow,none)}
nav button{flex:1 0 auto;min-height:48px;display:flex;gap:7px;align-items:center;justify-content:center;cursor:pointer;border:none;background:transparent;color:var(--secondary-text-color);border-radius:13px;font:inherit;font-weight:600;padding:9px 13px}
nav button[aria-pressed=true]{color:var(--primary-color,#168eac);background:color-mix(in srgb,var(--primary-color,#168eac) 13%,transparent)}
nav button:focus-visible{outline:2px solid var(--primary-color);outline-offset:-2px}ha-icon{--mdc-icon-size:21px}
.grid{display:flex;flex-wrap:wrap;gap:var(--grid-gap,12px);align-items:flex-start;min-width:0}
[data-pinned]{align-items:center}.cell{min-width:0;max-width:100%}.grid:not(.overview-columns)>.cell{flex:1 1 100%}.grid:not(.overview-columns)>.cell.small{flex-basis:calc((100% - 2 * var(--grid-gap,12px)) / 3)}.grid:not(.overview-columns)>.cell.half{flex-basis:calc((100% - var(--grid-gap,12px)) / 2)}.grid:not(.overview-columns)>.cell.large{flex-basis:calc((100% - 2 * var(--grid-gap,12px)) * 2 / 3 + var(--grid-gap,12px))}.grid:not(.overview-columns)>.cell.full{flex-basis:100%}.cell>*{display:block;width:100%;min-width:0}
@container(max-width:980px){.grid:not(.overview-columns)>.cell:is(.small,.half){flex-basis:calc((100% - var(--grid-gap,12px)) / 2)}.grid:not(.overview-columns)>.cell.large{flex-basis:100%}}
.empty{padding:24px;text-align:center;border-radius:16px;background:var(--card-background-color);color:var(--secondary-text-color)}.review-lock{margin:0;padding:9px 12px;border:1px solid var(--divider-color,#8886);border-radius:10px;color:var(--primary-text-color);display:flex;align-items:center;gap:8px;font-size:13px}
@container(max-width:680px){.grid:not(.overview-columns)>.cell:is(.small,.half,.large,.full){flex-basis:100%}nav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}nav button{flex:0 0 auto;padding:10px 12px;min-height:44px}}
.shell.integrated{width:100%;min-width:0;gap:9px;padding:clamp(12px,2.4cqi,24px);background:radial-gradient(ellipse at 32% 28%,color-mix(in srgb,var(--ha-card-background,var(--card-background-color,#151719)),var(--primary-text-color,#eee) 5%),var(--ha-card-background,var(--card-background-color,#151719)) 77%);border:1px solid var(--ha-card-border-color,var(--divider-color,#42403b));border-radius:var(--ha-card-border-radius,20px);overflow:hidden}
.integrated .grid{--grid-gap:9px}.integrated [data-pinned]{align-items:center;--grid-gap:16px}
.integrated nav{border:0;box-shadow:none;background:transparent;padding:0;gap:7px;justify-content:flex-start}
.integrated nav button{flex:0 0 auto;min-height:30px;border:1px solid var(--divider-color,#8883);border-radius:20px;padding:6px 12px;color:var(--primary-text-color,#eee);font-size:12px;gap:5px;font-weight:500}
.integrated nav button[aria-pressed=true]{border-color:var(--primary-color);background:color-mix(in srgb,var(--ha-card-background,var(--card-background-color,#151719)),var(--primary-color) 22%);font-weight:650}
.integrated nav ha-icon{--mdc-icon-size:16px}.integrated .empty{background:transparent}
.integrated .overview-columns{display:grid;grid-template-columns:repeat(var(--overview-cols),minmax(0,1fr));align-items:start;gap:10px}
.integrated .overview-columns:has(.tools){grid-template-columns:minmax(0,1fr) minmax(145px,220px) minmax(0,1fr)}
.overview-column{display:grid;align-content:start;gap:8px;min-width:0}
@container(max-width:730px){.integrated .overview-columns:has(.tools){grid-template-columns:minmax(0,1fr) minmax(130px,190px)}.overview-columns:has(.tools) .overview-column.summary{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr))}}
@container(max-width:480px){.integrated .overview-columns,.integrated .overview-columns:has(.tools){grid-template-columns:minmax(0,1fr)}.overview-columns:has(.tools) .overview-column.summary{grid-template-columns:minmax(0,1fr)}.overview-column.tools{max-width:250px;width:100%}}
@container(max-width:680px){.shell.integrated{padding:10px;gap:8px}.integrated [data-pinned]{--grid-gap:9px}.integrated nav{flex-wrap:wrap;overflow-x:visible}.integrated nav button{min-height:38px;flex:0 0 auto;padding:7px 10px}}

`;
class MiradorMain extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this._children=[];this._active='';}
  static getConfigElement(){return document.createElement('mirador-main-editor');}
  static getStubConfig(){return {type:'custom:mirador-main-card',title:'',presentation:'integrated',sections:[{id:'inicio',name:'Inicio',icon:MAIN_ICONS.inicio,cards:[]}]};}
  getCardSize(){return 12;}
  getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
  setConfig(config){const next=normalizeMain(config);if(this._c&&JSON.stringify(this._c)===JSON.stringify(next))return;this._c=next;if(!this._c.sections.some(s=>s.id===this._active))this._active=this._c.sections[0]?.id||'';this._render();}
  set hass(v){this._hass=v;for(const c of this._children)c.hass=v;}
  _render(){const c=this._c;if(!c)return;const s=c.sections.find(x=>x.id===this._active);const pinned=c.sections.flatMap(x=>x.cards.filter(y=>y.pinned));const current=s?.cards.filter(x=>!x.pinned)||[];this._children=[];
    this.shadowRoot.innerHTML=`<style>${mainCss}</style><div class="shell ${c.presentation}">${c.title?'<h2>'+esc(c.title)+'</h2>':''}${c.controls_locked===true?'<p class="review-lock" role="status"><ha-icon icon="mdi:lock-outline"></ha-icon> Mandos bloqueados · revisa la copia en el editor</p>':''}${pinned.length?'<div class="grid" data-pinned></div>':''}<nav aria-label="Secciones de Mirador">${c.sections.map((x,i)=>`<button data-section="${i}" aria-pressed="${x.id===this._active}"><ha-icon icon="${esc(x.icon)}"></ha-icon>${esc(x.name)}</button>`).join('')}</nav><div class="grid" data-current>${current.length||s?.cards.length?'':'<div class="empty cell full">Añade tarjetas a esta sección desde el editor.</div>'}</div></div>`;
    
    const renderCards=(grid,cards,section,list,compact=false)=>{if(!grid)return;for(const cfg of cards){const cell=document.createElement('div');const single=!cfg.pinned&&list.length===1,kind=mainKind(cfg);cell.className='cell '+(single?'full':cfg.span)+(kind==='printer'?' printer-cell':'');try{const child=document.createElement(cfg.type.slice(7));child.preview=this.preview;child.controlsLocked=c.controls_locked===true;child.setAttribute('data-mirador-parent-motion',c.motion);if(c.presentation==='integrated'){child.setAttribute('data-mirador-integrated','');if(!cfg.pinned&&list.length===1&&['lights','climate','consumption','cameras'].includes(mainKind(cfg))&&(!cfg.title||cfg.title===section?.name))child.setAttribute('data-mirador-hide-title','');}const {span,pinned,...inner}=cfg;if(single&&kind==='lights')inner.light_density=span;if(single&&kind==='printer')inner.layout_density=span;if(single&&['climate','consumption','switches','plan'].includes(kind))child.setAttribute('data-mirador-density',span);if(child.hasAttribute('data-mirador-hide-title'))inner.title='';if(compact)child.setAttribute('data-mirador-overview','');child.setConfig(inner);cell.append(child);grid.append(cell);this._children.push(child);if(this._hass)child.hass=this._hass;}catch(err){cell.textContent='No se pudo cargar '+(MAIN_TYPES[mainKind(cfg)]||'la tarjeta');grid.append(cell);console.warn('Mirador main:',err);}}};renderCards(this.shadowRoot.querySelector('[data-pinned]'),pinned,s,current);const pinnedChildren=this._children.slice();
    const updateCurrent=()=>{const section=c.sections.find(x=>x.id===this._active),list=section?.cards.filter(x=>!x.pinned)||[],target=this.shadowRoot.querySelector('[data-current]');if(!target)return;this._children=pinnedChildren.slice();target.replaceChildren();target.hidden=false;target.classList.remove('overview-columns');target.style.removeProperty('--overview-cols');
      const columns=c.presentation==='integrated'?overviewColumns(list,section?.layout):null;
      if(columns){target.classList.add('overview-columns');target.style.setProperty('--overview-cols',String(columns.length));for(const group of columns){const col=document.createElement('div');col.className='overview-column '+group.key;target.append(col);renderCards(col,group.cards,section,list,true);}}
      else if(list.length)renderCards(target,list,section,list);else if(!section?.cards.length)target.innerHTML='<div class="empty cell full">Añade tarjetas a esta sección desde el editor.</div>';else target.hidden=true;
    };
    updateCurrent();for(const b of this.shadowRoot.querySelectorAll('[data-section]'))b.onclick=()=>{const next=c.sections[Number(b.dataset.section)]?.id;if(next&&next!==this._active){this._active=next;for(const btn of this.shadowRoot.querySelectorAll('[data-section]'))btn.setAttribute('aria-pressed',String(c.sections[Number(btn.dataset.section)]?.id===next));updateCurrent();}};
  }
}
export function moveListItem(list,from,to){
 if(!Array.isArray(list)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=list.length||to>=list.length)return false;
 if(from===to)return false;const [item]=list.splice(from,1);list.splice(to,0,item);return true;
}
export function copyMainCard(card){
 if(!card||typeof card!=='object')return null;const clone=JSON.parse(JSON.stringify(card));clone.title=(card.title||MAIN_TYPES[mainKind(card)]||'Tarjeta')+' · copia';clone.pinned=false;return clone;
}
export function copyMainSection(section,sections=[]){
 if(!section)return null;const clone=JSON.parse(JSON.stringify(section));let id=section.id+'-copia',n=1;while(sections.some(s=>s.id===id))id=section.id+'-copia-'+(++n);clone.id=id;clone.name=section.name+' · copia';clone.cards=(clone.cards||[]).map(c=>({...c,pinned:false}));return clone;
}
export function transferMainCard(sections,from,index,to,copy=false){
 if(!Array.isArray(sections)||from===to||!sections[from]?.cards?.[index]||!Array.isArray(sections[to]?.cards))return -1;
 const card=copy?copyMainCard(sections[from].cards[index]):sections[from].cards.splice(index,1)[0];sections[to].cards.push(card);return sections[to].cards.length-1;
}
// Candidate suggestions are deliberately conservative and never auto-selected.
export function wizardSearch(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_-]+/g,' ');}
export function wizardSuggested(group,entry,st){
 if(!entry.available||['diagnostic','config'].includes(st?.attributes?.entity_category))return false;
 const n=wizardSearch(entry.id+' '+entry.name);
 if(/\b(dnd(?:mode)?|indicator|indicador|status|screen|pantalla|router|gateway|unifi|usw|zigbee|firmware|cpu|gpu|chip|procesador|placa|bateria|battery|inversor|inverter|server|servidor|termo|voron|extruder|extrusor|nozzle|boquilla|caldera|boiler|motor|internal|interna|interno)\b/.test(n))return false;
 if(group==='lights'||group==='climate')return true;
 if(group==='temperature')return /\b(salon|comedor|cocina|dormitorio|habitacion|bano|pasillo|garaje|despacho|estudio|oficina|room|living|bedroom|kitchen|bathroom|hall|garage|ambient|ambiente|exterior|outdoor|interior)\b/.test(n);
 return false;
}
// The wizard only suggests real, typed entities visible to the current HA user.
export function scanWizardEntities(states={}){
 const groups={lights:[],temperature:[],climate:[],cameras:[],frigate:[],power:[],percent:[],liters:[],sun:[],weather:[],energy:[],switches:[],running:[],sensors:[],actions:[],timers:[],status:[],duration:[],timestamp:[],images:[],targets:[]};
 const units=(id,st,u)=>id.startsWith('sensor.')&&u.includes(st.attributes?.unit_of_measurement);
 for(const [id,st] of Object.entries(states||{})){
  if(!validId(id)||!st||typeof st!=='object')continue;
  const entry={id,name:String(st.attributes?.friendly_name||id),available:known(st),unit:String(st.attributes?.unit_of_measurement||'')};
  if(id.startsWith('light.'))groups.lights.push(entry);
  if(id.startsWith('switch.')&&!/(garaje|garage|puerta|port[oó]n|gate|door|lock|cerradura|motor|abrir|cerrar)/i.test(id+' '+entry.name))groups.switches.push(entry);
  if(id.startsWith('sensor.'))groups.sensors.push(entry);
  if(/^(script|button)\./.test(id)&&!/(garaje|garage|puerta|port[oó]n|gate|door|lock|cerradura|motor|abrir|cerrar)/i.test(id+' '+entry.name))groups.actions.push(entry);
  if(id.startsWith('timer.'))groups.timers.push(entry);
  if(/^(climate|timer|script|binary_sensor|switch|sensor)\./.test(id))groups.status.push(entry);
  if(units(id,st,['h','min','s']))groups.duration.push(entry);
  if((id.startsWith('sensor.')&&st.attributes?.device_class==='timestamp')||id.startsWith('input_datetime.'))groups.timestamp.push(entry);
  if(/^(camera|image)\./.test(id))groups.images.push(entry);
  if(/^(number|input_number|sensor)\./.test(id)&&['°C','°F','K'].includes(entry.unit))groups.targets.push(entry);
  if(/^(binary_sensor|switch|timer|climate|media_player|sensor|vacuum|fan)\./.test(id))groups.running.push(entry);
  if(id.startsWith('climate.'))groups.climate.push(entry);
  if(id.startsWith('camera.')){groups.cameras.push(entry);if(isFrigateCamera(id,st))groups.frigate.push(entry);}
  if(units(id,st,['°C','°F','K'])&&(!st.attributes?.device_class||st.attributes.device_class==='temperature'))groups.temperature.push(entry);
  if(units(id,st,['W','kW','MW'])&&(!st.attributes?.device_class||st.attributes.device_class==='power'))groups.power.push(entry);
  if(units(id,st,['Wh','kWh','MWh'])&&(!st.attributes?.device_class||st.attributes.device_class==='energy'))groups.energy.push(entry);
  if(units(id,st,['%']))groups.percent.push(entry);
  if(units(id,st,['L','l','litres','liters']))groups.liters.push(entry);
  if(id.startsWith('sun.'))groups.sun.push(entry);
  if(id.startsWith('weather.'))groups.weather.push(entry);
 }
 for(const values of Object.values(groups))values.sort((a,b)=>a.name.localeCompare(b.name,'es')||a.id.localeCompare(b.id));
 return groups;
}
const WIZARD_GROUPS=[['lights','Luces'],['temperature','Temperaturas'],['climate','Equipos de climatización'],['cameras','Cámaras'],['power','Medidores de potencia para Consumos']];
const WIZARD_POWER=[['solar','Producción solar principal'],['home','Consumo de la casa'],['grid','Intercambio con la red'],['battery','Potencia de batería'],['generator','Generador de gasoil']];
const WIZARD_DAILY=DAILY;
const WIZARD_PRINTER_FIELDS=[['power_switch','switches','Alimentación (solo estado)'],['printer_state','sensors','Estado de la impresora'],['print_state','sensors','Estado de impresión'],['progress','percent','Progreso (%)'],['filename','sensors','Archivo activo'],['time_left','duration','Tiempo restante'],['eta','timestamp','Hora prevista'],['layer','sensors','Capa actual'],['total_layer','sensors','Total de capas'],['speed','sensors','Velocidad'],['power','power','Potencia'],['bed','temperature','Temperatura cama'],['bed_target','targets','Objetivo cama'],['chamber','temperature','Temperatura recinto'],['chamber_target','targets','Objetivo recinto'],['active_tool','sensors','Herramienta activa'],['camera','cameras','Cámara principal'],['camera_detail','cameras','Segunda cámara'],['thumbnail','images','Imagen de pieza']];
export function wizardIssues(w={},states={}){
 const issues=[],scan=scanWizardEntities(states),seen=new Map(),add=(id,name)=>{if(!id||!scan.power.some(e=>e.id===id))return;if(seen.has(id))issues.push('El mismo sensor '+id+' está seleccionado para '+seen.get(id)+' y '+name+'. Elige sensores distintos.');else seen.set(id,name);};
 for(const [k,name] of WIZARD_POWER)add(w[k],name);add(w.inverter_power,'Inversor');
 for(const id of new Set(w.microinverters||[]))add(id,'Microinversor');
 const limits=[['warning_percent',20],['low_percent',10],['critical_percent',5]].map(([k,def])=>w['tank_'+k]===''||w['tank_'+k]==null?def:Number(w['tank_'+k]));
 if((w.tank_percent||w.tank_liters)&&!(limits[2]>=0&&limits[2]<limits[1]&&limits[1]<limits[0]&&limits[0]<=100))issues.push('Los umbrales del depósito deben ir de mayor a menor: reserva > bajo > crítico.');
 if(w.plan&&w.plan_floor)for(const [k,label] of [['plan_width','ancho'],['plan_depth','fondo']])if(w[k]!==''&&w[k]!=null&&!(Number(w[k])>=2&&Number(w[k])<=100))issues.push('El '+label+' de la planta debe estar entre 2 y 100 metros.');
 if(w.facade&&!imagePath(w.image_day||w.image_night))issues.push('Selecciona al menos una imagen para la fachada o desactívala.');
 return issues;
}

export function buildWizardSections(w={},states={}){
 const scan=scanWizardEntities(states);
 const get=(group,id)=>scan[group]?.find(e=>e.id===id);
 const selected=group=>[...new Set(Array.isArray(w[group])?w[group]:[])].map(id=>get(group,id)).filter(Boolean);
 const items=(group)=>selected(group).map(e=>({entity:e.id,name:e.name}));
 const styleItem=(i,a={})=>({...i,...(typeof a.name==='string'&&a.name.trim()?{name:a.name.trim().slice(0,100)}:{}),...(typeof a.group==='string'&&a.group.trim()?{group:a.group.trim().slice(0,100)}:{}),...(Object.hasOwn(ART,a.art)?{art:a.art}:{}),...(imagePath(a.image)?{image:imagePath(a.image)}:{}),...(imagePath(a.image_on)?{image_on:imagePath(a.image_on)}:{})});
 const climateItem=(i,a={})=>{const c=styleItem(i,a);c.role=['heating','air'].includes(a.role)?a.role:'';if(get('timers',a.timer))c.timer=a.timer;for(const k of ['action_1h','action_2h','action_off'])if(get('actions',a[k]))c[k]=a[k];return c;};
 const card=(kind,c={},span='full')=>({type:mainType(kind),span,...c});
 const section=(id,name,cards)=>({id,name,icon:MAIN_ICONS[id]||'mdi:view-grid-outline',cards});
 const result=[],head=[];
 if(w.facade===true&&imagePath(w.image_day||w.image_night)){
  const c={image_day:imagePath(w.image_day),image_night:imagePath(w.image_night),points:[],weather_effects:true,pinned:true};
  if(get('sun',w.sun))c.sun=w.sun;if(get('weather',w.weather))c.weather=w.weather;head.push(card('facade',c,'half'));
 }
 const e={title:'Potencia ahora',pinned:true,show_inverter:false};
 for(const [key] of WIZARD_POWER)if(get('power',w[key]))e[key]=w[key];
 if(get('percent',w.soc))e.soc=w.soc;
 e.microinverters=[...new Set(Array.isArray(w.microinverters)?w.microinverters:[])].filter(id=>get('power',id)&&!Object.values(e).includes(id)).map(id=>{const a=w.micro_details?.[id]||{};return {entity:id,name:typeof a.name==='string'&&a.name.trim()?a.name.trim().slice(0,100):get('power',id).name,sign:a.sign==='negative'?'negative':'positive',daily:get('energy',a.daily)?a.daily:undefined,image:imagePath(a.image)};});
 if(get('power',w.inverter_power))e.inverter_power=w.inverter_power;
 e.show_inverter=w.show_inverter===true||!!e.inverter_power;
 e.inverter_sign=w.inverter_sign==='ac_to_inverter_positive'?'ac_to_inverter_positive':'inverter_to_ac_positive';
 e.solar_includes_micro=w.solar_includes_micro===true;
 const hasEnergy=WIZARD_POWER.some(([key])=>e[key])||e.soc||e.microinverters.length||e.inverter_power||e.show_inverter;
 if(hasEnergy){
  e.grid_sign=w.grid_sign==='export_positive'?'export_positive':'import_positive';e.battery_sign=w.battery_sign==='discharge_positive'?'discharge_positive':'charge_positive';e.solar_sign=w.solar_sign==='negative'?'negative':'positive';e.generator_sign=w.generator_sign==='negative'?'negative':'positive';
  for(const [key] of WIZARD_DAILY)if(get('energy',w[key]))e[key]=w[key];
  head.push(card('energy',normalizeConfig(e),'half'));
 }
 const cameraItems=items('cameras'),lightItems=items('lights').map(i=>{
  const a=w.light_details?.[i.entity]||{},c=styleItem(i,a);
  if(get('temperature',a.temperature))c.temperature=a.temperature;
  if(decorDate(a.start)&&decorDate(a.end)){c.start=a.start;c.end=a.end;}
  return c;
 });
 if(w.home_camera===true){
  const first=get('cameras',w.primary_camera);
  const primary=first?{entity:first.id,name:first.name}:cameraItems[0];
  if(primary)head.push(card('cameras',{title:'Cámara principal',items:[primary],camera_view:cameraView(w.primary_camera_view||w.camera_view)},'half'));
 }
 if(get('frigate',w.frigate_camera))head.push(card('frigate',{frigate_camera:w.frigate_camera},'half'));
 if(w.active_lights===true&&lightItems.length)head.push(card('active-lights',{items:lightItems},'half'));
 const activity=items('running'),toggles=items('switches').map(i=>styleItem(i,w.switch_details?.[i.entity]));
 if(activity.length)head.push(card('running',{items:activity},'half'));
 if(toggles.length)head.push(card('switches',{items:toggles},'half'));
 const tank={};if(get('percent',w.tank_percent))tank.percent=w.tank_percent;if(get('liters',w.tank_liters))tank.liters=w.tank_liters;
 const capacity=Number(w.tank_capacity);if(Number.isFinite(capacity)&&capacity>0)tank.capacity=capacity;
 const limits=['warning_percent','low_percent','critical_percent'];
 for(const key of limits){const raw=w['tank_'+key],n=Number(raw);if(raw!==''&&raw!=null&&Number.isFinite(n)&&n>=0&&n<=100)tank[key]=n;}
 if(tank.percent||tank.liters)head.push(card('tank',tank,'half'));
 // A single pinned card uses full width; with two, leave the original balanced header.
 if(head.filter(c=>c.pinned).length===1)head.find(c=>c.pinned).span='full';
 if(head.length)result.push(section('inicio','Inicio',head));
 if(lightItems.length)result.push(section('lights','Luces',[card('lights',{items:lightItems})]));
 const climateItems=[...items('temperature').map(i=>{const a=w.temperature_details?.[i.entity]||{};return {...styleItem(i,a),role:'sensor',average_room:a.average_room===true};}),...items('climate').map(i=>climateItem(i,w.climate_details?.[i.entity]))];
 for(const role of ['heating','air']){const id=w[role+'_status'],v=get('status',id);if(!v)continue;const a={...(w[role+'_details']||{}),role},entry=climateItem({entity:id,name:v.name},a),index=climateItems.findIndex(i=>i.entity===id);if(index<0)climateItems.push(entry);else if(climateItems[index].role!=='sensor')climateItems[index]=entry;}
 if(climateItems.length||get('temperature',w.average))result.push(section('climate','Clima',[card('climate',{items:climateItems,...(get('temperature',w.average)?{average:w.average}:{})})]));
 const consumptionItems=items('power').map(i=>{
  const a=w.consumption?.[i.entity]||{},c={...styleItem(i,a),group:typeof a.group==='string'&&a.group.trim()?a.group.trim():'Medidores de potencia'};
  if(get('energy',a.daily))c.daily=a.daily;else if(get('energy',a.total))c.total=a.total;
  if(get('switches',a.switch))c.switch=a.switch;
  return c;
 });
 if(consumptionItems.length)result.push(section('consumption','Consumos',[card('consumption',{items:consumptionItems})]));
 if(cameraItems.length)result.push(section('cameras','Cámaras',[card('cameras',{items:cameraItems,camera_size:cameraGridSize(w.camera_size),camera_view:cameraView(w.camera_view)})]));
 if(w.plan===true){const floors=w.plan_floor===true?normalizePlan({floors:[{name:w.plan_name||'Planta principal',width:w.plan_width,depth:w.plan_depth,reference:w.plan_reference,rooms:[],walls:[],furniture:[],devices:[]}]}).floors:[];result.push(section('plan','Plano 3D',[card('plan',{floors})]));}
 if(w.printer===true){
  const printer={items:[]};
  for(const [key,group] of WIZARD_PRINTER_FIELDS){const id=w['printer_'+key];if(get(group,id))printer[key]=id;}
  for(const key of ['image','image_off','image_printing'])if(imagePath(w['printer_'+key]))printer[key]=imagePath(w['printer_'+key]);
  printer.items=[...new Set(w.printer_tools||[])].map(id=>get('temperature',id)).filter(Boolean).map((e,i)=>{const a=w.tool_details?.[e.id]||{};return {entity:e.id,name:typeof a.name==='string'&&a.name.trim()?a.name.trim():'T'+i,target:get('targets',a.target)?a.target:undefined,heater:get('percent',a.heater)?a.heater:undefined,led:get('lights',a.led)?a.led:undefined,tool_id:typeof a.tool_id==='string'?a.tool_id.slice(0,100):''};});
  result.push(section('printer','Impresora 3D',[card('printer',printer)]));
 }
 return result;
}
export function appendWizardSections(config,generated){
 const draft=normalizeMain(config),existing=draft.sections.some(s=>s.cards.length);
 const old=existing?draft.sections:draft.sections.filter(s=>s.cards.length||s.id!=='inicio'||s.name!=='Inicio');
 const result=old.slice(),used=new Set(result.map(s=>s.id));
 for(const section of generated){let id=section.id,n=1;while(used.has(id))id=section.id+'-'+(++n);used.add(id);const duplicate=result.some(s=>s.name===section.name);result.push({...section,id,name:duplicate?section.name+' · nuevo':section.name,cards:section.cards.map(c=>existing?{...c,pinned:false}:c)});}
 return normalizeMain({...draft,sections:result});
}
function wizardEditor(host,root){
 const states=host._hass?.states||{},scan=scanWizardEntities(states),w=host._wizard,birds=nativeBirdseyeChoices(states);
 const select=(key,label,group)=>`<label class="wizard-field">${esc(label)}<select data-wizard-value="${key}"><option value="">No usar</option>${scan[group].map(e=>`<option value="${esc(e.id)}" ${w[key]===e.id?'selected':''}>${esc(e.name+' · '+e.id+(e.available?'':' · sin datos'))}</option>`).join('')}</select></label>`;
 const bool=(k,label)=>`<label class="row"><input type="checkbox" data-wizard-check="${k}" ${w[k]?'checked':''}>${esc(label)}</label>`;
 const sign=(key,label,values)=>`<label class="wizard-field">${esc(label)}<select data-wizard-value="${key}">${values.map(([id,text])=>`<option value="${id}" ${w[key]===id?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
 const options=(group,val)=>'<option value="">No usar</option>'+scan[group].map(e=>`<option value="${esc(e.id)}" ${val===e.id?'selected':''}>${esc(e.name+' · '+e.id)}</option>`).join('');
 const detailsFields={
  light_details:[['name','Nombre','text'],['group','Grupo o estancia','text'],['temperature','Temperatura de estancia','temperature'],['art','Ilustración','art'],['image','Imagen propia','image'],['image_on','Imagen encendida','image'],['start','Mostrar desde MM-DD','text'],['end','Mostrar hasta MM-DD','text']],
  temperature_details:[['name','Nombre','text'],['group','Grupo','text'],['average_room','Incluir en media calculada','bool']],
  climate_details:[['name','Nombre','text'],['role','Tipo','role'],['timer','Temporizador','timers'],['action_1h','Mando de 1 hora','actions'],['action_2h','Mando de 2 horas','actions'],['action_off','Mando de apagar','actions'],['art','Ilustración','art'],['image','Imagen propia','image']],
  consumption:[['name','Nombre','text'],['group','Grupo','text'],['daily','Energía hoy','energy'],['total','Contador acumulado (alternativa)','energy'],['switch','Interruptor opcional · solo equipos de uso seguro','switches'],['art','Ilustración','art'],['image','Imagen propia','image']],
  switch_details:[['name','Nombre','text'],['art','Ilustración','art'],['image','Imagen propia','image'],['image_on','Imagen activa','image']],
  micro_details:[['name','Nombre','text'],['sign','Signo','polarity'],['daily','Producción diaria','energy'],['image','Imagen propia','image']],
  tool_details:[['name','Nombre del cabezal','text'],['target','Temperatura objetivo','targets'],['heater','Potencia calentador (%)','percent'],['led','LED (solo estado)','lights'],['tool_id','Valor de herramienta activa','text']]
 };
 const associationGroups=[['lights','light_details','lights'],['temperature','temperature_details','temperature'],['climate','climate_details','climate'],['power','consumption','power'],['switches','switch_details','switches'],['microinverters','micro_details','power'],['printer_tools','tool_details','temperature']];
 const fieldMarkup=(key,label,type,a)=>{const v=a[key]??'',attr='data-detail-key="'+esc(key)+'"';
  if(type==='image')return '<label>'+esc(label)+'</label><div data-detail-image="'+esc(key)+'"></div>';
  if(type==='bool')return '<label class="row"><input type="checkbox" '+attr+' '+(v===true?'checked':'')+'>'+esc(label)+'</label>';
  if(type==='text')return '<label class="wizard-field">'+esc(label)+'<input '+attr+' value="'+esc(v)+'"></label>';
  let opts=type==='art'?[['','Icono automático'],...Object.entries(ART).map(([id,a])=>[id,a.name])]:type==='role'?[['','Automático'],['heating','Calefacción'],['air','Aire acondicionado']]:type==='polarity'?[['positive','Positivo = producir'],['negative','Negativo = producir']]:null;
  return '<label class="wizard-field">'+esc(label)+'<select '+attr+'>'+ (opts?opts.map(([id,n])=>'<option value="'+esc(id)+'" '+(id===v?'selected':'')+'>'+esc(n)+'</option>').join(''):options(type,v))+'</select></label>'+(type==='art'?'<div class="wizard-art-preview" data-art-preview></div>':'');
 };
 const bindDetails=(el,a,fields)=>{el.innerHTML=fields.map(([k,l,t])=>fieldMarkup(k,l,t,a)).join('');
  const refreshArt=()=>{const preview=el.querySelector('[data-art-preview]');if(preview){preview.hidden=!Object.hasOwn(ART,a.art);preview.innerHTML=artHtml(a.art);}};refreshArt();
  for(const input of el.querySelectorAll('[data-detail-key]'))input.onchange=()=>{a[input.dataset.detailKey]=input.type==='checkbox'?input.checked:input.value;refreshArt();update();};
  for(const div of el.querySelectorAll('[data-detail-image]')){const k=div.dataset.detailImage;imageEditor(host,div,fields.find(f=>f[0]===k)?.[1]||'Imagen',a[k],v=>{a[k]=v;update();});}
 };
 const association=()=>{for(const [selection,key,group] of associationGroups){const container=root.querySelector('[data-associations="'+key+'"]');if(!container)continue;const ids=(w[selection]||[]).filter(id=>scan[group].some(e=>e.id===id));const sig=ids.join('|');if(container.dataset.signature===sig)continue;container.dataset.signature=sig;
  container.innerHTML=ids.map(id=>'<details class="wizard-group" data-detail-id="'+esc(id)+'"><summary>'+esc(scan[group].find(e=>e.id===id).name)+'</summary><div data-detail-body></div></details>').join('')||'<p>No hay elementos seleccionados.</p>';
  for(const d of container.querySelectorAll('[data-detail-id]'))d.ontoggle=()=>{if(!d.open||d.dataset.loaded)return;d.dataset.loaded='1';w[key]??={};const a=w[key][d.dataset.detailId]??={};bindDetails(d.querySelector('[data-detail-body]'),a,detailsFields[key]);};
 }};
 const bindExtra=(role)=>{const d=root.querySelector('[data-extra="'+role+'"]');if(!d)return;w[role+'_details']??={};bindDetails(d,w[role+'_details'],detailsFields.climate_details.filter(f=>f[0]!=='role'));};
 const list=(key,label,group)=>`<details class="wizard-group"><summary>${esc(label)} <span data-count="${key}">${(w[key]||[]).length} / ${scan[group].length}</span></summary><div class="row">${['running','switches'].includes(group)?'':`<button data-wizard-all="${key}:${group}">Seleccionar resultados</button>`}${['lights','temperature','climate'].includes(group)?`<button data-wizard-suggest="${key}:${group}">Seleccionar sugeridas</button>`:''}<button data-wizard-none="${key}">Ninguno</button></div><input data-wizard-search="${key}" placeholder="Buscar por nombre o entidad" aria-label="Buscar ${esc(label)}"><div class="wizard-list">${scan[group].map(e=>`<label class="wizard-item" data-search="${esc(wizardSearch(e.name+' '+e.id))}"><input type="checkbox" data-wizard-list="${key}" value="${esc(e.id)}" ${(w[key]||[]).includes(e.id)?'checked':''}><span>${esc(e.name)}<small>${esc(e.id)}${e.available?'':' · sin datos'}${wizardSuggested(group,e,states[e.id])?' · sugerida':''}</small></span></label>`).join('')||'<p>No se encontraron entidades compatibles.</p>'}</div></details>`;
 root.innerHTML=`<style>${editorCss}${imageEditorCss}.wizard-field{display:grid;gap:4px;margin:9px 0}.wizard-group{border:1px solid var(--divider-color,#8884);border-radius:8px;padding:8px}.wizard-group summary span{float:right;color:var(--secondary-text-color);font-size:12px}.wizard-list{max-height:230px;overflow:auto;margin-top:8px}.wizard-item{display:flex;align-items:center;gap:7px;padding:6px;border-bottom:1px solid var(--divider-color,#8883);font-weight:500;cursor:pointer}.wizard-item[hidden]{display:none}.wizard-item span{min-width:0;overflow-wrap:anywhere}.wizard-item small{display:block;color:var(--secondary-text-color);font-weight:400}.wizard-item input{flex-shrink:0}.wizard-actions{position:sticky;bottom:0;background:var(--card-background-color,#fff);padding:10px 0;border-top:1px solid var(--divider-color,#8884);display:grid;gap:8px}.wizard-result{color:var(--secondary-text-color);font-size:12px}.wizard-buttons{display:flex;gap:6px;flex-wrap:wrap}.wizard-stage[hidden]{display:none}.wizard-nav{display:flex;gap:4px;flex-wrap:wrap}.wizard-nav button[aria-current=step]{background:var(--primary-color);color:var(--text-primary-color,#fff)}.wizard-review{display:grid;gap:8px}.wizard-review>div{border:1px solid var(--divider-color,#8883);border-radius:8px;padding:8px}.wizard-art-preview{position:relative;width:150px;height:85px;overflow:hidden;border-radius:8px}.wizard-art-preview .atlas{position:absolute;inset:0;background-repeat:no-repeat}.wizard-art-preview[hidden]{display:none}.wizard-review small{display:block;overflow-wrap:anywhere;color:var(--secondary-text-color);font-weight:400}.wizard-review ul{padding-left:18px;margin:6px 0}.wizard-review li{margin:4px 0}.wizard-errors{color:var(--error-color,#b00020)}</style>
 <section><h3>Asistente de configuración</h3><p>Elige las entidades que quieras mostrar. Ninguna viene marcada automáticamente; puedes seleccionar las sugeridas y revisarlas antes de añadir secciones al borrador. No se asignan mandos de puertas ni se ejecutan servicios. Elige únicamente interruptores que sea seguro accionar; no uses motores ni equipos de riesgo. Los paneles existentes se conservan.</p><button data-wizard-back>Volver al editor</button><div class="wizard-nav">${['Dispositivos','Inicio','Energía','Detalles','Revisar'].map((x,i)=>`<button data-wizard-step="${i}">${i+1}. ${x}</button>`).join('')}</div></section>
 <section class="wizard-stage" data-stage="0"><h3>Dispositivos detectados</h3><button data-wizard-quick>Seleccionar luces y temperaturas sugeridas</button><p>Puedes desmarcar lo que no necesites y revisar la selección antes de añadir.</p>${WIZARD_GROUPS.map(([key,label])=>list(key,label,key)).join('')}</section>
 <section class="wizard-stage" data-stage="1"><h3>Inicio</h3>${bool('home_camera','Mostrar cámara principal')}${select('primary_camera','Cámara principal (si no se elige, la primera)','cameras')}${birds.length?`<label class="wizard-field">Birdseye detectado<select data-wizard-bird><option value="">Elige Birdseye en directo</option>${birds.map(id=>'<option value="'+esc(id)+'">'+esc(states[id].attributes?.friendly_name||id)+' · '+esc(id)+(known(states[id])?'':' · sin datos')+'</option>').join('')}</select></label><p>La selección configura únicamente la cámara principal en directo; no modifica la cuadrícula.</p>`:'<p>Si Frigate ofrece una entidad Birdseye, aparecerá aquí al detectarla.</p>'}${sign('primary_camera_view','Vídeo de Inicio',[['','Igual que Cámaras'],...CAMERA_VIEWS])}${bool('active_lights','Mostrar luces encendidas')}${select('frigate_camera','Cámara Frigate para último evento','frigate')}${list('running','Mostrar equipos en marcha (solo información)','running')}${list('switches','Interruptores ilustrados · solo equipos de uso seguro','switches')}${bool('facade','Añadir fachada con imagen propia')}<div data-wizard-facade ${w.facade?'':'hidden'}><label>Imagen de día</label><div data-wizard-image="image_day"></div><label>Imagen de noche (opcional)</label><div data-wizard-image="image_night"></div>${select('sun','Sol','sun')}${select('weather','Meteorología','weather')}</div></section>
 <section class="wizard-stage" data-stage="2"><h3>Energía (opcional)</h3><p>Selecciona exclusivamente sensores que midan cada flujo. Comprueba el signo de red y batería según tu inversor; no se deduce automáticamente.</p>${WIZARD_POWER.map(([k,label])=>select(k,label,'power')).join('')}${select('soc','Porcentaje de batería','percent')}${bool('show_inverter','Mostrar inversor')}${select('inverter_power','Potencia CA del inversor (opcional)','power')}${sign('inverter_sign','Signo del inversor',[['inverter_to_ac_positive','Positivo = hacia circuito CA'],['ac_to_inverter_positive','Positivo = hacia inversor']])}${bool('solar_includes_micro','El sensor solar principal ya incluye microinversores')}${list('microinverters','Microinversores','power')}${sign('solar_sign','Signo producción solar',[['positive','Positivo = producir'],['negative','Negativo = producir']])}${sign('generator_sign','Signo generador',[['positive','Positivo = producir'],['negative','Negativo = producir']])}${sign('grid_sign','Signo de red',[['import_positive','Positivo = importar'],['export_positive','Positivo = exportar']])}${sign('battery_sign','Signo de batería',[['charge_positive','Positivo = cargar'],['discharge_positive','Positivo = descargar']])}<details><summary>Microinversores · signos e imágenes</summary><div data-associations="micro_details"></div></details><details><summary>Acumulados diarios</summary>${WIZARD_DAILY.map(([k,label])=>select(k,label,'energy')).join('')}</details></section>
 <section class="wizard-stage" data-stage="3"><h3>Detalles de tarjetas</h3>
 <details class="wizard-group"><summary>Luces · imágenes, estancias y temperatura</summary><div data-associations="light_details"></div></details>
 <details class="wizard-group"><summary>Clima · sensores y mandos</summary>${select('average','Sensor de temperatura media (opcional)','temperature')}<h4>Temperaturas por estancia</h4><div data-associations="temperature_details"></div><h4>Equipos seleccionados</h4><div data-associations="climate_details"></div><p>Los mandos son opcionales y solo se asignan explícitamente. También puedes mostrar una calefacción o aire sin entidad climate, indicando su estado y temporizador.</p>${select('heating_status','Estado de calefacción adicional','status')}<details><summary>Opciones de calefacción adicional</summary><div data-extra="heating"></div></details>${select('air_status','Estado de aire adicional','status')}<details><summary>Opciones de aire adicional</summary><div data-extra="air"></div></details></details>
 <details class="wizard-group"><summary>Consumos · imágenes, contadores y mandos</summary><div data-associations="consumption"></div></details>
 <details class="wizard-group"><summary>Interruptores ilustrados</summary><div data-associations="switch_details"></div></details>
 <details class="wizard-group"><summary>Cámaras</summary>${sign('camera_size','Tamaño de cámaras',[['original','Estándar'],['large','Grande'],['maximum','Máximo'],['compact','Compacto']])}${sign('camera_view','Visualización de cámaras',CAMERA_VIEWS)}<p>El vídeo continuo requiere una transmisión compatible; el modo automático conserva el comportamiento anterior.</p></details>
 <details class="wizard-group"><summary>Depósito</summary>${select('tank_percent','Porcentaje del depósito','percent')}${select('tank_liters','Litros restantes','liters')}<label>Capacidad en litros<input data-wizard-value="tank_capacity" type="number" min="1" value="${esc(w.tank_capacity||'')}"></label>${[['warning_percent','Reserva'],['low_percent','Bajo'],['critical_percent','Crítico']].map(([k,label])=>`<label>${label} (%)<input type="number" min="0" max="100" data-wizard-value="tank_${k}" value="${esc(w['tank_'+k]??'')}"></label>`).join('')}</details>
 <details class="wizard-group"><summary>Plano 3D</summary>${bool('plan','Añadir tarjeta de plano 3D')}${bool('plan_floor','Preparar primera planta')}<label>Nombre de planta<input data-wizard-value="plan_name" value="${esc(w.plan_name||'Planta principal')}"></label><label>Ancho (m)<input type="number" min="2" max="100" data-wizard-value="plan_width" value="${esc(w.plan_width??12)}"></label><label>Fondo (m)<input type="number" min="2" max="100" data-wizard-value="plan_depth" value="${esc(w.plan_depth??10)}"></label><label>Imagen guía (opcional)</label><div data-wizard-image="plan_reference"></div><p>Después podrás dibujar habitaciones y colocar dispositivos desde el editor.</p></details>
 <details class="wizard-group"><summary>Impresora 3D</summary>${bool('printer','Añadir tarjeta de impresora 3D')}${WIZARD_PRINTER_FIELDS.map(([key,group,label])=>select('printer_'+key,label,group)).join('')}<label>Ilustración propia (opcional)</label><div data-wizard-image="printer_image"></div>${list('printer_tools','Temperaturas de cabezales','temperature')}<div data-associations="tool_details"></div></details></section>
 <section class="wizard-stage" data-stage="4"><h3>Revisar antes de añadir</h3><div data-wizard-errors role="status" class="wizard-errors"></div><div data-wizard-review class="wizard-review"></div></section>
 <div class="wizard-actions"><span class="wizard-result" data-wizard-result role="status"></span><div class="wizard-buttons"><button data-wizard-prev>Anterior</button><button data-wizard-next>Siguiente</button><button data-wizard-create>Añadir al borrador</button><button data-wizard-back>Cancelar asistente</button></div></div>`;
 let step=0;
 const stage=(i)=>{step=Math.max(0,Math.min(4,i));for(const el of root.querySelectorAll('[data-stage]'))el.hidden=Number(el.dataset.stage)!==step;for(const b of root.querySelectorAll('[data-wizard-step]'))b.setAttribute('aria-current',Number(b.dataset.wizardStep)===step?'step':'false');root.querySelector('[data-wizard-next]').hidden=step===4;root.querySelector('[data-wizard-prev]').hidden=step===0;root.querySelector('[data-wizard-create]').hidden=step!==4;};
 for(const b of root.querySelectorAll('[data-wizard-step]'))b.onclick=()=>stage(Number(b.dataset.wizardStep));
 root.querySelector('[data-wizard-next]').onclick=()=>stage(step+1);root.querySelector('[data-wizard-prev]').onclick=()=>stage(step-1);
 const update=()=>{const generated=buildWizardSections(w,states),issues=wizardIssues(w,states);
 const refs=(value)=>{const ids=new Set();const visit=v=>{if(typeof v==='string'&&validId(v)&&states[v])ids.add(v);else if(v&&typeof v==='object')Object.values(v).forEach(visit);};visit(value);return [...ids];};
 root.querySelector('[data-wizard-review]').innerHTML=generated.map(s=>'<div><strong>'+esc(s.name)+'</strong>'+s.cards.map(c=>{const ids=refs(c);return '<details><summary>'+esc(c.title||MAIN_TYPES[mainKind(c)]||mainKind(c))+' · '+ids.length+' entidades</summary>'+(ids.length?'<ul>'+ids.map(id=>'<li>'+esc(states[id].attributes?.friendly_name||id)+'<small>'+esc(id)+(known(states[id])?'':' · sin datos')+'</small></li>').join('')+'</ul>':'<p>Sin entidades asignadas todavía.</p>')+'</details>';}).join('')+'</div>').join('')||'<p>No se crearán tarjetas hasta seleccionar datos.</p>';
 root.querySelector('[data-wizard-errors]').innerHTML=issues.length?'<ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'';
 root.querySelector('[data-wizard-result]').textContent=issues.length?'Revisa '+issues.length+' problema(s) antes de añadir.':generated.length?generated.map(s=>s.name+' ('+s.cards.length+')').join(' · '):'Selecciona entidades o imágenes para crear secciones.';
 root.querySelector('[data-wizard-create]').disabled=!generated.length||!!issues.length;for(const el of root.querySelectorAll('[data-count]')){const key=el.dataset.count,group=key==='microinverters'?'power':key==='printer_tools'?'temperature':key;el.textContent=(w[key]||[]).length+' / '+scan[group].length;}};
 const quick=root.querySelector('[data-wizard-quick]');quick.onclick=()=>{for(const key of ['lights','temperature'])root.querySelector('[data-wizard-suggest="'+key+':'+key+'"]')?.click();};
 const bird=root.querySelector('[data-wizard-bird]');if(bird)bird.onchange=()=>{if(!nativeBirdseye(bird.value,states[bird.value]))return;w.primary_camera=bird.value;w.primary_camera_view='live';w.home_camera=true;root.querySelector('[data-wizard-value="primary_camera"]').value=w.primary_camera;root.querySelector('[data-wizard-value="primary_camera_view"]').value='live';root.querySelector('[data-wizard-check="home_camera"]').checked=true;update();};
 for(const el of root.querySelectorAll('[data-wizard-value]')){el.onchange=()=>{w[el.dataset.wizardValue]=el.value;update();};if(el.localName==='input')el.oninput=()=>{w[el.dataset.wizardValue]=el.value;update();};}
 for(const el of root.querySelectorAll('[data-wizard-check]'))el.onchange=()=>{w[el.dataset.wizardCheck]=el.checked;if(el.dataset.wizardCheck==='facade')root.querySelector('[data-wizard-facade]').hidden=!el.checked;update();};
 for(const el of root.querySelectorAll('[data-wizard-list]'))el.onchange=()=>{const key=el.dataset.wizardList;w[key]=Array.from(root.querySelectorAll('[data-wizard-list="'+key+'"]:checked')).map(e=>e.value);association();update();};
 for(const b of root.querySelectorAll('[data-wizard-all],[data-wizard-none],[data-wizard-suggest]'))b.onclick=()=>{
 const [key,group]=(b.dataset.wizardAll||b.dataset.wizardSuggest)?.split(':')||[b.dataset.wizardNone,''];
 const results=Array.from(root.querySelectorAll('[data-wizard-list="'+key+'"]'));
 const visible=new Set(results.filter(el=>!el.closest('[data-search]').hidden).map(el=>el.value));
 const selected=group?scan[group].filter(e=>e.available&&visible.has(e.id)&&(!b.dataset.wizardSuggest||wizardSuggested(group,e,states[e.id]))).map(e=>e.id):[];
 w[key]=group?[...new Set([...(w[key]||[]),...selected])]:[];
 for(const el of results)el.checked=w[key].includes(el.value);
 association();update();
 };
 for(const input of root.querySelectorAll('[data-wizard-search]'))input.oninput=()=>{const query=wizardSearch(input.value).trim();for(const el of input.parentElement.querySelectorAll('[data-search]'))el.hidden=!el.dataset.search.includes(query);};
 for(const div of root.querySelectorAll('[data-wizard-image]')){const key=div.dataset.wizardImage;imageEditor(host,div,({'image_day':'Imagen de día','image_night':'Imagen de noche','plan_reference':'Imagen guía','printer_image':'Imagen de impresora'})[key]||'Imagen',w[key],v=>{w[key]=v;update();});}
 for(const b of root.querySelectorAll('[data-wizard-back]'))b.onclick=()=>{host._wizard=null;host._render();};
 root.querySelector('[data-wizard-create]').onclick=()=>{const generated=buildWizardSections(w,host._hass?.states||{});if(!generated.length||wizardIssues(w,host._hass?.states||{}).length)return;host._draft=appendWizardSections(host._draft,generated);host._wizard=null;host._selection=Math.max(0,host._draft.sections.length-generated.length);host._card=-1;host._emit();host._render();};
 association();bindExtra('heating');bindExtra('air');stage(0);update();
}
class MiradorMainEditor extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this._draft=normalizeMain();this._selection=0;this._card=-1;}
  setConfig(c){const next=normalizeMain(c);if(JSON.stringify(next)===JSON.stringify(this._draft))return;this._draft=next;this._selection=Math.min(this._selection,Math.max(0,next.sections.length-1));this._card=-1;if(this.isConnected)this._render();}
  connectedCallback(){this._render();}
  set hass(v){this._hass=v;if(this._nested)this._nested.hass=v;}
  _emit(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:JSON.parse(JSON.stringify(this._draft))},bubbles:true,composed:true}));}
  _change(fn,render=true){fn(this._draft);this._draft=normalizeMain(this._draft);this._emit();if(render)this._render();}
  _move(a,i,dir){const j=i+dir;return moveListItem(a,i,j)?j:i;}
  _drop(kind,from,to){if(from===to)return;const list=kind==='section'?this._draft.sections:this._draft.sections[this._selection]?.cards;if(!Array.isArray(list)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=list.length||to>=list.length)return;this._change(d=>{const target=kind==='section'?d.sections:d.sections[this._selection].cards;moveListItem(target,from,to);if(kind==='section'){this._selection=to;this._card=-1;}else this._card=to;});}
  _bindDrag(){const root=this.shadowRoot;
   const rows=()=>Array.from(root.querySelectorAll('[data-sort-row]'));
   const clear=()=>{for(const r of rows())r.classList.remove('dragging','drop-target');};
   for(const handle of root.querySelectorAll('[data-drag]')){
    let drag=null;
    const targetAt=(ev,kind)=>rows().find(row=>{if(!row.dataset.sortRow.startsWith(kind+':'))return false;const b=row.getBoundingClientRect();return ev.clientY>=b.top&&ev.clientY<=b.bottom&&ev.clientX>=b.left-15&&ev.clientX<=b.right+15;});
    handle.onpointerdown=ev=>{if(ev.button!==0||!ev.isPrimary)return;const [kind,index]=handle.dataset.drag.split(':');drag={kind,index:Number(index),x:ev.clientX,y:ev.clientY,id:ev.pointerId,moved:false};try{handle.setPointerCapture(ev.pointerId);}catch{}};
    handle.onpointermove=ev=>{if(!drag||drag.id!==ev.pointerId)return;if(!drag.moved&&Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)<6)return;drag.moved=true;ev.preventDefault();clear();handle.closest('[data-sort-row]')?.classList.add('dragging');const target=targetAt(ev,drag.kind);if(target)target.classList.add('drop-target');};
    handle.onpointerup=ev=>{if(!drag||drag.id!==ev.pointerId)return;const current=drag;drag=null;clear();if(current.moved){ev.preventDefault();const target=targetAt(ev,current.kind);if(target)this._drop(current.kind,current.index,Number(target.dataset.sortRow.split(':')[1]));}};
    handle.onpointercancel=handle.onlostpointercapture=()=>{drag=null;clear();};
   }
  }

  _render(){const r=this.shadowRoot,d=this._draft,s=d.sections[this._selection];this._nested=null;if(this._wizard){wizardEditor(this,r);return;}if(this._backup){renderBackupEditor(this,r);return;}
    r.innerHTML=`<style>${editorCss} .rowedit{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}.rowedit button{min-height:36px}.rowedit button[data-pick],.rowedit button[data-card]{text-align:left;flex:1 1 112px;min-width:100px}.rowedit select{width:auto;max-width:160px}.rowedit[data-sort-row]{padding:7px;border:1px solid var(--divider-color,#8883);border-radius:9px}.rowedit .drag-handle{cursor:grab;touch-action:none;user-select:none;color:var(--secondary-text-color);font-size:19px;border:0;padding:5px 7px;background:transparent}.rowedit .drag-handle:active{cursor:grabbing}.rowedit.dragging{opacity:.45}.rowedit.drop-target{outline:2px solid var(--primary-color)}.rowedit .copy{font-size:13px}.rowedit strong{flex:1}.selected{outline:2px solid var(--primary-color)}.nested{border:1px solid var(--divider-color,#8883);padding:10px;border-radius:10px;margin-top:8px}input,select{min-width:0}.wide{width:100%}</style>
    <section><h3>Tarjeta principal</h3><button data-wizard-start>Asistente de configuración</button> <button data-backup-open>Copia y restauración</button><label>Título (opcional)<input class="wide" data-title value="${esc(d.title)}" placeholder="Sin título"></label><label>Presentación<select class="wide" data-presentation><option value="integrated" ${d.presentation==='integrated'?'selected':''}>Integrada · sin separaciones</option><option value="independent" ${d.presentation==='independent'?'selected':''}>Independiente · tarjetas separadas</option></select></label><label>Animaciones<select class="wide" data-motion>${motionChoices.map(([k,v])=>`<option value="${k}" ${d.motion===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label><p>Automático respeta los ajustes de movimiento del dispositivo.</p><label><input type="checkbox" data-controls-lock ${d.controls_locked===true?'checked':''}> Bloquear mandos (modo de revisión)</label><p>Al importar una copia se activa automáticamente. Comprueba uno por uno los mandos y las entidades en esta instalación antes de desbloquear.</p></section>
    <section><h3>Secciones</h3>${d.sections.map((x,i)=>`<div class="rowedit" data-sort-row="section:${i}"><button type="button" class="drag-handle" data-drag="section:${i}" title="Arrastrar sección" aria-label="Arrastrar sección">⠿</button><button class="${i===this._selection?'selected':''}" data-pick="${i}">${esc(x.name)}</button><button data-section-move="${i},-1" aria-label="Subir sección" ${i===0?'disabled':''}>↑</button><button data-section-move="${i},1" aria-label="Bajar sección" ${i===d.sections.length-1?'disabled':''}>↓</button><button class="copy" data-copy-section="${i}" aria-label="Duplicar sección" title="Duplicar sección">Duplicar</button><button data-section-remove="${i}" aria-label="Quitar sección">✕</button></div>`).join('')}<button data-add-section>＋ Añadir sección</button></section>
    ${s?`<section><h3>Editar sección</h3><label>Nombre<input class="wide" data-name value="${esc(s.name)}"></label><label>Icono MDI<input class="wide" data-icon value="${esc(s.icon)}"></label><label>Distribución<select class="wide" data-layout><option value="auto" ${s.layout!=='grid'?'selected':''}>Automática · Inicio compacto</option><option value="grid" ${s.layout==='grid'?'selected':''}>Cuadrícula · conservar orden</option></select></label><h3>Tarjetas</h3>${s.cards.map((c,i)=>`<div class="rowedit" data-sort-row="card:${i}"><button type="button" class="drag-handle" data-drag="card:${i}" title="Arrastrar tarjeta" aria-label="Arrastrar tarjeta">⠿</button><button class="${i===this._card?'selected':''}" data-card="${i}">${esc(c.title||MAIN_TYPES[mainKind(c)])}</button><select ${singleSizeKind(c,s)==='cameras'?'data-camera-density':'data-span'}="${i}" aria-label="${densityLabel(singleSizeKind(c,s))}">${singleSizeKind(c,s)==='cameras'?[['compact','Pequeñas'],['original','Medianas'],['large','Grandes'],['maximum','Muy grandes']].map(([key,label])=>`<option value="${key}" ${cameraGridSize(c.camera_size)===key?'selected':''}>${label}</option>`).join(''):[['small','Pequeña (⅓)','Pequeño'],['half','Media (½)','Mediano'],['large','Grande (⅔)','Grande'],['full','Completa','Completo']].map(([key,width,density])=>`<option value="${key}" ${c.span===key?'selected':''}>${singleSizeKind(c,s)==='width'?width:density}</option>`).join('')}</select><label><input type="checkbox" data-pin="${i}" ${c.pinned?'checked':''}> Siempre visible</label><button data-card-move="${i},-1" aria-label="Subir tarjeta" ${i===0?'disabled':''}>↑</button><button data-card-move="${i},1" aria-label="Bajar tarjeta" ${i===s.cards.length-1?'disabled':''}>↓</button><button class="copy" data-copy-card="${i}" aria-label="Duplicar tarjeta" title="Duplicar tarjeta">Duplicar</button><button data-card-remove="${i}" aria-label="Quitar tarjeta">✕</button></div>`).join('')}<div class="rowedit"><select data-kind aria-label="Tipo de tarjeta">${Object.entries(MAIN_TYPES).map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select><button data-add-card>＋ Añadir tarjeta</button></div>${this._card>=0&&s.cards[this._card]?`<div class="nested"><div class="rowedit"><strong>${esc(s.cards[this._card].title||MAIN_TYPES[mainKind(s.cards[this._card])])}</strong></div>${d.sections.length>1?`<div class="rowedit"><select data-destination aria-label="Sección de destino">${d.sections.map((sec,i)=>i===this._selection?'':`<option value="${i}">${esc(sec.name)}</option>`).join('')}</select><button data-transfer> Mover a sección</button><button data-transfer-copy>Copiar a sección</button></div>`:''}<div data-nested></div></div>`:''}</section>`:''}`;
    const q=x=>r.querySelector(x),all=x=>r.querySelectorAll(x);
    this._bindDrag();q('[data-controls-lock]').onchange=e=>{if(!e.target.checked&&!window.confirm('¿Has revisado uno por uno los mandos y las entidades de esta instalación? Al guardar se habilitarán los mandos de Mirador.')){e.target.checked=true;return;}this._change(d=>{if(e.target.checked)d.controls_locked=true;else delete d.controls_locked;});};q('[data-backup-open]').onclick=()=>{this._backup=true;this._render();};
    q('[data-wizard-start]').onclick=()=>{const scan=scanWizardEntities(this._hass?.states||{});this._wizard={lights:[],temperature:[],climate:[],cameras:[],power:[],active_lights:true,home_camera:true,sun:scan.sun.length===1?scan.sun[0].id:'',weather:scan.weather.length===1?scan.weather[0].id:''};this._render();};
    for(const b of all('[data-copy-section]'))b.onclick=()=>{const i=Number(b.dataset.copySection);this._change(d=>{const copy=copyMainSection(d.sections[i],d.sections);d.sections.splice(i+1,0,copy);this._selection=i+1;this._card=-1;});};
    q('[data-title]').onchange=e=>this._change(d=>d.title=e.target.value,false);q('[data-presentation]').onchange=e=>this._change(d=>d.presentation=e.target.value,false);q('[data-motion]').onchange=e=>this._change(d=>d.motion=motionMode(e.target.value),false);
    for(const b of all('[data-pick]'))b.onclick=()=>{this._selection=Number(b.dataset.pick);this._card=-1;this._render();};
    for(const b of all('[data-section-move]'))b.onclick=()=>{const [i,j]=b.dataset.sectionMove.split(',').map(Number);this._change(d=>{this._selection=this._move(d.sections,i,j);this._card=-1;});};
    for(const b of all('[data-section-remove]'))b.onclick=()=>{const i=Number(b.dataset.sectionRemove);if(!window.confirm('¿Quitar esta sección y sus tarjetas de Mirador? No se eliminan entidades.'))return;this._change(d=>{d.sections.splice(i,1);this._selection=Math.max(0,Math.min(i,d.sections.length-1));this._card=-1;});};
    q('[data-add-section]').onclick=()=>this._change(d=>{d.sections.push({id:'section-'+Date.now(),name:'Nueva sección',icon:'mdi:view-grid-outline',cards:[]});this._selection=d.sections.length-1;this._card=-1;});
    if(!s)return;
    q('[data-name]').onchange=e=>this._change(d=>d.sections[this._selection].name=e.target.value);
    q('[data-icon]').onchange=e=>this._change(d=>d.sections[this._selection].icon=e.target.value);q('[data-layout]').onchange=e=>this._change(d=>d.sections[this._selection].layout=e.target.value,false);
    for(const b of all('[data-card]'))b.onclick=()=>{this._card=Number(b.dataset.card);this._render();};
    for(const b of all('[data-span]'))b.onchange=e=>this._change(d=>d.sections[this._selection].cards[Number(b.dataset.span)].span=e.target.value,false);
    for(const b of all('[data-camera-density]'))b.onchange=e=>this._change(d=>d.sections[this._selection].cards[Number(b.dataset.cameraDensity)].camera_size=cameraGridSize(e.target.value),false);
    for(const b of all('[data-pin]'))b.onchange=e=>this._change(d=>d.sections[this._selection].cards[Number(b.dataset.pin)].pinned=e.target.checked,false);
    for(const b of all('[data-card-move]'))b.onclick=()=>{const [i,j]=b.dataset.cardMove.split(',').map(Number);this._change(d=>{this._card=this._move(d.sections[this._selection].cards,i,j);});};
    for(const b of all('[data-copy-card]'))b.onclick=()=>{const i=Number(b.dataset.copyCard);this._change(d=>{const cards=d.sections[this._selection].cards;cards.splice(i+1,0,copyMainCard(cards[i]));this._card=i+1;});};
    const transfer=copy=>{const to=Number(q('[data-destination]')?.value);if(!Number.isInteger(to)||to===this._selection||!d.sections[to])return;this._change(d=>{this._card=transferMainCard(d.sections,this._selection,this._card,to,copy);this._selection=to;});};if(q('[data-transfer]'))q('[data-transfer]').onclick=()=>transfer(false);if(q('[data-transfer-copy]'))q('[data-transfer-copy]').onclick=()=>transfer(true);
    for(const b of all('[data-card-remove]'))b.onclick=()=>{if(!window.confirm('¿Quitar esta tarjeta de Mirador?'))return;this._change(d=>{d.sections[this._selection].cards.splice(Number(b.dataset.cardRemove),1);this._card=-1;});};
    q('[data-add-card]').onclick=()=>{const kind=q('[data-kind]').value;const C=customElements.get(mainType(kind).slice(7));const stub=C?.getStubConfig?.()||{type:mainType(kind)};this._change(d=>{d.sections[this._selection].cards.push({...stub,type:mainType(kind),span:'full'});this._card=d.sections[this._selection].cards.length-1;});};
    const cfg=s.cards[this._card],target=q('[data-nested]');if(!cfg||!target)return;
    const C=customElements.get(cfg.type.slice(7));const ed=C?.getConfigElement?.();if(!ed){target.textContent='Este módulo no tiene editor disponible.';return;}
    const {span,pinned,...inner}=cfg;this._nested=ed;ed._imageRefs=collectImageRefs(d);ed.setConfig(inner);if(this._hass)ed.hass=this._hass;
    ed.addEventListener('config-changed',ev=>{ev.stopPropagation();if(ev.detail?.config)this._change(d=>{d.sections[this._selection].cards[this._card]={...ev.detail.config,type:cfg.type,span:d.sections[this._selection].cards[this._card].span,pinned:d.sections[this._selection].cards[this._card].pinned};},false);});target.append(ed);
  }
}
if(!customElements.get('mirador-main-card'))customElements.define('mirador-main-card',MiradorMain);
if(!customElements.get('mirador-main-editor'))customElements.define('mirador-main-editor',MiradorMainEditor);
if(!window.customCards.some(c=>c.type==='mirador-main-card'))window.customCards.push({type:'mirador-main-card',name:'Mirador · Tarjeta principal',description:'Secciones navegables y tarjetas independientes en un único panel personalizable.',preview:true});
