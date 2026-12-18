const assert=require('node:assert/strict');
require('../game/gestures.js');
const events={},calls=[],canvas={getBoundingClientRect:()=>({left:10,top:15}),setPointerCapture(){},addEventListener(k,fn){events[k]=fn}};
MapGestures.bind(canvas,{tap:(...v)=>calls.push(['tap',...v]),pan:(...v)=>calls.push(['pan',...v]),zoom:(...v)=>calls.push(['zoom',...v]),start:()=>calls.push(['start']),end:()=>calls.push(['end']),hover:(...v)=>calls.push(['hover',...v])});
function send(name,id,x,y,type='touch'){events[name]({pointerId:id,clientX:x+10,clientY:y+15,pointerType:type,button:0,preventDefault(){}})}
send('pointerdown',1,20,30);send('pointerup',1,21,30);assert.deepEqual(calls.shift(),['tap',21,30,'touch']);calls.length=0;
send('pointerdown',1,20,30);send('pointermove',1,23,31);send('pointermove',1,40,45);send('pointermove',1,44,47);send('pointerup',1,44,47);assert.deepEqual(calls.filter(v=>v[0]==='pan'),[['pan',20,15],['pan',4,2]]);assert(!calls.some(v=>v[0]==='tap'));calls.length=0;
send('pointerdown',1,30,40);send('pointerdown',2,50,40);send('pointermove',2,70,40);assert.deepEqual(calls.find(v=>v[0]==='zoom'),['zoom',2,40,40,50,40]);send('pointerup',2,70,40);send('pointerup',1,30,40);assert(!calls.some(v=>v[0]==='tap'));calls.length=0;
send('pointerdown',1,30,40);send('pointercancel',1,30,40);assert(!calls.some(v=>v[0]==='tap'));calls.length=0;
send('pointermove',2,9,10,'mouse');assert.deepEqual(calls.shift(),['hover',9,10]);calls.length=0;
events.wheel({clientX:40,clientY:45,deltaY:-100,preventDefault(){}});assert(calls.some(v=>v[0]==='zoom'&&v[1]>1&&v[2]===30&&v[3]===30));
console.log('PASS: tap, drag, pinch, cancellation, mouse hover and anchored wheel');
