import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../src/catalog.js';
import {parseDesignDescription as parse,createDescriptionMesh} from '../src/description-design.js';
import {descriptionErrorLog} from '../src/description-diagnostics.js';
import {inspectMesh} from '../src/photo-mesh.js';
import {toSTL} from '../src/design.js';
import {colorTriangles,toColor3MF} from '../src/model-colors.js';
import {unzipSync,strFromU8} from 'three/addons/libs/fflate.module.js';

test('description generates a closed full white sphere at exact bilingual centimeter dimensions',()=>{
 for(const prompt of ['كورة بيضاء قطرها ٤ سم','A white sphere, diameter 4 cm','white ball 40 × 40 × 40 mm']){
  const spec=parse(prompt);assert(!spec.error,JSON.stringify(spec));assert.equal(spec.values.color,'#ffffff');
  const model=createDescriptionMesh(spec),info=inspectMesh(model.faces);
  assert(info.closed);assert.deepEqual(info.size,[40,40,40]);assert.equal(info.min[2],0);
  assert(Math.abs(info.volume-4/3*Math.PI*20**3)/(4/3*Math.PI*20**3)<.01);
  const stl=toSTL(model.faces);assert(stl.byteLength>84);
  const xml=strFromU8(unzipSync(toColor3MF(colorTriangles(model.faces,spec.values.color)))['3D/3dmodel.model']);
  assert(xml.includes('#FFFFFFFF'));
 }
});
test('every catalog shape accepts its existing bilingual measured examples without altering literal names',()=>{
 for(const [kind,shape]of Object.entries(catalog))for(const prompt of shape.example){const result=parse(prompt);assert(!result.error,prompt+': '+JSON.stringify(result));assert.equal(result.kind,kind);}
 assert.equal(parse('Nameplate “Your Name”, width 150 mm, depth 35 mm, thickness 3 mm').values.text,'Your Name');
 assert.equal(parse('Nameplate “Red Ball”, width 150 mm, depth 35 mm, thickness 3 mm').kind,'nameplate');
});
test('a ball accepts repeated equal measurements but rejects conflicting or unsupported details',()=>{
 const result=parse('كرة 25مم عرض 25 مم قطر 25 مم');
 assert.equal(result.values?.diameter,25);
 const info=inspectMesh(createDescriptionMesh(result).faces);
 assert(info.closed);
 assert.deepEqual(info.size,[25,25,25]);
 assert(Math.abs(info.volume-4/3*Math.PI*12.5**3)/(4/3*Math.PI*12.5**3)<.01);
 assert.equal(parse('كرة 30مم عرض 25 مم قطر 25 مم').error,'sphereAxes');
 assert.equal(parse('ball diameter 25 mm with radius 25 mm').error,'detail');
 assert.equal(parse('ball diameter 25 mm with hole 5 mm').error,'detail');
});
test('unknown objects/details, inconsistent sphere axes and conflicting measurements never silently fall back',()=>{
 for(const prompt of ['dragon 40 mm','ball diameter 40 mm with hole 5 mm','ball 40 mm with a hinge','ball 40 × 50 × 40 mm','box width 100 mm width 120 mm','ball diameter -40 mm','ball diameter 40.123 mm','ball diameter 240 mm','ball diameter 40 mm and box width 100 mm','box width 100','box width 100 mm blue red','box width 100 mm rounded corners straight corners'])assert(parse(prompt).error,prompt);
 assert.equal(parse('').error,'empty');assert.equal(parse('a'.repeat(501)).error,'long');
});
test('description reports both pen-holder field names and both out-of-range measurements',()=>{
 const wrong=parse('حامل اقلام 30.3 سم عرض 33.23 سم طول');
 assert.deepEqual(wrong.issues.map(issue=>[issue.field,issue.expected,issue.value]),
  [['width','diameter',303],['length','height',332.3]]);
 const outside=parse('حامل أقلام قطر 30.3 سم وارتفاع 33.23 سم');
 assert.deepEqual(outside.issues.map(issue=>[issue.field,issue.value,...issue.range.slice(0,2)]),
  [['diameter',303,32,140],['height',332.3,30,145]]);
 assert.equal(parse('box width 100 mm width 120 mm').issues[0].field,'width');
});
test('the local log reloads only the latest 50 sanitized errors',t=>{
 const store=new Map();
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),
 }});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
 const log=descriptionErrorLog();
 for(let value=0;value<55;value++)log.add('input',{error:'range',kind:'pen',field:'height',range:[30,145],value,detail:'private prompt text'});
 const reloaded=descriptionErrorLog();
 assert.equal(reloaded.entries.length,50);
 assert.equal(reloaded.entries[0].issues[0].value,54);
 assert.equal(reloaded.entries.at(-1).issues[0].value,5);
 assert(![...store.values()][0].includes('private prompt'));
});
test('centimeters retain fractions, explicit flat base changes geometry, box exports separate closed parts',()=>{
 const round=parse('ball diameter 4.125 cm');assert.equal(round.values.diameter,41.25);
 const flat=parse('Flat-base ball diameter 40 mm');assert.equal(flat.ballBase,'flat');assert(createDescriptionMesh(flat).size[2]<40);
 const box=parse('box 10 × 7 × 3 cm with lid');assert.deepEqual([box.values.width,box.values.depth,box.values.height],[100,70,30]);
 const model=createDescriptionMesh(box);assert.deepEqual(Object.keys(model.parts),['body','lid']);
 for(const faces of Object.values(model.parts))assert(inspectMesh(faces).closed);
 assert.equal(parse('ball diameter 4.1234 cm').error,'measurementPrecision');
 assert.equal(parse('ball diameter 4.00000000001 cm').error,'measurementPrecision');
 assert.equal(parse('ball diameter 4.12300 cm').values.diameter,41.23);
 assert.equal(parse('iPad A16 stand 100 mm wide').error,'fit');
});

test('Arabic جراب and غلاف mean a case, like كفر', () => {
  const bare = parse('ستاند iPad A16');
  for (const text of ['ستاند ايباد 11 A16 بجراب', 'ستاند iPad A16 مع جراب', 'ستاند iPad A16 بغلاف', 'stand iPad A16 with case']) {
    const r = parse(text);
    assert.equal(r.error, undefined, text);
    assert.equal(r.phone.withCase, true, text);
    assert.ok(r.values.width > bare.values.width, text);
  }
  assert.equal(parse('ستاند iPad A16 بدون جراب').phone.withCase, false);
});
