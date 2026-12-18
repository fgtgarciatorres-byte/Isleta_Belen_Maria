(function(){
'use strict';
const M=window.CityModel,$=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'}),pct=n=>fmt(n)+' %',eur=n=>fmt(n)+' €',money=n=>n.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' M€',key='belen-maria-v3';
let state=M.start(),mode=null,selected=null,real=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,toastTimer;
try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.version===3&&saved.ages?.length===101&&saved.params&&saved.history&&Number.isFinite(saved.cash)&&saved.projects&&saved.sites)state=saved}catch(e){}
const map=CityMap.create($('city'),$('mini'),()=>state,pick),construction=ConstructionMap.create($('realmap'),()=>state,pick,$('inspection'),()=>Number($('height').value));
const categories=['private','public','stop','lane','underpass','park','facility','port','industry'];
function text(id,v){$(id).textContent=v}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch(e){}}
function toast(msg){text('toast',msg);$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function signed(n,unit=''){return (n>=0?'+':'')+fmt(n)+unit}
function change(id,n,unit='',upGood=true){let el=$(id);el.textContent=(n===0?'Sin cambio':signed(n,unit));el.classList.toggle('bad',(upGood?n<0:n>0))}
const compactQuery=matchMedia('(max-width:760px), (orientation:landscape) and (max-width:1250px) and (max-height:650px)');
const drawerButtons={objectives:'mobileObjectives',build:'mobileBuild',management:'mobileManagement',tools:'mobileTools'};
let compact=false,drawer='';
function navState(){
 for(const [name,id] of Object.entries(drawerButtons)){const open=drawer===name;$(id).setAttribute('aria-expanded',String(open));$(id).classList.toggle('active',open||(name==='build'&&!!mode))}
 $('mobileMap').setAttribute('aria-pressed',String(real));$('mobileMap').classList.toggle('active',real);text('mobileMapLabel',real?'Ciudad 3D':'Mapa real');
 text('mobileHint',mode?'Toca una unidad · pellizca para ampliar':'Arrastra para explorar · pellizca para ampliar');
}
function showDrawer(name){drawer=compact?name:'';document.body.dataset.drawer=drawer;if(drawer)MapGestures.hideTip($('inspection'));navState()}
function layout(){
 const next=compactQuery.matches,changed=compact!==next;compact=next;document.body.classList.toggle('compact',compact);
 if(compact){$('mobilePlacement').append($('placement'))}else{$('buildPanel').insertBefore($('placement'),$('buildPanel').querySelector('.build-note'))}
 if(changed||!compact)showDrawer('');else navState();
 if(real)construction.resize();else map.resize();
}
async function toggleFullscreen(){
 const root=document.documentElement,active=document.fullscreenElement||document.webkitFullscreenElement;
 try{if(active){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document)}
 else{const request=root.requestFullscreen||root.webkitRequestFullscreen;if(!request){toast('Este navegador no permite pantalla completa. Puedes añadir el juego a la pantalla de inicio.');return}await request.call(root)}}catch(_){toast('Pantalla completa no disponible en este navegador.')}
}
function fullscreenState(){const active=!!(document.fullscreenElement||document.webkitFullscreenElement);text('fullscreen',active?'↙':'⤢');$('fullscreen').setAttribute('aria-label',active?'Salir de pantalla completa':'Pantalla completa');$('fullscreen').title=active?'Salir de pantalla completa':'Pantalla completa'}
function chooseReal(v){real=!!v;$('realmap').hidden=!real;$('city').hidden=real;$('mapSource').hidden=!real;MapGestures.hideTip($('inspection'));$('realView').classList.toggle('active',real);text('realView',real?'◈ Ciudad 3D':'▧ Mapa real');$('view').disabled=real;$('follow').disabled=real;$('rotate').disabled=real;$('layerTraffic').disabled=real;$('layerCoverage').disabled=real;if(real)construction.resize();else{map.resize();map.invalidate()}showDrawer('')}
function actionButtons(){const list=$('buildList');list.replaceChildren();categories.forEach(type=>{let a=M.actions[type],button=document.createElement('button');button.className='build-item'+(mode===type?' selected':'');button.dataset.action=type;button.type='button';button.disabled=M.eligibleLocations(state,type).length===0;button.setAttribute('aria-pressed',mode===type);let icon=document.createElement('span');icon.className='icon';icon.textContent=a.icon;let wrap=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=a.name;small.textContent=type==='public'?'3,60 M€ · 3 años':money(a.cost);wrap.append(strong,small);button.append(icon,wrap);button.addEventListener('click',()=>selectAction(type));list.append(button)})}
function selectAction(type){mode=type;selected=M.eligibleLocations(state,mode)[0]?.id||null;actionButtons();$('placement').hidden=false;text('placementTitle',M.actions[mode].name);let sel=$('locations');sel.replaceChildren();M.eligibleLocations(state,type).forEach(loc=>{let o=document.createElement('option');o.value=loc.id;o.textContent=loc.name;sel.append(o)});chooseReal(true);if(selected)pick(selected);else renderPreview()}
function pick(id){if(!mode||!M.eligibleLocations(state,mode).some(l=>l.id===id))return;selected=id;$('locations').value=id;const l=M.lots.find(x=>x.id===id);if(mode==='private'&&l){$('height').min=l.current+1;$('height').max=l.height;$('height').value=l.height;$('heightLabel').hidden=false;text('heightValue',l.height+' plantas')}else $('heightLabel').hidden=true;renderPreview()}
function renderPreview(){if(!mode)return;const p=M.preview(state,mode,selected,Number($('height').value));text('preview',p.text);$('confirm').disabled=!p.ok;map.setSelection(mode,selected);construction.setSelection(mode,selected)}
function cancel(){mode=selected=null;$('placement').hidden=true;map.setSelection(null,null);construction.setSelection(null,null);MapGestures.hideTip($('inspection'));actionButtons();navState()}
function drawObjectives(m){const o=[
 ['Viviendas +20 %',Math.max(0,(state.housing/M.START_HOUSING-1)*100),20,v=>v.toFixed(1)+' %'],
 ['Cobertura guagua ≥90 %',m.pt,90,pct],['Zona verde +15 %',(m.greenArea/3277.2-1)*100,15,v=>v.toFixed(1)+' %'],
 ['Población ≥9.000',state.pop,9000,fmt],['Satisfacción ≥80 %',state.happy,80,pct]
 ];let panel=$('objectives');panel.replaceChildren();let done=0;o.forEach(([label,value,target,format])=>{if(value>=target)done++;let el=document.createElement('div');el.className='objective';const line=document.createElement('div');line.className='objective-line';let name=document.createElement('span');name.textContent=label;let v=document.createElement('b');v.textContent=format(value);line.append(name,v);let bar=document.createElement('div');bar.className='progress';let fill=document.createElement('i');fill.style.width=M.clamp(value/target*100,0,100)+'%';bar.append(fill);el.append(line,bar);panel.append(el)});text('objectiveCount',done+'/5')}
function chart(){let cv=$('chart'),ctx=cv.getContext('2d'),W=cv.width,H=cv.height,p=32;ctx.clearRect(0,0,W,H);ctx.fillStyle='#f2f5f2';ctx.fillRect(0,0,W,H);ctx.font='12px system-ui';ctx.textAlign='right';ctx.textBaseline='middle';[0,25,50,75,100].forEach(v=>{let y=H-p-v/100*(H-p-18);ctx.strokeStyle='#c9d8d2';ctx.beginPath();ctx.moveTo(p,y);ctx.lineTo(W-12,y);ctx.stroke();ctx.fillStyle='#668078';ctx.fillText(v,p-5,y)});let list=state.history.slice(-25),x=i=>p+ (list.length===1?(W-p-14)/2:i/(list.length-1)*(W-p-14)),y=v=>H-p-M.clamp(v,0,100)/100*(H-p-18);[['happy','#328e52'],['burden','#bc6842'],['coverage','#338db9']].forEach(([k,col])=>{ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle=col;list.forEach((v,i)=>i?ctx.lineTo(x(i),y(v[k])):ctx.moveTo(x(i),y(v[k])));ctx.stroke();list.forEach((v,i)=>{ctx.beginPath();ctx.arc(x(i),y(v[k]),3,0,Math.PI*2);ctx.fillStyle=col;ctx.fill()})});ctx.fillStyle='#526e65';ctx.font='12px system-ui';ctx.textAlign='left';ctx.fillText(list[0].year,p,H-13);ctx.textAlign='right';ctx.fillText(list.at(-1).year,W-12,H-13)}
function update(){
 const m=M.metrics(state),last=state.history.at(-2)||state.history[0];text('year',M.years(state));text('turn',state.turn===0?'Inicio de partida':'Turno '+state.turn);text('pop',fmt(state.pop));text('cash',money(state.cash));text('happy',pct(state.happy));text('traffic',fmt(m.flow));change('popDelta',state.pop-last.pop);change('happyDelta',state.happy-last.happy,' pts');change('trafficDelta',m.flow-last.traffic,' veh/d',false);text('budgetDelta','Libre: '+money(M.available(state)));
 const left=Math.max(0,state.params.fashionYear-state.turn);text('fashionText',left?left+' años hasta el cambio':state.turn===state.params.fashionYear?'Demanda externa el próximo año':'La Isleta · barrio de moda');$('fashionProgress').style.width=M.clamp(state.turn/state.params.fashionYear*100,0,100)+'%';
 text('housing',fmt(state.housing));text('publicStock',fmt(state.publicHomes)+' públicas · alquiler '+eur(m.publicRent));text('rent',eur(state.rent));text('income',eur(state.income));text('burden',pct(m.burden));text('coverage',pct(m.pt));text('green',pct(m.green));text('carShare',pct(m.carShare*100));text('delay',fmt(m.delay)+' s/veh');text('jobs',fmt(m.jobs));text('revenue',money(m.revenue));text('births',fmt(state.births)+' / '+fmt(state.deaths));text('migration',signed(state.migration));
 $('policy').value=state.policy;$('policy').querySelector('[value=regulated]').disabled=m.burden<state.params.warn&&state.policy!=='regulated';text('policyHint',(state.policy==='regulated'?'Tope de alquiler simulado. No crea viviendas.':state.policy==='public'?'La oferta pública llega al terminar las promociones.':'El precio responde a demanda, oferta y presión exterior.')+(m.burden<state.params.warn?' Aviso al '+state.params.warn+' % de renta.':' Zona tensionada disponible en el escenario.'));
 $('frequency').value=state.frequency;text('freqOut',['','Base','+1 nivel','+2 niveles','+3 niveles'][state.frequency]);text('freqCost','Cada nivel adicional: 180.000 €/año de operación. La cobertura depende de las paradas.');
 const flows=$('flows');flows.replaceChildren();[['La Isleta · norte',m.local],['El Sebadal · este',m.east],['Puerto · sur',m.south],['GC-1 · oeste',m.west],['Desviados al paso inferior',m.diverted]].forEach(([a,b])=>{let row=document.createElement('div'),l=document.createElement('span'),v=document.createElement('b');l.textContent=a;v.textContent=fmt(b);row.append(l,v);flows.append(row)});
 const projects=$('projects');projects.replaceChildren();if(!state.projects.length){let p=document.createElement('p');p.className='explain';p.textContent='Sin promociones en ejecución.';projects.append(p)}state.projects.forEach(p=>{let el=document.createElement('div');el.className='project';el.textContent=p.name+' · '+(p.homes?p.homes+' viviendas':M.actions[p.type].name)+' · faltan '+p.remaining+' años';let bar=document.createElement('div');bar.className='progress';bar.style.background='#dde4df';let i=document.createElement('i');i.style.width=((p.total-p.remaining)/p.total*100)+'%';bar.append(i);el.append(bar);projects.append(el)});
 let age=$('ageBar');age.replaceChildren();[m.youth,1-m.youth-m.seniors,m.seniors].forEach(x=>{let i=document.createElement('i');i.style.width=x*100+'%';age.append(i)});text('ageText','Menores de 18: '+pct(m.youth*100)+' · 18–64: '+pct((1-m.youth-m.seniors)*100)+' · 65+: '+pct(m.seniors*100)+'. Las cohortes envejecen cada turno.');text('fiscal','Previsión anual: '+money(m.revenue)+' ingresos − '+money(m.expense)+' gastos − '+money(m.commitments)+' pagos de obra = '+money(m.net)+'. Aportación portuaria incluida; reserva pendiente '+money(M.committedTotal(state))+'.');
 let warning=m.burden>=state.params.critical?'Alerta crítica: '+pct(m.burden)+' de renta destinada al alquiler. Aumenta la expulsión residencial.':m.burden>=state.params.warn?'Zona tensionada: '+pct(m.burden)+' de renta destinada al alquiler.':left?'La presión inmobiliaria externa comienza tras '+left+' año'+(left===1?'':'s')+'. Planifica oferta y movilidad.':'Demanda externa activa. Vigila disponibilidad y esfuerzo de alquiler.';text('alert',warning);$('alert').classList.toggle('critical',m.burden>=state.params.critical);
 drawObjectives(m);chart();const log=$('log');log.replaceChildren();state.log.slice(0,10).forEach(l=>{let p=document.createElement('p');p.textContent=l;log.append(p)});
 $('pause').classList.toggle('active',paused);$('play').classList.toggle('active',!paused);map.invalidate();construction.invalidate();actionButtons();if(mode)renderPreview();save();
}
$('locations').addEventListener('change',()=>pick($('locations').value));$('height').addEventListener('input',()=>{text('heightValue',$('height').value+' plantas');renderPreview()});
$('confirm').onclick=()=>{let r=M.build(state,mode,selected,Number($('height').value));toast(r.text);if(r.ok){cancel();update()}else renderPreview()};
$('cancel').onclick=cancel;$('next').onclick=()=>{let r=M.advance(state);toast(r.text);if(r.ok){cancel();update()}};
$('policy').onchange=()=>{if(!M.activatePolicy(state,$('policy').value))toast('La regulación se activa al superar el umbral de esfuerzo.');update()};$('frequency').oninput=()=>{state.frequency=Number($('frequency').value);update()};
function setPaused(v){paused=v;map.setPaused(v);construction.setPaused(v);$('pause').classList.toggle('active',v);$('play').classList.toggle('active',!v);text('mobilePause',v?'▶ Reanudar animaciones':'Ⅱ Pausar animaciones')}
$('pause').onclick=()=>setPaused(true);$('play').onclick=()=>setPaused(false);setPaused(paused);
$('realView').onclick=()=>chooseReal(!real);$('view').onclick=()=>{let v=map.toggleTop();text('view',v?'◈ Vista inclinada':'◈ Vista cenital');$('view').classList.toggle('active',v)};
$('follow').onclick=()=>{$('follow').classList.toggle('active',map.toggleFollow())};$('layerTraffic').classList.add('active');$('layerTraffic').onclick=()=>{$('layerTraffic').classList.toggle('active',map.toggleTraffic())};$('layerCoverage').onclick=()=>{$('layerCoverage').classList.toggle('active',map.toggleCoverage())};
$('zoomIn').onclick=()=>real?construction.zoom(1.16):map.zoom(1.16);$('zoomOut').onclick=()=>real?construction.zoom(.86):map.zoom(.86);$('rotate').onclick=()=>map.rotate();$('recenter').onclick=()=>{real?construction.recenter():map.recenter();$('follow').classList.remove('active')};
$('reset').onclick=()=>{if(confirm('¿Reiniciar la partida y borrar las decisiones guardadas en este navegador?')){state=M.start();cancel();chooseReal(false);map.recenter();update();toast('Partida reiniciada.')}};
$('help').onclick=()=>{showDrawer('');$('fashionYear').value=state.params.fashionYear;$('warnLevel').value=state.params.warn;$('criticalLevel').value=state.params.critical;$('portRevenue').value=state.params.portRevenue;$('settings').showModal()};
$('saveParams').onclick=e=>{e.preventDefault();const p={fashionYear:Number($('fashionYear').value),warn:Number($('warnLevel').value),critical:Number($('criticalLevel').value),portRevenue:Number($('portRevenue').value)};if(!Object.values(p).every(Number.isFinite)||p.fashionYear<1||p.fashionYear>20||p.warn<30||p.warn>90||p.critical<=p.warn||p.critical>100||p.portRevenue<0||p.portRevenue>5){toast('Revisa los parámetros: alerta crítica superior al aviso.');return}state.params=p;$('settings').close();update();toast('Parámetros aplicados.')};
for(const [name,id] of Object.entries(drawerButtons))$(id).onclick=()=>showDrawer(drawer===name?'':name);
for(const button of document.querySelectorAll('[data-close-drawer]'))button.onclick=()=>showDrawer('');
$('mobileMap').onclick=()=>chooseReal(!real);
$('mobilePause').onclick=()=>setPaused(!paused);
$('fullscreen').onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',fullscreenState);
document.addEventListener('webkitfullscreenchange',fullscreenState);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer)showDrawer('')});
if(compactQuery.addEventListener)compactQuery.addEventListener('change',layout);else compactQuery.addListener(layout);
layout();fullscreenState();update();
})();
