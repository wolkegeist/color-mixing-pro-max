# Color mixing pro max

Static web tool (all owned paints pre-thinned 1:2, airbrush 0.3/0.5 at 20 PSI) (index.html + app.js + engine.js + data.js, no build step) that turns the paints you own into recipes for any Mr. Color code.

- Catalog: 297 colors. Codes and EN/JP names from mech9.com "Mr. Color Paints Color Chart"; GX, Super Metallic 2, Revival, Velvet, Ultra Metallic added from the misturador-tintas dataset.
- Hex values: paint-vault.com measured values first (Gaianotes → Mr. Hobby chart, `scripts/paintvault.txt`), then samec `data/pack_mr_color.json` first, then misturador-tintas `dados/mrcolor-cores.json`; 39 codes with no source are estimated (`src: "est"`), SC01–SC19 reuse C601–C609.
- Mixing: sRGB → 36-band reflectance (Burns LHTSS), single-constant Kubelka-Munk mixing weighted by volume × tinting strength, CIEDE2000 against the target. Searches every subset of 1..N owned paints, then rounds to whole parts.
- Gunpla guide input: any number of `code %` rows (H, C, GX…). H codes convert to C via mech9's conversion table (`scripts/mech9_c_to_h.txt`), else nearest C by ΔE; H hexes from misturador-tintas.
- Paint rack (Giá sơn): add paints from the Mr. Color + Aqueous H library, delete, edit hex; stored in the browser (localStorage).
- Recipe cards: "Lưu thẻ ảnh" draws the recipe as a PNG (target, mix, ΔE, bar, parts/drops/ml), saves it (artifact `downloads` capability, else a normal download) and keeps it under "Thẻ đã lưu" in the browser.
- Phase 2 (planned): tabs for acrylic / lacquer / enamel, Vallejo and Tamiya libraries.
- CLI: `node cli.js C59 3 [paints.json]`.
- Deploy: push the folder to GitHub and enable Pages; it runs as plain files.

## Repo layout
- `index.html`, `app.js`, `engine.js`, `data.js`: the web tool (open index.html, or enable GitHub Pages on `main`).
- `cli.js`: same engine from the command line.
- `scripts/`: how `data.js` was built (`mech9.txt` = codes/names from mech9; `mkT.py` = spectral matrix via colour-science; `mkdata.py` merges hex datasets downloaded from raw.githubusercontent.com into `/tmp/dl`).
- `skills/mr-color-mixing/SKILL.md`: Claude skill that uses this tool.
