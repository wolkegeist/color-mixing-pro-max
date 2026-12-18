// Paint mixing engine: sRGB -> 36-band reflectance (Burns LHTSS), Kubelka-Munk mixing,
// CIEDE2000 distance, and a recipe search over the paints you own.
// Works in the browser (window.Mixer) and in Node (module.exports).
(function (root) {
  const T = root.SPEC_T || (typeof require !== 'undefined' ? null : null);
  const N = 36;

  const toLin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const toGam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => v / 255);
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  }

  // Solve A x = b (Gaussian elimination with partial pivoting), A is array of rows.
  function solve(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]];
      [b[i], b[p]] = [b[p], b[i]];
      const d = A[i][i] || 1e-12;
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / d;
        if (!f) continue;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
      x[i] = s / (A[i][i] || 1e-12);
    }
    return x;
  }

  // Burns (2020) least hyperbolic tangent slope squared: smooth reflectance in (0,1) matching linear rgb.
  const specCache = new Map();
  function reflectance(hex, Tm) {
    Tm = Tm || root.SPEC_T;
    const key = hex.toLowerCase();
    if (specCache.has(key)) return specCache.get(key);
    let rgb = hexToRgb(hex).map(toLin).map(v => clamp(v, 0.0004, 0.9996));
    let z = new Array(N).fill(0), lam = [0, 0, 0];
    for (let it = 0; it < 100; it++) {
      const th = z.map(Math.tanh);
      const d0 = th.map(t => (t + 1) / 2);
      const s2 = z.map(v => 1 / Math.cosh(v) ** 2);
      const d1 = s2.map(s => s / 2);
      const d2 = s2.map((s, i) => -s * th[i]);
      const Tl = new Array(N).fill(0).map((_, i) => Tm[0][i] * lam[0] + Tm[1][i] * lam[1] + Tm[2][i] * lam[2]);
      const F = [];
      for (let i = 0; i < N; i++) {
        const Dz = (i === 0 ? 2 * z[0] - 2 * z[1] : i === N - 1 ? 2 * z[N - 1] - 2 * z[N - 2] : -2 * z[i - 1] + 4 * z[i] - 2 * z[i + 1]);
        F.push(Dz + d1[i] * Tl[i]);
      }
      for (let k = 0; k < 3; k++) {
        let s = 0;
        for (let i = 0; i < N; i++) s += Tm[k][i] * d0[i];
        F.push(s - rgb[k]);
      }
      if (F.every(v => Math.abs(v) < 1e-9)) break;
      const J = [];
      for (let i = 0; i < N; i++) {
        const row = new Array(N + 3).fill(0);
        if (i === 0) { row[0] = 2; row[1] = -2; }
        else if (i === N - 1) { row[N - 1] = 2; row[N - 2] = -2; }
        else { row[i - 1] = -2; row[i] = 4; row[i + 1] = -2; }
        row[i] += d2[i] * Tl[i];
        for (let k = 0; k < 3; k++) row[N + k] = d1[i] * Tm[k][i];
        J.push(row);
      }
      for (let k = 0; k < 3; k++) {
        const row = new Array(N + 3).fill(0);
        for (let i = 0; i < N; i++) row[i] = Tm[k][i] * d1[i];
        J.push(row);
      }
      const delta = solve(J, F.map(v => -v));
      for (let i = 0; i < N; i++) z[i] += delta[i];
      for (let k = 0; k < 3; k++) lam[k] += delta[N + k];
    }
    const R = z.map(v => clamp((Math.tanh(v) + 1) / 2, 1e-4, 1));
    specCache.set(key, R);
    return R;
  }

  const ks = R => ((1 - R) ** 2) / (2 * R);
  const ksInv = K => 1 + K - Math.sqrt(K * K + 2 * K);

  // Kubelka-Munk single-constant mix. paints: [{hex, strength}], w: weights.
  function mixSpectrum(KS, w) {
    let tot = 0; for (const x of w) tot += x;
    const out = new Array(N);
    for (let i = 0; i < N; i++) {
      let k = 0;
      for (let j = 0; j < KS.length; j++) k += KS[j][i] * w[j];
      out[i] = ksInv(k / tot);
    }
    return out;
  }
  function specToRgb(R, Tm) {
    Tm = Tm || root.SPEC_T;
    return [0, 1, 2].map(k => { let s = 0; for (let i = 0; i < N; i++) s += Tm[k][i] * R[i]; return s; });
  }
  function linToLab(l) {
    const X = 0.4124564 * l[0] + 0.3575761 * l[1] + 0.1804375 * l[2];
    const Y = 0.2126729 * l[0] + 0.7151522 * l[1] + 0.0721750 * l[2];
    const Z = 0.0193339 * l[0] + 0.1191920 * l[1] + 0.9503041 * l[2];
    const f = t => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    const fx = f(X / 0.95047), fy = f(Y), fz = f(Z / 1.08883);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  const hexToLab = h => linToLab(hexToRgb(h).map(toLin));

  function dE00(a, b) {
    const [L1, a1, b1] = a, [L2, a2, b2] = b;
    const rad = Math.PI / 180;
    const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
    const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2;
    const Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
    const hp = (x, y) => { if (!x && !y) return 0; const h = Math.atan2(y, x) / rad; return h < 0 ? h + 360 : h; };
    const h1 = hp(ap1, b1), h2 = hp(ap2, b2);
    const dL = L2 - L1, dC = Cp2 - Cp1;
    let dh = 0;
    if (Cp1 * Cp2) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dh * rad / 2);
    const Lb = (L1 + L2) / 2, Cpb = (Cp1 + Cp2) / 2;
    let hb = h1 + h2;
    if (Cp1 * Cp2) { if (Math.abs(h1 - h2) > 180) hb += h1 + h2 < 360 ? 360 : -360; hb /= 2; }
    const Tt = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
    const dTh = 30 * Math.exp(-(((hb - 275) / 25) ** 2));
    const Rc = 2 * Math.sqrt(Cpb ** 7 / (Cpb ** 7 + 25 ** 7));
    const Sl = 1 + 0.015 * (Lb - 50) ** 2 / Math.sqrt(20 + (Lb - 50) ** 2);
    const Sc = 1 + 0.045 * Cpb, Sh = 1 + 0.015 * Cpb * Tt;
    const Rt = -Math.sin(2 * dTh * rad) * Rc;
    return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
  }

  // Real paint never reflects ~0% in its absorption bands, and white (TiO2) scatters far more than
  // coloured pigments; plain single-constant KM on sRGB-derived spectra therefore lets strong colours
  // swamp white (50:50 red + white came out almost pure red). Model: reflectance floored at R_MIN,
  // each paint's share weighted by a scattering factor S = S_MIN + (1 - S_MIN) * luminance, and an RGB
  // residual (paint colour minus its own floored-KM colour) mixed linearly so a single paint stays exact.
  const R_MIN = 0.02, R_MAX = 0.98, S_MIN = 0.3;
  function prep(paints) {
    return paints.map(p => {
      const R = reflectance(p.hex).map(v => clamp(v, R_MIN, R_MAX));
      const lin = hexToRgb(p.hex).map(toLin);
      const Y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      const own = specToRgb(R);
      return { ...p, KS: R.map(ks), sc: S_MIN + (1 - S_MIN) * Y, res: lin.map((v, i) => v - own[i]), s: p.strength > 0 ? p.strength : 1 };
    });
  }
  // Effective KM weights = volume share × tinting strength × scattering.
  function evalMix(P, idx, w, targetLab) {
    const vol = w.map((x, j) => x * P[idx[j]].s);
    const R = mixSpectrum(idx.map(i => P[i].KS), vol.map((x, j) => x * P[idx[j]].sc));
    const vt = vol.reduce((a, b) => a + b, 0) || 1;
    const lin = specToRgb(R).map((v, k) => clamp(v + idx.reduce((a, i, j) => a + vol[j] / vt * P[i].res[k], 0), 0, 1));
    const lab = linToLab(lin);
    return { R, lin, lab, dE: targetLab ? dE00(targetLab, lab) : 0 };
  }

  function* compositions(total, k) {
    if (k === 1) { yield [total]; return; }
    for (let i = 1; i <= total - k + 1; i++) for (const rest of compositions(total - i, k - 1)) yield [i, ...rest];
  }
  function* subsets(n, k, start = 0, cur = []) {
    if (cur.length === k) { yield cur.slice(); return; }
    for (let i = start; i < n; i++) { cur.push(i); yield* subsets(n, k, i + 1, cur); cur.pop(); }
  }

  function refine(P, idx, w, targetLab) {
    w = w.slice(); let best = evalMix(P, idx, w, targetLab).dE;
    let step = 0.05;
    while (step > 0.0005) {
      let improved = false;
      for (let a = 0; a < w.length; a++) for (let b = 0; b < w.length; b++) {
        if (a === b || w[b] - step < 0.001) continue;
        const t = w.slice(); t[a] += step; t[b] -= step;
        const d = evalMix(P, idx, t, targetLab).dE;
        if (d < best - 1e-6) { best = d; w = t; improved = true; }
      }
      if (!improved) step /= 2;
    }
    return { w, dE: best };
  }

  // Round weights to whole parts (total ≤ maxParts), each used paint ≥ 1 part.
  function toParts(P, idx, w, targetLab, cont) {
    let best = null;
    const totals = [];
    for (let t = idx.length; t <= 24; t++) totals.push(t);
    for (const t of [30, 36, 40, 48, 50, 60, 75, 80, 100, 120, 150, 200]) if (t > 24) totals.push(t);
    for (const total of totals) {
      let parts = w.map(x => Math.max(1, Math.round(x * total)));
      const d = evalMix(P, idx, parts, targetLab).dE;
      if (!best || d < best.dE - 0.05) best = { parts, dE: d };
      if (d <= Math.max(cont + 0.5, 1.0)) return { parts, dE: d };
    }
    return best;
  }

  const SIZES = { 1: 1, 2: 60, 3: 24, 4: 14 };
  function findRecipes(paints, targetHex, opts = {}) {
    const unlimited = !(opts.maxPaints > 0) || opts.maxPaints > 4;
    const maxN = Math.min(unlimited ? 3 : opts.maxPaints, paints.length);
    const P = prep(paints);
    const tLab = hexToLab(targetHex);
    const found = [];
    for (let k = 1; k <= maxN; k++) {
      for (const idx of subsets(P.length, k)) {
        if (opts.mustInclude && !idx.some(i => opts.mustInclude.includes(i))) continue;
        let best = null;
        for (const comp of compositions(SIZES[k], k)) {
          const d = evalMix(P, idx, comp, tLab).dE;
          if (!best || d < best.dE) best = { w: comp.map(x => x / SIZES[k]), dE: d };
        }
        found.push({ idx, ...best });
      }
    }
    found.sort((a, b) => a.dE - b.dE);
    // No colour limit: grow the best recipes one paint at a time while ΔE keeps dropping.
    if (unlimited && P.length > maxN) {
      const seeds = found.slice(0, 6).map(f => f.idx.length > 1 ? { idx: f.idx, ...refine(P, f.idx, f.w, tLab) } : f);
      for (let g of seeds) {
        for (;;) {
          let best = null;
          for (let i = 0; i < P.length; i++) {
            if (g.idx.includes(i)) continue;
            const idx = [...g.idx, i], w0 = [...g.w.map(x => x * 0.95), 0.05];
            const r = refine(P, idx, w0, tLab);
            if (!best || r.dE < best.dE) best = { idx, ...r };
          }
          if (!best || best.dE > g.dE - 0.15) break;
          g = best; found.push({ ...g });
        }
      }
      found.sort((a, b) => a.dE - b.dE);
    }
    const top = found.slice(0, 14).map(f => {
      const r = f.idx.length > 1 ? refine(P, f.idx, f.w, tLab) : f;
      // drop paints that ended up negligible
      const keep = r.w.map((x, i) => x >= 0.003 ? i : -1).filter(i => i >= 0);
      const idx = keep.map(i => f.idx[i]);
      const w = keep.map(i => r.w[i]);
      const s = w.reduce((a, b) => a + b, 0);
      const wn = w.map(x => x / s);
      const m = evalMix(P, idx, wn, tLab);
      const pr = toParts(P, idx, wn, tLab, m.dE);
      return { paints: idx.map(i => paints[i]), weights: wn, dE: m.dE, hex: rgbToHex(m.lin.map(toGam)), parts: pr.parts, partsDE: pr.dE, partsHex: rgbToHex(evalMix(P, idx, pr.parts, tLab).lin.map(toGam)) };
    });
    // de-duplicate by paint set
    const seen = new Set(), out = [];
    for (const r of top.sort((a, b) => a.partsDE - b.partsDE)) {
      const key = r.paints.map(p => p.id).sort().join('+');
      if (seen.has(key)) continue; seen.add(key); out.push(r);
    }
    return out;
  }

  function mixHex(paints, parts) {
    const P = prep(paints);
    return rgbToHex(evalMix(P, P.map((_, i) => i), parts).lin.map(toGam));
  }

  const api = { hexToRgb, rgbToHex, hexToLab, dE00, reflectance, findRecipes, mixHex, toLin, toGam };
  root.Mixer = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
