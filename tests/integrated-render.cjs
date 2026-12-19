const assert=require('node:assert/strict'),fs=require('fs');
// Canvas render test uses a stub for asynchronous image loading; browser serves the orthophoto.
// Optional dependency: npm install --no-save @napi-rs/canvas
const {createCanvas}=require('@napi-rs/canvas');
global.window=global;global.Image=class{constructor(){this.complete=false;this.naturalWidth=0}};global.devicePixelRatio=1;
function make(w,h){let c=createCanvas(w,h);c.getBoundingClientRect=()=>({width:w,height:h,left:0,top:0});c.events={};c.addEventListener=(k,f)=>{c.events[k]=f};c.classList={toggle(){},add(){},remove(){},contains(){return false}};c.style={};return c}
const tip={hidden:true,classList:{remove(){},contains(){return false}}};global.document={createElement(type){return make(256,256)},getElementById(id){return id==='inspection'?tip:{classList:{remove(){}}}},body:{classList:{contains(){return false}}}};
global.ResizeObserver=class{observe(){}};let callbacks=[];global.requestAnimationFrame=f=>callbacks.push(f);
require('../game/model.js');require('../game/gestures.js');require('../lab/trace.js');require('../lab/scene.js');require('../game/integrated-map.js');require('../game/construction.js');let s=CityModel.start();
const m=make(980,650),mini=make(220,140),c=make(980,650);let map=CityMap.create(m,mini,()=>s,()=>{}),cm=ConstructionMap.create(c,()=>s,()=>{},tip,()=>4);
function frame(t){let queue=callbacks;callbacks=[];queue.forEach(f=>f(t))}
frame(100);assert(m.toBuffer('image/png').length>30000);assert(mini.toBuffer('image/png').length>1000);
const lot=CityModel.eligibleLocations(s,'private')[0];map.setSelection('private',lot.id,lot.height);cm.setSelection('private',lot.id);frame(150);
if(process.env.RENDER_OUTPUT){fs.writeFileSync(process.env.RENDER_OUTPUT+'/integrated-city.png',m.toBuffer('image/png'));fs.writeFileSync(process.env.RENDER_OUTPUT+'/integrated-ortho.png',c.toBuffer('image/png'))}
assert(CityModel.build(s,'private',lot.id,lot.height).ok);map.invalidate();map.setSelection(null,null);frame(200);assert.equal(s.projects.length,1);assert(map.toggleCoverage());assert(!map.toggleTraffic());assert(map.toggleFollow());frame(250);assert(map.toggleTop());map.recenter();map.setPaused(true);frame(300);
if(process.env.RENDER_OUTPUT)fs.writeFileSync(process.env.RENDER_OUTPUT+'/integrated-project.png',m.toBuffer('image/png'));
console.log('PASS: shared 3D/ortho canvas rendering, layers, camera, selected height and construction state');
