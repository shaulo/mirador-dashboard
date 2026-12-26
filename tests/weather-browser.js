(async()=>{
const results=document.querySelector('#results'),status=document.querySelector('#status');
const check=(v,m)=>{if(!v)throw Error(m);const li=document.createElement('li');li.textContent='PASS '+m;results.append(li);};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const frame=document.createElement('mirador-weather-scene');frame.setAttribute('effect','rain');frame.setAttribute('period','day');frame.setAttribute('motion','on');document.querySelector('#fixture').append(frame);
 await delay(160);check(frame.particles.length>134,'Lluvia diurna reforzada');check(frame.elapsed>0&&frame.frame,'El motor anima partículas reales');
 const dayCount=frame.particles.length;frame.setAttribute('period','night');check(frame.particles.length===134&&dayCount>frame.particles.length,'Lluvia nocturna conserva intensidad');
 frame.setAttribute('effect','wind');check(frame.leaves.length===38&&frame.gusts.length===24,'Viento con hojas y ráfagas');check(frame.particles.length===0,'Viento no inventa lluvia');
 frame.setAttribute('effect','snow');check(frame.particles.every(p=>p.type==='snow')&&frame.particles.length>0,'Nieve independiente');
 frame.setAttribute('effect','fog');check(frame.clouds.length===5&&frame.particles.length===0,'Niebla en capas sin precipitación');
 frame.setAttribute('effect','pouring');check(frame.particles.length===260,'Lluvia intensa distinta de lluvia normal');
 frame.setAttribute('motion','off');const before=frame.elapsed;await delay(200);check(frame.frame===0&&frame.elapsed===before,'Animación detenida al desactivar');
 frame.setAttribute('motion','on');await delay(130);check(frame.elapsed>before,'Animación reanudada');
 frame.remove();check(frame.frame===0,'Al quitar la tarjeta se cancela el cuadro de animación');
 check(weatherSceneMode({state:'unavailable'},false)==='','Sin datos: sin efecto meteorológico falso');
 status.textContent='12 comprobaciones correctas · sin dispositivos reales';
}catch(e){status.textContent='ERROR '+e.message;}
})();
