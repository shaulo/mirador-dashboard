(async()=>{
const results=document.querySelector('#results');const check=(condition,msg)=>{if(!condition)throw Error(msg);const el=document.createElement('li');el.textContent='PASS '+msg;results.append(el);};
try{
 const contact='binary_sensor.demo_contact',relay='switch.demo_pulse',cfg={type:'custom:mirador-facade-card',points:[{name:'Garaje de prueba',entity:contact,opener:relay,access_mode:'garage_pulse',x:50,y:50}]};let calls=[],resolveService=null,hold=false;const state=(contactState,relayState='off')=>({states:{[contact]:{state:contactState},[relay]:{state:relayState}},callService(...args){calls.push(args);return hold?new Promise(r=>resolveService=r):Promise.resolve()}});
 const c=document.createElement('mirador-facade-card');c.controlsLocked=false;c.setConfig(cfg);document.body.append(c);c.hass=state('off');const pin=c.shadowRoot.querySelector('[data-access]');const open=()=>{pin.click();return c.shadowRoot.querySelector('dialog[open]')},confirm=d=>d.querySelector('[data-confirm]');
 let d=open();check(d?.textContent.includes('abrir, parar o cerrar')&&confirm(d).textContent==='Confirmar','Confirmación única de pulso');check(calls.length===0,'No se ejecuta al abrir diálogo');confirm(d).click();await Promise.resolve();check(calls.length===1,'Una confirmación un pulso');
 c.hass=state('on');d=open();check(d&&!confirm(d).disabled,'Segundo pulso inmediatamente disponible, sin espera de cinco segundos');confirm(d).click();await Promise.resolve();check(calls.length===2,'Segundo pulso para parar o invertir');
 c.hass=state('on','on');d=open();check(d&&confirm(d).disabled&&!d.textContent.includes('Cerrar ventana'),'Relé activo: mismo diálogo con Confirmar temporalmente deshabilitado');c.hass=state('on','off');check(!confirm(d).disabled,'Se habilita al descansar relé sin espera artificial');d.querySelector('[data-cancel]').click();check(calls.length===2,'Cancelar no envía órdenes');
 hold=true;d=open();confirm(d).click();check(calls.length===3,'Solicitud en curso');d=open();check(confirm(d).disabled,'No duplica solicitud pendiente');resolveService();await Promise.resolve();check(!confirm(d).disabled,'Nueva confirmación disponible al finalizar la solicitud');d.querySelector('[data-cancel]').click();hold=false;
 c.hass=state('on');d=open();c.hass=state('off');check(!confirm(d).disabled,'Cambiar contacto no bloquea la confirmación de pulso');confirm(d).click();await Promise.resolve();check(calls.length===4,'El pulso conserva destino aunque cambie la dirección estimada');
 c.hass=state('unknown');d=open();check(confirm(d).disabled,'Sensor no disponible mantiene bloqueo');d.querySelector('[data-cancel]').click();check(calls.every(x=>x[0]==='switch'&&x[1]==='turn_on'&&x[2].entity_id===relay),'Todos los pulsos simulados usan el mismo destino');
 document.querySelector('#status').textContent='15 comprobaciones correctas · sin dispositivos reales';
}catch(e){document.querySelector('#status').textContent='ERROR '+e.message;}

})();
