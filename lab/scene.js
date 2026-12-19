(function(g){
'use strict';
const M=g.CityModel,TAU=Math.PI*2,clamp=M.clamp,R=n=>{let v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)},palette=['#f0e2c4','#e0bda1','#e8d1a7','#f3e7d6','#d6e0d1','#edc3b4','#d8cbb1','#bfc9be','#d5d9d4'];
const tone=(hex,k)=>'#'+[1,3,5].map(i=>clamp(Math.round(parseInt(hex.slice(i,i+2),16)*k),0,255).toString(16).padStart(2,'0')).join('');
const point=(x,y)=>[x,y],rect=(x,y,w,h,a=0)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a)]);
function center(p){return [p.reduce((s,v)=>s+v[0],0)/p.length,p.reduce((s,v)=>s+v[1],0)/p.length]}
function path(points){let size=0;const segments=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len>.01){segments.push({a,b,len,start:size});size+=len}}return{segments,len:size}}
function at(r,d){let t=((d%r.len)+r.len)%r.len,k=r.segments.find(v=>t<v.start+v.len)||r.segments.at(-1),q=(t-k.start)/k.len;return{x:k.a[0]+(k.b[0]-k.a[0])*q,y:k.a[1]+(k.b[1]-k.a[1])*q,a:Math.atan2(k.b[1]-k.a[1],k.b[0]-k.a[0])}}
function mapLots(data){const free=data.blocks.filter(b=>!b.industrial),map=new Map();for(const l of M.lots){let b=free.sort((a,b)=>Math.hypot(a.x-l.rx,a.y-l.ry)-Math.hypot(b.x-l.rx,b.y-l.ry))[0];if(!b)break;map.set(l.id,b);free.splice(free.indexOf(b),1)}return map}
function nearestRoad(data,x,y){let v=[x,y],best=Infinity;for(let r of data.roads)for(let i=1;i<r.points.length;i++){let [ax,ay]=r.points[i-1],[bx,by]=r.points[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),p=[ax+t*dx,ay+t*dy],d=Math.hypot(p[0]-x,p[1]-y);if(d<best){best=d;v=p}}return v}
function normalizeOSM(json){
 const f=[];if(Array.isArray(json.elements)){for(const e of json.elements){if(e.type!=='way'||!e.geometry||e.geometry.length<2)continue;f.push({id:e.id,props:e.tags||{},type:e.geometry[0].lat===e.geometry.at(-1).lat&&e.geometry[0].lon===e.geometry.at(-1).lon?'Polygon':'LineString',coords:e.geometry.map(v=>[v.lon,v.lat])})}}
 else if(json.type==='FeatureCollection'){for(const e of json.features||[]){const geo=e.geometry;if(!geo)continue;const p=e.properties||{};if(geo.type==='Polygon'||geo.type==='LineString')f.push({id:e.id||p.id,props:p,type:geo.type,coords:geo.type==='Polygon'?geo.coordinates[0]:geo.coordinates});else if(geo.type==='MultiPolygon')for(const v of geo.coordinates)f.push({id:e.id,props:p,type:'Polygon',coords:v[0]});else if(geo.type==='MultiLineString')for(const v of geo.coordinates)f.push({id:e.id,props:p,type:'LineString',coords:v})}}
 const valid=f.filter(v=>v.coords.length>=2&&v.coords.every(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=-15.45&&p[0]<=-15.39&&p[1]>=28.13&&p[1]<=28.18));
 if(!valid.length)throw Error('No contiene geometría válida del entorno de La Isleta (WGS84).');
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(let v of valid)for(let [x,y] of v.coords){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}let cos=Math.cos((minY+maxY)/2*Math.PI/180),fac=Math.min(845/((maxX-minX)*cos||.001),505/(maxY-minY||.001));
 const project=([lon,lat])=>[30+(lon-minX)*cos*fac,25+(maxY-lat)*fac];let roads=[],blocks=[],parks=[],water=[];
 for(const a of valid){let t=a.props,p=a.coords.map(project);if(t.highway){roads.push({kind:/motorway|trunk|primary|secondary/.test(t.highway)?'main':/footway|path|pedestrian/.test(t.highway)?'path':'street',points:p,name:t.name});continue}if(a.type!=='Polygon')continue;
  if(t.building&&t.building!=='no'){let [x,y]=center(p);let raw=Number(t['building:levels']),height=Number(String(t.height||'').replace(/\s*m$/,''));let hasLevels=raw>0,hasHeight=height>0;let floors=hasLevels?clamp(raw,1,25):hasHeight?clamp(height/3,1,25):2;blocks.push({x,y,osm:true,name:t.name||t['addr:street']||'Edificio OSM',floors,known:hasLevels||hasHeight,osmId:a.id,buildings:[{x,y,poly:p,floors,w:10,industrial:/industrial|warehouse/.test(t.building)}]})}
  else if(/park|garden|pitch/.test(t.leisure||'')||/grass|recreation_ground/.test(t.landuse||''))parks.push(p);else if(t.natural==='water'||t.water)water.push(p);
 }
 if(!roads.length&&!blocks.length)throw Error('El archivo no contiene calles ni edificios con etiquetas OSM.');
 if(blocks.length>3500)throw Error('El archivo supera 3.500 edificios. Recorta el ámbito piloto.');
 return{source:'OpenStreetMap',bounds:[0,0,905,555],roads,blocks,parks,water,land:[[[0,0],[905,0],[905,555],[0,555]]],osm:true,date:json.osm3s?.timestamp_osm_base||null}
}
function create(cv,getState,onPick,options={}){
 const c=cv.getContext('2d',{alpha:false}),ground=document.createElement('canvas'),build=document.createElement('canvas'),gc=ground.getContext('2d'),bc=build.getContext('2d'),img=new Image();img.src=options.photoUrl||'../game/ortofoto.jpg';
 let data=g.IsletaTrace,lotMap=mapLots(data),routes=[],W=0,H=0,dpr=1,s=1,z=1.26,angle=-.16,pitch=.64,cx=420,cy=263,px=0,py=0,dirty=true,paused=false,clock=0,last=0,mode=null,selected=null,hover=null,photo=false,heights=0,hit=[],projectHits=[],osmPick=null,traffic=!!options.traffic,coverage=false,follow=false;
 const lotById=new Map(M.lots.map(l=>[l.id,l]));
 function setup(){routes=data.roads.filter(r=>r.kind!=='path').map(r=>({...r,route:path(r.points)})).filter(r=>r.route.len>25);dirty=true}
 setup();
 function resize(){if(cv.hidden)return;const r=cv.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;dpr=Math.min(devicePixelRatio||1,1.5);for(let x of [cv,ground,build]){x.width=Math.round(W*dpr);x.height=Math.round(H*dpr)}s=Math.min(W/880,H/470)*z;dirty=true}
 function p(x,y,h=0){let a=x-cx,b=y-cy,co=Math.cos(angle),si=Math.sin(angle);return[W*.5+px+(a*co-b*si)*s,H*.53+py+((a*si+b*co)*pitch-h*(pitch===1?0:.91))*s]}
 function dep(x,y){return (x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle)}
 function coords(poly,h=0){return poly.map(q=>p(q[0],q[1],h))}
 function poly(ctx,pts,fill,stroke,width=1){if(!pts.length)return;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
 function line(ctx,pts,color,width,dash=[]){if(pts.length<2)return;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
 function circle(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(.5,r),0,TAU);ctx.fill()}
 function surface(ctx,shape,fill,stroke){poly(ctx,coords(shape),fill,stroke)}
 function worldLine(ctx,points,color,w,d=[]){line(ctx,coords(points),color,Math.max(.5,w*s),d.map(v=>v*s))}
 function affine(ctx){let co=Math.cos(angle),si=Math.sin(angle);ctx.setTransform(dpr*s*co,dpr*s*pitch*si,-dpr*s*si,dpr*s*pitch*co,dpr*(W*.5+px+s*(-cx*co+cy*si)),dpr*(H*.53+py+s*pitch*(-cx*si-cy*co)))}
 function groundLayer(){
  gc.setTransform(dpr,0,0,dpr,0,0);let bg=gc.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#83bdc5');bg.addColorStop(1,'#347f97');gc.fillStyle=bg;gc.fillRect(0,0,W,H);
  for(let i=0;i<260;i++){let x=R(i+9)*W,y=R(i+300)*H;line(gc,[[x,y],[x+5+R(i+120)*18,y]],'#d6f1e72b',1.1)}
  if(photo&&!data.osm&&img.complete&&img.naturalWidth){affine(gc);gc.drawImage(img,0,0,905,555);gc.setTransform(dpr,0,0,dpr,0,0);return}
  for(let a of data.land){surface(gc,a,'#e7d7b8','#f4e3bf');surface(gc,a,'#dfd2b7')}
  for(let a of data.water||[])surface(gc,a,'#4e9aaf');
  for(let a of data.parks){surface(gc,a,'#93b576','#b7ce98');let [x,y]=center(a);worldLine(gc,[[a[0][0],a[0][1]],[x,y],a[2]],'#e4d6ae',2.2)}
  // Asphalt layers with real bends and distinct pedestrian edges.
  for(let r of data.roads){let width=r.kind==='main'?12:r.kind==='path'?3:4.5;worldLine(gc,r.points,'#f1e7d1',width+2.4)}
  for(let r of data.roads){let width=r.kind==='main'?12:r.kind==='path'?2:4.5;worldLine(gc,r.points,r.kind==='path'?'#d8c7a6':r.kind==='main'?'#596974':'#8c9291',width);if(r.kind==='main')worldLine(gc,r.points,'#dedcd0',.65,[3,4]);}
  if(!data.osm){let st=getState();if(traffic){let pressure=M.metrics(st).pressure,col=pressure<.85?'#78ca8c':pressure<1.02?'#e7c96a':'#d88365';for(let r of data.roads)if(r.kind==='main')worldLine(gc,r.points,col,2.1,[7,4])}if(coverage||mode==='stop'){for(let stop of M.stops)if((coverage&&st.stops.includes(stop.id))||(mode==='stop'&&[selected,hover].includes(stop.id))){let [x,y]=nearestRoad(data,stop.rx,stop.ry),r=180;surface(gc,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]],'#45b5db24','#81d0e5a0')}}if(mode==='park'&&lotMap.has(selected)){let {x,y}=lotMap.get(selected),r=540;surface(gc,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]],'#76c45b1a','#b8e3a8')}for(let lane of M.lanes)if(st.lanes.includes(lane.id)||mode==='lane'){worldLine(gc,lane.points,st.lanes.includes(lane.id)?'#4ebac8':'#c3d58b',2,[5,3])}if(st.underpass){worldLine(gc,[[376,417],[495,405],[533,394]],'#405268',8);worldLine(gc,[[600,379],[650,347],[691,298]],'#405268',8);worldLine(gc,[[376,417],[495,405],[533,394]],'#7ad6df',1.2,[4,3])}
   // Port quay furniture and workshop yards.
   for(let i=0;i<28;i++){let x=600+(i%7)*8,y=494+Math.floor(i/7)*5;surface(gc,rect(x,y,7,3),['#b06856','#448c9c','#cdb078','#7e9388'][i%4])}
  }
 }
 function shadow(ctx,foot,h){poly(ctx,foot.map(([x,y])=>p(x+h*.45,y+h*.34)), '#394f4c27');}
 function prism(ctx,foot,h,col,seed,industrial=false,from=0,ghost=false){
  if(foot.length<3)return;let base=coords(foot,from),roof=coords(foot,h),[x,y]=center(foot);if(Math.max(...roof.map(v=>v[0]))<-30||Math.min(...roof.map(v=>v[0]))>W+30||Math.max(...base.map(v=>v[1]))<-40||Math.min(...roof.map(v=>v[1]))>H+40)return;
  if(pitch!==1){const visible=[];for(let i=0;i<foot.length;i++){let j=(i+1)%foot.length;let a=foot[i],b=foot[j],d=dep((a[0]+b[0])/2,(a[1]+b[1])/2);if(d>=dep(x,y)-.1)visible.push({i,j,d})}visible.sort((a,b)=>a.d-b.d);for(let {i,j} of visible){let a=foot[i],b=foot[j],len=Math.hypot(b[0]-a[0],b[1]-a[1]),edge=(t,z)=>p(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,z);poly(ctx,[base[i],base[j],roof[j],roof[i]],ghost?'#85eea475':tone(col,i%2?.77:.89),ghost?'#d6ffb5':'#4c635b48',.65);
    if(!ghost&&!industrial&&s>1.55&&h>=3){let floors=Math.floor(h/3),n=Math.max(1,Math.floor(len/3.5));for(let f=0;f<floors;f++)for(let u=0;u<n;u++){let a=(u+.22)/n,b=(u+.71)/n,z=f*3+.6;poly(ctx,[edge(a,z),edge(b,z),edge(b,z+1.5),edge(a,z+1.5)],'#405b64');if((seed+u+f)%3===0)line(ctx,[edge(a,z-.18),edge(b,z-.18)],'#f7e9ca',.8*s)}}
    if(ghost)for(let f=from+3;f<h;f+=3)line(ctx,[edge(0,f),edge(1,f)],'#e4ffc4',.6);
  }}
  poly(ctx,roof,ghost?'#84eaa27d':industrial&&h>2.2?'#c4c9bf':tone(col,1.06),ghost?'#e7ffcc':'#f9eed8',.8);
  if(!ghost&&!industrial&&s>1.25&&foot.length===4){let inner=foot.map(([a,b])=>[x+(a-x)*.72,y+(b-y)*.72]);poly(ctx,coords(inner,h+.35),seed%4===0?'#b98465':'#c8c0ab','#efe4cf',.45);if(seed%3===0){const t=inner.map((v,i)=>[x+(v[0]-x)*.5+(i<2?.5:0),y+(v[1]-y)*.38]);poly(ctx,coords(t,h+.55),'#496b7c','#6f929a',.6)}else{let z=coords(rect(x+(foot[0][0]-x)*.45,y+(foot[0][1]-y)*.45,2,2),h+.8);poly(ctx,z,'#efe8d7','#aaab9d',.5)}}
 }
 function tree(ctx,x,y,seed,palm=false){let q=p(x,y),t=p(x,y,palm?7:4),r=(palm?3.9:3.3)*s;circle(ctx,q[0]+2*s,q[1]+s,r,'#506c4a35');line(ctx,[q,t],'#88694b',Math.max(1,s*.6));if(palm){for(let i=0;i<7;i++){let a=i*TAU/7+R(seed);let e=[t[0]+Math.cos(a)*r*1.35,t[1]+Math.sin(a)*r*.9];line(ctx,[t,[(t[0]+e[0])/2,(t[1]+e[1])/2-r*.24],e],i%2?'#669451':'#487a48',Math.max(1,r*.48))}circle(ctx,t[0],t[1],r*.27,'#c7c97b')}else{circle(ctx,t[0],t[1],r,'#648d52');circle(ctx,t[0]-r*.35,t[1]-r*.35,r*.66,'#91b369')}}
 function staticLayer(){
  bc.setTransform(dpr,0,0,dpr,0,0);bc.clearRect(0,0,W,H);hit=[];projectHits=[];let st=getState(),items=[],rev=new Map([...lotMap].map(([id,b])=>[b,id])),seed=0,eligibleIds=new Set(mode&&!data.osm?M.eligibleLocations(st,mode).map(v=>v.id):[]),outlines=[];
  for(let b of data.blocks){let id=rev.get(b),l=lotById.get(id),site=id&&st.sites[id],project=id&&st.projects.find(v=>v.id===id),eligible=eligibleIds.has(id);let blockH=0;
   for(let f of b.buildings){let h=(l?l.current:f.floors||2)*3,fp=f.poly,col=palette[(seed++)%palette.length],key=seed;if(site?.type==='park'||site?.type==='facility'){if(site.status==='complete'){if(site.type==='park'){surface(bc,fp,'#83b365','#e0e9b9');items.push({type:'tree',x:f.x,y:f.y,seed:key,palm:key%3===0})}else{items.push({type:'box',x:f.x,y:f.y,fp,h:6,col:'#e7d9bd',seed:key})}continue}else{h=.8;col='#b4a07d'}}
    else if(site){h=(site.target||l.current)*3;if(project)h=(l.current+(site.target-l.current)*(1-project.remaining/project.total))*3;col=site.type==='public'?'#d9e7da':'#f4d0a6'}
    blockH=Math.max(blockH,h);shadow(bc,fp,h);items.push({type:'box',x:f.x,y:f.y,fp,h,col,seed:key,industrial:f.industrial});
    if(eligible&&(mode==='private'||mode==='public')){let target=(mode==='private'&&selected===id?(heights||l.height):mode==='public'?Math.min(l.height,l.current+2):l.height)*3;if(target>h){items.push({type:'ghost',x:f.x,y:f.y,fp,h:target,from:h});let q=p(f.x,f.y,target);hit.push({id,b,x:q[0],y:q[1],r:Math.max(7,4.5*s),marker:false,polygon:coords(fp,target)})}}
    if(id){let q=p(f.x,f.y,h);hit.push({id,b,x:q[0],y:q[1],r:Math.max(7,4.5*s),marker:false,polygon:coords(fp,h)});if(mode&&[selected,hover].includes(id)||eligible)outlines.push({fp,h,id,eligible})}
   }
   if(id||data.osm){let q=p(b.x,b.y,blockH+1);hit.push({id:id||'osm-'+b.osmId,b,x:q[0],y:q[1],r:Math.max(9,8*s)})}
   if(project){let q=p(b.x,b.y,blockH+10);projectHits.push({id,project,b,x:q[0],y:q[1]})}
  }
  for(let i=0;i<data.parks.length;i++){let a=data.parks[i],[x,y]=center(a);for(let j=0;j<5;j++){let v=a[j%a.length];items.push({type:'tree',x:x+(v[0]-x)*.6,y:y+(v[1]-y)*.6,seed:i*5+j,palm:j%2===0})}}
  if(!data.osm){for(let [x,y,r] of [[654,283,7],[675,287,8],[665,310,7],[654,373,8],[677,377,9],[652,401,8],[674,408,8],[690,423,7],[641,425,5],[688,353,7],[701,229,6],[699,207,6]]){let fp=Array.from({length:18},(_,i)=>[x+r*Math.cos(i*TAU/18),y+r*Math.sin(i*TAU/18)]);shadow(bc,fp,7);items.push({type:'box',x,y,fp,h:7,col:'#e7ece8',seed:15,industrial:true})}
   for(let j=0;j<20;j++){let x=795+(j%5)*8+(Math.floor(j/5)*4),y=330+Math.floor(j/5)*9;let fp=rect(x,y,6,3,.68);items.push({type:'box',x,y,fp,h:2.6,col:['#b56553','#8ca1a1','#c4a364','#6d8d85'][j%4],seed:j,industrial:false})}
   for(let j=0;j<12;j++){let x=520+j*11,y=473,fp=rect(x,y,8,3);items.push({type:'box',x,y,fp,h:2.5,col:['#c06c56','#789b9e','#dab778'][j%3],seed:j,industrial:false})}
  }
  items.sort((a,b)=>dep(a.x,a.y)-dep(b.x,b.y));for(let item of items){if(item.type==='tree')tree(bc,item.x,item.y,item.seed,item.palm);else prism(bc,item.fp,item.h,item.col||'#8bdc9a',item.seed||0,item.industrial,item.from||0,item.type==='ghost')}
  for(let {fp,h,id,eligible} of outlines){let top=eligible&&(mode==='private'||mode==='public')?(mode==='public'?Math.min(lotById.get(id).height,lotById.get(id).current+2):id===selected?(heights||lotById.get(id).height):lotById.get(id).height)*3:h;poly(bc,coords(fp,Math.max(h,top)+.2),mode==='park'&&eligible?'#8fdb8550':null,eligible?id===selected||id===hover?'#f7f9ae':'#a2e8b3':'#e89788',id===selected||id===hover?1.8:.65)}
  if(!data.osm){for(let stop of M.stops){if(!st.stops.includes(stop.id)&&mode!=='stop')continue;let [x,y]=nearestRoad(data,stop.rx,stop.ry),q=p(x,y,2);circle(bc,...q,Math.max(4,s*2.7),st.stops.includes(stop.id)?'#2a6f9c':'#d9ef9a');if(mode==='stop'){hit.push({id:stop.id,x:q[0],y:q[1],r:15});}}
   if(mode==='lane')for(let l of M.lanes){let q=p(l.rx,l.ry,2);hit.push({id:l.id,x:q[0],y:q[1],r:20,points:coords(l.points)});circle(bc,...q,6,'#a9d77c')}
   if(['port','industry','underpass'].includes(mode)){let v=mode==='port'?[690,487]:mode==='industry'?[695,100]:[565,392],q=p(...v,8);circle(bc,...q,9,'#a9d77c');hit.push({id:'global',x:q[0],y:q[1],r:19})}
  }
 }
 function vehicle(ctx,x,y,a,bus,seed){let w=bus?2.45:1.75,l=bus?6:3.6,fp=rect(x,y,l,w,a),col=bus?'#eec35e':['#ecf0ea','#b84f46','#4c7f95','#5c6e71','#d4a556'][seed%5];shadow(ctx,fp,1.3);prism(ctx,fp,bus?2.1:1.25,col,seed,true);let q=p(x+Math.cos(a)*l*.26,y+Math.sin(a)*l*.26,bus?2.2:1.3);circle(ctx,...q,Math.max(.6,s*.38),'#406476')}
 function animate(t){
  if(!W||!H)return;let dt=Math.min(.06,(t-last)/1000||0);if(t-last<29&&!dirty)return;last=t;if(!paused)clock+=dt;
  if(follow&&!paused&&!data.osm){let i=routes.findIndex(r=>r.kind==='main');if(i>=0){let r=routes[i],flow=clamp(M.metrics(getState()).pressure,.5,1.7),v=at(r.route,clock*13/flow+R(i)*r.route.len);cx+=(v.x-cx)*.10;cy+=(v.y-cy)*.10;dirty=true}}
  if(dirty){groundLayer();staticLayer();drawMini();dirty=false}
  c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(ground,0,0,W,H);let m=M.metrics(getState()),flow=clamp(m.pressure,.5,1.7);
  for(let i=0;i<routes.length;i++){let r=routes[i],main=r.kind==='main',n=Math.min(main?12:4,Math.max(1,Math.round(r.route.len/(main?38:55)*flow)));for(let j=0;j<n;j++){let v=at(r.route,clock*(main?13:7)/flow+j*r.route.len/n+R(i)*r.route.len),off=main?3.2:1.3;vehicle(c,v.x-Math.sin(v.a)*off,v.y+Math.cos(v.a)*off,v.a,main&&j===0&&i%3===0,i+j)}
   if(!main&&i%2===0){let v=at(r.route,clock*2.6+R(i+45)*r.route.len),off=4;let x=v.x-Math.sin(v.a)*off,y=v.y+Math.cos(v.a)*off,q=p(x,y,1.4);line(c,[p(x,y),q],i%3?'#da8657':'#4c7e9d',Math.max(1,1.2*s));circle(c,...p(x,y,2),Math.max(.7,.5*s),'#e9bf96')}
  }
  if(!data.osm&&!photo){let bx=594+Math.sin(clock*.045)*15,by=525,ship=rect(bx,by,24,8,.03);shadow(c,ship,2);prism(c,ship,2,'#326a7c',6);prism(c,rect(bx-7,by,6,6),4,'#e9eadb',2);for(let i=0;i<5;i++)poly(c,coords(rect(bx-1+i*3,by,2.4,4),2.3),['#cc7a5a','#c1aa75','#719998'][i%3]);}
  c.drawImage(build,0,0,W,H);
  for(let {project,b,x,y} of projectHits){let r=11,progress=1-project.remaining/project.total,q=p(b.x,b.y,12),head=p(b.x+Math.cos(clock*.7)*8,b.y+Math.sin(clock*.7)*8,17);line(c,[p(b.x,b.y),p(b.x,b.y,17),head],'#dba73e',2);line(c,[head,[head[0],head[1]+4+2*Math.sin(clock)]],'#635241',1);circle(c,x,y,r,'#173541');c.beginPath();c.arc(x,y,r-2,-Math.PI/2,-Math.PI/2+TAU*Math.max(.04,progress));c.strokeStyle='#f6d077';c.lineWidth=3;c.stroke();c.fillStyle='white';c.font='bold 8px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(Math.round(progress*100)+'%',x,y)}
  if(!data.osm){for(let [name,x,y] of [['LA ISLETA',262,89],['EL SEBADAL',725,115],['BELÉN MARÍA',565,392],['PUERTO',625,513]]){let q=p(x,y,6);if(q[0]<20||q[0]>W-20||q[1]<40||q[1]>H-40)continue;c.font='bold 11px system-ui';let width=c.measureText(name).width+14;c.fillStyle='#1c4149c4';c.beginPath();c.roundRect(q[0]-width/2,q[1]-9,width,18,4);c.fill();c.fillStyle='#fff7e2';c.textAlign='center';c.textBaseline='middle';c.fillText(name,...q)}}
  if(selected){let v=hit.find(q=>q.id===selected&&q.marker!==false)||hit.find(q=>q.id===selected);if(v){circle(c,v.x,v.y,8,'#193b43');c.strokeStyle='#f1edab';c.lineWidth=2;c.beginPath();c.arc(v.x,v.y,12,0,TAU);c.stroke();circle(c,v.x,v.y,3,'#ecf6c6')}}
 }
 function drawMini(){const mini=options.mini;if(!mini||!mini.width||!mini.height)return;let ctx=mini.getContext('2d'),sx=mini.width/905,sy=mini.height/555;ctx.setTransform(sx,0,0,sy,0,0);ctx.fillStyle='#75adbd';ctx.fillRect(0,0,905,555);for(let a of data.land)poly(ctx,a,'#ded1b2');for(let a of data.parks)poly(ctx,a,'#91ba79');for(let b of data.blocks)for(let f of b.buildings)poly(ctx,f.poly,'#9b9e8e');for(let r of data.roads)line(ctx,r.points,r.kind==='main'?'#6a7b80':'#e8e2d0',r.kind==='main'?7:3);let co=Math.cos(angle),si=Math.sin(angle),worldX=cx-px/s*co-py/(s*pitch)*si,worldY=cy+px/s*si-py/(s*pitch)*co;circle(ctx,worldX,worldY,12,'#ffc779');ctx.strokeStyle='#fff5cf';ctx.lineWidth=5;ctx.strokeRect(worldX-W/(s*2),worldY-H/(s*pitch*2),W/s,H/(s*pitch));ctx.setTransform(1,0,0,1,0,0)}
 function frame(t){if(cv.hidden){last=t}else if(!paused||dirty)animate(t);requestAnimationFrame(frame)}
 function inside(poly,x,y){let v=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])v=!v}return v}
 function distance(q,x,y){if(q.polygon&&inside(q.polygon,x,y))return 0;if(q.points)return Math.min(...q.points.slice(1).map((b,i)=>{let a=q.points[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}));return Math.hypot(x-q.x,y-q.y)}
 function pickAt(x,y){let candidates=(data.osm?hit:mode==='stop'||mode==='lane'||['port','industry','underpass'].includes(mode)?hit.filter(q=>!q.id.startsWith('L')):hit).map(q=>({...q,d:distance(q,x,y)})).filter(q=>q.d<q.r+4).sort((a,b)=>a.d-b.d);let project=projectHits.map(q=>({...q,d:Math.hypot(x-q.x,y-q.y)})).filter(q=>q.d<15).sort((a,b)=>a.d-b.d)[0];return project||candidates[0]}
 function manual(){if(follow){follow=false;options.onManual?.()}}
 function zoomAt(f,a,b,x,y){manual();let old=z;z=clamp(z*f,.65,8);let r=z/old;px=x-W*.5-(a-W*.5-px)*r;py=y-H*.53-(b-H*.53-py)*r;resize()}
 MapGestures.bind(cv,{start(){manual();options.onLeave?.();cv.classList.add('dragging')},end(){cv.classList.remove('dragging')},pan(dx,dy){px+=dx;py+=dy;dirty=true},zoom:zoomAt,tap(x,y,type){let v=pickAt(x,y);if(v)onPick(v.id,v.b,v.project,x,y,type);else options.onLeave?.()},hover(x,y){const v=pickAt(x,y);cv.style.cursor=v?'pointer':'grab';let id=v?.id;if(id!==hover){hover=id;if(mode)dirty=true}options.onHover?.(v,x,y)},leave(){hover=null;dirty=true;options.onLeave?.()}});
 if(options.mini)options.mini.addEventListener('click',e=>{manual();let r=options.mini.getBoundingClientRect();cx=(e.clientX-r.left)/r.width*905;cy=(e.clientY-r.top)/r.height*555;px=py=0;dirty=true});
 new ResizeObserver(resize).observe(cv);img.onload=()=>dirty=true;resize();requestAnimationFrame(frame);
 return{resize,toggleTraffic(){traffic=!traffic;dirty=true;return traffic},toggleCoverage(){coverage=!coverage;dirty=true;return coverage},toggleFollow(){follow=!follow;if(follow){z=Math.max(z,2.2);px=py=0;resize()}dirty=true;return follow},recenter(){manual();cx=420;cy=263;px=py=0;angle=-.16;z=1.26;resize()},setSelection(m,id,h){mode=m;selected=id;heights=h;dirty=true},invalidate(){dirty=true},setPaused(v){paused=v;dirty=true},zoom(f){zoomAt(f,W/2,H/2,W/2,H/2)},rotate(){manual();angle+=Math.PI/8;dirty=true},top(){manual();pitch=pitch===1?.68:1;dirty=true;return pitch===1},photo(){if(data.osm)return false;photo=!photo;dirty=true;return photo},focus(x,y,zoom=2){cx=x;cy=y;px=py=0;z=zoom;resize()},load(d){data=d;lotMap=d.osm?new Map():mapLots(d);mode=selected=null;photo=false;setup();cx=d.osm?450:420;cy=d.osm?280:263;px=py=0;z=d.osm?1.12:1.26;resize()},get data(){return data},get lotMap(){return lotMap}};
}
g.IsletaScene={create,normalizeOSM,mapLots,nearestRoad};
})(window);
