(function(g){
'use strict';
// Coordinates are in CSS pixels. A pinch or drag can never trigger a build selection.
function bind(canvas,handlers){
 const pointers=new Map();let moved=false,multi=false,origin=null;
 const point=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,type:e.pointerType||'mouse'}};
 const center=()=>{const [a,b]=pointers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(!pointers.size){moved=multi=false;origin=point(e)}
  pointers.set(e.pointerId,point(e));try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  if(pointers.size>1){multi=moved=true;handlers.start?.()}
 });
 canvas.addEventListener('pointermove',e=>{
  const q=point(e),prev=pointers.get(e.pointerId);
  if(!prev){if(q.type==='mouse'&&!pointers.size)handlers.hover?.(q.x,q.y);return}
  if(pointers.size>1){const before=center();pointers.set(e.pointerId,q);const after=center();if(before.d>2&&after.d>2)handlers.zoom?.(Math.max(.5,Math.min(2,after.d/before.d)),before.x,before.y,after.x,after.y);return}
  pointers.set(e.pointerId,q);
  if(!moved&&Math.hypot(q.x-origin.x,q.y-origin.y)>6){moved=true;handlers.start?.();handlers.pan?.(q.x-origin.x,q.y-origin.y)}
  else if(moved)handlers.pan?.(q.x-prev.x,q.y-prev.y);
 });
 function end(e,cancelled){
  if(!pointers.has(e.pointerId))return;const q=point(e);
  pointers.delete(e.pointerId);
  if(!pointers.size){if(!cancelled&&!multi&&!moved&&Math.hypot(q.x-origin.x,q.y-origin.y)<=6)handlers.tap?.(q.x,q.y,q.type);handlers.end?.();origin=null}
  else {multi=moved=true}
 }
 canvas.addEventListener('pointerup',e=>end(e,false));
 canvas.addEventListener('pointercancel',e=>end(e,true));
 canvas.addEventListener('lostpointercapture',e=>end(e,true));
 canvas.addEventListener('pointerleave',e=>{if(!pointers.size&&(e.pointerType||'mouse')==='mouse')handlers.leave?.()});
 canvas.addEventListener('wheel',e=>{e.preventDefault();const q=point(e);handlers.start?.();handlers.zoom?.(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0025),q.x,q.y,q.x,q.y);handlers.end?.()},{passive:false});
}
function hideTip(tip){tip.hidden=true;tip.classList.remove('touch-tip')}
function showTip(tip,parts,x,y,w,h,touch=false){
 tip.replaceChildren();let title=document.createElement('b');title.textContent=parts[0];tip.append(title);
 if(touch){const close=document.createElement('button');close.type='button';close.className='tip-close';close.textContent='×';close.setAttribute('aria-label','Cerrar información de la parcela');close.addEventListener('click',()=>hideTip(tip));tip.append(close)}
 parts.slice(1).forEach(v=>{let line=document.createElement('span');line.textContent=v;tip.append(line)});
 tip.classList.toggle('touch-tip',touch);tip.hidden=false;
 const tw=tip.offsetWidth||250,th=tip.offsetHeight||160;
 tip.style.left=Math.max(5,Math.min(w-tw-5,x+14))+'px';tip.style.top=Math.max(5,Math.min(h-th-5,y+14))+'px';
}
g.MapGestures={bind,hideTip,showTip};
})(typeof window!=='undefined'?window:globalThis);
