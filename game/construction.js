(function(g){
'use strict';
const M=g.CityModel,clamp=M.clamp;
// The two views share the same 76 block IDs and geometric anchors.
const traced=g.IsletaScene&&g.IsletaTrace?g.IsletaScene.mapLots(g.IsletaTrace):null;
const lots=M.lots.map(l=>{let b=traced?.get(l.id);if(!b)return l;let footprints=b.buildings.map(f=>f.poly),pts=footprints.flat();if(!pts.length)return l;let xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return {...l,rx:b.x,ry:b.y,rw:Math.max(...xs)-Math.min(...xs),rd:Math.max(...ys)-Math.min(...ys),footprints}});
const stops=M.stops.map(l=>{if(!traced)return l;let [rx,ry]=g.IsletaScene.nearestRoad(g.IsletaTrace,l.rx,l.ry);return {...l,rx,ry}});

function create(canvas,getState,onPick,tooltip,heights){
 const c=canvas.getContext('2d'),im=new Image();im.src='game/ortofoto.jpg';let forecastCache=new Map();let w=0,h=0,dpr=1,scale=1,zoom=1,ox=0,oy=0,panX=0,panY=0,mode=null,selected=null,hover=null,drag=null,paused=false,clock=0,last=0,dirty=true;
 function resize(){if(canvas.hidden)return;let r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);let compact=document.body?.classList.contains('compact')&&w>h;scale=Math.min(w/(compact?790:905),h/(compact?450:555))*zoom;ox=(w-905*scale)/2+panX;oy=(h-555*scale)/2+panY;dirty=true}
 function p(x,y,z=0){return[ox+x*scale+z*.22*scale,oy+y*scale-z*.78*scale]}
 function poly(q,fill,stroke,width=1){c.beginPath();q.forEach((v,i)=>{let pt=p(...v);i?c.lineTo(...pt):c.moveTo(...pt)});c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 function rect(l,z=0){let a=l.rw/2,b=l.rd/2;return [[l.rx-a,l.ry-b,z],[l.rx+a,l.ry-b,z],[l.rx+a,l.ry+b,z],[l.rx-a,l.ry+b,z]]}
 function shapes(l,z=0){return l.footprints?l.footprints.map(fp=>fp.map(([x,y])=>[x,y,z])):[rect(l,z)]}
 function outline(l,z,fill,stroke,width=1){for(let fp of shapes(l,z))poly(fp,fill,stroke,width)}
 function cuboid(l,bottom,top,fill,stroke){let bases=shapes(l,bottom),roofs=shapes(l,top);for(let n=0;n<bases.length;n++){let base=bases[n],roof=roofs[n];for(let i=0;i<base.length;i++){let j=(i+1)%base.length;if(base[j][0]<base[i][0]||base[j][1]>base[i][1])poly([base[i],base[j],roof[j],roof[i]],fill,stroke)}poly(roof,fill,stroke)}}
 function ring(x,y,pct){let q=p(x,y),r=Math.max(9,12*scale);c.fillStyle='#153144e8';c.beginPath();c.arc(q[0],q[1],r,0,Math.PI*2);c.fill();c.strokeStyle='#e3eddd53';c.lineWidth=3;c.beginPath();c.arc(q[0],q[1],r-2,0,Math.PI*2);c.stroke();c.strokeStyle='#ffcb66';c.beginPath();c.arc(q[0],q[1],r-2,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.06,pct));c.stroke();if(!paused&&pct<1){c.strokeStyle='#f9efa5';c.lineWidth=1.5;c.beginPath();c.arc(q[0],q[1],r+2,clock*2,clock*2+.8);c.stroke()}c.font='bold '+Math.max(8,9*scale)+'px system-ui';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(Math.round(pct*100)+'%',q[0],q[1])}
 function render(){if(!w||!h||canvas.hidden)return;const s=getState();c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#102f3c';c.fillRect(0,0,w,h);if(im.complete&&im.naturalWidth)c.drawImage(im,ox,oy,905*scale,555*scale);
 c.fillStyle='#091e2918';c.fillRect(ox,oy,905*scale,555*scale);const possible=new Set(mode?M.eligibleLocations(s,mode).map(x=>x.id):[]);
 for(const l of lots){const assignment=s.sites[l.id],project=s.projects.find(x=>x.id===l.id),allowed=possible.has(l.id),active=selected===l.id||hover===l.id;let base=rect(l,0);
  outline(l,0,assignment?'#d6a64b45':mode&&allowed?'#9ae66b24':'#213f4d15',active?'#f4f9bd':mode&&allowed?'#c2ffb5a0':'#bde3e47a',active?2:1);
  if(assignment){if(assignment.type==='park'&&assignment.status==='complete'){outline(l,0,'#438d46b8','#b0e98f');for(let i=0;i<5;i++){let q=p(l.rx-6+(i%3)*6,l.ry-4+Math.floor(i/3)*8,2);c.fillStyle='#8fd15b';c.beginPath();c.arc(q[0],q[1],Math.max(2,3*scale),0,Math.PI*2);c.fill()}}
   else{const current=l.current*4.5;let top=(assignment.target||l.current)*4.5;if(project)top=current+(top-current)*(1-project.remaining/project.total);cuboid(l,0,Math.max(current,top),assignment.status==='building'?'#d6a758a9':'#e5e3cda9','#fff1c1');if(project){ring(l.rx,l.ry,1-project.remaining/project.total)}}
   continue;
  }
  if(mode==='private'||mode==='public'){
   cuboid(l,0,l.current*4.5,'#e5f1ee44','#d5edeb91');
   let target=l.height;if(selected===l.id&&mode==='private')target=Number(heights())||target;if(mode==='public')target=Math.min(l.height,l.current+2);
   if(allowed){cuboid(l,l.current*4.5,target*4.5,active?'#87ed76a8':'#90eab94c',active?'#f2ffc5':'#b3f3c6b0');for(let f=l.current+1;f<target;f++)outline(l,f*4.5,null,'#b5f4c57f',.7)}
   else if(active)cuboid(l,l.current*4.5,l.height*4.5,'#e8656666','#fec2a6');
  }else if(active){outline(l,0,allowed?'#8deb7d8f':'#e966597d',allowed?'#d6ffa9':'#ffb1a2',2)}
 }
 for(const lane of M.lanes){const active=(s.lanes||[]).includes(lane.id),available=mode==='lane'&&!active,marked=lane.id===selected||lane.id===hover;if(!active&&!available)continue;let pts=lane.points.map(q=>p(...q));c.beginPath();pts.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.lineWidth=marked?6:active?4:3;c.lineJoin='round';c.lineCap='round';c.strokeStyle=active?'#54dbec':marked?'#aaf58a':'#d6f1a4';c.setLineDash(active?[]:[7,5]);c.stroke();c.setLineDash([]);}
 const occupied=stops.filter(st=>s.stops.includes(st.id)),stopsToDraw=mode==='stop'?stops:occupied;
 if(mode==='stop'){let a=stopsToDraw.find(st=>st.id===selected||st.id===hover);if(a){let r=400/(500/225);poly([[a.rx-r,a.ry],[a.rx,a.ry-r],[a.rx+r,a.ry],[a.rx,a.ry+r]],'#57bfeb44','#8de6ff',1.8)}}
 for(let st of stopsToDraw){let q=p(st.rx,st.ry),active=st.id===selected||st.id===hover;c.fillStyle=s.stops.includes(st.id)?'#286ea7':active?'#b8f58f':'#ecf6e8';c.strokeStyle='#103648';c.lineWidth=1.3;c.beginPath();c.roundRect(q[0]-5,q[1]-5,10,10,2);c.fill();c.stroke();c.fillStyle=s.stops.includes(st.id)?'#fff':'#274c53';c.font='bold 8px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('B',q[0],q[1])}
 if(mode==='park'&&selected){let l=lots.find(x=>x.id===selected);if(l){let r=1200/(500/225);poly([[l.rx-r,l.ry],[l.rx,l.ry-r],[l.rx+r,l.ry],[l.rx,l.ry+r]],'#79c66c25','#cbed9b',1.5)}}
 const m=M.metrics(s);if(s.underpass){c.save();c.lineWidth=Math.max(2,4*scale);c.strokeStyle='#7edbe7';c.setLineDash([6,4]);c.beginPath();let a=p(360,429),b=p(565,392),cc=p(695,320);c.moveTo(...a);c.lineTo(...b);c.lineTo(...cc);c.stroke();c.restore()}
 if(mode&&M.actions[mode].kind==='global'){let q=M.eligibleLocations(s,mode)[0];if(q){let pos=mode==='port'?[740,480]:mode==='industry'?[680,120]:[565,392],v=p(...pos);c.fillStyle='#9deb7a';c.strokeStyle='#f4ffd3';c.lineWidth=2;c.beginPath();c.arc(v[0],v[1],10,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#123948';c.font='bold 13px system-ui';c.textAlign='center';c.fillText('+',v[0],v[1]+4)}}
 // Minimal legend, readable while planning.
 if(!document.body?.classList.contains('compact')){c.fillStyle='#0d2639d9';c.fillRect(12,Math.max(55,h-50),Math.min(w-24,440),30);c.font='11px system-ui';c.textAlign='left';c.fillStyle='#e6f4f0';c.fillText('▧ Altura existente    ▩ Volumen ampliable    ◉ Obra en curso',20,Math.max(70,h-31));}
 }
 function spotAt(x,y,touch=false){const s=getState();if(mode&&M.actions[mode].kind==='global'){let pos=mode==='port'?[740,480]:mode==='industry'?[680,120]:[565,392],q=p(...pos);if(Math.hypot(x-q[0],y-q[1])<(touch?28:22))return {id:'global',name:M.eligibleLocations(s,mode)[0]?.name||'Actuación'};}
  let candidates=mode==='stop'?stops:mode==='lane'?M.lanes:lots;
  function distance(l){if(mode==='lane'&&l.points){let pts=l.points.map(q=>p(...q));return Math.min(...pts.slice(1).map((b,i)=>{let a=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}))}
   let z=mode==='private'||mode==='public'?(l.current||0)*4.5:0,q=p(l.rx,l.ry,z),d=Math.hypot(x-q[0],y-q[1]);if(l.footprints)for(let f of l.footprints){let a=p(f.reduce((n,v)=>n+v[0],0)/f.length,f.reduce((n,v)=>n+v[1],0)/f.length,z);d=Math.min(d,Math.hypot(x-a[0],y-a[1]))}return d}
  let ranked=candidates.map(l=>({l,d:distance(l)})).filter(v=>v.d<Math.max(touch?17:9,(v.l.rw||14)*scale*.72)).sort((a,b)=>a.d-b.d);return ranked[0]?.l
 }
 function showTip(l,x,y,touch=false){const s=getState(),a=s.sites[l.id],pr=s.projects.find(p=>p.id===l.id);const parts=[l.name];
  if(l.current){parts.push('Altura actual: '+l.current+' plantas · máxima: '+l.height+' (supuestos)');if(l.open)parts.push('Solar disponible en el escenario.');}
  if(pr){parts.push('En construcción · '+(pr.total-pr.remaining)+'/'+pr.total+' años');parts.push('Coste municipal: '+pr.cost.toFixed(2).replace('.',',')+' M€');parts.push('Entrega prevista: '+(M.years(s)+pr.remaining));if(pr.homes){parts.push('+'+pr.homes+' viviendas · altura '+pr.target+' plantas');parts.push('Alivio de la presión inmobiliaria; más demanda de movilidad si llegan habitantes.')}else{parts.push(M.actions[pr.type].name+' · '+(pr.demolish||0)+' viviendas reconvertidas');parts.push(pr.type==='park'?'Mejora acceso al verde y satisfacción.':'Mejora servicios de proximidad y empleo.');}let cacheKey=s.turn+'|'+s.cash+'|'+s.frequency+'|'+s.policy+'|'+pr.id+'|'+s.projects.length;let forecast=forecastCache.get(cacheKey);if(!forecast){let base=JSON.parse(JSON.stringify(s)),withProject=JSON.parse(JSON.stringify(s));base.projects=base.projects.filter(p=>p.id!==l.id);delete base.sites[l.id];for(let i=0;i<pr.remaining;i++){if(!M.advance(base).ok||!M.advance(withProject).ok)break;}let dH=withProject.happy-base.happy,dT=M.metrics(withProject).flow-M.metrics(base).flow;forecast='Escenario al completar: '+(dH>=0?'+':'')+dH.toFixed(1)+' pts satisfacción; '+(dT>=0?'+':'')+Math.round(dT)+' veh/día.';forecastCache.set(cacheKey,forecast);}parts.push(forecast)}
  else if(a){parts.push('Actuación completada: '+M.actions[a.type].name);if(a.homes)parts.push('+'+a.homes+' viviendas.');}
  else if(mode){let pre=M.preview(s,mode,l.id,heights());parts.push(pre.ok?'Disponible':'No disponible');parts.push(pre.text)}
  MapGestures.showTip(tooltip,parts,x,y,w,h,touch);
 }
 function frame(t){let dt=Math.min(.07,(t-last)/1000||0);if(!dirty&&t-last<31){requestAnimationFrame(frame);return}last=t;if(!paused&&!canvas.hidden){clock+=dt;if(getState().projects.length)dirty=true}if(dirty&&!canvas.hidden){render();dirty=false}requestAnimationFrame(frame)}
 function zoomAt(f,x,y,nx,ny){let old=zoom;zoom=clamp(zoom*f,.65,4);let r=zoom/old;panX=nx-w/2-(x-w/2-panX)*r;panY=ny-h/2-(y-h/2-panY)*r;resize()}
 MapGestures.bind(canvas,{
  start(){hover=null;MapGestures.hideTip(tooltip);canvas.classList.add('dragging');dirty=true},end(){canvas.classList.remove('dragging')},
  pan(dx,dy){panX+=dx;panY+=dy;ox+=dx;oy+=dy;dirty=true},zoom:zoomAt,
  tap(x,y,type){let touch=type!=='mouse',l=spotAt(x,y,touch);if(!l){hover=null;MapGestures.hideTip(tooltip);dirty=true;return}hover=l.id;dirty=true;if(mode&&M.eligibleLocations(getState(),mode).some(v=>v.id===l.id)){MapGestures.hideTip(tooltip);onPick(l.id)}else showTip(l,x,y,touch)},
  hover(x,y){let l=spotAt(x,y);if(l?.id!==hover){hover=l?.id;dirty=true}canvas.style.cursor=l?'pointer':'grab';if(l)showTip(l,x,y);else if(!tooltip.classList.contains('touch-tip'))MapGestures.hideTip(tooltip)},
  leave(){hover=null;if(!tooltip.classList.contains('touch-tip'))MapGestures.hideTip(tooltip);dirty=true}
 });
 new ResizeObserver(resize).observe(canvas);resize();im.onload=()=>{dirty=true};requestAnimationFrame(frame);
 return{setSelection(m,id){mode=m;selected=id;dirty=true},setPaused(v){paused=v;dirty=true},invalidate(){dirty=true;forecastCache.clear()},resize,zoom(v){zoom=clamp(zoom*v,.65,4);resize()},recenter(){zoom=1;panX=panY=0;resize()}};
}
g.ConstructionMap={create};
})(window);
