(function(g){
'use strict';
const M=g.CityModel,PI=Math.PI,TAU=PI*2;
const palette=['#e8d5b9','#d9a787','#e4c4a0','#f0e2d0','#dabba0','#c8b7a3','#e5b09b'];
const carColors=['#e8edf2','#e1b44d','#b44c39','#315978','#53636b','#f3eee1','#243d52'];
const rnd=n=>{let r=Math.sin(n*147.32+19.2)*49763.1;return r-Math.floor(r)};
const shade=(hex,k)=>{let v=hex.replace('#','');if(v.length!==6)return hex;return '#'+[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(v.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('')};
const arc=(cx,cy,r,a,b,n=40)=>Array.from({length:n+1},(_,i)=>[cx+r*Math.cos(a+(b-a)*i/n),cy+r*Math.sin(a+(b-a)*i/n)]);
const loop=arc(600,435,62,0,TAU);
const ways=[
 [[-50,435],[538,435]],[[662,435],[1190,435]],[[600,-50],[600,373]],[[600,497],[600,855]],
 ...[35,145,255,365,475].map(x=>[[x,-20],[x,400]]),
 ...[20,115,210,305,400].map(y=>[[0,y],[475,y]]),
 [[475,115],[600,115]],[[475,305],[600,305]],
 ...[735,855,975,1095].map(x=>[[x,15],[x,400]]),...[45,150,255,350].map(y=>[[620,y],[1130,y]]),
 [[600,590],[1130,590]],[[660,700],[1130,700]],[[730,510],[730,790]],[[890,510],[890,790]],[[1050,510],[1050,790]],[[40,498],[535,498]]
];
function pathFrom(points){let d=0;let segments=points.slice(1).map((b,i)=>{let a=points[i],len=Math.hypot(a[0]-b[0],a[1]-b[1]);let seg={a,b,start:d,len};d+=len;return seg});return{segments,len:d}}
function sample(path,t){let d=((t%1+1)%1)*path.len,p=path.segments.find(v=>d<=v.start+v.len)||path.segments.at(-1),q=(d-p.start)/p.len;return{x:p.a[0]+(p.b[0]-p.a[0])*q,y:p.a[1]+(p.b[1]-p.a[1])*q,a:Math.atan2(p.b[1]-p.a[1],p.b[0]-p.a[0])}}
const route=(...p)=>pathFrom(p.flatMap(v=>Array.isArray(v[0])?v:[v]));
const surfaceRoutes=[
 route([-65,425],arc(600,435,62,PI,TAU),[1210,425]),
 route([1210,445],arc(600,435,62,0,PI),[-65,445]),
 route([590,-45],arc(600,435,62,1.5*PI,PI),[-65,445]),
 route([-65,445],arc(600,435,62,PI,PI/2),[610,850]),
 route([610,850],arc(600,435,62,PI/2,PI),[-65,425]),
 route([610,-50],arc(600,435,62,1.5*PI,TAU),[1210,445]),
 route([1210,425],arc(600,435,62,0,-1.5*PI),[590,-50])];
const underRoutes=[route([-65,426],[1210,426]),route([1210,444],[-65,444])];
const localRoutes=[route([35,20],[475,20],[475,400],[35,400],[35,20]),route([145,115],[475,115],[475,305],[145,305],[145,115]),route([255,20],[255,400],[365,400],[365,20],[255,20]),route([620,150],[1095,150],[1095,350],[735,350],[735,150])];
const walkRoutes=[
 route([49,32],[460,32],[460,390],[49,390],[49,32]),route([157,125],[460,125],[460,295],[157,295],[157,125]),route([246,32],[246,390]),
 route([48,513],[170,513],[220,570],[170,650],[80,650],[48,513]),
 route([75,570],[170,570],[280,625],[388,585],[470,530]),route([588,500],[588,630],[720,630],[720,515]),
 route([745,160],[1085,160],[1085,340],[745,340],[745,160])
];
function create(canvas,mini,getState,select){
 const c=canvas.getContext('2d',{alpha:false}),mc=mini.getContext('2d');let projectHits=[];let state=getState(),W=900,H=600,DPR=1,scale=1,zoom=1,angle=-.18,pitch=.57,cx=574,cy=410,panX=0,panY=0,top=false,paused=false,follow=false,traffic=true,coverage=false,chosen=null,hover=null,mode=null,clock=0,last=0,raf=0,dirty=true,drag=null,hit=[];
 const building=[],trees=[],containers=[],atlas=new Image(),tex=[];
 atlas.onload=()=>{let tw=atlas.width/4,th=atlas.height/4;for(let i=0;i<16;i++){let tile=document.createElement('canvas');tile.width=256;tile.height=256;tile.getContext('2d').drawImage(atlas,i%4*tw,Math.floor(i/4)*th,tw,th,0,0,256,256);tex.push(tile)}dirty=true;};atlas.src='game/materials.jpg';
 const reserved=new Set(M.lots.map(l=>Math.round(l.x)+','+Math.round(l.y)));
 for(let j=0;j<4;j++)for(let i=0;i<5;i++){
  const x=90+i*110,y=63+j*95;
  if(reserved.has(x+','+y))continue;
  const seed=i+j*5;
  building.push({x:x-40,y:y-30,w:39,d:60,h:25+rnd(seed)*31,col:palette[seed%palette.length],style:seed%4});
  building.push({x:x+2,y:y-30,w:38,d:60,h:20+rnd(seed+70)*40,col:palette[(seed+2)%palette.length],style:(seed+1)%4});
  trees.push({x:x+42,y:y+30,r:6+rnd(seed)*3});
 }
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){let x=795+i*116,y=85+j*93;if(x>1150)continue;building.push({x:x-47,y:y-30,w:90,d:60,h:12+rnd(i+j*4+33)*13,col:'#b9b8ae',industrial:true,style:6});trees.push({x:x-49,y:y+29,r:5})}
 for(let i=0;i<9;i++)building.push({x:655+(i%3)*157,y:610+Math.floor(i/3)*61,w:111,d:39,h:12+rnd(i+90)*15,col:['#c0c4bd','#b5b7ad','#d4c7b2'][i%3],industrial:true,style:6});
 for(let i=0;i<65;i++){const x=46+rnd(i+150)*455,y=522+rnd(i+300)*201;if(M.lots.some(l=>Math.abs(x-l.x)<l.w/2+12&&Math.abs(y-l.y)<l.d/2+12))continue;trees.push({x,y,r:5+rnd(i+600)*7})}
 for(let i=0;i<60;i++){let x=40+rnd(i+60)*1090,y=[410,485][i%2];if(Math.abs(x-600)<95)continue;trees.push({x,y:y+rnd(i+50)*5,r:4+rnd(i+80)*3})}
 for(let i=0;i<16;i++){let a=i*TAU/16;trees.push({x:600+Math.cos(a)*38,y:435+Math.sin(a)*38,r:7+rnd(i)*4})}
 for(let i=0;i<42;i++){let x=740+(i%14)*28,y=754+Math.floor(i/14)*14;containers.push({x,y,w:24,d:10,h:5,col:['#bc6040','#738b9b','#d5a45a','#466c70','#dbd5c1'][i%5]})}
 function resize(){const rect=canvas.getBoundingClientRect();DPR=Math.min(devicePixelRatio||1,1.6);W=rect.width;H=rect.height;canvas.width=Math.max(1,Math.round(W*DPR));canvas.height=Math.max(1,Math.round(H*DPR));scale=Math.min(W/(W<760?1000:1140),H/(top?870:650))*zoom;dirty=true}
 function p(x,y,z=0){const dx=x-cx,dy=y-cy,co=Math.cos(angle),si=Math.sin(angle);return[W*.5+panX+(dx*co-dy*si)*scale,H*.52+panY+((dx*si+dy*co)*(top?1:pitch)-z*(top?0:.92))*scale]}
 function depth(x,y){return (x-cx)*Math.sin(angle)+(y-cy)*Math.cos(angle)}
 function coords(v){return v.map(q=>p(q[0],q[1],q[2]||0))}
 function poly(v,fill,stroke){const q=coords(v);c.beginPath();q.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=.6;c.stroke()}return q}
 function line(points,col,width=1,dash=[]){c.beginPath();points.forEach((v,i)=>{let q=p(...v);i?c.lineTo(...q):c.moveTo(...q)});c.strokeStyle=col;c.lineWidth=width*Math.max(.6,scale);c.lineJoin='round';c.lineCap='round';c.setLineDash(dash.map(v=>v*scale));c.stroke();c.setLineDash([])}
 function groundTransform(){let co=Math.cos(angle),si=Math.sin(angle),f=top?1:pitch;c.setTransform(DPR*scale*co,DPR*scale*f*si,-DPR*scale*si,DPR*scale*f*co,DPR*(W*.5+panX+scale*(-cx*co+cy*si)),DPR*(H*.52+panY+scale*f*(-cx*si-cy*co)))}
 function gpath(points,color,width,dash=[]){c.beginPath();points.forEach((v,i)=>i?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.setLineDash(dash);c.stroke();c.setLineDash([])}
 function grect(x,y,w,d,color,textureIndex){c.fillStyle=color;c.fillRect(x,y,w,d);if(tex[textureIndex]){c.save();c.globalAlpha=.24;c.fillStyle=c.createPattern(tex[textureIndex],'repeat');c.fillRect(x,y,w,d);c.restore()}}
 function gdisc(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()}
 function ground(){
  c.setTransform(DPR,0,0,DPR,0,0);let bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#83bdcc');bg.addColorStop(1,'#2d7d9d');c.fillStyle=bg;c.fillRect(0,0,W,H);
  groundTransform();
  grect(-150,-180,1510,1160,'#397e98',12);
  for(let i=0;i<180;i++){let x=rnd(i+540)*1450-80,y=rnd(i+740)*1020-80;c.fillStyle='#badce322';c.fillRect(x,y,10+rnd(i)*40,1.5);}
  c.beginPath();c.moveTo(-100,-100);c.lineTo(1175,-100);c.lineTo(1175,800);c.lineTo(1100,825);c.lineTo(560,825);c.lineTo(500,755);c.lineTo(-100,755);c.closePath();c.fillStyle='#dac9aa';c.fill();c.strokeStyle='#e7e1d3';c.lineWidth=10;c.stroke();
  grect(0,0,505,409,'#c7b9a0',9);grect(620,0,545,409,'#bab4a3',9);grect(628,505,534,286,'#b3b0a7',9);grect(28,510,475,217,'#91aa64',10);
  // Parque urbano: recorridos, césped, pequeñas plazas y canchas.
  gpath([[44,520],[170,520],[220,570],[170,650],[80,650],[44,520]],'#ddd0ae',14);gpath([[75,570],[170,570],[280,625],[388,585],[470,530]],'#e3d2ac',11);
  grect(75,595,65,41,'#c58b72');grect(79,599,57,33,'#749e83');c.strokeStyle='#f8e9ca';c.lineWidth=1.5;c.strokeRect(82,602,51,27);
  gdisc(392,666,25,'#d7c8a9');gdisc(392,666,15,'#709e78');gdisc(392,666,7,'#b9dbe0');
  // Calles y aceras. Las marcas permanecen en la superficie.
  for(let i=0;i<ways.length;i++){let road=ways[i],main=i<4;gpath(road,'#e7d8bc',main?49:23);gpath(road,'#555859',main?36:14);gpath(road,'#ede5cd',main?1.5:1,[7,9]);if(main){gpath(road,'#5e6263',1.8)}}
  gpath(loop,'#e9dfc8',42);gpath(loop,'#515759',32);gpath(loop,'#ede8d3',1.6,[7,8]);gdisc(600,435,45,'#9eaf6a');gdisc(600,435,32,'#7f9e59');
  // Pasos y carriles de movilidad activa.
  for(let j=0;j<4;j++){let q=j*PI/2,x=600+Math.cos(q)*94,y=435+Math.sin(q)*94;c.save();c.translate(x,y);c.rotate(q);for(let n=-3;n<=3;n++){c.fillStyle='#fff7e2';c.fillRect(-6,n*4.2,12,2.5)}c.restore()}
  gpath([[45,487],[510,487],[552,494],[600,528],[660,493],[1120,493]],'#9ba66e',9);gpath([[45,487],[510,487],[552,494],[600,528],[660,493],[1120,493]],'#d9e3aa',1,[5,6]);
  if(state.underpass){
   for(const [x1,x2,reverse] of [[325,535,false],[665,880,true]]){grect(x1,413,x2-x1,44,'#444a4a');for(let i=0;i<9;i++){let t=i/9;let x=x1+(x2-x1)*t;let dg=reverse?1-t:t;c.fillStyle=shade('#53595a',1-dg*.46);c.fillRect(x,413,(x2-x1)/9+1,44)}
    c.strokeStyle='#c9c6ba';c.lineWidth=5;c.strokeRect(x1,409,x2-x1,52);gpath([[x1,435],[x2,435]],'#dfd7bf',1.3,[7,8]);}
   grect(530,409,13,51,'#c8c0ab');grect(655,409,13,51,'#c8c0ab');
  }
  for(const l of M.lots){const assignment=state.sites[l.id],selected=chosen===l.id,highlight=mode&&M.eligibleLocations(state,mode).some(q=>q.id===l.id);const grass=assignment?.type==='park';grect(l.x-l.w/2,l.y-l.d/2,l.w,l.d,grass?'#83a761':assignment?'#c6b8a0':'#b8b59b',grass?10:9);if(!assignment){c.strokeStyle=highlight?'#e4ffb2':'#ede7d0';c.lineWidth=highlight?3:1.6;c.setLineDash([6,4]);c.strokeRect(l.x-l.w/2,l.y-l.d/2,l.w,l.d);c.setLineDash([]);if(highlight){c.fillStyle=selected?'#9df27677':'#d4f7a444';c.fillRect(l.x-l.w/2,l.y-l.d/2,l.w,l.d)}}if(grass){gpath([[l.x-l.w/2+6,l.y],[l.x+l.w/2-6,l.y]],'#ded3af',7);gpath([[l.x,l.y-l.d/2+5],[l.x,l.y+l.d/2-5]],'#ded3af',7)}}
  if(traffic){let m=M.metrics(state);let col=m.pressure<.85?'#53d45f':m.pressure<1.02?'#ffe16a':'#ef735b';c.globalAlpha=.62;for(const road of ways.slice(0,4))gpath(road,col,4);gpath(loop,col,5);if(state.underpass){gpath([[325,435],[535,435]],'#70d9ed',3);gpath([[665,435],[880,435]],'#70d9ed',3)}c.globalAlpha=1}
  if(coverage||mode==='stop'){let list=M.stops.filter(s=>state.stops.includes(s.id));let candidate=M.stops.find(s=>s.id===chosen);if(candidate&&!list.includes(candidate))list=list.concat(candidate);for(let st of list){let R=400/2.35;c.beginPath();c.moveTo(st.x-R,st.y);c.lineTo(st.x,st.y-R);c.lineTo(st.x+R,st.y);c.lineTo(st.x,st.y+R);c.closePath();c.fillStyle=st.id===chosen?'#77dcff65':'#3bb9e027';c.fill();c.strokeStyle=st.id===chosen?'#76e5ff':'#55b6cf80';c.lineWidth=st.id===chosen?3:1;c.stroke()}}
  if(mode==='park'&&chosen){let st=M.lots.find(s=>s.id===chosen);if(st){let R=1200/2.35;c.beginPath();c.moveTo(st.x-R,st.y);c.lineTo(st.x,st.y-R);c.lineTo(st.x+R,st.y);c.lineTo(st.x,st.y+R);c.closePath();c.fillStyle='#8de26b30';c.fill();c.strokeStyle='#86c765';c.lineWidth=3;c.stroke()}}
  c.setTransform(DPR,0,0,DPR,0,0)
 }
 function textureFace(points,idx,alpha=.72){if(!tex[idx]||top)return;let q=coords(points),a=q[0],b=q[1],d=q[3];c.save();c.beginPath();q.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();c.clip();c.transform((b[0]-a[0])/256,(b[1]-a[1])/256,(d[0]-a[0])/256,(d[1]-a[1])/256,a[0],a[1]);c.globalAlpha=alpha;c.drawImage(tex[idx],0,0);c.restore()}
 function box(b,detail=true){let{x,y,w,d,h,col}=b;const base=[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]],roof=base.map(q=>[q[0],q[1],h]);if(!top){
  let faces=[];for(let i=0;i<4;i++){let j=(i+1)%4;let A=base[i],B=base[j];if(depth((A[0]+B[0])/2,(A[1]+B[1])/2)<depth(x+w/2,y+d/2))continue;faces.push({i,j,dep:depth((A[0]+B[0])/2,(A[1]+B[1])/2)})}
  faces.sort((a,b)=>a.dep-b.dep);faces.forEach(({i,j})=>{
   const face=[roof[i],roof[j],base[j],base[i]];poly(face,shade(col,i%2?.76:.87),'#58514b77');
   if(detail&&h>15){textureFace(face,b.industrial?6:b.style??0,.86);if(!b.industrial&&!tex.length){let count=Math.max(2,Math.floor((i%2?d:w)/12)),floors=Math.floor(h/10);for(let f=0;f<floors;f++)for(let k=0;k<count;k++){let a=(k+.25)/count,bb=(k+.69)/count,z=f*10+3,z2=z+4;let A=base[i],B=base[j],lerp=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];let u=lerp(a),v=lerp(bb);poly([[...u,z],[...v,z],[...v,z2],[...u,z2]],'#3d535a');if((k+f)%3===0)line([[...u,z-1],[...v,z-1]],'#e8dac7',1.4)}}}
  })
 }
 poly(roof,b.industrial?'#a9aca5':shade(col,1.1),'#f9efdcaa');if(detail){textureFace(roof,b.industrial?7:(b.style%2?4:5),.44);if(h>18&&!b.industrial&&!tex.length){poly([[x+4,y+4,h+.6],[x+w-4,y+4,h+.6],[x+w-4,y+d-4,h+.6],[x+4,y+d-4,h+.6]],b.style%3===0?'#ab765e':'#d2c8b4');if(b.style%2===0){poly([[x+w*.55,y+6,h+1],[x+w*.8,y+6,h+1],[x+w*.8,y+19,h+1],[x+w*.55,y+19,h+1]],'#435b6d');line([[x+w*.68,y+6,h+1.1],[x+w*.68,y+19,h+1.1]],'#9bb0b5',.7)}poly([[x+8,y+d-13,h+3],[x+19,y+d-13,h+3],[x+19,y+d-5,h+3],[x+8,y+d-5,h+3]],'#eeebdf');}
   if(b.industrial){for(let k=0;k<4;k++)line([[x+w*(k+1)/5,y+5,h+.5],[x+w*(k+1)/5,y+d-5,h+.5]],'#e3e3da',1.3)}
 }}
 function shadow(o){let q=p(o.x+(o.w||0)/2+8,o.y+(o.d||0)/2+8);c.fillStyle='#28382b28';c.beginPath();c.ellipse(q[0],q[1],Math.max(2,(o.w||o.r*2)*scale*.55),Math.max(1,(o.d||o.r*2)*scale*.23),angle,0,TAU);c.fill()}
 function tree(t){let q=p(t.x,t.y),r=t.r*scale;if(!top){line([[t.x,t.y,0],[t.x,t.y,8]],'#705339',1.9)}let b=p(t.x,t.y,top?0:t.r*1.35);let grad=c.createRadialGradient(b[0]-r*.35,b[1]-r*.4,0,b[0],b[1],r*1.2);grad.addColorStop(0,'#91b951');grad.addColorStop(.55,'#527f38');grad.addColorStop(1,'#31552d');c.fillStyle=grad;c.beginPath();c.arc(b[0],b[1],r,0,TAU);c.fill();if(tex[15]){c.save();c.beginPath();c.arc(b[0],b[1],r*.95,0,TAU);c.clip();c.globalAlpha=.72;c.drawImage(tex[15],b[0]-r,b[1]-r,r*2,r*2);c.restore()}for(let i=0;i<5;i++){let a=i*TAU/5;let xx=b[0]+Math.cos(a)*r*.43,yy=b[1]+Math.sin(a)*r*.40;c.fillStyle=i<2?'#8aaf4b8c':'#416d35a0';c.beginPath();c.arc(xx,yy,r*.54,0,TAU);c.fill()}}
 function vehicle(v){const {x,y,a,z=0}=v,co=Math.cos(a),si=Math.sin(a),l=v.type==='bus'?21:v.type==='truck'?23:11,w=v.type==='car'?5.0:7,h=v.type==='car'?3.4:5.5;
 const pts=[[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]].map(([u,k])=>[x+co*u-si*k,y+si*u+co*k,z]);
 const roof=pts.map(q=>[q[0],q[1],q[2]+h]);if(!top){for(let i=0;i<4;i++){let j=(i+1)%4;poly([pts[i],pts[j],roof[j],roof[i]],shade(v.col,.72))}}poly(roof,v.col,'#27384288');
 const f=(t,b,hh=h+.1)=>[x+co*t-si*b,y+si*t+co*b,z+hh];poly([f(l*.2,-w*.39),f(l*.38,-w*.39),f(l*.38,w*.39),f(l*.2,w*.39)],'#355560');
 if(v.type==='bus'){line([f(-l*.44,-w*.38),f(l*.12,-w*.38)],'#334d54',1.4);line([f(-l*.44,w*.38),f(l*.12,w*.38)],'#334d54',1.4)}if(v.type==='truck'){poly([f(-l*.46,-w*.46,h+.5),f(l*.1,-w*.46,h+.5),f(l*.1,w*.46,h+.5),f(-l*.46,w*.46,h+.5)],'#e5e3d7')}
 }
 function person(v){let size=Math.max(1.3,1.8*scale),q=p(v.x,v.y,0),b=p(v.x,v.y,4.5);if(!top){let phase=Math.sin(clock*10+v.seed)*1.1;line([[v.x+phase,v.y,0],[v.x,v.y,2]],'#3e4650',1.0);line([[v.x-phase,v.y+.7,0],[v.x,v.y,2]],'#3e4650',1.0);line([[v.x,v.y,1.6],[v.x,v.y,4]],v.col,2.5)}c.fillStyle='#d5a47d';c.beginPath();c.arc(b[0],b[1],size*.7,0,TAU);c.fill();if(top){c.fillStyle=v.col;c.fillRect(q[0]-size/2,q[1],size,size)}}
 function shelter(st){let x=st.x+5,y=st.y+9;if(!top){line([[x-8,y,0],[x-8,y,9]],'#516367',1.5);line([[x+8,y,0],[x+8,y,9]],'#516367',1.5);poly([[x-9,y,0],[x+9,y,0],[x+9,y,8],[x-9,y,8]],'#64a8c34c');}poly([[x-10,y-4,9],[x+10,y-4,9],[x+10,y+6,9],[x-10,y+6,9]],'#4d83a2','#f4e9bc');let q=p(x,y,13);c.fillStyle='#f5cb4e';c.fillRect(q[0]-3,q[1]-3,6,6)}
 function moving(){const m=M.metrics(state),out=[];let n=Math.max(7,Math.min(27,Math.round(m.pressure*16)));let speed=clamp(1.8-m.pressure,.35,1.25);
 function add(path,n,type,seconds,phase=0,und=false){for(let i=0;i<n;i++){let v=sample(path,clock*speed/seconds+i/n+phase);if(und&&v.x>535&&v.x<665)continue;let z=0;if(und){if(v.x>=325&&v.x<535)z=-8*(v.x-325)/210;if(v.x>=665&&v.x<880)z=-8*(880-v.x)/215;}out.push({...v,z,type,col:type==='bus'?'#f4c546':type==='truck'?'#e6e2d6':carColors[(i+Math.round(phase*100))%carColors.length],seed:i});}}
 const direct=state.underpass?underRoutes:surfaceRoutes.slice(0,2);direct.forEach((r,i)=>add(r,n,'car',39,.17*i,state.underpass));add(direct[0],3,'truck',55,.4,state.underpass);add(surfaceRoutes[2],Math.max(4,Math.round(n*m.local/9704*.65)),'car',45,.18);add(surfaceRoutes[3],Math.min(11,4+state.port),'truck',61,.32);add(surfaceRoutes[4],Math.min(8,3+state.port),'truck',65,.2);add(surfaceRoutes[5],5+state.industry,'car',49,.1);add(surfaceRoutes[6],2+state.frequency,'bus',55,.3);localRoutes.forEach((r,i)=>{add(r,4+i,'car',44+i*4,.09*i);if(i<3)add(r,state.frequency,'bus',52,.12*i)});walkRoutes.forEach((r,i)=>{for(let k=0;k<5+Math.floor(m.green/30)+(i<3?Math.floor(m.pt/20):0);k++){let v=sample(r,clock/(155+i*17)+k/(8+Math.floor(m.pt/20))+.07*i);out.push({...v,type:'person',col:['#be5148','#e5a945','#506d8a','#494f5a','#f0ece2'][k%5],seed:k+i})}});return out
 }
 function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
 function label(text,x,y,z=0){let q=p(x,y,z);if(q[0]<10||q[0]>W-10||q[1]<10||q[1]>H-10)return;c.font='700 '+(W<760?10:13)+'px system-ui';c.textAlign='center';c.textBaseline='middle';let w=c.measureText(text).width+14;c.fillStyle='#132b3ad8';c.beginPath();c.roundRect(q[0]-w/2,q[1]-10,w,20,5);c.fill();c.fillStyle='#fff5e3';c.fillText(text,q[0],q[1])}
 function spotMarker(sp,selected,kind){let q=p(sp.x,sp.y,kind==='lot'?3:7),r=selected?13:8;c.fillStyle=selected?'#d8ff88':'#eff8eb';c.strokeStyle=selected?'#276b35':'#285769';c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],r,0,TAU);c.fill();c.stroke();c.fillStyle='#204636';c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(kind==='stop'?'▣':'+',q[0],q[1]);hit.push({...sp,sx:q[0],sy:q[1],r:r+10})}
 function render(){if(canvas.hidden)return;state=getState();let movers=moving();if(follow&&movers.length){const target=movers.find(v=>v.type==='car');if(target){cx+=(target.x-cx)*.055;cy+=(target.y-cy)*.055;}}
  ground();const items=[];function add(o,type){items.push({o,type,dep:depth(o.x+(o.w||0)*.5,o.y+(o.d||0)*.5)})}
  building.forEach(b=>add(b,'box'));trees.forEach(t=>add(t,'tree'));containers.forEach(b=>add(b,'container'));
  for(const l of M.lots){let v=state.sites[l.id];if(!v)continue;if(v.type==='park'&&v.status==='complete'){for(let i=0;i<6;i++)add({x:l.x-25+(i%3)*25,y:l.y-20+Math.floor(i/3)*40,r:6+rnd(i+20)*4},'tree')}
   else if(v.type==='facility'&&v.status==='complete'){add({x:l.x-l.w*.42,y:l.y-l.d*.37,w:l.w*.84,d:l.d*.74,h:19,col:'#d9e0ca',style:3},'box')}
   else if(v.status==='building'){add({x:l.x-l.w*.37,y:l.y-l.d*.35,w:l.w*.74,d:l.d*.7,h:4,col:'#d3b18a',style:0},'box');add({x:l.x,y:l.y,r:0},'crane')}
   else{add({x:l.x-l.w*.42,y:l.y-l.d*.42,w:l.w*.39,d:l.d*.84,h:Math.min(55,l.height*10),col:v.type==='public'?'#dbe1cd':'#edc9a4',style:v.type==='public'?3:1},'box');add({x:l.x+3,y:l.y-l.d*.42,w:l.w*.39,d:l.d*.84,h:Math.min(50,l.height*9),col:'#e0d2b7',style:2},'box')}
  }
  for(let i=0;i<state.industry;i++)add({x:660+i*68,y:365,w:55,d:30,h:15,col:'#b2bec1',industrial:true,style:6},'box');
  for(let i=0;i<state.port;i++)for(let j=0;j<4;j++)add({x:670+i*75+j*14,y:720,w:12,d:24,h:7,col:carColors[(i+j)%carColors.length]},'container');
  state.stops.forEach(id=>{let st=M.stops.find(s=>s.id===id);if(st)add(st,'shelter')});
  movers.forEach(o=>add(o,o.type==='person'?'person':'vehicle'));
  for(let i=0;i<items.length;i++)if(['box','tree','container'].includes(items[i].type))shadow(items[i].o);
  items.sort((a,b)=>a.dep-b.dep);for(let item of items){let o=item.o;switch(item.type){case 'box':box(o);break;case 'container':box(o,false);break;case 'tree':tree(o);break;case 'vehicle':vehicle(o);break;case 'person':person(o);break;case 'shelter':shelter(o);break;case 'crane':line([[o.x,o.y,0],[o.x,o.y,42],[o.x+30,o.y,42]],'#d8a73c',2.4);line([[o.x+25,o.y,42],[o.x+25,o.y,12]],'#554e3e',1);break}}
  label('LA ISLETA',262,28,47);label('EL SEBADAL',930,43,35);label('PUERTO',930,790,20);label('BELÉN MARÍA',600,435,10);label('AV. MARÍTIMA · GC-1',190,448,1);label('PARQUE',194,692,5);if(state.underpass)label('PASO INFERIOR',755,435,5);
  projectHits=[];for(const project of state.projects){let l=M.lots.find(q=>q.id===project.id);if(!l)continue;let q=p(l.x,l.y,48),r=12,percent=1-project.remaining/project.total;c.fillStyle='#132b3aee';c.beginPath();c.arc(q[0],q[1],r,0,TAU);c.fill();c.strokeStyle='#edc263';c.lineWidth=3;c.beginPath();c.arc(q[0],q[1],r-2,-PI/2,-PI/2+TAU*Math.max(.04,percent));c.stroke();c.strokeStyle='#f9ebac';c.lineWidth=1;c.beginPath();c.arc(q[0],q[1],r+2,clock*2,clock*2+.9);c.stroke();c.font='bold 9px system-ui';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(Math.round(percent*100)+'%',q[0],q[1]);projectHits.push({project,l,x:q[0],y:q[1]});}
  hit=[];if(mode){let opts=M.eligibleLocations(state,mode);opts.forEach(sp=>spotMarker(sp,sp.id===chosen,M.actions[mode].kind))}
  if(follow&&movers.length){let v=movers.find(v=>v.type==='car'),q=p(v.x,v.y,5);c.strokeStyle='#ffe85b';c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],12,0,TAU);c.stroke()}
 }
 function minimap(){mc.fillStyle='#397a91';mc.fillRect(0,0,220,140);mc.save();mc.scale(.175,.166);mc.fillStyle='#b8ad96';mc.fillRect(0,0,1175,797);mc.fillStyle='#809b60';mc.fillRect(26,510,475,217);mc.fillStyle='#626460';ways.forEach(r=>{mc.beginPath();r.forEach((p,i)=>i?mc.lineTo(...p):mc.moveTo(...p));mc.strokeStyle='#6b716e';mc.lineWidth=15;mc.stroke()});mc.strokeStyle='#646e69';mc.lineWidth=32;mc.beginPath();mc.arc(600,435,62,0,TAU);mc.stroke();building.forEach(b=>{mc.fillStyle=b.col;mc.fillRect(b.x,b.y,b.w,b.d)});mc.strokeStyle='#ffe691';mc.lineWidth=10;mc.strokeRect(clamp(cx-260,0,750),clamp(cy-185,0,470),520,370);mc.fillStyle='#e0f392';mc.beginPath();mc.arc(600,435,19,0,TAU);mc.fill();mc.restore()}
 function frame(t){let dt=Math.min(.07,(t-last)/1000||0);if(!paused&&t-last<31&&!dirty){raf=requestAnimationFrame(frame);return}last=t;if(!paused&&!canvas.hidden){clock+=dt;dirty=true}if(dirty){render();minimap();dirty=false}raf=requestAnimationFrame(frame)}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:panX,py:panY,moved:false};if(!mode)canvas.classList.add('dragging')});
 canvas.addEventListener('pointermove',e=>{let r=canvas.getBoundingClientRect();if(drag){let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){follow=false;panX=drag.px+dx;panY=drag.py+dy;dirty=true}}else if(!mode){let x=e.clientX-r.left,y=e.clientY-r.top,pr=projectHits.find(q=>Math.hypot(q.x-x,q.y-y)<20);const tip=document.getElementById('inspection');if(pr){tip.replaceChildren();let title=document.createElement('b');title.textContent=pr.l.name;tip.append(title);[M.actions[pr.project.type].name,pr.project.cost.toFixed(2).replace('.',',')+' M€ coste municipal', 'Restan '+pr.project.remaining+' años',pr.project.homes?'+'+pr.project.homes+' viviendas':'Actuación de espacio público','Consulta el mapa real para la comparación de impactos al completar.'].forEach(v=>{let l=document.createElement('span');l.textContent=v;tip.append(l)});tip.hidden=false;tip.style.left=Math.max(5,Math.min(W-250,x+13))+'px';tip.style.top=Math.max(5,Math.min(H-130,y+13))+'px'}else tip.hidden=true}else if(mode){let x=e.clientX-r.left,y=e.clientY-r.top;let h=hit.find(q=>Math.hypot(q.sx-x,q.sy-y)<q.r);canvas.style.cursor=h?'pointer':'crosshair'}});
 function end(e){if(!drag)return;if(!drag.moved&&mode){let r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let candidates=hit.map(q=>({...q,dist:Math.hypot(q.sx-x,q.sy-y)})).filter(q=>q.dist<q.r+6).sort((a,b)=>a.dist-b.dist);if(candidates.length)select(candidates[0].id)}drag=null;canvas.classList.remove('dragging')}
 canvas.addEventListener('pointerleave',()=>{document.getElementById('inspection').hidden=true});canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',()=>{drag=null;canvas.classList.remove('dragging')});canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*(e.deltaY>0?.90:1.11),.6,2.8);resize()},{passive:false});
 mini.addEventListener('click',e=>{let r=mini.getBoundingClientRect();cx=clamp((e.clientX-r.left)/r.width*1250,0,1250);cy=clamp((e.clientY-r.top)/r.height*840,0,840);panX=panY=0;dirty=true});
 new ResizeObserver(resize).observe(canvas);resize();raf=requestAnimationFrame(frame);
 return{setSelection(type,id){mode=type;chosen=id;canvas.classList.toggle('placing',!!type);dirty=true},setPaused(v){paused=v;dirty=true},toggleTop(){top=!top;resize();return top},toggleFollow(){follow=!follow;if(follow){panX=panY=0;zoom=Math.max(zoom,1.4);resize()}else{cx=574;cy=410;zoom=1;resize()}return follow},toggleTraffic(){traffic=!traffic;dirty=true;return traffic},toggleCoverage(){coverage=!coverage;dirty=true;return coverage},zoom(v){zoom=clamp(zoom*v,.6,2.8);resize()},rotate(){angle+=PI/8;dirty=true},recenter(){cx=574;cy=410;panX=panY=0;zoom=1;follow=false;angle=-.18;resize()},invalidate(){dirty=true},destroy(){cancelAnimationFrame(raf)}};
}
g.CityMap={create};
})(window);
