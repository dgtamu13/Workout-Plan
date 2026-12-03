#!/usr/bin/env node
// Tests for docs/food-lookup.js: barcode validation, Open Food Facts parsing (per 100 g, per serving, kJ, bad data), lookup and search
// with a mocked fetch, and the food records the Meals tab stores. Run with: npm test
const assert = require('assert');
const F = require('../docs/food-lookup.js');

let passed = 0, failed = 0;
function check(name, fn) {
  const done = () => { passed++; console.log('  ok   ' + name); };
  const fail = e => { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').join('\n       ')); };
  try { const r = fn(); if (r && r.then) return r.then(done, fail); done(); } catch (e) { fail(e); }
}
const respond = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const mockFetch = routes => { const calls = []; const f = async url => { calls.push(url); for (const [re, fn] of routes) if (re.test(url)) return fn(url); return respond(404, null); }; f.calls = calls; return f; };

const GREEK = { code: '0036000291452', product_name: 'Plain Greek Yogurt', brands: 'Fage, Other', serving_size: '170 g', serving_quantity: 170,
  nutriments: { 'energy-kcal_100g': 59, proteins_100g: 10.3, fat_100g: 0.4, carbohydrates_100g: 3.6 } };

(async () => {
  console.log('Barcodes');
  check('Valid EAN-13, UPC-A and EAN-8 pass the check digit; typos and odd lengths fail', () => {
    for (const c of ['4006381333931', '036000291452', '96385074', '0036000291452', ' 4006 3813 33931 ']) assert.ok(F.validBarcode(c), c);
    for (const c of ['4006381333932', '036000291453', '12345', 'abc', '', null, '123456789012345']) assert.ok(!F.validBarcode(c), String(c));
    assert.strictEqual(F.cleanBarcode(' 4006 3813 33931 '), '4006381333931');
  });

  console.log('Parsing');
  check('Per-100 g values, the brand and the serving are read', () => {
    const p = F.parseProduct(GREEK, '0036000291452');
    assert.deepStrictEqual([p.name, p.brand, p.kcal, p.p, p.f, p.c, p.servingG, p.code], ['Plain Greek Yogurt', 'Fage', 59, 10.3, 0.4, 3.6, 170, '0036000291452']);
    assert.deepStrictEqual(p.warnings, []);
  });
  check('kJ-only energy is converted; per-serving-only labels are scaled to 100 g with a note', () => {
    const kj = F.parseProduct({ product_name: 'Oats', nutriments: { energy_100g: 1550, proteins_100g: 13, fat_100g: 7, carbohydrates_100g: 60 } });
    assert.ok(Math.abs(kj.kcal - 370.5) < 0.1, String(kj.kcal));
    const sv = F.parseProduct({ product_name: 'Bar', serving_size: '40 g', serving_quantity: '40', nutriments: { 'energy-kcal_serving': 160, proteins_serving: 10, fat_serving: 6, carbohydrates_serving: 16 } });
    assert.deepStrictEqual([sv.kcal, sv.p, sv.f, sv.c, sv.servingG], [400, 25, 15, 40, 40]);
    assert.ok(sv.warnings.some(w => /serving size/.test(w)));
  });
  check('Serving size is read from text when no quantity is given; ml counts as grams', () => {
    assert.strictEqual(F.parseProduct({ product_name: 'x', serving_size: '1 bar (45g)', nutriments: { 'energy-kcal_100g': 400 } }).servingG, 45);
    assert.strictEqual(F.parseProduct({ product_name: 'x', serving_size: '240 ml', nutriments: { 'energy-kcal_100g': 42 } }).servingG, 240);
    assert.strictEqual(F.parseProduct({ product_name: 'x', nutriments: { 'energy-kcal_100g': 42 } }).servingG, null);
  });
  check('Missing calories → unusable; impossible or inconsistent numbers → a warning to check the label', () => {
    assert.strictEqual(F.parseProduct({ product_name: 'x', nutriments: { proteins_100g: 5 } }), null);
    assert.strictEqual(F.parseProduct(null), null);
    assert.ok(F.parseProduct({ product_name: 'x', nutriments: { 'energy-kcal_100g': 3000, proteins_100g: 5 } }).warnings.some(w => /look wrong/.test(w)));
    assert.ok(F.parseProduct({ product_name: 'x', nutriments: { 'energy-kcal_100g': 500, proteins_100g: 5, fat_100g: 1, carbohydrates_100g: 5 } }).warnings.some(w => /do not match/.test(w)));
    assert.ok(F.parseProduct({ nutriments: { 'energy-kcal_100g': 100, proteins_100g: 10, fat_100g: 2, carbohydrates_100g: 12 } }).warnings.some(w => /No name/.test(w)));
  });

  console.log('Lookup and search (mocked network)');
  await check('A scanned barcode finds the product; a 12-digit UPC is retried as a 13-digit EAN', async () => {
    const f = mockFetch([[/product\/0036000291452/, () => respond(200, { status: 1, product: { ...GREEK, code: '0036000291452' } })], [/product\//, () => respond(200, { status: 0 })]]);
    const r = await F.lookup('036000291452', f);
    assert.strictEqual(r.product.name, 'Plain Greek Yogurt'); assert.strictEqual(f.calls.length, 2, 'tried 12 then 13 digits');
    assert.ok(/fields=/.test(f.calls[0]) && /^https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\//.test(f.calls[0]));
  });
  await check('Unknown product, invalid barcode, server errors and timeouts are reported, not swallowed', async () => {
    assert.deepStrictEqual(await F.lookup('4006381333931', mockFetch([[/./, () => respond(404, null)]])), { notFound: true, code: '4006381333931' });
    assert.deepStrictEqual(await F.lookup('4006381333932', mockFetch([])), { invalid: true, code: '4006381333932' });
    await assert.rejects(F.lookup('4006381333931', mockFetch([[/./, () => respond(503, {})]])), /lookup failed \(503\)/);
    await assert.rejects(F.lookup('4006381333931', async () => { throw new Error('network down'); }), /network down/);
  });
  await check('Name search returns parsed products with calories, skips the rest, and ignores short queries', async () => {
    const f = mockFetch([[/search\.pl/, () => respond(200, { products: [GREEK, { product_name: 'No data', nutriments: {} }, { ...GREEK, product_name: 'Skyr', code: '2', nutriments: { 'energy-kcal_100g': 63, proteins_100g: 11, fat_100g: 0.2, carbohydrates_100g: 4 } }] })]]);
    const r = await F.search('greek yogurt', f);
    assert.deepStrictEqual(r.map(x => x.name), ['Plain Greek Yogurt', 'Skyr']); assert.ok(/search_terms=greek%20yogurt/.test(f.calls[0]));
    assert.deepStrictEqual(await F.search('a', f), []); assert.strictEqual(f.calls.length, 1);
  });

  console.log('Stored foods');
  check('toFood makes a per-100 g custom food keyed by barcode; edits win; the brand is added once', () => {
    const p = F.parseProduct(GREEK, '0036000291452');
    const a = F.toFood(p); assert.strictEqual(a.id, 'bc-0036000291452');
    assert.deepStrictEqual(a.doc, { name: 'Plain Greek Yogurt (Fage)', kcal: 59, p: 10.3, f: 0.4, c: 3.6, custom: true, barcode: '0036000291452', servingG: 170, sv: { amt: 170, unit: 'g' } });
    const b = F.toFood(p, { name: 'Fage 0% Greek', kcal: '57', p: '10', f: '', c: '3.5' }); assert.deepStrictEqual([b.doc.name, b.doc.kcal, b.doc.p, b.doc.f, b.doc.c], ['Fage 0% Greek', 57, 10, 0.4, 3.5]);
    assert.strictEqual(F.toFood({ ...p, name: 'Fage Greek Yogurt' }).doc.name, 'Fage Greek Yogurt', 'brand already in the name');
    assert.strictEqual(F.toFood({ name: 'Home soup', kcal: 80, p: 4, f: 2, c: 10, code: '', brand: '' }).id, 'u-home-soup');
  });
  check('Quick add stores the totals as one 100 g portion of a hidden one-off food; bad input is refused', () => {
    const q = F.quickFood('Burrito bowl', '720', '45', '', '70', 12345);
    assert.deepStrictEqual(q, { id: 'q-12345', doc: { name: 'Burrito bowl', kcal: 720, p: 45, f: 0, c: 70, custom: true, quick: true } });
    assert.strictEqual(F.quickFood('x', '', 1, 1, 1, 1), null); assert.strictEqual(F.quickFood('x', -5, 1, 1, 1, 1), null);
    assert.strictEqual(F.quickFood('', 100, 0, 0, 0, 1).doc.name, 'Quick add');
  });
  check('Servings convert to grams', () => {
    const p = F.parseProduct(GREEK); assert.strictEqual(F.gramsFor(p, 1), 170); assert.strictEqual(F.gramsFor(p, 0.5), 85); assert.strictEqual(F.gramsFor({ servingG: null }, 2), null);
  });

  console.log('Units and label basis');
  check('A per-serving label becomes per 100 g; per-100 g labels pass through; no serving size → null', () => {
    assert.deepStrictEqual(F.per100({ kcal: 180, p: 20, f: 9, c: 22 }, 'serv', 60), { kcal: 300, p: 33.33, f: 15, c: 36.67 });
    assert.deepStrictEqual(F.per100({ kcal: '59', p: 10.3, f: '', c: 3.6 }, 'p100', null), { kcal: 59, p: 10.3, f: null, c: 3.6 });
    assert.strictEqual(F.per100({ kcal: 180 }, 'serv', null), null);
    assert.strictEqual(F.per100({ kcal: 180 }, 'serv', 0), null);
  });
  check('Units convert to and from grams (weight, volume, serving); unknown or negative amounts are refused', () => {
    assert.strictEqual(F.toGrams(2, 'oz'), 56.7); assert.strictEqual(F.toGrams(1, 'cup'), 240); assert.strictEqual(F.toGrams(2, 'tbsp'), 30);
    assert.strictEqual(F.toGrams(1.5, 'serving', 40), 60); assert.strictEqual(F.toGrams(1, 'serving', null), null);
    assert.strictEqual(F.toGrams(1, 'bushel'), null); assert.strictEqual(F.toGrams(-1, 'g'), null); assert.strictEqual(F.toGrams('', 'g'), null);
    assert.strictEqual(F.fromGrams(56.7, 'oz'), 2); assert.strictEqual(F.fromGrams(60, 'serving', 30), 2);
  });
  check('The label serving keeps its own unit (ml, fl oz, L, g) and its weight', () => {
    const sv = x => { const p = F.parseProduct({ product_name: 'x', serving_size: x, nutriments: { 'energy-kcal_100g': 100 } }); return [p.servingAmt, p.servingUnit, p.servingG]; };
    assert.deepStrictEqual(sv('330 ml'), [330, 'ml', 330]); assert.deepStrictEqual(sv('1 bar (45g)'), [45, 'g', 45]);
    assert.deepStrictEqual(sv('0.5 L'), [0.5, 'L', 500]); assert.deepStrictEqual(sv('12 fl oz'), [12, 'fl oz', 354.88]);
    assert.deepStrictEqual(sv('1 cup'), [null, null, null]);
    assert.strictEqual(F.toGrams(2, 'kg'), 2000); assert.strictEqual(F.toGrams(1, 'L'), 1000); assert.strictEqual(F.toGrams(1, 'lb'), 453.59);
    const d = F.toFood({ name: 'Tea', brand: '', code: '1234', servingG: 330, servingAmt: 330, servingUnit: 'ml' }, { name: 'Tea', kcal: 40, p: 0, f: 0, c: 10 }).doc;
    assert.deepStrictEqual(d.sv, { amt: 330, unit: 'ml' });
  });
  check('The saved food keeps two decimals so small servings do not drift', () => {
    const v = F.per100({ kcal: 180, p: 20, f: 9, c: 22 }, 'serv', 60), f = F.toFood({ name: 'Pastry', brand: '', code: '', servingG: 60 }, { name: 'Pastry', ...v }).doc;
    assert.ok(Math.abs(f.p * 0.6 - 20) < 0.01 && Math.abs(f.kcal * 0.6 - 180) < 0.01 && f.servingG === 60);
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
