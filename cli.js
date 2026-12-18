#!/usr/bin/env node
// Usage: node cli.js <MrColorCode|#hex> [maxPaints=3] [paints.json]
// paints.json: [{"id","brand","name","hex","strength"}]; defaults to the owned list below.
globalThis.window = globalThis;
require('./data.js');
const M = require('./engine.js');
const DEF = [
  ['s7-red','Sunin7','Red','#da0102'],['s7-yellow','Sunin7','Yellow','#f8c708'],['s7-magenta','Sunin7','Magenta','#870026'],
  ['s7-black','Sunin7','Ultra Black','#090a0c'],['jw-white','Jumpwind','White','#fffffe'],['jw-blue','Jumpwind','Blue','#014da1'],
  ['jw-olive','Jumpwind','Olive Green MC62','#5d6532'],
  ['s7-silver','Sunin7','Silver','#dddedb','metal'],['s7-bgold','Sunin7','Bright Gold','#e6d06a','metal'],['s7-pgreen','Sunin7','Pearl Green','#8fbf9a','pearl'],
  ['jw-diron','Jumpwind','Dark Iron','#4a4a4c','metal'],['mc-c8','Mr. Color','C8 Silver','#c4c5c4','metal'],['mc-c51','Mr. Color','C51 Flesh','#d09c70'],
  ['mc-lasc-palered','Mr. Color Lascivus','Pale Red','#e7a3a1'],['gaia-cgreen','Gaia','Clear Green','#008d00','clear']
  ].map(([id,brand,name,hex,kind='solid'])=>({id,brand,name,hex,kind,strength:1}));
const [arg = 'C13', maxN = '3', file] = process.argv.slice(2);
const paints = file ? JSON.parse(require('fs').readFileSync(file, 'utf8')) : DEF;
const c = /^#/.test(arg) ? { c: 'custom', en: arg, h: arg, k: 'solid' } : [...window.MR_COLORS, ...window.H_COLORS].find(x => x.c.toUpperCase() === arg.toUpperCase());
if (!c) { console.error('Unknown code', arg); process.exit(1); }
// Solid targets use solid paints only; metal/pearl/clear targets must include one paint of that kind.
const kind = p => p.kind || 'solid';
const use = paints.filter(p => c.k === 'solid' || c.k === 'base' ? kind(p) === 'solid' : true);
const must = use.map((p, i) => kind(p) === c.k ? i : -1).filter(i => i >= 0);
const recs = M.findRecipes(use, c.h, { maxPaints: +maxN, mustInclude: must.length ? must : null }).slice(0, 5);
console.log(JSON.stringify({ target: c, recipes: recs.map(r => ({ paints: r.paints.map(p => `${p.brand} ${p.name}`), parts: r.parts, dE: +r.partsDE.toFixed(2), mixHex: r.partsHex })) }, null, 1));
