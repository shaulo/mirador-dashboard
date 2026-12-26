// Backup round trip with fictitious configuration; no Home Assistant requests.
const list=document.querySelector('#results'),root=document.querySelector('#fixture');let fail=0,services=0,saves=[];
const check=(ok,msg)=>{const li=document.createElement('li');li.textContent=(ok?'PASS · ':'FAIL · ')+msg;list.append(li);if(!ok)fail++;};
const states={'sensor.solar':{state:'1200',attributes:{}},'light.demo':{state:'on',attributes:{}},'sensor.new_home':{state:'800',attributes:{}}};
const original={type:'custom:mirador-main-card',title:'Mirador de prueba',presentation:'integrated',motion:'off',sections:[{id:'inicio',name:'Inicio',cards:[{type:'custom:mirador-energy-card',solar:'sensor.solar',home:'sensor.faltante',span:'half'},{type:'custom:mirador-facade-card',image_day:'media-source://image_upload/demo',points:[{entity:'binary_sensor.puerta',opener:'button.demo',access_mode:'open_pulse'}]}]},{id:'luces',name:'Luces',cards:[{type:'custom:mirador-lights-card',items:[{entity:'light.demo',art:'0-3',image:'/local/demo.png',group:'Salón'}]}]},{id:'plan',name:'Plano',cards:[{type:'custom:mirador-plan-card',floors:[{name:'Baja',width:10,depth:8,devices:[{entity:'light.demo',x:2,y:3}],rooms:[]}]}]}]};
const exported=serializeBackup(original),parsed=parseBackup(exported,states),base=normalizeMain(original);
check(JSON.stringify(parsed.config)===JSON.stringify(base),'Ida y vuelta conserva configuración y diseño íntegros');
check(parsed.report.cards===4&&parsed.report.sections===3&&parsed.report.entities.includes('button.demo')&&parsed.report.missing.includes('sensor.faltante')&&parsed.report.images.length===2,'Informe detecta mandos, entidades no encontradas y referencias de imagen');
const mapped=remapBackupEntities(base,{'sensor.faltante':'sensor.new_home','button.demo':'light.demo'},states);check(mapped.sections[0].cards[0].home==='sensor.new_home'&&base.sections[0].cards[0].home==='sensor.faltante'&&mapped.sections[0].cards[1].points[0].opener==='button.demo','Reasignación explícita de lectura sin alterar mandos ni copia original');
check(parseBackup(exported).report.missing===null,'Sin estados no se afirma que falten entidades');
const rejected=text=>{try{parseBackup(text,states);return false;}catch{return true;}};
check(rejected('no es json'),'JSON inválido rechazado');
const bad=JSON.parse(exported);bad.schema=2;check(rejected(JSON.stringify(bad)),'Esquema futuro no compatible rechazado');bad.schema=1;bad.config.sections[0].cards.push({type:'custom:otro-card'});check(rejected(JSON.stringify(bad)),'Tarjetas externas no se eliminan silenciosamente: copia rechazada');bad.config.sections[0].cards.pop();bad.config.sections[0].cards[0].items='incorrecto';check(rejected(JSON.stringify(bad)),'Listas de tarjeta malformadas rechazadas');delete bad.config.sections[0].cards[0].items;
check(rejected(exported.replace('"schema": 1','"schema": 1, "__proto__": {}')),'Propiedades de prototipo rechazadas');
check(rejected(' '.repeat(2*1024*1024+1)),'Límite de tamaño aplicado');
if(VERSION.endsWith('preview')){bad.config.sections[2].cards[0].reference_plan={image:'/local/casa.jpg'};check(rejected(JSON.stringify(bad)),'Formato privado de plano no entra en edición genérica');}
const editor=document.createElement('mirador-main-editor');editor.hass={states,callService(){services++;}};editor.setConfig({type:'custom:mirador-main-card',title:'Inicial',sections:[]});root.append(editor);editor.addEventListener('config-changed',ev=>saves.push(ev.detail.config));
const r=editor.shadowRoot,q=s=>{const el=r.querySelector(s);if(!el)throw Error('Missing '+s);return el;};
const click=s=>q(s).click();
const openMappings=()=>{const group=q('[data-backup-map] details');group.open=true;group.dispatchEvent(new Event('toggle'));};
const selectFile=async(text)=>{const f=new File([text],'copia.json',{type:'application/json'}),dt=new DataTransfer();dt.items.add(f);q('[data-backup-file]').files=dt.files;q('[data-backup-file]').dispatchEvent(new Event('change'));for(let i=0;i<100;i++){if(q('[data-backup-status]').textContent)return;await new Promise(r=>setTimeout(r,15));}};
click('[data-backup-open]');check(q('[data-backup-apply]').disabled,'Restaurar deshabilitado sin copia válida');
await selectFile('invalid');check(q('[data-backup-apply]').disabled&&q('[data-backup-status]').textContent.includes('JSON'),'Editor muestra error del archivo sin cambiar el borrador');
await selectFile(exported);check(!q('[data-backup-apply]').disabled&&q('[data-backup-review]').textContent.includes('sensor.faltante'),'Vista previa de importación muestra entidades ausentes');
check(saves.length===0&&services===0,'Revisión no modifica configuración ni ejecuta servicios');
openMappings();check(!!q('[data-backup-map="sensor.faltante"]')&&!r.querySelector('[data-backup-map="button.demo"]'),'Selector de migración solo ofrece referencias de lectura');
click('[data-backup-cancel]');check(saves.length===0&&q('[data-title]').value==='Inicial','Cancelar conserva el borrador existente');
click('[data-backup-open]');await selectFile(exported);openMappings();const mapping=q('[data-backup-map="sensor.faltante"]');mapping.value='sensor.new_home';mapping.dispatchEvent(new Event('change'));click('[data-backup-apply]');check(saves.length===1&&JSON.stringify(saves[0])===JSON.stringify(lockImportedControls(mapped)),'Aplicar reemplaza solamente borrador y activa bloqueo mediante un evento');
let download='';const anchorClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){download=this.download;};click('[data-backup-open]');click('[data-backup-export]');HTMLAnchorElement.prototype.click=anchorClick;
check(download.startsWith('mirador-config-')&&download.endsWith('.json'),'Exportación ofrece descarga local JSON');
check(saves.length===1&&services===0,'Exportar no guarda ni ejecuta mandos');
// Cross-instance migration: same reference reused, distinct IDs, no physical commands.
const migrated=JSON.parse(JSON.stringify(original));
migrated.sections[0].cards.push({type:'custom:mirador-frigate-card',frigate_camera:'camera.origin'});
migrated.sections[1].cards[0].items.push({entity:'light.demo2',image:'/local/demo.png'});
const destination={'sensor.new_home':{state:'800',attributes:{}},'camera.dest':{state:'idle',attributes:{client_id:'test'}},'camera.other':{state:'idle',attributes:{}},'light.demo':{state:'off',attributes:{}}};
const report2=backupReport(migrated,destination);
check(report2.missing.includes('camera.origin')&&report2.frigate.includes('camera.origin'),'Detecta la cámara Frigate ausente en destino');
const fixed=remapBackupImages(remapBackupEntities(migrated,{'sensor.faltante':'sensor.new_home','camera.origin':'camera.dest','light.demo2':'light.demo'},destination),{'/local/demo.png':'media-source://image_upload/destination'});
check(fixed.sections[0].cards[2].frigate_camera==='camera.dest'&&fixed.sections[0].cards[0].home==='sensor.new_home','Migración entre estados de dos instancias simuladas');
check(fixed.sections[1].cards[0].items.every(i=>i.image==='media-source://image_upload/destination'),'Una reasignación actualiza todas las referencias de una imagen');
check(migrated.sections[1].cards[0].items[0].image==='/local/demo.png'&&fixed.sections[1].cards[0].items[1].entity==='light.demo2','Copia original intacta y mandos no reasignados');
check(remapBackupEntities(migrated,{'camera.origin':'camera.other'},destination).sections[0].cards[2].frigate_camera==='camera.origin','No reasigna origen Frigate a cámara ajena');
check(remapBackupImages(migrated,{'/local/demo.png':'https://external.invalid/img.png'}).sections[1].cards[0].items[0].image==='/local/demo.png','Rechaza referencia de imagen externa');
check(backupImageUrl('/local/demo.png','https://ha.example')==='https://ha.example/local/demo.png','Descarga local autorizada por ruta');
for(const raw of ['https://outside.example/local/a.png','/local/../auth/token','/api/states','javascript:alert(1)']){let blocked=false;try{backupImageUrl(raw,'https://ha.example');}catch{blocked=true;}check(blocked,'Bloquea descarga ajena al origen o ruta de imágenes: '+raw);}
editor.hass={states:destination,callService(){services++;}};
await selectFile(serializeBackup(migrated));openMappings();
const fr=q('[data-backup-map="camera.origin"]');check([...fr.options].some(o=>o.value==='camera.dest')&&![...fr.options].some(o=>o.value==='camera.other'),'Selector visual solo ofrece cámaras Frigate válidas');
const row=q('[data-backup-image="1"]');row.open=true;row.dispatchEvent(new Event('toggle'));const pathInput=row.querySelector('input[type=text]');pathInput.value='/local/new-demo.png';pathInput.dispatchEvent(new Event('change'));
fr.value='camera.dest';fr.dispatchEvent(new Event('change'));click('[data-backup-apply]');
check(saves.at(-1).sections[1].cards[0].items.every(i=>i.image==='/local/new-demo.png'),'Editor aplica reemplazo de imagen repetida al borrador');
check(services===0,'Migración no ejecuta servicios físicos');
// A destination can reuse source entity IDs for different physical devices. Import must start locked.
check(saves.at(-1).controls_locked===true,'La copia importada queda bloqueada incluso con IDs presentes');
check(parseBackup(serializeBackup(saves.at(-1)),destination).config.controls_locked===true,'Bloqueo persiste en copia JSON');
// Large backup: every missing ID is searchable, not capped at 100; no automatic mutations.
const many={type:'custom:mirador-main-card',sections:[{name:'Inicio',cards:[{type:'custom:mirador-consumption-card',items:Array.from({length:146},(_,i)=>({entity:'sensor.old_'+String(i).padStart(3,'0')}))},{type:'custom:mirador-cameras-card',title:'Cámara principal',birdseye:true,items:[{entity:'camera.origin'}]}]},{name:'Luces',cards:[{type:'custom:mirador-lights-card',items:[{entity:'light.absent'},{entity:'light.offline'}]}]}]};
const manyStates={...destination,'light.offline':{state:'unavailable',attributes:{}},'camera.frigate_birdseye':{state:'idle',attributes:{camera_name:'birdseye',friendly_name:'Birdseye demo'}}};
editor.hass={states:manyStates,callService(){services++;}};click('[data-backup-open]');await selectFile(serializeBackup(many));check(q('[data-backup-missing]').textContent==='148'&&q('[data-backup-review]').textContent.includes('Luces')&&q('[data-backup-review]').textContent.includes('light.offline'),'Informe distingue ausentes, sin datos y secciones');
check(!r.querySelector('[data-backup-map="sensor.old_000"]')&&q('[data-backup-apply]').compareDocumentPosition(q('[data-backup-review]'))&Node.DOCUMENT_POSITION_FOLLOWING,'Reasignaciones plegadas y acción de aplicar visible arriba');
openMappings();check(r.querySelectorAll('select[data-backup-map]').length<=15,'Página acotada de selectores');
const search=q('[data-backup-search]');search.value='old_145';search.dispatchEvent(new Event('input'));const last=q('[data-backup-map="sensor.old_145"]');last.value='sensor.new_home';last.dispatchEvent(new Event('change'));
search.value='old_000';search.dispatchEvent(new Event('input'));const first=q('[data-backup-map="sensor.old_000"]');first.value='sensor.new_home';first.dispatchEvent(new Event('change'));
search.value='old_145';search.dispatchEvent(new Event('input'));check(q('[data-backup-map="sensor.old_145"]').value==='sensor.new_home','Reasignaciones persisten al cambiar filtro, incluso por encima de 100');
const bird=q('[data-backup-bird="0:1"]');bird.value='camera.frigate_birdseye';bird.dispatchEvent(new Event('change'));
const beforeMany=saves.length;check(q('[data-backup-progress]').textContent.includes('2 referencias')&&q('[data-backup-progress]').textContent.includes('1 Birdseye'),'Resumen refleja las decisiones explícitas');
click('[data-backup-apply]');const manyResult=saves.at(-1),manyCard=manyResult.sections[0].cards[0],birdCard=manyResult.sections[0].cards[1];
check(saves.length===beforeMany+1&&manyResult.controls_locked&&manyCard.items[145].entity==='sensor.new_home'&&manyCard.items[0].entity==='sensor.new_home'&&manyCard.items[1].entity==='sensor.old_001','Importación solo cambia referencias elegidas y mantiene protección');
check(birdCard.items[0].entity==='camera.frigate_birdseye'&&birdCard.camera_view==='live'&&!birdCard.birdseye&&manyResult.sections[1].cards[0].items[0].entity==='light.absent','Adaptación explícita de Birdseye no altera mandos'); 
const lockCheck=q('[data-controls-lock]');check(lockCheck.checked,'Editor muestra modo de revisión');
const oldConfirm=window.confirm;window.confirm=()=>false;lockCheck.checked=false;lockCheck.dispatchEvent(new Event('change'));check(lockCheck.checked&&saves.at(-1).controls_locked===true,'Cancelar desbloqueo conserva protección');
const actStates={'light.demo':{state:'on',attributes:{}},'switch.demo':{state:'off',attributes:{}},'button.demo':{state:'unknown',attributes:{}},'binary_sensor.puerta':{state:'off',attributes:{}},'script.demo':{state:'off',attributes:{}},'sensor.solar':{state:'1200',attributes:{unit_of_measurement:'W'}}};
const actHass={states:actStates,callService(){services++;}};
const locked=lockImportedControls({type:'custom:mirador-main-card',sections:[{name:'Prueba',cards:[
 {type:'custom:mirador-energy-card',solar:'sensor.solar'},
 {type:'custom:mirador-lights-card',items:[{entity:'light.demo'}]},
 {type:'custom:mirador-active-lights-card',items:[{entity:'light.demo'}]},
 {type:'custom:mirador-switches-card',items:[{entity:'switch.demo'}]},
 {type:'custom:mirador-consumption-card',items:[{entity:'sensor.solar',switch:'switch.demo'}]},
 {type:'custom:mirador-climate-card',items:[{entity:'script.demo',role:'heating',action_1h:'script.demo'}]},
 {type:'custom:mirador-facade-card',points:[{entity:'binary_sensor.puerta',opener:'button.demo',access_mode:'open_pulse'}]},
 {type:'custom:mirador-plan-card',floors:[{name:'Baja',width:10,depth:8,devices:[{entity:'switch.demo',x:2,y:3}]}]}
]}]});
const main=document.createElement('mirador-main-card');main.setConfig(locked);main.hass=actHass;root.append(main);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
let infos=0;main.addEventListener('hass-more-info',()=>infos++);let disabledCount=0;
for(const child of main._children){for(const b of child.shadowRoot.querySelectorAll('button[data-entity],button[data-toggle],button[data-off],button[data-info],button[data-script],button[data-access],button[data-device]')){if(b.disabled)disabledCount++;b.dispatchEvent(new MouseEvent('click',{bubbles:true,composed:true}));}}
check(main.shadowRoot.textContent.includes('Mandos bloqueados')&&disabledCount>=8,'El panel muestra aviso y deshabilita controles de los módulos');
check(services===0&&infos===0,'Clics sintetizados en mandos bloqueados no ejecutan servicios ni abren más información');
const facade=main._children.find(c=>c.kind==='facade');facade._accessDialog(0);check(!facade.shadowRoot.querySelector('dialog'),'Fachada bloquea incluso llamada directa al diálogo de apertura');
const sw=main._children.find(c=>c.kind==='switches');sw._toggle('switch.demo');check(services===0,'Llamada directa a interruptor bloqueada');
window.confirm=()=>true;q('[data-controls-lock]').checked=false;q('[data-controls-lock]').dispatchEvent(new Event('change'));check(saves.at(-1).controls_locked!==true&&services===0,'Desbloqueo explícito cambia solo el borrador');window.confirm=oldConfirm;
const unblocked=document.createElement('mirador-switches-card');unblocked.setConfig({items:[{entity:'switch.demo'}]});unblocked.hass=actHass;root.append(unblocked);unblocked.shadowRoot.querySelector('[data-toggle]').click();check(services===1,'Configuraciones existentes conservan comportamiento (mando simulado)');
for(const path of ['/local/../auth/token','/local/%2e%2e/auth/token','/local/%252e%252e/auth/token','/local/x%2f..%2fadmin','/local/x\\../auth','/local/\n../auth','https://outside.invalid/image.jpg'])check(normalizeImageSelection(path)==='', 'Rechaza referencia ambigua: '+JSON.stringify(path));
check(normalizeImageSelection('/local/foto%20casa.jpg')==='/local/foto%20casa.jpg'&&normalizeImageSelection('media-source://image_upload/demo')==='media-source://image_upload/demo','Conserva referencias normales de imágenes');
document.querySelector('#summary').textContent=fail?'FALLO: '+fail:'Todas las comprobaciones superadas';
