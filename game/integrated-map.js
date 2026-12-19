(function(g){
'use strict';
const M=g.CityModel;
function create(canvas,mini,getState,pick){
 const tip=document.getElementById('inspection'),cache=new Map();let mode=null,heights=0;
 function hide(){MapGestures.hideTip(tip)}
 function inspect(id,x,y,touch=false){const state=getState(),loc=[...M.lots,...M.stops,...M.lanes].find(l=>l.id===id),project=state.projects.find(p=>p.id===id),site=state.sites[id];if(!loc&&!project&&!site&&id!=='global'){hide();return}let parts=[loc?.name||M.actions[project?.type||mode]?.name||'Actuación'];
  if(loc?.current!=null)parts.push('Altura actual: '+(site?.status==='complete'&&site.target?site.target:loc.current)+' plantas · Máxima: '+loc.height+' (supuestos)');
  if(project){parts.push('En construcción · '+(project.total-project.remaining)+'/'+project.total+' años','Coste: '+project.cost.toFixed(2).replace('.',',')+' M€','Entrega prevista: '+(M.years(state)+project.remaining));if(project.homes)parts.push('+'+project.homes+' viviendas · '+project.target+' plantas');let k=state.turn+'|'+state.cash+'|'+state.frequency+'|'+state.policy+'|'+id+'|'+state.projects.length;if(!cache.has(k)){let base=JSON.parse(JSON.stringify(state)),withProject=JSON.parse(JSON.stringify(state));base.projects=base.projects.filter(p=>p.id!==id);delete base.sites[id];let ok=true;for(let i=0;i<project.remaining;i++){if(!M.advance(base).ok||!M.advance(withProject).ok){ok=false;break}}let dh=withProject.happy-base.happy,dt=M.metrics(withProject).flow-M.metrics(base).flow;cache.set(k,ok?'Escenario al completar: '+(dh>=0?'+':'')+dh.toFixed(1)+' pts satisfacción; '+(dt>=0?'+':'')+Math.round(dt)+' veh/día.':'Previsión no disponible en este escenario.')}parts.push(cache.get(k))}
  else if(site){parts.push('Actuación completada: '+M.actions[site.type].name);if(site.homes)parts.push('+'+site.homes+' viviendas')}
  else if(mode){let pre=M.preview(state,mode,id,heights);parts.push(pre.ok?'Disponible':'No disponible',pre.text)}
  let r=canvas.getBoundingClientRect();MapGestures.showTip(tip,parts,x,y,r.width,r.height,touch);
 }
 const scene=IsletaScene.create(canvas,getState,(id,b,project,x,y,type)=>{if(!project&&mode&&M.eligibleLocations(getState(),mode).some(l=>l.id===id)){hide();pick(id)}else inspect(id,x,y,type!=='mouse')},{photoUrl:'game/ortofoto.jpg',mini,traffic:true,onManual(){document.getElementById('follow').classList.remove('active')},onHover(v,x,y){if(v)inspect(v.id,x,y);else if(!tip.classList.contains('touch-tip'))hide()},onLeave(){if(!tip.classList.contains('touch-tip'))hide()}});
 return{...scene,toggleTop:scene.top,setSelection(m,id,h){mode=m;heights=h;scene.setSelection(m,id,h)},invalidate(){cache.clear();scene.invalidate()}};
}
g.CityMap={create};
})(window);
