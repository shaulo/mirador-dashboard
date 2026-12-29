(async()=>{
const fixture=document.querySelector('#fixture'),results=document.querySelector('#results'),summary=document.querySelector('#summary');
const check=(v,m)=>{if(!v)throw Error(m);const li=document.createElement('li');li.textContent='PASS '+m;results.append(li);};
let physicalCalls=0,created=[];
const state=(v,u)=>({state:String(v),attributes:u?{unit_of_measurement:u}:{}});
const cfg={type:'custom:mirador-printer-card',title:'Impresora 3D · 4 cabezales',power_switch:'switch.demo',printer_state:'sensor.klipper',print_state:'sensor.job',progress:'sensor.progress',filename:'sensor.file',time_left:'sensor.left',bed:'sensor.bed',chamber:'sensor.chamber',layer:'sensor.layer',total_layer:'sensor.total',camera:'camera.general',camera_detail:'camera.detail',items:[0,1,2,3].map(i=>({name:'T'+i,entity:'sensor.t'+i}))};
let states={'switch.demo':state('on'),'sensor.klipper':state('ready'),'sensor.job':state('printing'),'sensor.progress':state(63,'%'),'sensor.file':state('Soporte.gcode'),'sensor.left':state(125,'min'),'sensor.bed':state(100,'°C'),'sensor.chamber':state(43,'°C'),'sensor.layer':state(149),'sensor.total':state(237),'camera.general':state('idle'),'camera.detail':state('idle'),...Object.fromEntries([0,1,2,3].map(i=>['sensor.t'+i,state(i?170:245,'°C')]))};
const hass=()=>({states:{...states},connected:true,callService(){physicalCalls++;}});
window.loadCardHelpers=async()=>({createCardElement(c){created.push(c);const el=document.createElement('div');el.style.cssText='display:grid;place-items:center;aspect-ratio:16/9;background:linear-gradient(145deg,#173b47,#0b1821);color:#abccc8;font-size:13px;text-align:center;padding:8px';el.textContent=c.entity==='camera.general'?'Cámara general · simulada':'Cámara de detalle · simulada';return el;}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const card=document.createElement('mirador-printer-card');card.setConfig(cfg);card.hass=hass();fixture.append(card);await sleep(300);
 const r=card.shadowRoot,scene=r.querySelector('mirador-printer-scene');
 check(!scene.hidden&&scene.state.status==='printing','Escena animada en impresión');check(scene.state.progress===63&&scene.state.tools===4,'Progreso real y cuatro cabezales');check(created.length===2&&created.every(c=>c.camera_view==='live'),'Dos tarjetas nativas solicitan vídeo continuo');
 const players=[...r.querySelectorAll('.cam-live')].map(e=>e.firstElementChild),t=scene.time;await sleep(350);check(scene.time>t,'Cabezal se desplaza');states['sensor.progress']=state(65,'%');card.hass=hass();await sleep(50);check(scene.state.progress===65,'Altura de pieza sigue el progreso');check(players.every((p,i)=>p===r.querySelectorAll('.cam-live')[i].firstElementChild)&&created.length===2,'El cambio de estado no reinicia los reproductores');check(r.querySelector('.printer-picture').getBoundingClientRect().bottom<=r.querySelector('.job').getBoundingClientRect().top+1,'Datos no tapan la ilustración');
 states['sensor.job']=state('paused');card.hass=hass();const paused=scene.time;await sleep(250);check(scene.time===paused&&!scene.hidden,'Pausa detiene la animación');
 states['sensor.job']=state('printing');card.setConfig({...cfg,motion:'off'});card.hass=hass();await sleep(150);let staticScene=r.querySelector('mirador-printer-scene');check(!staticScene.frame,'Movimiento desactivado se respeta');
 states['switch.demo']=state('off');card.hass=hass();await sleep(50);check(!r.querySelector('.cam-live').firstElementChild&&staticScene.hidden,'Apagar retira streams y animación');check(physicalCalls===0,'Ningún servicio físico invocado');
 card.remove();check(!staticScene.frame,'Sin animación residual al retirar la tarjeta');
 // The main dashboard must instantiate the identical independent class.
 states['switch.demo']=state('on');states['sensor.job']=state('printing');const main=document.createElement('mirador-main-card');main.setConfig({type:'custom:mirador-main-card',sections:[{id:'printer',name:'Impresora 3D',cards:[cfg]}]});main.hass=hass();fixture.append(main);await sleep(200);const child=main.shadowRoot.querySelector('mirador-printer-card');check(child?.constructor===customElements.get('mirador-printer-card'),'Modo integrado usa exactamente la misma tarjeta');check(!child.shadowRoot.querySelector('mirador-printer-scene').hidden,'Animación disponible en modo integrado');check(physicalCalls===0,'Sin órdenes a dispositivos reales');
 // Width controls measured in pixels for integrated and standalone cards.
 const widthHost=document.createElement('div');widthHost.style.width='1100px';fixture.append(widthHost);
 const sized=document.createElement('mirador-printer-card');sized.preview=true;widthHost.append(sized);
 const widths=async(extra={})=>{sized.setConfig({...cfg,...extra});sized.hass=hass();await sleep(50);const q=sized.shadowRoot;return ['.printer-picture','.cameras','.printer-details','.printer-top','.job'].map(sel=>q.querySelector(sel).getBoundingClientRect());};
 const full=await widths(),medium=await widths({illustration_size:'85',printer_camera_size:'85'}),small=await widths({illustration_size:'55',printer_camera_size:'55'});
 check(medium[0].width<full[0].width&&medium[1].width<full[1].width&&small[0].width<medium[0].width&&small[1].width<medium[1].width,'Los tamaños reducen realmente ambos medios');
 const below=(m,mobile=false)=>m[4].top>=Math.max(m[0].bottom,mobile?m[1].bottom:0)-1&&m[2].top>=m[4].bottom-1&&[m[2],m[4]].every(x=>Math.abs(x.left-m[0].left)<2&&Math.abs(x.right-m[0].right)<2);
 check([full,medium,small].every(m=>below(m)),'Trabajo y sensores de la misma anchura debajo de la ilustración');
 const compactSensor=await widths({printer_sensor_size:'55'});check(compactSensor[2].width<full[2].width&&Math.abs(compactSensor[0].width-full[0].width)<2&&Math.abs(compactSensor[1].width-full[1].width)<2&&Math.abs((compactSensor[2].left+compactSensor[2].right)/2-(compactSensor[0].left+compactSensor[0].right)/2)<2,'Sensores reducidos de forma independiente, centrados bajo la imagen');
 const independent=await widths({illustration_size:'70'});check(independent[0].width<full[0].width&&independent[0].width<independent[1].width*1.8,'Ilustración ajustable por separado');
 const independentCam=await widths({printer_camera_size:'70'});check(independentCam[1].width<full[1].width&&independentCam[0].width>independentCam[1].width*1.8,'Cámaras ajustables por separado');
 const hostMain=document.createElement('mirador-main-card');hostMain.preview=true;widthHost.append(hostMain);
 const spanWidth=async(span)=>{hostMain.setConfig({sections:[{id:'p',name:'Impresora',cards:[{...cfg,span,illustration_size:'85',printer_camera_size:'70'}]}]});hostMain.hass=hass();await sleep(50);const grid=hostMain.shadowRoot.querySelector('[data-current]'),cell=grid.querySelector('.printer-cell'),child=cell.firstElementChild,rect=child.shadowRoot.querySelector('.printer-picture').getBoundingClientRect();return {width:cell.getBoundingClientRect().width,available:grid.getBoundingClientRect().width,media:rect.width};};
 const spans=[];for(const span of ['small','half','large','full'])spans.push(await spanWidth(span));
 check(spans.every(w=>Math.abs(w.width-w.available)<2),'Las cuatro opciones ocupan todo el ancho de la sección');
 check(spans.every((w,i)=>!i||w.media>spans[i-1].media+5),'Las cuatro densidades cambian el tamaño de la ilustración');
 const integrated=hostMain.shadowRoot.querySelector('mirador-printer-card');check(integrated.shadowRoot.querySelector('.cameras').dataset.size==='70','Opciones de medios llegan a tarjeta integrada');
 const noCam=await widths({camera:undefined,camera_detail:undefined,illustration_size:'55'});check(below(noCam)&&noCam[0].width<noCam[3].width,'Sin cámaras: imagen reducida y sensores debajo con la misma anchura');
 for(const w of [320,380,560,720,850,1000,1600]){widthHost.style.width=w+'px';const m=await widths({illustration_size:'85',printer_camera_size:'70'});const q=sized.shadowRoot,top=q.querySelector('.printer-top');check([m[0],m[1],m[2]].every(x=>x.left>=m[3].left-1&&x.right<=m[3].right+1)&&top.scrollWidth<=top.clientWidth+1&&below(m,top.clientWidth<=600),'Ancho '+w+'px sin medios ni datos fuera de tarjeta');}
 widthHost.remove();
 const control=document.createElement('mirador-printer-card');const calls=[];let confirms=[],allow=false;
 const oldConfirm=window.confirm;window.confirm=msg=>{confirms.push(msg);return allow;};
 const mocked=()=>({...hass(),callService:(domain,service,data)=>{calls.push({domain,service,data});states['switch.demo']=state(service==='turn_off'?'off':'on');control.hass=mocked();return Promise.resolve();}});
 control.setConfig({...cfg,power_control:true});control.hass=mocked();fixture.append(control);const btn=()=>control.shadowRoot.querySelector('[data-power-control]');
 check(!btn().hidden&&!btn().disabled&&btn().textContent==='Apagar','Enchufe habilitado por opción explícita');
 btn().click();await sleep(20);check(calls.length===0&&confirms[0].includes('interrumpirá'),'Confirmación de apagado advierte sobre impresión; cancelar no envía orden');
 allow=true;btn().click();await sleep(50);check(calls.length===1&&calls[0].service==='turn_off'&&calls[0].data.entity_id==='switch.demo'&&btn().textContent==='Encender','Apagado confirmado usa turn_off explícito (simulado)');
 btn().click();await sleep(50);check(calls.length===2&&calls[1].service==='turn_on'&&confirms[2].includes('Encender'),'Encendido también exige confirmación (simulado)');
 control.controlsLocked=true;control.hass=mocked();check(btn().disabled,'Mandos bloqueados impiden encender y apagar');
 control.controlsLocked=false;control.setConfig(cfg);control.hass=mocked();check(btn().hidden,'Configuración antigua conserva alimentación solo lectura');
 window.confirm=oldConfirm;control.remove();
 summary.textContent=results.children.length+' comprobaciones correctas · datos y cámaras simulados';
}catch(e){summary.textContent='ERROR '+e.message;console.error(e);}
})();
