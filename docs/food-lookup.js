// Packaged-food lookup for the Meals tab: barcode validation, Open Food Facts product and search parsing, and the food records
// the app stores (per 100 g, like every food in the library). Pure logic with an injectable fetch so it can be tested without a network.
(function (root, factory) {
  const lib = factory();
  if (typeof module === 'object' && module.exports) module.exports = lib; else root.FoodLookup = lib;
})(typeof self !== 'undefined' ? self : this, function () {
  const BASE = 'https://world.openfoodfacts.org';
  // Units of measure. Weight units are exact; volume units count 1 ml as 1 g (right for water-like foods, an estimate for others).
  const UNIT_G = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592, ml: 1, L: 1000, 'fl oz': 29.5735, cup: 240, tbsp: 15, tsp: 5 };
  const num = v => (v === null || v === undefined || v === '' || Number.isNaN(+v)) ? null : +v;
  const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

  // GTIN check: 8, 12, 13 or 14 digits whose last digit is the GS1 check digit.
  function validBarcode(code) {
    const s = String(code || '').replace(/\s+/g, '');
    if (!/^\d+$/.test(s) || ![8, 12, 13, 14].includes(s.length)) return false;
    const d = s.split('').map(Number), check = d.pop();
    const sum = d.reverse().reduce((a, n, i) => a + n * (i % 2 === 0 ? 3 : 1), 0);
    return (10 - (sum % 10)) % 10 === check;
  }
  const cleanBarcode = code => String(code || '').replace(/\s+/g, '');

  // "30 g", "1 cup (240 ml)", "2 tbsp (32g)": the gram or ml amount in brackets or at the start.
  // The label's serving as { amt, unit, g }: "330 ml" → 330 ml; "1 bar (45g)" → 45 g. g is the weight (ml counted as g).
  const UNIT_ALIAS = { gr: 'g', l: 'L', 'fl oz': 'fl oz', 'fl. oz': 'fl oz', floz: 'fl oz' };
  function servingParts(p) {
    const m = /(\d+(?:[.,]\d+)?)\s*(fl\.?\s?oz|ml|kg|gr|g|oz|l)\b/i.exec(String(p.serving_size || ''));
    const q = num(p.serving_quantity), unit = m ? (UNIT_ALIAS[m[2].toLowerCase().replace(/\s+/g, ' ')] || m[2].toLowerCase()) : (q > 0 ? 'g' : null);
    const amt = q > 0 && q < 5000 && (!m || ['g', 'ml'].includes(unit)) ? q : m ? +m[1].replace(',', '.') : null;
    if (!amt || !UNIT_G[unit]) return null;
    const g = round(amt * UNIT_G[unit], 2); return g > 0 && g < 5000 ? { amt, unit, g } : null;
  }
  const servingGrams = p => { const s = servingParts(p); return s ? s.g : null; };

  // One OFF product (or search hit) → { name, brand, code, kcal, p, f, c (per 100 g), servingG, servingLabel, warnings } or null.
  function parseProduct(p, code) {
    if (!p || typeof p !== 'object') return null;
    const n = p.nutriments || {}, warnings = [], sg = servingGrams(p);
    const per100 = k => num(n[`${k}_100g`]);
    let kcal = per100('energy-kcal'); if (kcal === null && per100('energy') !== null) kcal = per100('energy') / 4.184;
    let pr = per100('proteins'), fat = per100('fat'), carb = per100('carbohydrates');
    // Only per-serving numbers on the label: scale them to 100 g when the serving size is known.
    const perServing = k => num(n[`${k}_serving`]);
    if ((kcal === null || pr === null || fat === null || carb === null) && sg) {
      const f = 100 / sg, ks = perServing('energy-kcal') ?? (perServing('energy') !== null ? perServing('energy') / 4.184 : null);
      if (kcal === null && ks !== null) kcal = ks * f;
      if (pr === null && perServing('proteins') !== null) pr = perServing('proteins') * f;
      if (fat === null && perServing('fat') !== null) fat = perServing('fat') * f;
      if (carb === null && perServing('carbohydrates') !== null) carb = perServing('carbohydrates') * f;
      if (kcal !== null) warnings.push('Per-100 g values were worked out from the serving size on the label.');
    }
    if (kcal === null) return null;
    pr = pr ?? 0; fat = fat ?? 0; carb = carb ?? 0;
    if (kcal < 0 || kcal > 950 || pr + fat + carb > 105) warnings.push('These numbers look wrong for 100 g. Check them against the label before saving.');
    else if (kcal > 20 && Math.abs(4 * pr + 9 * fat + 4 * carb - kcal) > 0.35 * kcal + 25) warnings.push('Calories do not match protein, fat and carbs. Check them against the label.');
    const sp = servingParts(p), name = String(p.product_name_en || p.product_name || p.generic_name || '').trim();
    const brand = String(p.brands || '').split(',')[0].trim();
    if (!name && !brand) warnings.push('No name on file: give it one.');
    return { name: name || 'Unnamed product', brand, code: code || String(p.code || ''), kcal: round(kcal), p: round(pr), f: round(fat), c: round(carb),
      servingG: sg, servingAmt: sp ? sp.amt : null, servingUnit: sp ? sp.unit : null, servingLabel: String(p.serving_size || '').trim(), warnings };
  }

  const request = async (url, fetchFn, timeoutMs = 12000) => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const r = await fetchFn(url, ctl ? { signal: ctl.signal } : undefined);
      if (!r.ok && r.status !== 404) throw Object.assign(new Error(`lookup failed (${r.status})`), { status: r.status });
      return r.status === 404 ? null : await r.json();
    } finally { if (t) clearTimeout(t); }
  };
  const FIELDS = 'code,product_name,product_name_en,generic_name,brands,nutriments,serving_size,serving_quantity';

  // Returns { product } or { notFound:true, code }. A 12-digit UPC is also tried as a 13-digit EAN.
  async function lookup(code, fetchFn = (typeof fetch === 'function' ? fetch : null)) {
    const c = cleanBarcode(code);
    if (!validBarcode(c)) return { invalid: true, code: c };
    for (const id of c.length === 12 ? [c, '0' + c] : [c]) {
      const j = await request(`${BASE}/api/v2/product/${id}.json?fields=${FIELDS}`, fetchFn);
      const prod = j && j.status !== 0 && j.product ? parseProduct(j.product, c) : null;
      if (prod) return { product: prod };
    }
    return { notFound: true, code: c };
  }

  // Name search: products that have calories on file, best first (OFF ranks by popularity).
  async function search(q, fetchFn = (typeof fetch === 'function' ? fetch : null)) {
    const term = String(q || '').trim(); if (term.length < 2) return [];
    const j = await request(`${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(term)}&search_simple=1&action=process&json=1&page_size=15&fields=${FIELDS}`, fetchFn, 15000);
    return ((j && j.products) || []).map(p => parseProduct(p, String(p.code || ''))).filter(Boolean).slice(0, 12);
  }

  const UNITS = Object.keys(UNIT_G), VOLUME = ['ml', 'L', 'fl oz', 'cup', 'tbsp', 'tsp'];
  const unitGrams = (unit, servingG) => unit === 'serving' ? (servingG > 0 ? servingG : null) : (UNIT_G[unit] || null);
  const toGrams = (n, unit, servingG) => { const f = unitGrams(unit, servingG), v = num(n); return f && v !== null && v >= 0 ? round(v * f, 2) : null; };
  const fromGrams = (g, unit, servingG) => { const f = unitGrams(unit, servingG), v = num(g); return f && v !== null ? round(v / f, 2) : null; };
  // Label numbers as printed ({kcal,p,f,c}) → per 100 g. basis 'serv' = per serving of servingG grams, 'p100' = already per 100 g.
  // Returns null when a per-serving label has no usable serving size.
  function per100(vals, basis, servingG) {
    const k = basis === 'serv' ? (servingG > 0 ? 100 / servingG : null) : 1; if (k === null) return null;
    const out = {}; for (const key of ['kcal', 'p', 'f', 'c']) { const v = num(vals[key]); out[key] = v === null ? null : round(v * k, 2); } return out;
  }

  // The food stored in the library (per 100 g, custom) and its id. Same barcode = same id, so a re-scan updates the entry.
  function toFood(prod, edits = {}) {
    const name = String(edits.name ?? prod.name).trim().slice(0, 80) || 'Unnamed product';
    const doc = { name: prod.brand && !name.toLowerCase().includes(prod.brand.toLowerCase()) ? `${name} (${prod.brand})` : name,
      kcal: round(num(edits.kcal) ?? prod.kcal, 2), p: round(num(edits.p) ?? prod.p, 2), f: round(num(edits.f) ?? prod.f, 2), c: round(num(edits.c) ?? prod.c, 2), custom: true };
    if (prod.code) doc.barcode = prod.code;
    if (prod.servingG) doc.servingG = prod.servingG;
    if (prod.servingG && prod.servingAmt > 0 && UNIT_G[prod.servingUnit]) doc.sv = { amt: prod.servingAmt, unit: prod.servingUnit };
    const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    return { id: prod.code ? `bc-${prod.code}` : `u-${slug}`, doc };
  }
  // A one-off entry (a restaurant meal): the totals become one 100 g portion of a hidden food.
  function quickFood(name, kcal, p, f, c, stamp) {
    const vals = [kcal, p, f, c].map(num);
    if (vals[0] === null || vals[0] < 0 || vals.slice(1).some(v => v !== null && v < 0)) return null;
    return { id: `q-${stamp}`, doc: { name: String(name || '').trim().slice(0, 80) || 'Quick add', kcal: round(vals[0]), p: round(vals[1] ?? 0), f: round(vals[2] ?? 0), c: round(vals[3] ?? 0), custom: true, quick: true } };
  }
  // Amount in grams for n servings (or null when the label has no gram serving).
  const gramsFor = (prod, servings) => prod.servingG ? round(prod.servingG * servings) : null;

  return { BASE, UNITS, VOLUME, unitGrams, toGrams, fromGrams, per100, validBarcode, cleanBarcode, parseProduct, lookup, search, toFood, quickFood, gramsFor };
});
