const assert=require('node:assert/strict');
global.window=global;require('../game/model.js');require('../lab/trace.js');require('../lab/scene.js');
assert.equal(IsletaTrace.roads.length,56);
assert(IsletaTrace.blocks.reduce((n,b)=>n+b.buildings.length,0)>1000);
const mapping=IsletaScene.mapLots(IsletaTrace);
assert.equal(mapping.size,76);assert.equal(new Set(mapping.values()).size,76);
const data={elements:[
{type:'way',id:101,tags:{highway:'residential'},geometry:[{lat:28.15,lon:-15.425},{lat:28.151,lon:-15.424}]},
{type:'way',id:102,tags:{building:'yes','building:levels':'3'},geometry:[{lat:28.15,lon:-15.425},{lat:28.1501,lon:-15.425},{lat:28.1501,lon:-15.4249},{lat:28.15,lon:-15.425}]}
]};
const result=IsletaScene.normalizeOSM(data);assert.equal(result.roads.length,1);assert.equal(result.blocks.length,1);assert.equal(result.blocks[0].floors,3);assert.equal(result.blocks[0].known,true);
delete data.elements[1].tags['building:levels'];assert.equal(IsletaScene.normalizeOSM(data).blocks[0].known,false);
assert.throws(()=>IsletaScene.normalizeOSM({elements:[]}));
console.log('PASS: traced network, distinct game-block bindings, OSM parsing, missing-height flags');
