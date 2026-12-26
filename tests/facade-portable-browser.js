(async()=>{
const results=document.querySelector('#results'),status=document.querySelector('#status'),fixture=document.querySelector('#fixture');
let services=0,n=0;const check=(v,m)=>{if(!v)throw Error(m);n++;const li=document.createElement('li');li.textContent='PASS '+m;results.append(li);};
try{
 const states={'light.demo':{state:'on',attributes:{}},'light.matrix':{state:'on',attributes:{}},'sun.demo':{state:'below_horizon',attributes:{}},'weather.demo':{state:'rainy',attributes:{temperature:12}}};
 const cfg={type:'custom:mirador-facade-card',image_day:'/local/demo.jpg',sun:'sun.demo',weather:'weather.demo',points:[],decorations:[{name:'Dibujo',shape:'bulbs',entity:'light.demo',bulbs:[{x:22,y:42,color:'blue',size:1,delay:0},{x:25,y:42,color:'warm',size:1.2,delay:0.4}]},{name:'Ventana',shape:'matrix',entity:'light.matrix',points:[[40,20],[56,36]],cols:14,rows:14,skew:-3}],weather_sky:[[0,0],[100,0],[100,35],[0,20]]};
 const c={type:'custom:mirador-main-card',sections:[{name:'Inicio',cards:[cfg]}]};
 const restored=parseBackup(serializeBackup(c),states);const f=restored.config.sections[0].cards[0];check(JSON.stringify(f.weather_sky)===JSON.stringify(cfg.weather_sky)&&f.decorations[0].bulbs.length===2,'Copia portable conserva cielo y dibujo');
 check(lockImportedControls(restored.config).controls_locked===true,'Restauración bloquea mandos');
 const card=document.createElement('mirador-facade-card');card.setConfig(f);card.hass={states,callService(){services++;}};fixture.append(card);
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 const r=card.shadowRoot;check(r.querySelectorAll('.portable-bulbs i').length===2,'Dibujo importado visible con su entidad encendida');check(r.querySelector('.custom-led-matrix')?.style.getPropertyValue('--cols')==='14'&&r.querySelector('.custom-led-matrix')?.style.getPropertyValue('--rows')==='14','Matriz de 14 por 14');
 const scene=r.querySelector('mirador-weather-scene');check(scene&&JSON.parse(scene.getAttribute('sky')).length===4,'Motor recibe el contorno personalizado');
 states['light.demo']={state:'off',attributes:{}};card.hass={states:{...states},callService(){services++;}};await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));check(!r.querySelector('.portable-bulbs')&&r.querySelector('.custom-led-matrix'),'Cada decoración sigue su entidad de forma independiente');
 const editor=customElements.get('mirador-facade-card').getConfigElement();editor.hass={states,callService(){services++;}};editor.setConfig(f);fixture.append(editor);const e=editor.shadowRoot;check(e.querySelector('[data-decor-status]').textContent.includes('2 luces'),'Editor reconoce dibujo importado');
 const b=e.querySelector('[data-decor-board]'),box=b.getBoundingClientRect();b.dispatchEvent(new MouseEvent('click',{clientX:box.left+box.width*.5,clientY:box.top+box.height*.55}));check(editor._draft.decorations[0].bulbs[0].x!==f.decorations[0].bulbs[0].x,'Recolocación del dibujo desde editor');e.querySelector('[data-decor-undo]').click();check(editor._draft.decorations[0].bulbs[0].x===f.decorations[0].bulbs[0].x,'Deshacer recupera coordenadas');
 e.querySelector('[data-sky-clear]').click();check(editor._draft.weather_sky.length===0,'Restablecer cielo automático');
 check(services===0,'Ningún servicio físico invocado');status.textContent=n+' comprobaciones correctas · sin dispositivos reales';
}catch(e){status.textContent='ERROR '+e.message;}
})();
