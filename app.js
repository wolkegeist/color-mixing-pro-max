{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = window.MR_COLORS;
const KEY = 'mcm.v1';

const DEFAULT_PAINTS = [
  { id: 's7-red', brand: 'Sunin7', name: 'Red', hex: '#da0102', strength: 1, on: true, ref: '≈ Gaia Gloss Bright Red' },
  { id: 's7-yellow', brand: 'Sunin7', name: 'Yellow', hex: '#f8c708', strength: 1, on: true, ref: '≈ Gaia Gloss Yellow' },
  { id: 's7-magenta', brand: 'Sunin7', name: 'Magenta', hex: '#870026', strength: 1, on: true, ref: '≈ Gaia Gloss Magenta' },
  { id: 's7-black', brand: 'Sunin7', name: 'Ultra Black', hex: '#090a0c', strength: 1, on: true, ref: '≈ Gaia Gloss Black' },
  { id: 'jw-white', brand: 'Jumpwind', name: 'White', hex: '#fffffe', strength: 1, on: true, ref: '≈ Mr. Color C1 / GX1' },
  { id: 'jw-blue', brand: 'Jumpwind', name: 'Blue', hex: '#014da1', strength: 1, on: true, ref: '≈ Mr. Color C5 / GX5' },
  { id: 'jw-olive', brand: 'Jumpwind', name: 'Olive Green MC62', hex: '#5d6532', strength: 1, on: true, ref: 'phun trên nền xám' },
  { id: 's7-silver', brand: 'Sunin7', name: 'Silver', hex: '#dddedb', strength: 1, on: true, kind: 'metal' },
  { id: 's7-bgold', brand: 'Sunin7', name: 'Bright Gold', hex: '#e6d06a', strength: 1, on: true, kind: 'metal' },
  { id: 's7-pgreen', brand: 'Sunin7', name: 'Pearl Green', hex: '#8fbf9a', strength: 1, on: true, kind: 'pearl' },
  { id: 'jw-diron', brand: 'Jumpwind', name: 'Dark Iron', hex: '#4a4a4c', strength: 1, on: true, kind: 'metal' },
  { id: 'mc-c8', brand: 'Mr. Color', name: 'C8 Silver', hex: '#c4c5c4', strength: 1, on: true, kind: 'metal' },
  { id: 'mc-c51', brand: 'Mr. Color', name: 'C51 Flesh', hex: '#d09c70', strength: 1, on: true, kind: 'solid' },
  { id: 'mc-lasc-palered', brand: 'Mr. Color Lascivus', name: 'Pale Red', hex: '#e7a3a1', strength: 1, on: true, kind: 'solid' },
  { id: 'gaia-cgreen', brand: 'Gaia', name: 'Clear Green', hex: '#008d00', ref: 'paint-vault', strength: 1, on: true, kind: 'clear' },
];
const PKIND = { solid: 'Đặc', metal: 'Kim loại', pearl: 'Ngọc trai', clear: 'Clear' };
const kindOf = p => p.kind || 'solid';
// Solid targets mix from solid paints only; effect targets (metal, pearl, clear, fluo) may use every paint.
const usable = (p, t) => t.k === 'solid' || t.k === 'base' ? kindOf(p) === 'solid' : true;

let state = { defaultsVer: 5, paints: DEFAULT_PAINTS.map(p => ({ ...p })), target: 'C13', custom: null, maxN: 0, drops: 40, ml: 10, q: '', series: 'all' };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.paints)) state = { ...state, ...s }; } catch (e) {}
// Add default paints introduced after a visitor saved their list (by id, once).
if ((state.defaultsVer || 1) < 2) {
  const have = new Set(state.paints.map(p => p.id));
  for (const p of DEFAULT_PAINTS) if (!have.has(p.id) && p.kind !== undefined) state.paints.push({ ...p });
  state.defaultsVer = 2;
}
// v3: hexes measured from shop swatches; update only paints still on the old guessed hex.
if (state.defaultsVer < 3) {
  const OLD = { 'jw-white': '#f5f5f2', 'jw-blue': '#1d4fa0', 's7-silver': '#b8babd', 's7-bgold': '#d4a93a' };
  for (const p of state.paints) if (OLD[p.id] && p.hex.toLowerCase() === OLD[p.id]) p.hex = DEFAULT_PAINTS.find(d => d.id === p.id).hex;
  state.defaultsVer = 3;
}
// v4: Sunin7 via Gaia equivalents (paint-vault), white = C1, blue = C5; update only untouched paints.
if (state.defaultsVer < 4) {
  const OLD = { 's7-red': '#c8102e', 's7-yellow': '#f6d000', 's7-magenta': '#c4177a', 's7-black': '#111111', 'jw-white': '#fdfdfd', 'jw-blue': '#0152a6', 'gaia-cgreen': '#2f8a5a', 'jw-olive': '#5d6532' };
  for (const p of state.paints) {
    const d = DEFAULT_PAINTS.find(x => x.id === p.id);
    if (!d || !OLD[p.id] || p.hex.toLowerCase() !== OLD[p.id]) continue;
    p.hex = d.hex; p.ref = d.ref; if (p.id === 'jw-olive' && p.name === 'Olive Green') p.name = d.name;
  }
  state.defaultsVer = 4;
}
if (state.defaultsVer < 5) { state.maxN = 0; state.defaultsVer = 5; } // Ky: no colour limit by default
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

const KIND = { metal: 'kim loại', pearl: 'ngọc trai', clear: 'trong suốt', fluo: 'huỳnh quang', base: 'phụ gia mờ' };

// Aqueous Hobby Color (H) sits in the same catalogue as Mr. Color: typing H29 shows H29's own swatch.
const HC = (window.H_COLORS || []).map(h => ({ ...h, jp: '', s: 'Aqueous Hobby Color (H)' }));
const ALL = [...COLORS, ...HC];
const findAny = code => ALL.find(c => c.c.toUpperCase() === code);
// "H1 50% + H3 30% + H24 20%", "C1:70 C3:30", "H1 2 H3 1" → [{code, part}]
function parseRecipe(raw) {
  const items = [...raw.toUpperCase().matchAll(/\b([A-Z]{1,4}\d{1,4})\b\s*[:x×*=]?\s*(\d+(?:[.,]\d+)?)?\s*%?/g)].map(m => ({ code: m[1], part: m[2] ? parseFloat(m[2].replace(',', '.')) : 1 }));
  return items.length ? items : null;
}
// A code is used as itself (catalogue swatch). For H codes the catalogue's C equivalent is shown as info only.
function resolve(code) {
  const c = findAny(code) || (/^\d+$/.test(code) ? findAny('C' + code) : null);
  if (!c) return null;
  const eq = c.c.startsWith('H') ? (c.eq || []).map(findAny).filter(Boolean)[0] : (c.hq ? findAny(c.hq) : null);
  return { from: code, c, eq };
}
function guideTarget(raw) {
  const items = parseRecipe(raw); if (!items) return null;
  const rows = items.map(it => ({ ...it, r: resolve(it.code) }));
  const bad = rows.filter(x => !x.r).map(x => x.code);
  if (bad.length) return { error: 'Không tìm thấy mã: ' + bad.join(', ') };
  const tot = rows.reduce((s, x) => s + x.part, 0);
  const hex = rows.length === 1 ? rows[0].r.c.h : Mixer.mixHex(rows.map(x => ({ hex: x.r.c.h })), rows.map(x => x.part));
  const kinds = rows.map(x => x.r.c.k);
  const k = kinds.includes('metal') ? 'metal' : kinds.includes('pearl') ? 'pearl' : kinds.every(x => x === 'clear') ? 'clear' : 'solid';
  return { c: 'Công thức', en: rows.map(x => `${x.r.c.c} ${Math.round(x.part / tot * 100)}%`).join(' + '), jp: '', h: hex, k, src: 'mix', rows, tot };
}

function target() {
  if (state.recipe) { const g = guideTarget(state.recipe); if (g && !g.error) return g; }
  if (state.custom) return { c: state.custom.toUpperCase(), en: 'Màu cậu nhập', jp: '', h: state.custom, k: 'solid', src: 'user' };
  return ALL.find(c => c.c === state.target) || COLORS[0];
}
const textOn = hex => (Mixer.hexToLab(hex)[0] > 60 ? '#141414' : '#ffffff');
const pname = p => `${p.brand} ${p.name}`;

function verdict(d) {
  if (d < 1) return 'Mắt thường gần như không phân biệt';
  if (d < 2) return 'Rất gần';
  if (d < 4) return 'Gần, nhìn kỹ mới thấy khác';
  if (d < 8) return 'Lệch thấy rõ, chấp nhận được cho lớp phủ';
  return 'Khác nhiều, thiếu màu gốc phù hợp';
}

function primerTips(t) {
  const [L, a, b] = Mixer.hexToLab(t.h);
  const C = Math.hypot(a, b);
  const tips = [];
  if (t.k === 'metal' || t.k === 'pearl') tips.push(['EX Black', 'Lót đen bóng giúp kim loại và ngọc trai sáng, sâu và có độ tương phản tốt nhất.']);
  else if (t.k === 'fluo' || t.k === 'clear') tips.push(['EX White', 'Huỳnh quang và màu trong cần nền trắng sáng mới lên đúng màu. Với màu trong, có thể phủ lên nền bạc để ra hiệu ứng candy.']);
  else if (L >= 70 || (C >= 45 && L >= 50)) tips.push(['EX White', 'Màu sáng hoặc tươi: lót trắng giữ đúng độ tươi và ít lớp phủ hơn.']);
  else if (L <= 35) tips.push(['EX Black', 'Màu tối: lót đen giúp màu lên nhanh và đều.']);
  else tips.push(['EX White', 'Lót trắng để màu lên đúng như bảng màu.']);
  if (t.k === 'solid' && (/olive|khaki|drab|field|grass|earth|green|RLM|FS3|BS|IDF|4BO|Bronze/i.test(t.en) || /AFV/.test(t.s)) && C < 40 && L < 65) tips.unshift(['Nền xám', 'Màu quân sự, nhất là khi công thức có Olive Green MC62: phun trên nền xám (pha EX White + EX Black cho ra xám trung tính) để màu trầm và đúng chất quân sự nhất.']);
  if (t.k === 'solid') tips.push(['EX Black', 'Hiệu ứng chiều sâu (black basing, pre-shade): lót đen, phun màu mỏng từ giữa mảng ra, để đen lộ nhẹ ở mép và rãnh.']);
  if (t.k === 'solid' && L > 35) tips.push(['EX White + EX Black', 'Hiệu ứng zenithal: lót đen toàn bộ rồi phun trắng từ trên xuống, sau đó phủ màu mỏng để có sáng tối tự nhiên.']);
  return tips;
}

function airTips(t) {
  if (t.k === 'metal' || t.k === 'pearl') return [['0.5', `Hạt ${KIND[t.k]} đi qua kim 0.5 dễ hơn, ít tắc và phủ đều hạt. Khuấy kỹ lọ trước khi nạp.`], ['0.3', 'Chỉ dùng cho mảng nhỏ, phun lớp mỏng và rửa kim ngay sau khi xong.']];
  if (t.k === 'clear') return [['0.3', 'Phun nhiều lớp thật mỏng để màu trong lên đều, tránh đọng và chảy.'], ['0.5', 'Dùng khi phủ clear cho mảng lớn.']];
  return [['0.5', 'Lớp nền, mảng lớn và các lớp phủ màu chính.'], ['0.3', 'Chi tiết nhỏ, chuyển sắc, pre-shade hay black basing. Đưa súng gần hơn và phun nhẹ cò.']];
}

function partsLine(r) {
  const tot = r.parts.reduce((a, b) => a + b, 0);
  const drops = r.parts.map(p => Math.max(1, Math.round(p / tot * state.drops)));
  const ml = r.parts.map(p => p / tot * state.ml);
  return { tot, drops, ml };
}

function renderRecipes(t, recs) {
  if (!recs.length) { $('recipes').innerHTML = '<p>Chưa có sơn nào được bật. Cậu bật ít nhất một lọ ở mục "Sơn cậu đang có".</p>'; return; }
  const simplest = recs.filter(r => r.partsDE <= recs[0].partsDE + 1).sort((a, b) => a.paints.length - b.paints.length || a.partsDE - b.partsDE)[0];
  $('recipes').innerHTML = recs.slice(0, 5).map((r, i) => {
    const { tot, drops, ml } = partsLine(r);
    const tags = [i === 0 ? 'Chính xác nhất' : '', r === simplest && i !== 0 ? 'Ít màu hơn, gần tương đương' : ''].filter(Boolean).join(' · ');
    const tiny = r.parts.some(p => p / tot < 0.03);
    return `<div class="rec">
      <h3><span><i class="chip" style="background:${r.partsHex}"></i> ${r.paints.length} màu · ΔE ${r.partsDE.toFixed(1)}</span>${tags ? `<span class="best">${tags}</span>` : ''}</h3>
      <div class="bar">${r.paints.map((p, j) => `<i style="flex:${r.parts[j]};background:${esc(p.hex)}" title="${esc(pname(p))}"></i>`).join('')}</div>
      <table><thead><tr><th>Sơn</th><th>Phần</th><th>Giọt</th><th>ml</th></tr></thead><tbody>
      ${r.paints.map((p, j) => `<tr><td><i class="chip" style="background:${esc(p.hex)}"></i> ${esc(pname(p))}</td><td>${r.parts[j]}</td><td>${drops[j]}</td><td>${ml[j].toFixed(ml[j] < 1 ? 2 : 1)}</td></tr>`).join('')}
      </tbody></table>
      ${tiny ? '<p class="tag" style="margin-top:6px">Có màu chiếm dưới 3%. Nên trộn trước một hỗn hợp phụ (vd 1 giọt màu đó + 9 giọt trắng hoặc màu chính) rồi đong hỗn hợp này, sẽ dễ chuẩn hơn.</p>' : ''}
      <div class="row" style="margin-top:8px"><button data-copy="${i}">Chép công thức</button><button data-card="${i}" class="pri">Lưu thẻ ảnh</button></div>
    </div>`;
  }).join('');
  $('recipes').querySelectorAll('[data-card]').forEach(b => b.addEventListener('click', () => {
    const r = recs[+b.dataset.card], { drops, ml } = partsLine(r);
    const card = { id: 'k' + Date.now(), at: new Date().toLocaleString('vi-VN'), t: { c: t.c, en: t.en, h: t.h }, hex: r.partsHex, dE: r.partsDE,
      rows: r.paints.map((p, j) => ({ name: pname(p), hex: p.hex, part: r.parts[j], drop: drops[j], ml: +ml[j].toFixed(ml[j] < 1 ? 2 : 1) })) };
    state.cards = [card, ...(state.cards || [])].slice(0, 60); save(); renderCards();
    saveCardImage(card, b);
  }));
  $('recipes').querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const r = recs[+b.dataset.copy], { drops, ml } = partsLine(r);
    const txt = `${t.c} ${t.en} ≈ ` + r.paints.map((p, j) => `${pname(p)} ${r.parts[j]} phần (${drops[j]} giọt, ${ml[j].toFixed(1)} ml)`).join(' + ') + ` · ΔE ${r.partsDE.toFixed(1)}`;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Đã chép'; } catch (e) { b.textContent = 'Không chép được'; }
    setTimeout(() => (b.textContent = 'Chép công thức'), 1500);
  }));
}

let timer;
function compute() {
  const t = target();
  $('swT').style.background = t.h; $('swT').style.color = textOn(t.h);
  $('tCode').textContent = t.c + (t.src === 'est' ? ' ≈' : '');
  const SRC = { cat: 'catalogue Mr. Hobby 2024-2025', mix: 'trộn theo công thức', pv: 'paint-vault', samec: 'samec', buzatto: 'misturador', alias: 'theo mã tương đương', est: 'ước lượng', user: 'cậu nhập' };
  $('tName').textContent = [t.en, t.jp].filter(Boolean).join(' · ') + ` · ${t.h.toUpperCase()} (${SRC[t.src] || t.src})` + (t.h2 ? ` · ${SRC[t.src2]} ${t.h2.toUpperCase()}, lệch ΔE ${Mixer.dE00(Mixer.hexToLab(t.h), Mixer.hexToLab(t.h2)).toFixed(1)}` : '') + (() => { const r = !t.rows && resolve(t.c.toUpperCase()); return r && r.eq ? ` · tương đương ${r.eq.c} (${r.eq.h.toUpperCase()})` : ''; })();
  $('guide').innerHTML = t.rows ? `<table><thead><tr><th>Mã</th><th>%</th><th>Màu theo catalogue</th><th>Mã tương đương</th></tr></thead><tbody>${t.rows.map(x => `<tr><td>${esc(x.r.c.c)}</td><td>${(x.part / t.tot * 100).toFixed(0)}</td><td><i class="chip" style="background:${esc(x.r.c.h)}"></i> ${esc(x.r.c.en)}</td><td>${x.r.eq ? `<i class="chip" style="background:${esc(x.r.eq.h)}"></i> ${esc(x.r.eq.c)} <span class="tag">ΔE ${Mixer.dE00(Mixer.hexToLab(x.r.c.h), Mixer.hexToLab(x.r.eq.h)).toFixed(1)}</span>` : '—'}</td></tr>`).join('')}</tbody></table><p class="tag">Màu đích là hỗn hợp đúng các mã trên (màu in trong catalogue Mr. Hobby 2024-2025), theo tỷ lệ hướng dẫn. Mã tương đương chỉ để tham khảo. Bên dưới là cách pha lại bằng sơn cậu có.</p>` : '';
  const w = [];
  const hasFx = state.paints.some(p => p.on && kindOf(p) === t.k);
  if (KIND[t.k] && hasFx) w.push(`Màu đích là sơn ${KIND[t.k]}. Mỗi công thức luôn có ít nhất một lọ ${KIND[t.k]} của cậu làm nền. Độ lệch chỉ tính theo màu, không tính độ ánh.`);
  else if (KIND[t.k]) w.push(`Màu đích là sơn ${KIND[t.k]} mà cậu chưa có lọ cùng loại. Công thức chỉ gần đúng sắc độ, không có hiệu ứng ${KIND[t.k]}.`);
  const fx = state.paints.filter(p => p.on && kindOf(p) !== 'solid');
  if (t.k === 'solid' && fx.length) w.push(`Màu đích là màu đặc nên con chỉ dùng sơn đặc. ${fx.length} lọ kim loại, ngọc trai, trong được để dành cho màu đích cùng loại.`);
  if (t.src === 'est') w.push('Mã màu của màu đích này là ước lượng vì nguồn không có số liệu. Nên đối chiếu với lọ thật hoặc ảnh chuẩn.');
  $('warn').innerHTML = w.map(x => `<p class="warn">${esc(x)}</p>`).join('');
  $('air').innerHTML = '<ul>' + airTips(t).map(([n, d]) => `<li><b>Kim ${n}</b>: ${esc(d)}</li>`).join('') + '</ul><p class="tag">Sơn của cậu đã pha sẵn 1:2 nên công thức áp thẳng cho sơn trong lọ.</p>';
  $('primer').innerHTML = '<ul>' + primerTips(t).map(([n, d]) => `<li><b>${esc(n)}</b>: ${esc(d)}</li>`).join('') + '</ul>';
  $('recipes').innerHTML = '<p class="tag">Đang tính…</p>';
  clearTimeout(timer);
  timer = setTimeout(() => {
    const on = state.paints.filter(p => p.on && /^#[0-9a-f]{6}$/i.test(p.hex) && usable(p, t));
    const need = { metal: 'metal', pearl: 'pearl', clear: 'clear' }[t.k];
    const must = need ? on.map((p, i) => kindOf(p) === need ? i : -1).filter(i => i >= 0) : [];
    const recs = on.length ? Mixer.findRecipes(on, t.h, { maxPaints: +state.maxN, mustInclude: must.length ? must : null }) : [];
    const best = recs[0];
    if (best) {
      $('swM').style.background = best.partsHex; $('swM').style.color = textOn(best.partsHex);
      $('mHex').textContent = best.partsHex.toUpperCase();
      $('mName').textContent = best.paints.map((p, j) => `${p.name} ${best.parts[j]}`).join(' : ');
      $('dE').textContent = best.partsDE.toFixed(1);
      $('verdict').textContent = verdict(best.partsDE);
    }
    renderRecipes(t, recs);
  }, 30);
}

const SERIES = ['all', ...new Set(ALL.map(c => c.s))];
function renderFilters() {
  $('filters').innerHTML = SERIES.map(s => `<button data-s="${esc(s)}" aria-pressed="${state.series === s}">${s === 'all' ? 'Tất cả' : esc(s)}</button>`).join('');
}
function renderCatalog() {
  const q = state.q.trim().toLowerCase();
  const list = ALL.filter(c => (state.series === 'all' || c.s === state.series) && (!q || (c.c + ' ' + c.en + ' ' + c.jp).toLowerCase().includes(q)));
  $('cat').innerHTML = list.map(c => `<button data-c="${esc(c.c)}" aria-current="${!state.custom && state.target === c.c}"><i style="background:${esc(c.h)}"></i><span><b>${esc(c.c)}${c.src === 'est' ? ' ≈' : ''}</b><br>${esc(c.en)}</span></button>`).join('') || '<p>Không tìm thấy màu nào.</p>';
  $('stat').textContent = `${COLORS.length} màu Mr. Color + ${HC.length} màu Aqueous (H) · ${state.paints.filter(p => p.on).length} lọ sơn đang bật`;
}

function renderRack() {
  $('rack').innerHTML = state.paints.map((p, i) => `<button class="btl${p.on ? '' : ' off'}" data-r="${i}" title="${esc(pname(p))} ${esc(p.hex.toUpperCase())}"><i></i><b style="background:${esc(p.hex)}"></b><span>${esc(p.name)}</span></button>`).join('') || '<p class="tag">Giá trống.</p>';
}
const LIB = () => [...COLORS.map(c => ({ code: c.c, brand: 'Mr. Color', en: c.en, hex: c.h, kind: ['metal', 'pearl', 'clear'].includes(c.k) ? c.k : 'solid' })),
  ...HC.map(h => ({ code: h.c, brand: 'Mr. Hobby Aqueous', en: h.en, hex: h.h, kind: ['metal', 'pearl', 'clear'].includes(h.k) ? h.k : 'solid' }))];
function renderRackRes() {
  const q = $('rackQ').value.trim().toLowerCase();
  if (!q) { $('rackRes').innerHTML = ''; return; }
  const have = new Set(state.paints.map(p => p.id));
  const list = LIB().filter(x => (x.code + ' ' + x.en).toLowerCase().includes(q)).slice(0, 40);
  $('rackRes').innerHTML = list.map(x => { const id = 'lib-' + x.code; return `<div><i class="chip" style="background:${esc(x.hex)}"></i><span><b>${esc(x.code)}</b> ${esc(x.en)} <span class="tag">${esc(x.brand)}</span></span><button data-add="${esc(x.code)}" ${have.has(id) ? 'disabled' : ''}>${have.has(id) ? 'Đã có' : 'Nạp'}</button></div>`; }).join('') || '<p class="tag">Không có màu khớp.</p>';
}
$('rackQ').addEventListener('input', renderRackRes);
$('rackRes').addEventListener('click', e => {
  const b = e.target.closest('[data-add]'); if (!b) return;
  const x = LIB().find(v => v.code === b.dataset.add); if (!x) return;
  state.paints.push({ id: 'lib-' + x.code, brand: x.brand, name: `${x.code} ${x.en}`, hex: x.hex, strength: 1, on: true, kind: x.kind });
  save(); renderPaints(); renderRackRes(); renderCatalog(); compute();
});
$('rack').addEventListener('click', e => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  const row = $('paints').querySelector(`.paint[data-i="${b.dataset.r}"]`); if (!row) return;
  row.scrollIntoView({ block: 'center' }); row.querySelector('[data-f=hexText]').focus();
});

function renderPaints() {
  renderRack();
  $('paints').innerHTML = state.paints.map((p, i) => `<div class="paint${p.on ? '' : ' off'}" data-i="${i}">
    <input type="color" value="${esc(p.hex)}" data-f="hex" aria-label="Màu của ${esc(pname(p))}">
    <input type="text" value="${esc(p.hex.toUpperCase())}" data-f="hexText" aria-label="Mã hex của ${esc(pname(p))}" spellcheck="false" autocomplete="off" maxlength="7" title="${esc(p.ref || '')}">
    <input type="text" value="${esc(p.brand)}" data-f="brand" aria-label="Hãng">
    <input type="text" value="${esc(p.name)}" data-f="name" aria-label="Tên màu">
    <select data-f="kind" aria-label="Loại sơn">${Object.entries(PKIND).map(([k, v]) => `<option value="${k}"${kindOf(p) === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
    <label class="st"><span>Độ mạnh</span><input type="number" step="0.1" min="0.1" max="10" value="${p.strength}" data-f="strength" inputmode="decimal"></label>
    <button data-act="toggle" aria-pressed="${p.on}" aria-label="${p.on ? 'Tắt' : 'Bật'} ${esc(pname(p))}" title="${p.on ? 'Đang dùng, bấm để tắt' : 'Đang tắt, bấm để bật'}">${p.on ? '✓' : '○'}</button>
    <button data-act="del" aria-label="Xoá ${esc(pname(p))}" title="Xoá">×</button>
  </div>`).join('');
}

$('paints').addEventListener('change', e => {
  const row = e.target.closest('.paint'); if (!row) return;
  const p = state.paints[+row.dataset.i], f = e.target.dataset.f;
  if (!f) return;
  if (f === 'hexText') { const h = normHex(e.target.value); if (!h) { e.target.value = p.hex.toUpperCase(); return; } p.hex = h; save(); renderPaints(); compute(); return; }
  p[f] = f === 'strength' ? Math.max(0.1, +e.target.value || 1) : e.target.value;
  if (f === 'hex') { save(); renderPaints(); compute(); return; }
  save(); renderCatalog(); compute();
});
$('paints').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.closest('.paint').dataset.i;
  if (b.dataset.act === 'toggle') state.paints[i].on = !state.paints[i].on;
  if (b.dataset.act === 'del') state.paints.splice(i, 1);
  save(); renderPaints(); renderCatalog(); compute();
});
$('add').addEventListener('click', () => {
  state.paints.push({ id: 'p' + Date.now(), brand: 'Hãng', name: 'Màu mới', hex: '#888888', strength: 1, on: true, kind: 'solid' });
  save(); renderPaints(); compute();
  const rows = $('paints').querySelectorAll('.paint'); rows[rows.length - 1].querySelector('[data-f=name]').focus();
});
$('reset').addEventListener('click', () => {
  if ($('reset').dataset.armed) { state.paints = DEFAULT_PAINTS.map(p => ({ ...p })); delete $('reset').dataset.armed; $('reset').textContent = 'Khôi phục danh sách gốc'; save(); renderPaints(); renderCatalog(); compute(); }
  else { $('reset').dataset.armed = 1; $('reset').textContent = 'Bấm lần nữa để xác nhận'; setTimeout(() => { delete $('reset').dataset.armed; $('reset').textContent = 'Khôi phục danh sách gốc'; }, 3000); }
});
$('cat').addEventListener('click', e => {
  const b = e.target.closest('button[data-c]'); if (!b) return;
  state.target = b.dataset.c; state.custom = null; state.recipe = null; $('tIn').value = b.dataset.c; save(); renderCatalog(); compute();
  if (innerWidth < 860) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
$('filters').addEventListener('click', e => {
  const b = e.target.closest('button[data-s]'); if (!b) return;
  state.series = b.dataset.s; save(); renderFilters(); renderCatalog();
});
$('q').addEventListener('input', e => { state.q = e.target.value; renderCatalog(); });
const normHex = v => { v = v.trim().replace(/^#?/, '#'); if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v.slice(1).split('').map(c => c + c).join(''); return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null; };
function applyTarget() {
  const raw = $('tIn').value.trim(); if (!raw) return;
  const items = parseRecipe(raw);
  if (items && (items.length > 1 || /%|:|\d\s*$/.test(raw.replace(/^[A-Z]{1,4}\d{1,4}$/i, '')))) {
    const g = guideTarget(raw);
    if (g.error) { $('tMsg').textContent = g.error; return; }
    state.recipe = raw; state.custom = null; $('tMsg').textContent = ''; loadG(raw); save(); renderCatalog(); compute(); return;
  }
  state.recipe = null;
  const code = raw.toUpperCase().replace(/[\s-]/g, '');
  const hit = findAny(code) || findAny('C' + code);
  if (hit) { state.target = hit.c; state.custom = null; $('tMsg').textContent = ''; }
  else { const h = normHex(raw); if (!h) { $('tMsg').textContent = 'Không nhận ra. Nhập mã như C29, H29, GX5, SM201 hoặc hex như #586569.'; return; } state.custom = h; $('tMsg').textContent = ''; }
  save(); renderCatalog(); compute();
}
$('tGo').addEventListener('click', applyTarget);
$('tIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); applyTarget(); } });
for (const id of ['maxN', 'drops', 'ml']) $(id).addEventListener('change', e => {
  const v = +e.target.value; if (!(v > 0) && !(id === 'maxN' && v === 0)) return;
  state[id] = v; save(); compute();
});

// Guide builder: any number of rows, code + percent.
let gRows = [{ code: '', pct: '' }, { code: '', pct: '' }];
function renderG() {
  $('gRows').innerHTML = gRows.map((r, i) => `<div class="grow" data-i="${i}"><input type="text" value="${esc(r.code)}" data-g="code" placeholder="Mã, vd H1" aria-label="Mã màu ${i + 1}" autocomplete="off" spellcheck="false"><input type="number" min="0" step="any" value="${esc(r.pct)}" data-g="pct" placeholder="%" aria-label="Phần trăm màu ${i + 1}" inputmode="decimal"><button data-del="${i}" aria-label="Bỏ dòng ${i + 1}">×</button></div>`).join('');
}
$('gRows').addEventListener('input', e => { const row = e.target.closest('.grow'); if (row) gRows[+row.dataset.i][e.target.dataset.g] = e.target.value; });
$('gRows').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; gRows.splice(+b.dataset.del, 1); if (!gRows.length) gRows.push({ code: '', pct: '' }); renderG(); });
$('gAdd').addEventListener('click', () => { gRows.push({ code: '', pct: '' }); renderG(); $('gRows').lastElementChild.querySelector('input').focus(); });
$('gGo').addEventListener('click', () => {
  const rows = gRows.filter(r => r.code.trim());
  if (!rows.length) { $('gMsg').textContent = 'Cậu nhập ít nhất một mã màu.'; return; }
  const raw = rows.map(r => `${r.code.trim().toUpperCase()} ${+r.pct > 0 ? +r.pct : 1}%`).join(' + ');
  const g = guideTarget(raw);
  if (g.error) { $('gMsg').textContent = g.error; return; }
  $('gMsg').textContent = ''; state.recipe = raw; state.custom = null; $('tIn').value = raw; save(); renderCatalog(); compute();
  if (innerWidth < 860) scrollTo({ top: 0, behavior: 'auto' });
});
function loadG(raw) { const it = parseRecipe(raw || ''); if (it) gRows = it.map(x => ({ code: x.code, pct: String(x.part) })); renderG(); }

// Recipe cards: drawn to a PNG, kept in the browser, saved through the downloads capability when offered.
function drawCard(k) {
  const W = 1080, rowH = 64, H = 520 + k.rows.length * rowH;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), F = '"Be Vietnam Pro", system-ui, sans-serif';
  const ink = h => (Mixer.hexToLab(h)[0] > 60 ? '#141414' : '#ffffff');
  g.fillStyle = '#1d1d22'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#a3a19b'; g.font = `500 26px ${F}`; g.fillText('Color mixing pro max · ' + k.at, 48, 60);
  const sw = (x, hex, top, big, small) => { g.fillStyle = hex; g.fillRect(x, 90, 492, 220); g.fillStyle = ink(hex); g.font = `500 24px ${F}`; g.fillText(top, x + 24, 200); g.font = `800 46px ${F}`; g.fillText(big, x + 24, 252); g.font = `400 24px ${F}`; g.fillText(small.slice(0, 34), x + 24, 290); };
  sw(48, k.t.h, 'Màu đích', k.t.c, k.t.en); sw(540, k.hex, 'Màu pha được', k.hex.toUpperCase(), '');
  g.fillStyle = '#ecebe6'; g.font = `800 40px ${F}`; g.fillText(`${k.rows.length} màu · ΔE ${k.dE.toFixed(1)}`, 48, 370);
  g.fillStyle = '#ff5a6e'; g.font = `700 26px ${F}`; g.textAlign = 'right'; g.fillText(verdict(k.dE), W - 48, 368); g.textAlign = 'left';
  const tot = k.rows.reduce((s, r) => s + r.part, 0); let x = 48;
  for (const r of k.rows) { const w = (W - 96) * r.part / tot; g.fillStyle = r.hex; g.fillRect(x, 395, w, 26); x += w; }
  g.fillStyle = '#a3a19b'; g.font = `500 24px ${F}`; g.fillText('Sơn', 48, 470);
  const cols = [[760, 'Phần'], [880, 'Giọt'], [1032, 'ml']];
  g.textAlign = 'right'; cols.forEach(([cx, l]) => g.fillText(l, cx, 470)); g.textAlign = 'left';
  k.rows.forEach((r, i) => {
    const y = 500 + i * rowH;
    g.fillStyle = '#32323a'; g.fillRect(48, y - 8, W - 96, 2);
    g.fillStyle = r.hex; g.fillRect(48, y + 10, 36, 36);
    g.fillStyle = '#ecebe6'; g.font = `500 30px ${F}`; g.fillText(r.name.slice(0, 34), 100, y + 40);
    g.textAlign = 'right'; [r.part, r.drop, r.ml].forEach((v, j) => g.fillText(String(v), cols[j][0], y + 40)); g.textAlign = 'left';
  });
  return cv;
}
let dl = null; window.claude?.use?.('downloads').then(x => { dl = x; }).catch(() => {});
async function saveCardImage(k, btn) {
  const blob = await new Promise(r => drawCard(k).toBlob(r, 'image/png'));
  const name = `${k.t.c.replace(/[^\w#-]+/g, '_')}_mix.png`;
  const say = m => { if (btn) { const o = btn.textContent; btn.textContent = m; setTimeout(() => (btn.textContent = o), 2000); } };
  if (dl) { try { await dl.save({ filename: name, data: blob }); say('Đã lưu ảnh'); } catch (e) { say(e && e.code === 'declined' ? 'Đã huỷ' : 'Không lưu được'); } return; }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Đã lưu ảnh'); } catch (e) { say('Không lưu được'); }
}
function renderCards() {
  const cs = state.cards || [];
  $('cards').innerHTML = cs.length ? cs.map(k => `<figure class="kcard" data-k="${esc(k.id)}"><img alt="Thẻ pha ${esc(k.t.c)}" src="${drawCard(k).toDataURL('image/png')}"><figcaption><b>${esc(k.t.c)}</b> ${esc(k.t.en)} · ΔE ${k.dE.toFixed(1)}<span class="tag"> · ${esc(k.at)}</span></figcaption><div class="row"><button data-kact="dl">Tải ảnh</button><button data-kact="use">Pha lại</button><button data-kact="del">Xoá</button></div></figure>`).join('') : '<p class="tag">Chưa có thẻ nào. Bấm "Lưu thẻ ảnh" ở một công thức để lưu.</p>';
}
$('cards').addEventListener('click', e => {
  const b = e.target.closest('[data-kact]'); if (!b) return;
  const id = b.closest('[data-k]').dataset.k, k = (state.cards || []).find(x => x.id === id); if (!k) return;
  if (b.dataset.kact === 'dl') saveCardImage(k, b);
  if (b.dataset.kact === 'del') { state.cards = state.cards.filter(x => x.id !== id); save(); renderCards(); }
  if (b.dataset.kact === 'use') { $('tIn').value = /^(Công thức|#)/.test(k.t.c) ? (k.t.c.startsWith('#') ? k.t.c : k.t.en) : k.t.c; applyTarget(); scrollTo({ top: 0 }); }
});

function start(d) {
  if (d && d.paints) state = { ...state, ...d };
  $('q').value = state.q; $('maxN').value = state.maxN; $('drops').value = state.drops; $('ml').value = state.ml;
  $('tIn').value = state.recipe || state.custom || state.target;
  loadG(state.recipe);
  renderFilters(); renderCatalog(); renderPaints(); renderCards(); compute();
}
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
