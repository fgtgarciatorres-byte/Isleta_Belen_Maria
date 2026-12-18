/* Modelo de juego independiente del render. Todos los euros se expresan en M€ salvo renta y alquiler. */
(function(g){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), round=Math.round;
const START_POP=8420,START_HOUSING=3650;
const zones=Array.from({length:16},(_,i)=>({x:145+(i%4)*110,y:115+Math.floor(i/4)*95,weight:[7,7,6,5,8,7,6,5,8,7,6,5,7,6,5,5][i]}));
const lots=[
 {id:'L1',name:'Parcela La Isleta · oeste',x:200,y:158,w:72,d:58,capacity:72,height:5},
 {id:'L2',name:'Parcela La Isleta · centro',x:310,y:253,w:72,d:58,capacity:60,height:4},
 {id:'L3',name:'Parcela La Isleta · este',x:420,y:158,w:72,d:58,capacity:48,height:3},
 {id:'L4',name:'Parcela La Isleta · sur',x:200,y:348,w:72,d:58,capacity:60,height:4},
 {id:'L5',name:'Parcela borde del barrio',x:420,y:348,w:72,d:58,capacity:48,height:3},
 {id:'L6',name:'Parcela junto al parque',x:305,y:550,w:82,d:65,capacity:60,height:4},
 {id:'L7',name:'Parcela frente al nodo',x:445,y:552,w:70,d:62,capacity:48,height:3},
 {id:'L8',name:'Parcela residencial norte',x:310,y:63,w:72,d:58,capacity:72,height:5},
 {id:'L9',name:'Parcela residencial interior',x:90,y:253,w:72,d:58,capacity:48,height:3},
 {id:'L10',name:'Solar de borde norte',x:90,y:63,w:72,d:58,capacity:48,height:3}
];
// Centros manuales sobre Fig. 1 (ortofoto 2023): unidades de juego, no parcelas registrales.
const realCenters=[[74, 54], [99, 64], [127, 73], [159, 75], [194, 87], [229, 87], [261, 95], [296, 104], [331, 104], [370, 115], [410, 125], [75, 90], [102, 100], [132, 110], [178, 113], [207, 123], [243, 131], [284, 133], [319, 142], [358, 152], [393, 160], [428, 161], [82, 137], [106, 139], [137, 150], [175, 161], [212, 171], [251, 185], [286, 194], [349, 193], [384, 185], [420, 181], [458, 179], [90, 180], [118, 188], [152, 199], [183, 213], [222, 218], [264, 235], [304, 224], [340, 218], [375, 212], [410, 206], [451, 199], [95, 223], [129, 230], [166, 242], [197, 253], [235, 266], [274, 273], [316, 259], [354, 253], [387, 245], [430, 238], [470, 226], [109, 275], [143, 280], [176, 297], [216, 303], [254, 306], [285, 301], [322, 289], [359, 281], [402, 275], [441, 267], [480, 252], [119, 315], [158, 325], [190, 337], [230, 341], [269, 340], [313, 329], [352, 324], [390, 312], [435, 305], [480, 293]];
const baseLots=lots.slice();
lots.length=0;
realCenters.forEach(([rx,ry],i)=>{
 const existing=1+(i*7%3),max=existing+1+(i%3),w=20+(i%3)*3,d=15+(i%4)*2;
 const source=baseLots[i%baseLots.length];
 lots.push({id:'L'+(i+1),name:'Manzana '+String(i+1).padStart(2,'0'),rx:rx+30,ry:ry+35,rw:w,rd:d,
  x:85+(rx-60)*.86,y:65+(ry-45)*.94,w:22,d:22,capacity:(max-existing)*12,height:max,current:existing,open:i%9===0,simGroup:source.id});
});
const stops=Array.from({length:16},(_,i)=>({id:'B'+(i+1),name:'Parada · '+['oeste','centro oeste','centro este','este'][i%4]+' '+['norte','interior N','interior S','sur'][Math.floor(i/4)],x:145+(i%4)*110,y:115+Math.floor(i/4)*95})).concat([{id:'B17',name:'Parada · El Sebadal',x:845,y:350},{id:'B18',name:'Parada · parque sur',x:310,y:495}]);
stops.forEach((v,i)=>{if(i<16){const b=realCenters[Math.min(realCenters.length-1,4+i*4)];v.rx=b[0]+30;v.ry=b[1]+35+11;}else if(i===16){v.rx=650;v.ry=173;}else{v.rx=340;v.ry=385;}});
const lanes=[
{id:'R1',name:'Eje oeste–este · norte',rx:255,ry:125,points:[[112,104],[205,122],[320,145],[465,174]]},
{id:'R2',name:'Eje oeste–este · centro',rx:270,ry:228,points:[[112,188],[207,215],[305,229],[470,214]]},
{id:'R3',name:'Eje oeste–este · sur',rx:301,ry:315,points:[[120,315],[245,327],[375,301],[510,277]]},
{id:'R4',name:'Conexión al nodo Belén María',rx:532,ry:353,points:[[495,270],[520,300],[545,335],[565,392]]}
];
const parkBase=[{x:170,y:580},{x:590,y:435}];
const actions={
 private:{name:'Vivienda privada',icon:'⌂',cost:.5,desc:'Urbanización y servicios · hasta 72 viviendas',kind:'lot'},
 public:{name:'Vivienda pública',icon:'▥',cost:3.6,desc:'24 viviendas · 3 pagos de 1,20 M€',kind:'lot'},
 stop:{name:'Parada de guagua',icon:'▣',cost:.06,desc:'60.000 € · radio peatonal 5 min',kind:'stop'},
 lane:{name:'Carril guagua',icon:'↔',cost:.18,desc:'180.000 € · vía reservada',kind:'lane'},
 underpass:{name:'Paso inferior',icon:'═',cost:1.2,desc:'1,20 M€ · aportación municipal',kind:'global'},
 park:{name:'Parque',icon:'♣',cost:.2,desc:'200.000 € · ocupa una parcela',kind:'lot'},
 facility:{name:'Equipamiento',icon:'✚',cost:.4,desc:'400.000 € · servicio de proximidad',kind:'lot'},
 port:{name:'Actividad portuaria',icon:'⚓',cost:.65,desc:'650.000 € · empleo e ingresos',kind:'global'},
 industry:{name:'Actividad El Sebadal',icon:'▤',cost:.45,desc:'450.000 € · empleo e ingresos',kind:'global'}
};
const defaults={fashionYear:5,warn:60,critical:80,portRevenue:.6};
function start(){
 let ages=Array.from({length:101},(_,i)=> i<18?94:i<65?112:41);let total=ages.reduce((a,b)=>a+b);ages=ages.map(v=>v*START_POP/total);
 const s={version:3,turn:0,pop:START_POP,cash:4.2,happy:78,housing:START_HOUSING,publicHomes:0,rent:900,income:2100,frequency:1,policy:'market',underpass:false,port:0,industry:0,facilities:0,sites:{},lanes:[],stops:['B2','B12'],ages,params:{...defaults},projects:[],history:[],log:['2026 · Inicio de la simulación.'],lag:[{happy:78,disposable:1200},{happy:78,disposable:1200}],births:0,deaths:0,migration:0,annual:{income:0,expense:0,net:0},housingCompletions:0};
 s.history.push(snapshot(s));return s;
}
function years(s){return 2026+s.turn}
function walk(a,b){return (Math.abs(a.x-b.x)+Math.abs(a.y-b.y))*2.35;}
function weightedCoverage(s,points,threshold){
 let total=0,covered=0;zones.forEach(z=>{let w=z.weight;Object.entries(s.sites).forEach(([id,site])=>{if(site.homes){const p=lots.find(l=>l.id===id);if(p&&walk(z,p)<130)w+=site.homes*0.035}});total+=w;if(points.some(p=>walk(z,p)<=threshold))covered+=w});return covered/total*100
}
function metrics(s){
 const pt=weightedCoverage(s,stops.filter(x=>s.stops.includes(x.id)),400);
 const greenPoints=parkBase.slice();const greenLots=Object.entries(s.sites).filter(([,v])=>v.type==='park'&&v.status==='complete');greenLots.forEach(([id])=>greenPoints.push(lots.find(p=>p.id===id)));
 const green=weightedCoverage(s,greenPoints,1200);
 const youth=s.ages.slice(0,18).reduce((a,b)=>a+b,0)/s.pop;
 const seniors=s.ages.slice(65).reduce((a,b)=>a+b,0)/s.pop;
 const carShare=clamp(.65-(pt/100-.30)*.22-(s.frequency-1)*.063-(youth-.17)*.45-(s.lanes||[]).length*.024,.24,.8);
 const local=9704*(s.pop/START_POP)*(carShare/.5966011385199242);
 const east=15480*(1+.085*s.industry), south=13967*(1+.075*s.port), west=26403*(1+.022*(s.industry+s.port));
 const flow=local+east+south+west, diverted=s.underpass?Math.min(east,west)*.75:0;
 const surface=flow-diverted, capacity=(s.underpass?69000:65000)-(s.lanes||[]).length*450, pressure=surface/capacity;
 const delay=clamp(4+20*Math.pow(pressure,3),4,180);
 const greenArea=3277.2+greenLots.length*1200;
 const burden=s.rent/s.income*100,publicRent=Math.round(Math.min(500,s.income*.30)),effectiveBurden=burden*(1-s.publicHomes/Math.max(1,s.housing))+(publicRent/s.income*100)*(s.publicHomes/Math.max(1,s.housing));
 const jobs=2600+round(s.port*190+s.industry*145+s.facilities*26);
 const revenue=2.65+s.params.portRevenue*(1+s.port*.14)+.35*(1+s.industry*.20)+Math.max(-.25,(s.pop/START_POP-1)*1.45)+s.publicHomes*.00042;
 const expense=2.10+(s.frequency-1)*.18+s.stops.length*.008+(s.lanes||[]).length*.015+greenLots.length*.022+s.facilities*.04+(s.underpass?.035:0)+s.publicHomes*.0007;
 const commitments=s.projects.reduce((sum,p)=>sum+(p.type==='public'&&p.remaining>0?1.2:0),0);
 return{pt,green,youth,seniors,carShare,local,east,south,west,flow,diverted,surface,capacity,pressure,delay,greenArea,burden,publicRent,effectiveBurden,jobs,revenue,expense,commitments,net:revenue-expense-commitments};
}
function snapshot(s){let m=metrics(s);return{year:years(s),pop:round(s.pop),happy:s.happy,burden:m.burden,coverage:m.pt,traffic:m.flow,cash:s.cash,rent:s.rent}}
function committedTotal(s){return s.projects.reduce((sum,p)=>sum+(p.type==='public'?1.2*p.remaining:0),0)}
function available(s){return s.cash-committedTotal(s)}
function eligibleLocations(s,type){
 let a=actions[type];if(!a)return[];
 if(a.kind==='lot')return lots.filter(l=>!s.sites[l.id]&&(type!=='public'||l.capacity>=24));
 if(a.kind==='lane')return lanes.filter(l=>!(s.lanes||[]).includes(l.id));
 if(a.kind==='stop')return stops.filter(l=>!s.stops.includes(l.id));
 if(type==='underpass')return s.underpass?[]:[{id:'global',name:'Belén María · GC-1 — El Sebadal',x:595,y:435}];
 if(type==='port')return s.port>=6?[]:[{id:'global',name:'Puerto · actividad económica',x:925,y:685}];
 return s.industry>=6?[]:[{id:'global',name:'El Sebadal · actividad económica',x:890,y:195}];
}
function costFor(type){return actions[type].cost}
function preview(s,type,id,floors){const spot=eligibleLocations(s,type).find(l=>l.id===id);if(!spot)return{ok:false,text:'No hay ubicación disponible.'};if(available(s)+1e-8<costFor(type))return{ok:false,text:'Caja libre insuficiente, contando los pagos comprometidos.'};let m=metrics(s);
 if(type==='stop'){let q={...s,stops:[...s.stops,id]};return{ok:true,text:'Cobertura: '+round(m.pt)+'% → '+round(metrics(q).pt)+'%. No se duplica población cubierta.'}}
 if(type==='park'){let q={...s,sites:{...s.sites,[id]:{type:'park',status:'complete'}}};return{ok:true,text:'Verde accesible: '+round(m.green)+'% → '+round(metrics(q).green)+'%; +1.200 m². '+(spot.open?'Solar de juego.':'Reconversión: se restan '+spot.current*8+' viviendas.')}}
 if(type==='public'&&spot.capacity<24)return{ok:false,text:'La manzana no admite 24 viviendas adicionales con su altura disponible.'};if(type==='public')return{ok:true,text:'24 viviendas al cabo de 3 años. Reserva total 3,60 M€; 1,20 M€/año. Suelo municipal sin compra.'}
 if(type==='private'){const target=clamp(Number(floors)||spot.height,spot.current+1,spot.height);return{ok:true,text:(target-spot.current)*12+' viviendas adicionales en 2 años; '+spot.current+' → '+target+' plantas de juego.'}}
 if(type==='lane'){let q={...s,lanes:[...(s.lanes||[]),id]};return{ok:true,text:'Cuota de coche: '+round(m.carShare*100)+'% → '+round(metrics(q).carShare*100)+'%. Reserva espacio viario; capacidad general −450 veh/día (juego).'}}
 if(type==='underpass')return{ok:true,text:'Separa el tráfico directo GC-1 – El Sebadal. El puerto continúa por superficie. Cofinanciación hipotética.'}
 if(type==='facility')return{ok:true,text:'Equipamiento de proximidad: aumenta satisfacción y empleo; mantenimiento anual.'}
 if(type==='port')return{ok:true,text:'190 empleos inducidos; aumenta aportación municipal y tráfico portuario.'}
 return{ok:true,text:'145 empleos inducidos; aumenta actividad, ingresos y tráfico industrial.'}
}
function record(s,msg){s.log.unshift(years(s)+' · '+msg);s.log=s.log.slice(0,25)}
function build(s,type,id,floors){
 const p=preview(s,type,id,floors);if(!p.ok)return p;const spot=eligibleLocations(s,type).find(l=>l.id===id);const cost=costFor(type);
 if(type==='public'){
  s.sites[id]={type:'public',status:'building',homes:0,target:spot.current+2};
  s.projects.push({type,id,name:spot.name,remaining:3,total:3,homes:24,target:spot.current+2,cost:3.6});s.policy='public';
 }else{ s.cash-=cost;
  if(type==='private'){const target=clamp(Number(floors)||spot.height,spot.current+1,spot.height);s.sites[id]={type:'private',status:'building',homes:0,target};s.projects.push({type,id,name:spot.name,remaining:2,total:2,homes:(target-spot.current)*12,target,cost:.5});}
  else if(type==='park'||type==='facility'){s.sites[id]={type,status:'building',homes:0};s.projects.push({type,id,name:spot.name,remaining:1,total:1,homes:0,cost,target:0,demolish:spot.open?0:spot.current*8});}
  else if(type==='stop')s.stops.push(id);
  else if(type==='lane'){(s.lanes||(s.lanes=[])).push(id);}
  else if(type==='underpass')s.underpass=true;
  else if(type==='port')s.port++;
  else if(type==='industry')s.industry++;
 }
 record(s,actions[type].name+' · '+spot.name);
 return{ok:true,text:type==='public'?'Promoción aprobada y pagos reservados.':'Actuación realizada.'}
}
function activatePolicy(s,policy){if(!['market','public','regulated'].includes(policy))return false;if(policy==='regulated'&&metrics(s).burden<s.params.warn&&s.policy!=='regulated')return false;s.policy=policy;record(s,'Política: '+({market:'libre mercado',public:'vivienda pública',regulated:'regulación simulada'}[policy]));return true}
function advance(s){
 const m=metrics(s), last=s.lag[0]||{happy:s.happy,disposable:s.income-s.rent};const newTurn=s.turn+1;
 const payable=s.projects.filter(p=>p.type==='public'&&p.remaining>0).length*1.2;
 if(s.cash+m.revenue-m.expense-payable< -1e-7)return{ok:false,text:'La caja no cubre los compromisos de este año. Reduce frecuencia o modifica el escenario.'};
 s.cash+=m.revenue-m.expense-payable;s.annual={income:m.revenue,expense:m.expense+payable,net:m.revenue-m.expense-payable};s.turn=newTurn;s.housingCompletions=0;
 for(const p of s.projects){p.remaining--;if(p.remaining===0){s.housing+=p.homes-(p.demolish||0);s.housingCompletions+=p.homes;if(p.type==='public')s.publicHomes+=p.homes;if(p.type==='facility')s.facilities++;s.sites[p.id]={type:p.type,status:'complete',homes:p.homes,target:p.target};record(s,p.homes?p.homes+' viviendas entregadas en '+p.name+'.':actions[p.type].name+' completado en '+p.name+'.')}}
 s.projects=s.projects.filter(p=>p.remaining>0);
 const fashionable=Math.max(0,s.turn-s.params.fashionYear);const fashionDemand=fashionable>0?Math.min(.37,.105+fashionable*.033):0;
 const adults=s.ages.slice(18,65).reduce((a,b)=>a+b,0);const familyAge=s.ages.slice(20,41).reduce((a,b)=>a+b,0);
 const fertility=clamp(.033*(.65+.35*last.happy/78)*clamp(last.disposable/1200,.35,1.35),.009,.055);
 const births=round(familyAge*fertility);
 let deaths=0;const ages=Array(101).fill(0);for(let age=0;age<101;age++){let mort=age<18?.0005:age<50?.0015:age<65?.005:age<80?.022:age<95?.10:.23;const died=s.ages[age]*mort;deaths+=died;ages[Math.min(age+1,100)]+=s.ages[age]-died;}ages[0]+=births;
 const householdSize=2.33;
 const demographicDemand=s.pop/householdSize+(adults/s.pop-.6243)*s.pop*.45;
 const vacancy=s.housing-demographicDemand;
 const laborPull=22+s.port*26+s.industry*22;
 let migration=round(clamp(laborPull+fashionDemand*520+(s.happy-68)*1.6+Math.max(-150,Math.min(65,vacancy*.35))-Math.max(0,m.burden-45)*4-(m.burden>=s.params.critical?100:0),-260,300));
 if(migration>=0){for(let age=0;age<101;age++){let w=age<18?.18/18:age<65?.77/47:.05/36;ages[age]+=migration*w}}else{let remove=Math.min(-migration,ages.reduce((a,b)=>a+b,0)*.05);let sum=ages.reduce((a,b)=>a+b,0);for(let age=0;age<101;age++)ages[age]*=(1-remove/sum);migration=-round(remove)}
 s.ages=ages;s.pop=ages.reduce((a,b)=>a+b,0);s.births=births;s.deaths=round(deaths);s.migration=migration;
 const housingNeed=s.pop/householdSize+(fashionDemand*s.housing*.48);
 const scarcity=clamp((housingNeed-s.housing)/s.housing,-.15,.35);
 const wageGrowth=.013+.006*s.port+.005*s.industry+fashionDemand*.055;
 s.income=round(s.income*(1+clamp(wageGrowth,-.02,.08)));
 const supplyResponse=s.housingCompletions/Math.max(1,s.housing)*1.8;
 const publicPressure=s.publicHomes/s.housing*1.25;
 const rentGrowth=clamp(.018+scarcity*.83+fashionDemand*.96-supplyResponse-publicPressure,-.12,.24);
 let marketRent=round(s.rent*(1+rentGrowth));
 if(s.policy==='regulated'){marketRent=Math.min(marketRent,round(s.rent*1.018),round(s.income*s.params.warn/100));if(m.burden>s.params.warn&&vacancy<0)record(s,'Regulación simulada: se protege el alquiler cubierto; sigue faltando oferta.')}
 s.rent=clamp(marketRent,300,4500);
 // Endogenous private response, with construction lag and finite intervention units.
 if(fashionable>0&&scarcity>.015&&s.rent>=950){let count=scarcity>.10&&s.rent>=1250?2:1;
  let candidates=eligibleLocations(s,'private').filter(l=>l.capacity>=24).sort((a,b)=>b.capacity-a.capacity);
  for(const l of candidates.slice(0,count)){s.sites[l.id]={type:'private',status:'building',homes:0,target:l.height};s.projects.push({type:'private',id:l.id,name:l.name+' · iniciativa privada',remaining:2,total:2,homes:l.capacity,target:l.height,cost:0,automatic:true});record(s,'Respuesta de oferta privada: '+l.capacity+' viviendas iniciadas en '+l.name+'.')}
 }
 const n=metrics(s);
 const target=clamp(72+(n.green-50)*.18+(n.pt-35)*.12+(s.frequency-1)*2.1+s.facilities*2-Math.max(0,n.effectiveBurden-38)*.65-Math.max(0,n.pressure-.72)*33+Math.min(5,(n.jobs-2600)*.007),20,98);
 s.happy=clamp(s.happy*.55+target*.45,0,100);
 s.lag.push({happy:s.happy,disposable:Math.max(0,s.income-s.rent)});if(s.lag.length>2)s.lag.shift();
 if(s.turn===s.params.fashionYear)record(s,'Se agotan los cinco años de referencia. Se aproxima demanda externa a La Isleta.');
 if(fashionable===1)record(s,'La Isleta entra en el escenario de barrio de moda.');
 if(n.burden>=s.params.critical)record(s,'Alerta crítica de vivienda: aumenta la salida de residentes.');
 else if(n.burden>=s.params.warn)record(s,'Aviso de vivienda: zona tensionada disponible en la simulación.');
 record(s,'Balance anual: '+(migration>=0?'+':'')+migration+' migrantes; '+births+' nacimientos; '+s.deaths+' defunciones.');
 s.history.push(snapshot(s));return{ok:true,text:'Año '+years(s)+' completado.'}
}
g.CityModel={clamp,round,START_POP,START_HOUSING,zones,lots,stops,lanes,parkBase,actions,defaults,start,years,walk,weightedCoverage,metrics,snapshot,committedTotal,available,eligibleLocations,costFor,preview,build,activatePolicy,advance};
})(typeof window==='undefined'?globalThis:window);
