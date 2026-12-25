import { parseDesignDescription } from '../src/description-design.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults, geometry, interpret, normalize, standSeat, toSTL } from '../src/design.js';
import { catalog, digits, estimatePhone, normalizeDesign, parseRequest, phoneModels } from '../src/catalog.js';
import { createDesign } from '../src/shapes.js';
import { colorStops, colorTriangles, parseHex, toColor3MF } from '../src/model-colors.js';
import { strFromU8, unzipSync } from 'three/addons/libs/fflate.module.js';
import { isFoldedModel, phoneFamilies, deviceBrandForFamily, deviceFamiliesForBrand } from '../src/phone-models.js';
import { designGroups } from '../src/design-presets.js';
import { designForms } from '../src/design-forms.js';

test('brand filters partition the device catalog without losing any family or model', () => {
  const apple = deviceFamiliesForBrand('Apple');
  const samsung = deviceFamiliesForBrand('Samsung');
  assert(apple.includes('iPad') && apple.includes('iPad Pro') && apple.includes('iPhone Pro / Pro Max'));
  assert(samsung.includes('Galaxy S') && samsung.includes('Other Galaxy'));
  assert(apple.every(family => !samsung.includes(family)));
  assert.deepEqual(new Set([...apple,...samsung]), new Set(Object.keys(phoneFamilies)));
  assert.deepEqual(deviceFamiliesForBrand('all'), Object.keys(phoneFamilies));
  assert.deepEqual(deviceFamiliesForBrand('other'), []);
  assert.equal(deviceBrandForFamily('unknown'), null);
  for (const family of apple) assert.equal(deviceBrandForFamily(family), 'Apple');
  for (const family of samsung) assert.equal(deviceBrandForFamily(family), 'Samsung');
});

test('parses English and Arabic descriptions with measurements and color', () => {
  const en = interpret('A blue phone stand, 95 mm wide, with a 22 mm cable slot.', defaults);
  const ar = interpret('ستاند موبايل أحمر عرضه ٩٠ مم وفتحة الشاحن ١٨ مم', defaults);
  assert.equal(en.supported, true);
  assert.deepEqual([en.dimensions.width, en.dimensions.slot], [95, 22]);
  assert.deepEqual([ar.dimensions.width, ar.dimensions.slot, ar.dimensions.color], [90, 18, 'coral']);
});

test('supports relative edits, an empty slot, and bounded settings', () => {
  assert.equal(interpret('وسّع فتحة الشاحن ٣ مم', defaults).dimensions.slot, 19);
  assert.equal(interpret('phone stand without a charging slot', defaults).dimensions.slot, 0);
  assert.equal(interpret('a red vase', defaults).supported, false);
  assert.deepEqual(normalize({ width: 333, angle: 0, slot: 1, color: 'unknown' }),
    { ...defaults, width: 230, angle: 53, slot: 8 });
});

function verifyClosedMesh(faces) {
  const edges = new Map();
  const nodes = new Map();
  for (const [index, face] of faces.entries()) {
    assert.equal(face.length, 3);
    for (let i = 0; i < 3; i++) {
      const a = face[i].join(',');
      const b = face[(i + 1) % 3].join(',');
      assert.notEqual(a, b);
      const key = [a, b].sort().join('|');
      const edge = edges.get(key) ?? [];
      edge.push({ index, forward: a < b });
      edges.set(key, edge);
    }
  }
  for (const pair of edges.values()) {
    assert.equal(pair.length, 2);
    assert.notEqual(pair[0].forward, pair[1].forward);
    for (const [a, b] of [pair, [...pair].reverse()]) {
      if (!nodes.has(a.index)) nodes.set(a.index, []);
      nodes.get(a.index).push(b.index);
    }
  }
  const linked = new Set([0]);
  const todo = [0];
  while (todo.length) {
    for (const index of nodes.get(todo.pop())) {
      if (linked.has(index)) continue;
      linked.add(index);
      todo.push(index);
    }
  }
  assert.equal(linked.size, faces.length);
}

test('exports single watertight stands at default and extreme dimensions', () => {
  const configurations = [defaults, { ...defaults, slot: 0 },
    { width: 56, depth: 66, height: 114, angle: 53, slot: 30 },
    { width: 112, depth: 120, height: 59, angle: 77, slot: 8 }];
  for (const config of configurations) {
    const design = geometry(config);
    verifyClosedMesh(design.faces);
    assert.equal(design.size[0], config.width);
    assert.equal(design.size[2], config.height);
    assert.ok(design.size[1] >= config.depth && design.size.every(n => n <= 235));
    assert.ok(design.volume > 0);
    const stl = toSTL(design.faces);
    assert.equal(new DataView(stl).getUint32(80, true), design.faces.length);
    assert.equal(stl.byteLength, 84 + 50 * design.faces.length);
  }
  assert.ok(geometry(defaults).volume < geometry({ ...defaults, slot: 0 }).volume);
});

test('detects every design type from either language and applies requested geometry', () => {
  for (const [kind, definition] of Object.entries(catalog)) {
    for (const phrase of definition.example) {
      const result = parseRequest(phrase, 'stand', defaults, {}, definition.extra ? { forceKind: kind } : {});
      assert.equal(result.kind, kind, phrase);
      const shape = createDesign(kind, result.values, { phone: result.phone?.size, lettering: [[-4, 8, 8, 10]] });
      for (const faces of Object.values(shape.parts ?? { main: shape.faces })) verifyClosedMesh(faces);
      assert.ok(shape.volume > 0 && shape.size.every(value => value <= 235));
    }
  }
  const box = parseRequest('علبة ١٠٥ × ٧٠ × ٣٠ مم، من غير غطا، سمك الحيطة ٢٫٥ مم', 'stand', defaults);
  assert.deepEqual(box.values, { width: 105, depth: 70, height: 30, wall: 2.5, lid: 0, hinge: 0, magnets: 0, color: 'ocean' });
  assert.deepEqual(createDesign('box', box.values).size, [105, 70, 30]);
  assert.equal(parseRequest('خلّي الارتفاع ٥٠ مم', 'box', box.values).values.height, 50);
  assert.equal(parseRequest('box with a logo', 'box', box.values).error, 'unsupportedDetail');
  assert.equal(parseRequest('box width 65 cm', 'box', box.values).error, 'range');
  assert.equal(parseRequest('box width 65 inches', 'box', box.values).error, 'measurementUnit');
});

test('rejects truncated or overprecise dimensions instead of silently changing geometry', () => {
  for (const request of [
    'Box 1120 × 80 × 30 mm',
    'Box 1120 x 80 x 30 mm',
    'Box width 1120 mm, depth 80 mm, height 30 mm',
  ]) {
    const result = parseRequest(request, 'box', normalizeDesign('box'));
    assert.equal(result.error, 'range', request);
    assert.equal(result.field, 'width', request);
  }
  for (const request of [
    'Phone stand width 92.125 mm',
    'ستاند موبايل عرض ٩٢٫١٢٥ مم',
    'Box 92.125 × 80 × 30 mm',
  ]) {
    assert.equal(parseRequest(request, 'stand', defaults).error, 'measurementPrecision', request);
  }
  assert.equal(parseRequest('Phone stand width 92.12 mm', 'stand', defaults).values.width, 92.12);
  assert.equal(parseRequest('Box 120 × 80 × 30 mm', 'box', normalizeDesign('box')).values.width, 120);
});

test('keeps ten category definitions and internal preset fixtures', () => {
  assert.equal(designGroups.length, 10);
  assert.equal(designGroups.reduce((sum, group) => sum + group.examples.length, 0), 58);
  const ids = designGroups.map(group => group.id);
  assert.equal(new Set(ids).size, 10);
  for (const group of designGroups) {
    assert.ok(group.names[0].length > 0 && group.names[1].length > 0);
    assert.ok(group.examples.length >= 3, group.id);
    assert.ok(group.examples.every(example => example.names.every(Boolean) && example.prompts.every(Boolean)));
  }
});

test('groups every design once and applies matching bilingual presets to printable meshes', () => {
  const grouped = designGroups.flatMap(group => group.types);
  assert.deepEqual(grouped.sort(), Object.keys(catalog).filter(kind => !catalog[kind].extra).sort());
  for (const group of designGroups) {
    for (const kind of group.types) {
      const forms = new Set(group.examples.filter(example => example.kind === kind).map(example => example.form ?? 'standard'));
      assert.deepEqual(Array.from(forms).sort(), Object.keys(designForms[kind]).sort(), kind);
    }
    for (const { kind, prompts, form } of group.examples) {
      assert.ok(group.types.includes(kind), prompts[0]);
      const results = prompts.map(prompt => parseRequest(prompt, kind, normalizeDesign(kind)));
      for (const result of results) assert.equal(result.kind, kind, JSON.stringify({ prompts, result }));
      const [english, arabic] = results;
      assert.equal(english.values.form, form, prompts[0]);
      const { text: englishName, ...englishValues } = english.values;
      const { text: arabicName, ...arabicValues } = arabic.values;
      assert.deepEqual(englishValues, arabicValues, prompts[0]);
      assert.deepEqual(english.phone, arabic.phone, prompts[0]);
      if (catalog[kind].lettered) {
        assert.deepEqual([englishName, arabicName], [prompts[0].match(/“([^”]+)”/)[1], prompts[1].match(/«([^»]+)»/)[1]]);
      }
      const shape = createDesign(kind, english.values, { phone: english.phone?.size, lettering: [[-4, 8, 8, 10]] });
      assert.ok(shape.size.every(value => value > 0 && value <= 235), prompts[0]);
      for (const faces of Object.values(shape.parts ?? { main: shape.faces })) {
        verifyClosedMesh(faces);
        assert.ok(toSTL(faces).byteLength > 84, prompts[0]);
      }
    }
  }
});

test('every alternative form changes the printable mesh with identical measurements', () => {
  const lettering = [[-4, 8, 8, 10]];
  for (const [kind, choices] of Object.entries(designForms)) {
    const phone = kind === 'stand' ? estimatePhone('Galaxy S25 Ultra', true) : undefined;
    const defaultsForType = normalizeDesign(kind);
    const meshes = new Set();
    for (const form of Object.keys(choices)) {
      const design = createDesign(kind, { ...defaultsForType, form }, { phone, lettering });
      const parts = Object.values(design.parts ?? { main: design.faces });
      for (const faces of parts) verifyClosedMesh(faces);
      assert.ok(design.size.every(value => value > 0 && value <= 235), kind + ' ' + form);
      const stl = Buffer.from(toSTL(parts[0])).toString('base64');
      assert.ok(!meshes.has(stl), kind + ' ' + form);
      meshes.add(stl);
    }
  }
});

test('alternate stands stay connected at supported measurement extremes', () => {
  for (const form of ['frame', 'wedge', 'rails']) {
    const compact = createDesign('stand', { ...defaults, width: 56, depth: 66, height: 59, angle: 77, slot: 0, form },
      { phone: { width: 40, height: 65, thickness: 4 } });
    const large = createDesign('stand', { ...defaults, width: 112, depth: 120, height: 114, angle: 53, slot: 30, form },
      { phone: { width: 98, height: 205, thickness: 28 } });
    for (const design of [compact, large]) verifyClosedMesh(design.faces);
  }
});

test('new models stay within the print bed and have flat bases at size limits', () => {
  for (const kind of ['coaster', 'saucer', 'keytag', 'ball']) {
    const fields = Object.entries(catalog[kind].fields);
    for (const edge of [0, 1]) {
      const values = Object.fromEntries(fields.map(([name, range]) => [name, range[edge]]));
      const mesh = createDesign(kind, values, { lettering: [[2, 8, 6, 6]] });
      verifyClosedMesh(mesh.faces);
      assert.ok(mesh.size.every(value => value > 0 && value <= 235), kind);
      const onBed = mesh.faces.some(face => face.every(vertex => vertex[2] === 0));
      assert.ok(onBed, kind);
    }
  }
});

test('selects precise phone variants and changes stand size with measured devices', () => {
  const apple = parseRequest('ستاند آيفون ١٥ برو ماكس بالكفر', 'stand', defaults);
  assert.equal(apple.phone.model, 'iPhone 15 Pro Max');
  assert.equal(apple.phone.withCase, true);
  assert.equal(apple.phone.size.width, 79.7);
  const samsung = parseRequest('Galaxy S24+ stand without a cable slot', 'stand', defaults);
  assert.equal(samsung.phone.model, 'Galaxy S24+');
  assert.equal(samsung.values.slot, 0);
  const bare = estimatePhone('Galaxy S25 Ultra', false);
  const phone = { ...bare, width: 89, thickness: 19 };
  assert.deepEqual(createDesign('stand', normalizeDesign('stand'), { phone }).size, [103, 91, 89]);
  assert.equal(parseRequest('Galaxy S29 Edge stand', 'stand', defaults).error, 'unknownPhone');
});

test('preserves fractional phone fit dimensions in both the model and STL', () => {
  for (const [withCase, expectedWidths] of [[false, [92, 91.6]], [true, [95, 94.6]]]) {
    const iphone = estimatePhone('iPhone 17 Pro Max', withCase);
    const galaxy = estimatePhone('Galaxy S25 Ultra', withCase);
    const fitted = [iphone, galaxy].map(phone => createDesign('stand', defaults, { phone }));
    assert.deepEqual(fitted.map(design => design.size[0]), expectedWidths);
    assert.ok(fitted.every(design => design.size[1] === 91 && design.size[2] === 89));
    assert.ok(standSeat(defaults.angle, iphone) > standSeat(defaults.angle, galaxy));
    const commonWidth = { ...defaults, width: 98.25 };
    const [lhs, rhs] = [iphone, galaxy].map(phone => createDesign('stand', commonWidth, { phone }));
    assert.deepEqual(lhs.size, rhs.size);
    assert.notDeepEqual(lhs.faces, rhs.faces);
    for (const [index, design] of fitted.entries()) {
      verifyClosedMesh(design.faces);
      const stl = new DataView(toSTL(design.faces));
      let maxX = 0, minX = 0;
      for (let offset = 84; offset < stl.byteLength; offset += 50) {
        for (let vertex = 0; vertex < 3; vertex++) {
          const x = stl.getFloat32(offset + 12 + vertex * 12, true);
          maxX = Math.max(maxX, x);
          minX = Math.min(minX, x);
        }
      }
      assert.ok(Math.abs(maxX - minX - expectedWidths[index]) < 1e-4);
    }
  }
});

test('finds iPhone and Galaxy families and fits short folded models', () => {
  const examples = [
    ['iPhone SE 2022 stand', 'iPhone SE (3rd generation)', 138.4],
    ['iPhone 13 mini stand', 'iPhone 13 mini', 131.5],
    ['iPhone 17e stand', 'iPhone 17e', 146.7],
    ['ايفون Air بالكفر', 'iPhone Air', 159.2],
    ['iPhone Duo folded', 'iPhone Duo', 117.8],
    ['ستاند سامسونج A٥٧', 'Galaxy A57 5G', 161.5],
    ['Fold8 Ultra stand', 'Galaxy Z Fold8 Ultra', 158.4],
    ['ستاند سامسونج فليب ٨', 'Galaxy Z Flip8', 85.7],
    ['Galaxy S26+ stand', 'Galaxy S26+', 158.4],
    ['Samsung F56 5G stand', 'Galaxy F56 5G', 162],
    ['Galaxy Note20 Ultra stand', 'Galaxy Note20 Ultra', 164.8],
  ];
  for (const [request, model, height] of examples) {
    const result = parseRequest(request, 'stand', defaults);
    assert.equal(result.phone?.model, model, request);
    assert.equal(result.phone.size.height, height, request);
  }
  assert.ok(isFoldedModel('Galaxy Z Flip8'));
  assert.equal(parseRequest('Galaxy Z Fold8 Ultra stand unfolded', 'stand', defaults).error, 'foldedOnly');
  assert.equal(parseRequest('Galaxy A17 5G Ultra', 'stand', defaults).error, 'unknownPhone');
  assert.ok(Object.hasOwn(phoneFamilies, 'Samsung W'));
  assert.ok(Object.hasOwn(phoneFamilies, 'Galaxy C'));
  for (const model of Object.keys(phoneModels)) {
    assert.equal(parseRequest(model, 'stand', defaults).phone?.model, model);
    const phone = estimatePhone(model, false);
    verifyClosedMesh(createDesign('stand', defaults, { phone }).faces);
  }
});

test('recognizes every iPhone Pro and Pro Max from 11 through 18', () => {
  for (let generation = 11; generation <= 18; generation++) {
    for (const variant of ['Pro', 'Pro Max']) {
      const model = `iPhone ${generation} ${variant}`;
      assert.ok(Object.hasOwn(phoneModels, model));
      const result = parseRequest(`${model} stand`, 'stand', defaults);
      assert.equal(result.phone.model, model);
      verifyClosedMesh(createDesign('stand', result.values, { phone: result.phone.size }).faces);
    }
  }
  const apple17 = parseRequest('iPhone 17 Pro Max stand', 'stand', defaults);
  assert.deepEqual(apple17.phone.size, { width: 78, height: 163.4, thickness: 8.75 });
  const apple18 = parseRequest('ستاند ايفون ١٨ برو ماكس بالكفر', 'stand', defaults);
  assert.equal(apple18.phone.model, 'iPhone 18 Pro Max');
  assert.deepEqual(apple18.phone.size, { width: 81, height: 166.4, thickness: 11.75 });
});

test('exports exact custom colors in a closed 3MF mesh split at the selected heights', () => {
  assert.equal(parseHex('#f0B'), '#ff00bb');
  assert.equal(parseRequest('Box #901ABC', 'stand', defaults).values.color, '#901abc');
  const shape = createDesign('stand', defaults);
  const red = '#fa2345', cyan = '#18dfee', purple = '#ad76fc';
  const stops = colorStops([{ percent: 60, color: purple }, { percent: 25, color: cyan }], shape.size[2]);
  assert.deepEqual(stops.map(stop => stop.height), [22.25, 53.4]);
  const triangles = colorTriangles(shape.faces, red, stops);
  const file = unzipSync(toColor3MF(triangles));
  assert.deepEqual(Object.keys(file).sort(), ['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels']);
  const xml = strFromU8(file['3D/3dmodel.model']);
  for (const color of [red, cyan, purple]) assert.ok(xml.includes(`displaycolor="${color.toUpperCase()}FF"`));
  const vertices = [...xml.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g)]
    .map(match => match.slice(1).map(Number));
  const faces = [...xml.matchAll(/<triangle v1="(\d+)" v2="(\d+)" v3="(\d+)"/g)]
    .map(match => match.slice(1).map(id => vertices[Number(id)]));
  verifyClosedMesh(faces);
  for (const { face, color } of triangles) {
    if (color === cyan) assert.ok(face.every(point => point[2] >= 22.25 && point[2] <= 53.4));
  }
  const thickness = Math.fround(2.4);
  const letterStop = colorStops([{ percent: 50, letters: true, color: cyan }], 4.4, 2.4);
  const top = [[0, 0, thickness], [1, 0, thickness], [0, 1, thickness]];
  assert.equal(colorTriangles([top], red, letterStop)[0].color, red);
});

test('fits iPad presets and cases inside the M5 build area', () => {
  for (const [request, model, measurements] of [
    ['iPad 11 A16 stand', 'iPad (A16)', [179.5, 248.6, 7]],
    ['حامل آيباد الجيل ١٠', 'iPad (10th generation)', [179.5, 248.6, 7]],
    ['حامل ايباد ٦', 'iPad (6th generation)', [169.5, 240, 7.5]],
  ]) {
    const result = parseRequest(request, 'stand', defaults);
    assert.equal(result.phone?.model, model, request);
    const { width, height, thickness } = result.phone.size;
    assert.deepEqual([width, height, thickness], measurements, request);
  }
  assert.equal(parseRequest('iPad 60 stand', 'stand', defaults).error, 'unknownPhone');
  for (const family of ['iPad', 'iPad Air', 'iPad mini', 'iPad Pro']) {
    for (const model of Object.keys(phoneFamilies[family])) {
      const phone = estimatePhone(model, true);
      for (const form of Object.keys(designForms.stand)) {
        const stand = createDesign('stand', { ...defaults, form }, { phone });
        assert.ok(stand.size[0] >= phone.width, model);
        assert.ok(stand.size.every(value => value <= 235), model);
        verifyClosedMesh(stand.faces);
      }
    }
  }
});

test('a length written with a degree unit is refused, while real angles still work', () => {
  const box = normalizeDesign('box', {});
  assert.equal(parseRequest('box width 40 degrees height 30 mm', 'box', box).error, 'measurementUnit');
  assert.equal(parseRequest('صندوق عرضه ٤٠ درجة ارتفاعه ٣٠ مم', 'box', box).error, 'measurementUnit');
  const stand = parseRequest('stand angle 60 deg height 100 mm', 'stand', normalizeDesign('stand', {}));
  assert.equal(stand.error, undefined);
  assert.equal(stand.dimensions?.angle ?? stand.values?.angle, 60);
});

test('conflicting size triples, degree units and "without a hinge" are handled', () => {
  const parse = text => parseRequest(text, 'box', normalizeDesign('box'), {}, { forceKind: 'box' });
  assert.equal(parse('box 40 x 50 x 60 degrees, wall 2 mm').error, 'measurementUnit');
  assert.equal(parse('صندوق ٤٠ × ٥٠ × ٦٠ درجة').error, 'measurementUnit');
  assert.equal(parse('box 40 x 50 x 60 mm, 70 x 80 x 90 mm').error, 'conflict');
  assert.equal(parse('box 40 x 50 x 60 mm, width 100 mm').error, 'conflict');
  const same = parse('box 40 x 50 x 60 mm, width 40 mm');
  assert.equal(same.error, undefined);
  assert.equal(same.values.width, 40);
  assert.equal(parse('box 50 x 50 x 50 mm without a hinge').values.hinge, 0);
  assert.equal(parse('box 50 x 50 x 50 mm without a magnet').values.magnets, 0);
  assert.equal(parse('box 50 x 50 x 50 mm with a hinge').values.hinge, 1);
});

test('round 4 parser rules: every size triple, number ownership, ball units, removal words, cross-field limits', async () => {
  const { parseDesignDescription } = await import('../src/description-design.js');
  assert.equal(parseDesignDescription('box 40 x 50 x 60 mm, 40 x 50 x 60 mm, 80 x 50 x 60 mm').error, 'conflict');
  const owned = parseDesignDescription('box 40 mm wide 50 mm deep 60 mm high');
  assert.deepEqual([owned.values.width, owned.values.depth, owned.values.height], [40, 50, 60]);
  const labelFirst = parseDesignDescription('washer diameter 20 mm hole 6 mm thickness 3 mm');
  assert.deepEqual([labelFirst.values.diameter, labelFirst.values.hole], [20, 6]);
  assert.equal(parseDesignDescription('ball diameter 40 degrees, size 40 mm').error, 'measurementUnit');
  const removed = parseRequest('box without a hinge and without magnets', 'box', { ...normalizeDesign('box'), hinge: 1, magnets: 1 });
  assert.deepEqual([removed.values.hinge, removed.values.magnets], [0, 0]);
  const refused = parseDesignDescription('washer diameter 12 mm hole 10 mm thickness 3 mm');
  assert.equal(refused.error, 'range');
  assert.equal(refused.field, 'hole');
  assert.deepEqual(refused.range, [3, 8]);
  assert.equal(parseDesignDescription('washer diameter 12 mm thickness 3 mm').values.hole, 8);  // a default hole is lowered, not refused
});

test('ice cream and cactus reach exactly the requested height', () => {
  for (const [kind, height] of [['icecream', 120], ['cactus', 100]]) {
    const model = createDesign(kind, { height });
    assert.ok(Math.abs(model.size[2] - height) < .5, `${kind} is ${model.size[2]} mm high`);
  }
});

test('an Arabic word that merely ends like a box word is not a box (round 5 #8), prefixes still work', () => {
  assert.notEqual(parseRequest('معلبة قطر 50 مم', 'stand', {}).kind, 'box');
  for (const text of ['علبة 60*40*30 مم', 'العلبة 60*40*30 مم', 'بعلبة 60*40*30 مم', 'وعلبة 60*40*30 مم']) assert.equal(parseRequest(text, 'stand', {}).kind, 'box', text);
});

test('"increase width to N" sets N, "by N" adds N, a relative change next to a size triple conflicts, Arabic thousands separator is removed (round 6)', () => {
  const cur = normalizeDesign('box', { width: 100, depth: 80, height: 40 });
  assert.equal(parseRequest('increase width to 120', 'box', cur).values.width, 120);
  assert.equal(parseRequest('increase width by 10', 'box', cur).values.width, 110);
  assert.equal(parseRequest('decrease width to 60', 'box', cur).values.width, 60);
  assert.equal(parseRequest('box 100 x 80 x 40 mm, increase width 10', 'box', cur).error, 'conflict');
});

test('round 7 parser rules: leading-dot decimals, repeated names, hinge without lid, degree unit on a second triple', () => {
  assert.equal(digits('.5 cm'), '0.5 cm');
  const cur = normalizeDesign('box', {});
  assert.equal(parseRequest('box width 40 mm width 70 mm', 'box', cur).error, 'conflict');
  assert.equal(parseRequest('box width 40 mm width 40 mm', 'box', cur).values.width, 40);
  assert.equal(parseRequest('box 40 x 50 x 60 mm without a lid with a hinge', 'box', cur).error, 'conflict');
  assert.equal(parseRequest('box 40 x 50 x 60 mm 40 x 50 x 60 degrees', 'box', cur).error, 'measurementUnit');
});

test('reads centimetres and millimetres in any common spelling', () => {
  for (const request of ['box 8 x 6 x 3 cm', 'box 80 mm x 60 mm x 30 mm', 'علبة 8*6*3 سم', 'علبة عرض 8 سنتي عمق 6 سنتي ارتفاع 3 سنتي', 'علبة عرض ٨٠ ملي عمق ٦٠ ملليمتر ارتفاع ٣ سنتى']) {
    const { values } = parseRequest(request, 'box', defaults);
    assert.deepEqual([values.width, values.depth, values.height], [80, 60, 30], request);
  }
});

test('a lone size sets the diameter of round shapes and asks otherwise', () => {
  for (const [request, size] of [['pen holder 60 mm', 60], ['حامل أقلام ٦ سنتي', 60], ['plant pot 10 cm', 100], ['saucer 90 mm', 90]]) {
    assert.equal(parseRequest(request, 'box', defaults).values.diameter, size, request);
    // the Description card also reads it as the diameter, and then says the height is missing (a pen holder, pot or saucer needs both)
    assert.deepEqual(parseDesignDescription(request).issues[0].given, [['diameter', size]], request);
  }
  assert.deepEqual(parseRequest('wall hook 40 mm', 'box', defaults).unused, ['40']);
  assert.deepEqual(parseRequest('box 8 سنتي', 'box', defaults).unused, ['80']);
});

test('a number that fits no measurement is reported, never refused or dropped silently', () => {
  for (const [request, unused] of [['حامل ايفون 15 بجراب 3 مم', ['3']], ['Samsung S24 stand 12 mm thick', ['12']], ['keytag "Nour" 60 mm', ['60']], ['nameplate "Ali" 120 x 40 mm', ['120', '40']], ['box 100 x 70 mm', ['100', '70']], ['coaster 90 mm with 3 mm rim', ['90', '3']]]) {
    const result = parseRequest(request, 'box', defaults);
    assert.equal(result.error, undefined, request);
    assert.deepEqual(result.unused, unused, request);
  }
  for (const request of ['علبة 100 × 70 × 30 مم سمك 3 مم', 'box 100 x 70 x 30 mm thickness 3 mm']) {
    const result = parseRequest(request, 'box', defaults);
    assert.equal(result.unused, undefined, request);
    assert.equal(result.values.wall, 3, request);
  }
});

test('the description card takes the one unnamed number of a round shape as its diameter', () => {
  for (const [request, diameter, height] of [['pen holder 60 mm height 100 mm', 60, 100], ['حامل أقلام ٦ سم ارتفاعه ١٠ سم', 60, 100], ['height 100 mm pen holder 60 mm', 60, 100]]) {
    const { values } = parseDesignDescription(request);
    assert.deepEqual([values.diameter, values.height], [diameter, height], request);
  }
  assert.equal(parseDesignDescription('coaster 9 cm thickness 4 mm height 8 mm').values.diameter, 90);
  assert.equal(parseDesignDescription('plant pot 10 cm height 9 cm with 3 drainage holes').values.drains, 3);
});

test('reads "by", "في" and a decimal comma; a count in millimetres is not a count', () => {
  for (const request of ['box 8 by 6 by 3 cm', 'علبة ٨ في ٦ في ٣ سم', 'علبة 8 سم في 6 سم في 3 سم']) {
    const { values } = parseRequest(request, 'box', defaults);
    assert.deepEqual([values.width, values.depth, values.height], [80, 60, 30], request);
  }
  assert.equal(parseRequest('علبة عرض 8,5 سم', 'box', defaults).values.width, 85);
  const pot = parseRequest('plant pot diameter 100 mm drainage holes 5 mm', 'box', defaults);
  assert.deepEqual(pot.unused, ['5']);
  assert.notEqual(pot.values.drains, 5);
  assert.equal(parseDesignDescription('plant pot diameter 100 mm drainage holes 5 mm').error, 'detail');
});

