const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const out=document.querySelector('#results');let pass=0,fail=0;const check=(ok,msg)=>{out.textContent+=(ok?'PASS ':'FAIL ')+msg+'\n';if(ok)pass++;else fail++;};const kinds=['tank','running','active-lights','switches','lights','climate','consumption','cameras','printer','plan','energy','facade'];const type=k=>'custom:mirador-'+k+'-card';const cfg=(kind,span='small',extra={})=>({type:type(kind),span,items:[],...extra});const states={};const hass={states,callService:()=>{throw Error('No service allowed')},callWS:async()=>({}),hassUrl:x=>x};const mount=(width,cards,presentation='integrated')=>{let f=document.createElement('div');f.style.width=width+'px';document.body.append(f);const main=document.createElement('mirador-main-card');main.preview=true;main.setConfig({type:type('main'),presentation,controls_locked:true,sections:[{id:'demo',name:'Demo',layout:'grid',cards}]});f.append(main);main.hass=hass;return {main,f};};const rows=(cells)=>{let r=[];for(const c of cells){const q=c.getBoundingClientRect();const row=r.find(x=>Math.abs(x.y-q.top)<2);if(row)row.right=Math.max(row.right,q.right);else r.push({y:q.top,right:q.right});}return r;};for(const width of [320,560,800,1000,1600]){for(const mode of ['integrated','standalone']){let {main,f}=mount(width,[cfg('tank','small'),cfg('running','small'),cfg('active-lights','half'),cfg('switches','large'),cfg('tank','small')],mode);await wait();const r=main.shadowRoot.querySelector('[data-current]'),shell=main.shadowRoot.querySelector('.shell'),cells=[...r.children],right=r.getBoundingClientRect().right;check(Math.abs(shell.getBoundingClientRect().width-width)<2&&rows(cells).every(row=>Math.abs(row.right-right)<2)&&r.scrollWidth<=r.clientWidth+1,width+' '+mode+' filas completas y sin desbordamiento');f.remove();}for(const kind of kinds){let {main,f}=mount(width,[cfg(kind)]);await wait();const r=main.shadowRoot.querySelector('[data-current]'),card=r.firstElementChild;const expected=r.getBoundingClientRect().width;check(Math.abs(card.getBoundingClientRect().width-expected)<2&&r.scrollWidth<=r.clientWidth+1,width+' '+kind+' tarjeta única respeta ancho previsto');f.remove();}let prev=0;for(const size of ['maximum','large','original','compact']){let {main,f}=mount(width,[cfg('cameras','small',{camera_size:size,items:Array.from({length:12},(_,i)=>({entity:'camera.demo_'+i}))})]);await wait();const grid=main.shadowRoot.querySelector('mirador-cameras-card').shadowRoot.querySelector('.camera-grid');const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length;check(cols>=prev&&grid.scrollWidth<=grid.clientWidth+1,width+' cámara '+size+' '+cols+' columnas');prev=cols;f.remove();}}
const many=Array.from({length:16},(_,i)=>i);
const extraFor={
 lights:{items:many.map(i=>({entity:'light.demo_'+i}))},
 climate:{items:[...many.map(i=>({entity:'sensor.temp_'+i,role:'sensor'})),{entity:'climate.demo',role:'air'},{entity:'climate.demo2',role:'heating'}]},
 consumption:{items:many.map(i=>({entity:'sensor.power_'+i,group:['Cocina','Clima','Equipos','Otros'][i%4]}))},
 switches:{items:many.map(i=>({entity:'switch.demo_'+i}))},
 cameras:{items:many.slice(0,6).map(i=>({entity:'camera.demo_'+i}))},
 printer:{camera:'camera.demo_0',camera_detail:'camera.demo_1',bed:'sensor.temp_0',progress:'sensor.progress',items:many.slice(0,4).map(i=>({entity:'sensor.temp_'+i}))},
 plan:{floors:[{name:'Planta',width:10,depth:8,rooms:[{name:'Salón',x:0,y:0,width:5,depth:4}]}]}
};
for(const width of [320,560,800,1100,1600])for(const kind of Object.keys(extraFor)){
 let previous=null;
 for(const span of ['small','half','large','full']){
  const ex=extraFor[kind],opts=kind==='cameras'?{...ex,camera_size:{small:'compact',half:'original',large:'large',full:'maximum'}[span]}:ex;
  const {main,f}=mount(width,[cfg(kind,span,opts)]);
  await wait();const r=main.shadowRoot.querySelector('[data-current]'),cell=r.firstElementChild,card=cell.firstElementChild,q=card.shadowRoot,rect=cell.getBoundingClientRect(),R=r.getBoundingClientRect();
  const selectors={lights:'.lights-grid',climate:'.temperature-grid',consumption:'.consumption-layout',switches:'.grid',cameras:'.camera-grid',printer:'.printer-top',plan:'.stage'};
  const node=q.querySelector(selectors[kind]);
  check(Math.abs(rect.width-R.width)<2&&r.scrollWidth<=r.clientWidth+1&&node&&node.scrollWidth<=node.clientWidth+2,width+' '+kind+' '+span+' usa toda la fila sin desbordar ('+node?.scrollWidth+'/'+node?.clientWidth+')');
  if(width>=1100 && node){
    const value=kind==='plan'?node.getBoundingClientRect().height:kind==='consumption'?q.querySelector('.power-circle').getBoundingClientRect().width:kind==='printer'?q.querySelector('.printer-picture').getBoundingClientRect().width:kind==='climate'?q.querySelector('.temperature-tile').getBoundingClientRect().width:kind==='lights'?q.querySelector('.light.tile').getBoundingClientRect().width:kind==='switches'?q.querySelector('.switch-tile').getBoundingClientRect().width:q.querySelector('.cameraframe').getBoundingClientRect().width;
    if(previous!==null)check(value>=previous-2,width+' '+kind+' '+span+' dimensión no disminuye al elegir mayor tamaño ('+Math.round(previous)+' → '+Math.round(value)+')');
    previous=value;
  }
  f.remove();
 }
}
for(const width of [560,1100,1600]){
 const {main,f}=mount(width,[cfg('printer','small',extraFor.printer),cfg('tank','half'),cfg('lights','small',extraFor.lights)]);
 await wait();const r=main.shadowRoot.querySelector('[data-current]'),right=r.getBoundingClientRect().right;
 check(rows([...r.children]).every(row=>Math.abs(row.right-right)<2),width+' inicio combinado con impresora: filas completas');
 f.remove();
}
// Consumos: cuadrado redondeado compartido por la tarjeta independiente y la integrada.
for(const width of [320,560,1100])for(const mode of ['standalone','integrated']){
 const items=[{entity:'sensor.square_active',name:'Calefactor oficina',art:'2-8'},{entity:'sensor.square_idle',name:'USB6T',art:'3-2'},{entity:'sensor.square_plain',name:'Sin ilustración'}];
 const st={'sensor.square_active':{state:'125',attributes:{unit_of_measurement:'W'}},'sensor.square_idle':{state:'0',attributes:{unit_of_measurement:'W'}},'sensor.square_plain':{state:'4',attributes:{unit_of_measurement:'W'}}};
 const f=document.createElement('div');f.style.width=width+'px';document.body.append(f);
 const main=document.createElement(mode==='integrated'?'mirador-main-card':'mirador-consumption-card');
 if(mode==='integrated'){main.preview=true;main.setConfig({type:type('main'),presentation:'integrated',controls_locked:true,sections:[{id:'demo',name:'Demo',cards:[cfg('consumption','full',{items})]}]});}else main.setConfig(cfg('consumption','full',{items}));
 f.append(main);main.hass={...hass,states:st};await wait();
 const card=mode==='integrated'?main.shadowRoot.querySelector('mirador-consumption-card'):main; const q=card.shadowRoot;const tiles=[...q.querySelectorAll('.power-circle')];
 check(tiles.length===3&&tiles.every(t=>{const r=t.getBoundingClientRect();return Math.abs(r.width-r.height)<2&&getComputedStyle(t).borderTopLeftRadius==='12%'}),width+' '+mode+' tres cuadrados redondeados');
 const active=q.querySelector('[data-drawing=true]'),idle=q.querySelector('[data-info="sensor.square_idle"]');
 check(active?.textContent.includes('125 W')&&idle?.textContent.includes('0 W')&&idle.dataset.drawing==='false'&&getComputedStyle(active.querySelector('.power-circle')).boxShadow!=='none',width+' '+mode+' potencia y borde activo conservados');
 check(q.querySelector('.power-bubbles').scrollWidth<=q.querySelector('.power-bubbles').clientWidth+1,width+' '+mode+' sin desbordamiento de imágenes');f.remove();
}
document.getElementById('summary').textContent='Resultado: '+pass+' correctas, '+fail+' fallidas';document.getElementById('failures').textContent=out.textContent.split('\n').filter(l=>l.startsWith('FAIL')).join('\n');