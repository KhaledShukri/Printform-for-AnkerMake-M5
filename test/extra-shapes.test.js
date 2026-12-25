import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from '../src/catalog.js';
import { parseDesignDescription, createDescriptionMesh } from '../src/description-design.js';
import { inspectMesh } from '../src/photo-mesh.js';

const extras = Object.entries(catalog).filter(([, d]) => d.extra);
const parse = text => parseDesignDescription(text);

test('description supports the 12 core shapes plus 111 extra shapes, hidden from the Design card catalog', () => {
  assert.equal(Object.keys(catalog).length, 123);
  assert.equal(extras.length, 111);
});

test('every extra shape parses its English and Arabic example and builds a closed mesh inside the M5 bed', () => {
  for (const [kind, def] of extras) for (const phrase of def.example) {
    const result = parse(phrase);
    assert.equal(result.kind, kind, phrase);
    const mesh = createDescriptionMesh(result);
    const info = inspectMesh(mesh.faces);
    assert.ok(info.closed, phrase);
    assert.ok(info.size.every((value, i) => value <= [235, 235, 250][i] + .01), phrase);
  }
});

test('extra shapes honor requested measurements, bare sizes, cm and color', () => {
  assert.deepEqual(parse('cube 30 mm').values, { side: 30, color: 'ocean' });
  assert.equal(parse('مكعب 3 سم').values.side, 30);
  const heart = parse('red heart width 6 cm thickness 5 mm');
  assert.deepEqual([heart.values.width, heart.values.thickness, heart.values.color], [60, 5, '#ff0000']);
  assert.equal(parse('gear diameter 60 mm, 12 teeth, thickness 5 mm, hole 8 mm').values.teeth, 12);
  assert.equal(parse('stairs 60 × 80 × 40 mm steps 6').values.steps, 6);
  const cylinder = createDescriptionMesh(parse('cylinder diameter 40 mm height 20 mm'));
  assert.deepEqual(cylinder.size, [40, 40, 20]);
  const hex = parse('hexagonal prism diameter 40 mm height 25 mm');
  assert.equal(hex.kind, 'hexprism');
});

test('extra shapes keep strict rejection: ranges, handles, weapons and mixed shapes', () => {
  assert.equal(parse('cube 300 mm').error, 'range');
  assert.equal(parse('mug diameter 80 mm height 95 mm with handle').error, 'unsupportedDetail');
  assert.equal(parse('dragon vase 90 mm').error, 'unsupported');
  assert.equal(parse('cube and sphere 30 mm').error, 'oneShape');
  assert.ok(parse('vase diameter 90 mm height 140 mm').kind === 'vase');
});

test('existing shapes are not hijacked by the new words', () => {
  assert.equal(parse('ball diameter 40 mm').kind, 'ball');
  assert.equal(parse('sphere diameter 40 mm').kind, 'ball');
  assert.equal(parse('pen holder straight cup diameter 72 mm height 86 mm').kind, 'pen');
  assert.equal(parse('cable organizer solid block 5 channels 6 mm cable diameter').kind, 'cable');
  assert.equal(parse('name plate "Nour" width 120 mm').kind, 'nameplate');
});
