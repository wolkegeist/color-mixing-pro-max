# Color mixing pro max

Static web tool (all owned paints pre-thinned 1:2, airbrush 0.3/0.5 at 20 PSI) (index.html + app.js + engine.js + data.js, no build step) that turns the paints you own into recipes for any Mr. Color code.

- Catalog: 373 Mr. Color codes + 167 Aqueous Hobby Color (H) codes, all searchable and usable as a target.
- Hex values: the Mr. Hobby Catalogue 2024-2025 PDF is the primary source (`scripts/pdfcat.py` → `scripts/catalogue.json`): vector swatches give the exact printed RGB; photographed swatches (GX clear/metal, Super Metallic 2, Velvet) are sampled from a render. It also gives the C ↔ H equivalents. Codes not in the catalogue: paint-vault.com (`scripts/paintvault.txt`), then samec / misturador-tintas, else estimated (`src: "est"`). The earlier value is kept as `h2` with its ΔE.
- Typing a code (C29, H29, GX5…) shows exactly that code's colour; H codes are never swapped for C.
- Mixing: sRGB → 36-band reflectance (Burns LHTSS), floored at 2% (real paint never absorbs 100%), single-constant Kubelka-Munk weighted by volume × tinting strength × a scattering factor (0.3 + 0.7 × luminance, so white is not swamped by strong colours), plus a linearly mixed RGB residual so each single paint stays exact. CIEDE2000 against the target.
- Recipe search: every subset of up to N owned paints (2, 3, 4), or with no limit (default): every subset up to 3, then the best recipes grow one paint at a time while ΔE drops by at least 0.15. Rounded to whole parts.
- Gunpla guide input: any number of `code %` rows (H, C, GX…). Each code uses its own catalogue colour; the C/H equivalent (catalogue, else mech9 `scripts/mech9_c_to_h.txt`) is shown for reference only.
- Paint rack (Giá sơn): add paints from the Mr. Color + Aqueous H library, delete, edit hex; stored in the browser (localStorage).
- Recipe cards: "Lưu thẻ ảnh" draws the recipe as a PNG (target, mix, ΔE, bar, parts/drops/ml), saves it (artifact `downloads` capability, else a normal download) and keeps it under "Thẻ đã lưu" in the browser.
- Phase 2 (planned): tabs for acrylic / lacquer / enamel, Vallejo and Tamiya libraries.
- CLI: `node cli.js C59 3 [paints.json]` (H codes work too).
- Deploy: push the folder to GitHub and enable Pages; it runs as plain files.

## Repo layout
- `index.html`, `app.js`, `engine.js`, `data.js`: the web tool (open index.html, or enable GitHub Pages on `main`).
- `cli.js`: same engine from the command line.
- `scripts/`: how `data.js` was built (`pdfcat.py` = catalogue extraction, run `python3 -I pdfcat.py <catalogue.pdf>`; `mech9.txt` = codes/names from mech9; `mkT.py` = spectral matrix via colour-science; `mkdata.py` merges hex datasets downloaded from raw.githubusercontent.com into `/tmp/dl`).
- `skills/mr-color-mixing/SKILL.md`: Claude skill that uses this tool.
