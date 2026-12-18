{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLORS = window.MR_COLORS;
const KEY = 'mcm.v1';

const DEFAULT_PAINTS = [
  { id: 's7-red', brand: 'Sunin7', name: 'Red', hex: '#c8102e', strength: 1, on: true },
  { id: 's7-yellow', brand: 'Sunin7', name: 'Yellow', hex: '#f6d000', strength: 1, on: true },
  { id: 's7-magenta', brand: 'Sunin7', name: 'Magenta', hex: '#c4177a', strength: 1, on: true },
  { id: 's7-black', brand: 'Sunin7', name: 'Ultra Black', hex: '#111111', strength: 1, on: true },
  { id: 'jw-white', brand: 'Jumpwind', name: 'White', hex: '#fdfdfd', strength: 1, on: true },
  { id: 'jw-blue', brand: 'Jumpwind', name: 'Blue', hex: '#0152a6', strength: 1, on: true },
  { id: 'jw-olive', brand: 'Jumpwind', name: 'Olive Green', hex: '#5d6532', strength: 1, on: true },
  { id: 's7-silver', brand: 'Sunin7', name: 'Silver', hex: '#dddedb', strength: 1, on: true, kind: 'metal' },
  { id: 's7-bgold', brand: 'Sunin7', name: 'Bright Gold', hex: '#e6d06a', strength: 1, on: true, kind: 'metal' },
  { id: 's7-pgreen', brand: 'Sunin7', name: 'Pearl Green', hex: '#8fbf9a', strength: 1, on: true, kind: 'pearl' },
  { id: 'jw-diron', brand: 'Jumpwind', name: 'Dark Iron', hex: '#4a4a4c', strength: 1, on: true, kind: 'metal' },
  { id: 'mc-c8', brand: 'Mr. Color', name: 'C8 Silver', hex: '#c4c5c4', strength: 1, on: true, kind: 'metal' },
  { id: 'mc-c51', brand: 'Mr. Color', name: 'C51 Flesh', hex: '#d09c70', strength: 1, on: true, kind: 'solid' },
  { id: 'mc-lasc-palered', brand: 'Mr. Color Lascivus', name: 'Pale Red', hex: '#e7a3a1', strength: 1, on: true, kind: 'solid' },
  { id: 'gaia-cgreen', brand: 'Gaia', name: 'Clear Green', hex: '#2f8a5a', strength: 1, on: true, kind: 'clear' },
];
const PKIND = { solid: 'Đặc', metal: 'Kim loại', pearl: 'Ngọc trai', clear: 'Clear' };
const kindOf = p => p.kind || 'solid';
// Solid targets mix from solid paints only; effect targets (metal, pearl, clear, fluo) may use every paint.
const usable = (p, t) => t.k === 'solid' || t.k === 'base' ? kindOf(p) === 'solid' : true;

let state = { defaultsVer: 3, paints: DEFAULT_PAINTS.map(p => ({ ...p })), target: 'C13', custom: null, maxN: 3, drops: 40, ml: 10, q: '', series: 'all' };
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
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

const KIND = { metal: 'kim loại', pearl: 'ngọc trai', clear: 'trong suốt', fluo: 'huỳnh quang', base: 'phụ gia mờ' };

function target() {
  if (state.custom) return { c: 'Tự chọn', en: state.custom.toUpperCase(), jp: '', h: state.custom, k: 'solid', src: 'user' };
  return COLORS.find(c => c.c === state.target) || COLORS[0];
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
      <button data-copy="${i}" style="margin-top:8px">Chép công thức</button>
    </div>`;
  }).join('');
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
  $('tName').textContent = [t.en, t.jp].filter(Boolean).join(' · ');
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

const SERIES = ['all', ...new Set(COLORS.map(c => c.s))];
function renderFilters() {
  $('filters').innerHTML = SERIES.map(s => `<button data-s="${esc(s)}" aria-pressed="${state.series === s}">${s === 'all' ? 'Tất cả' : esc(s)}</button>`).join('');
}
function renderCatalog() {
  const q = state.q.trim().toLowerCase();
  const list = COLORS.filter(c => (state.series === 'all' || c.s === state.series) && (!q || (c.c + ' ' + c.en + ' ' + c.jp).toLowerCase().includes(q)));
  $('cat').innerHTML = list.map(c => `<button data-c="${esc(c.c)}" aria-current="${!state.custom && state.target === c.c}"><i style="background:${esc(c.h)}"></i><span><b>${esc(c.c)}${c.src === 'est' ? ' ≈' : ''}</b><br>${esc(c.en)}</span></button>`).join('') || '<p>Không tìm thấy màu nào.</p>';
  $('stat').textContent = `${COLORS.length} màu Mr. Color · ${state.paints.filter(p => p.on).length} lọ sơn đang bật`;
}

function renderPaints() {
  $('paints').innerHTML = state.paints.map((p, i) => `<div class="paint${p.on ? '' : ' off'}" data-i="${i}">
    <input type="color" value="${esc(p.hex)}" data-f="hex" aria-label="Màu của ${esc(pname(p))}">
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
  p[f] = f === 'strength' ? Math.max(0.1, +e.target.value || 1) : e.target.value;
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
  state.target = b.dataset.c; state.custom = null; save(); renderCatalog(); compute();
  if (innerWidth < 860) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
$('filters').addEventListener('click', e => {
  const b = e.target.closest('button[data-s]'); if (!b) return;
  state.series = b.dataset.s; save(); renderFilters(); renderCatalog();
});
$('q').addEventListener('input', e => { state.q = e.target.value; renderCatalog(); });
$('useCustom').addEventListener('click', () => { state.custom = $('custom').value; save(); renderCatalog(); compute(); });
for (const id of ['maxN', 'drops', 'ml']) $(id).addEventListener('change', e => {
  const v = +e.target.value; if (!(v > 0)) return;
  state[id] = v; save(); compute();
});

// Pick a paint's colour from a photo or screenshot: tap a point, 9x9 average.
{
  const cv = $('pickCv'), g = cv.getContext('2d', { willReadFrequently: true });
  let picked = null;
  const fillSel = () => { $('pickFor').innerHTML = state.paints.map((p, i) => `<option value="${i}">${esc(pname(p))}</option>`).join(''); };
  $('pickFor').addEventListener('focus', fillSel); fillSel();
  $('pickFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    const img = await createImageBitmap(f);
    const s = Math.min(1, 1200 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
    g.drawImage(img, 0, 0, cv.width, cv.height); cv.hidden = false;
    $('pickMsg').textContent = 'Chạm vào chỗ màu sơn đều nhất (tránh chỗ bóng loá và chỗ tối).';
  });
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) * cv.width / r.width), y = Math.round((e.clientY - r.top) * cv.height / r.height);
    const d = g.getImageData(Math.max(0, x - 4), Math.max(0, y - 4), 9, 9).data;
    let s = [0, 0, 0], n = 0;
    for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
    picked = Mixer.rgbToHex(s.map(v => v / n / 255));
    $('pickSw').style.background = picked; $('pickHex').textContent = picked.toUpperCase(); $('pickApply').disabled = false;
  });
  $('pickApply').addEventListener('click', () => {
    if (!picked) return; const p = state.paints[+$('pickFor').value]; if (!p) return;
    p.hex = picked; save(); renderPaints(); compute(); $('pickMsg').textContent = `Đã gán ${picked.toUpperCase()} cho ${pname(p)}.`;
  });
}

function start(d) {
  if (d && d.paints) state = { ...state, ...d };
  $('q').value = state.q; $('maxN').value = state.maxN; $('drops').value = state.drops; $('ml').value = state.ml;
  if (state.custom) $('custom').value = state.custom;
  renderFilters(); renderCatalog(); renderPaints(); compute();
}
window.claude?.hot?.snapshot?.(() => state);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
