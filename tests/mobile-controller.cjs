const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let dom={},media={matches:true,addEventListener(k,f){this.change=f}};
const ctx=new Proxy({}, {get(t,k){return t[k]??(()=>{})},set(t,k,v){t[k]=v;return true}});
class El{
 constructor(id){this.id=id;this.value='';this.textContent='';this.children=[];this.hidden=false;this.disabled=false;this.style={};this.dataset={};this.attrs={};this.events={};this.className='';const classes=new Set();this.classList={toggle(k,v){const n=v===undefined?!classes.has(k):v;n?classes.add(k):classes.delete(k);return n},add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}}}
 append(...els){for(const e of els){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);e.parent=this;this.children.push(e)}}
 insertBefore(el,ref){this.append(el);const i=this.children.indexOf(ref);if(i>=0){this.children.pop();this.children.splice(i,0,el)}}
 replaceChildren(...els){this.children=[];this.append(...els)}
 setAttribute(k,v){this.attrs[k]=String(v)}addEventListener(k,fn){this.events[k]=fn}querySelector(){return this.option??=(new El('option'))}showModal(){}close(){}getContext(){return ctx}
}
for(const match of fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').matchAll(/id="([^"]+)"/g))dom[match[1]]=new El(match[1]);
dom.chart.width=520;dom.chart.height=200;
global.window=global;global.document={body:new El('body'),documentElement:new El('root'),getElementById:id=>{if(!dom[id])throw Error('Missing id '+id);return dom[id]},createElement:()=>new El(),querySelectorAll:()=>[],addEventListener(){}};
global.matchMedia=q=>q.startsWith('(max-width')?media:{matches:true};global.localStorage={getItem(){return null},setItem(k,v){this.data=JSON.parse(v)}};global.confirm=()=>true;
const stub=()=>({setSelection(){},setPaused(){},toggleTop(){return true},toggleFollow(){return true},toggleTraffic(){return true},toggleCoverage(){return true},zoom(){},rotate(){},recenter(){},invalidate(){},resize(){}});
global.CityMap={create:stub};global.ConstructionMap={create:stub};require('../game/model.js');require('../game/gestures.js');require('../game/game.js');
assert(document.body.classList.contains('compact'));assert.equal(dom.placement.parent,dom.mobilePlacement);assert.equal(dom.traffic.textContent,'65.554');
dom.mobileObjectives.onclick();assert.equal(document.body.dataset.drawer,'objectives');dom.mobileObjectives.onclick();assert.equal(document.body.dataset.drawer,'');
dom.mobileBuild.onclick();assert.equal(document.body.dataset.drawer,'build');dom.buildList.children.find(el=>el.dataset.action==='public').events.click();
assert.equal(dom.realmap.hidden,true);assert.equal(dom.city.hidden,false);assert.equal(document.body.dataset.drawer,'');assert.equal(dom.placement.hidden,false);assert.equal(dom.confirm.disabled,false);
const selection=dom.locations.value;
dom.mobileManagement.onclick();assert.equal(document.body.dataset.drawer,'management');dom.mobileMap.onclick();assert.equal(dom.realmap.hidden,false);assert.equal(dom.city.hidden,true);dom.mobileMap.onclick();assert.equal(dom.city.hidden,false);assert.equal(document.body.dataset.drawer,'');assert.equal(dom.locations.value,selection);
media.matches=false;media.change();assert(!document.body.classList.contains('compact'));assert.equal(dom.placement.parent,dom.buildPanel);assert.equal(dom.locations.value,selection);
media.matches=true;media.change();assert.equal(dom.placement.parent,dom.mobilePlacement);assert.equal(dom.locations.value,selection);
dom.confirm.onclick();assert.equal(global.localStorage.data.projects[0].homes,24);assert.equal(dom.placement.hidden,true);dom.next.onclick();dom.next.onclick();dom.next.onclick();assert.equal(global.localStorage.data.housing,3674);
dom.mobilePause.onclick();assert.match(dom.mobilePause.textContent,/Pausar/);
console.log('PASS: mobile drawers, map switch, rotation/layout, placement, construction, annual turns and pause');process.exit(0);
