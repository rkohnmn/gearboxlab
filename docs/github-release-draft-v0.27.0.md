# GitHub Release Draft — `v0.27.0`

> **Release Target:** `v0.27.0` on `https://github.com/rkohnmn/gearboxlab` (MIT Licensed).

---

- **Release Title:** `GearboxLab v0.27.0 — Coupled RK4 Digital Twin, 3D Cutaway CAD & Optimization Lab`
- **Target Tag:** `v0.27.0` *(aligns SemVer `0.x.y` pre-1.0 status with engineering revision `v27` and `.github/workflows/release-check.yml`'s `v*` trigger)*
- **Primary Distributable Asset:** `gearboxlab.html` (standalone single-file HTML application, zero build, zero dependencies) + `SHA256SUMS.txt`

---

## Release Description (Copy-Ready for GitHub Releases)

### Overview

**GearboxLab v0.27.0** is the first structured release candidate of GearboxLab — a zero-build, single-file (`gearboxlab.html`) **electromechanical & pneumatic digital twin** pairing a **deterministic RK4 ODE solver (`50 μs / 10 μs`)**, **5-base-SI dimensional algebra**, **±95% ISO GUM uncertainty propagation**, **Three.js 3D cutaway CAD**, **virtual bench oscilloscope**, and **reproducible multi-objective Pareto optimizer** (modeled on Tokyo Marui-spec V2/V3 electric airsoft gearboxes).

<p align="center">
  <img src="../assets/hero-3d-studio.png" alt="GearboxLab 3D Studio showing the cutaway CAD assembly and live ±95% confidence interval delta telemetry" width="100%">
</p>

---

### What's New in This Release Preparation (`v0.27.0` RC)

- **Restored Interactive 3D Tethered Part Callouts (`Gearbox3DStage`):** Fixed `updateCallouts()` referencing undefined `cam.panX`/`panY` instead of `cam.targetX`/`targetY` and `Store.state` instead of `store.state`, eliminating a 60fps `TypeError` and restoring all 8 clickable 3D part nodes and SVG leader lines.
- **Complete 8-Slot BOM Spec Summaries:** Fixed `undefined` rendering in `BOM & Physics` and blank cells in BOM CSV exports for spring, gearset, ETU/trigger, and battery slots via `formatPartSpecSummary()`.
- **Unified Local CI & Doc Integrity Runner (`gearboxlab_verify.js`):** Added a single-command zero-dependency runner (`node gearboxlab_verify.js`, `--quick`, `--docs-only`) validating JS syntax, Markdown links/media, live `window.AirsoftLab` symbol parity, doc line counts, offline boot, and all 8 verification suites.
- **`TEST-23` Regression Coverage:** Added automated regression verification for 3D callout projection fields and 8-slot BOM spec completeness (`23/23` built-in self-tests; `131` Knowledge Graph nodes, `325` edges).
- **Release Engineering & Visual Showcase:** Added `docs/releasing.md`, reorganized `README.md`, 6 annotated feature gallery images, 3 live-captured workflow GIFs, and a `1280 × 640` `assets/social-preview.png`.

### Core Capabilities (Existing `v17`–`v27` Engineering Baseline)

- **Coupled RK4 Digital Twin (`Solver` `3.0.0-RK4-TWIN`):** `50 μs` electromechanical + `10 μs` polytropic pneumatic (`n = 1.38`) ODE integration, ISO/IEC Guide 98-3 (GUM) ±95% CI propagation, and `13`-check runtime Physics Compiler.
- **Canonical Math (`MathKernel`) & 5-Base-SI Algebra (`Dim`):** `13` frozen IEEE-754 primitives (`8/8` duplicate-free static audit, `8/8` ULP equivalence tests) and `40`-unit SI dimensional algebra (`84/84` live SI proofs).
- **3D Cutaway CAD (`Gearbox3DStage`):** V2 (M4) and V3 (AK) assemblies with 168-segment instanced helical spring, axial explode (`0–100%`), cycle phase scrubber (`0–360°`), Load-Path stress overlay, and automatic air-gapped offline fallback when `THREE` is absent.
- **A/B Comparator & Bench Oscilloscope:** Dual-channel 8-slot hardware diff, ±95% CI waveform envelopes, unit-aware bench CSV import (`RMSE`, `MAE`, `R²`), and parametric sweeps (`Ratio/ROF`, `Spring/FPS`, `Motor/Lock`).
- **Multi-Objective Robust Optimizer (`OptEngine`) & Discovery Lab:** Seeded Pareto search with ±95% CI robustness filtering (`14/14` Pareto independent replay exact) plus autonomous factorial/bisection experiments.
- **Reproducibility & Extension (`Repro`, `KnowledgeGraph`, `SelfDoc`, `LabKernel`):** FNV-1a signed `gearboxlab-repro-v1` experiment bundles with 4-way root-cause attribution (`6/6 PASS`) and runtime plugin APIs.

### Verified Performance & Test Benchmarks (Node.js & Standalone Browser)

- **Uncached RK4 Solve:** `0.879 ms` avg full solve (`50 μs / 10 μs` + GUM CI + Physics Compiler); `0.080 ms` fast solve (`80 μs / 15 μs`, `11×` speedup); `0.007 ms` LRU `SIM_CACHE` hit. *(From `docs/testing-and-benchmarks.md`.)*
- **Numerical Convergence & Closure:** `0.0153%` RK4 step-halving drift; `< 0.03%` electrical energy (`0.019%`) and BB impulse-momentum (`0.027%`) residuals on `v2_stock_m4`.
- **Unified CI Gate (`node gearboxlab_verify.js`):** `23/23` built-in self-tests (`IN_SYNC`, `hash=79F8B3845D154D41`), `84/84` SI proofs, `160` robustness domain configs (`0` numerical failures), `131`-node Knowledge Graph (`8/8`), `6/6` repro checks, `14/14` Pareto replay, and `1,122,536` fuzzer evals (`30/30` regressions, `0` failures).
- **Standalone `gearboxlab.html` Verification:** Verified in an isolated directory under online HTTP (`8` callouts, `0` errors, `BIT_EXACT_MATCH` repro, `23/23`), air-gapped offline CDN-blocked (`fallbackShown=true`, `0` errors, `23/23`), and direct `file://` open (`0` errors, `23/23`).

### Breaking Changes

- None for solver outputs or saved configurations: all 6 baseline preset `stateHash` values (`v2_stock_m4` = `6A99A64455740A16`, `v2_dsg_brushless` = `2DE04EEBF1A954A2`) and `gearboxlab-repro-v1` / `gearboxlab-experiment-v2` schemas remain unchanged.

### Known Limitations

1. **Untrusted File Import Caution (`innerHTML`):** `gearboxlab.html` uses `innerHTML` in `46` UI render paths without universal `escHtml()` sanitization; do not import untrusted third-party JSON or custom-part bundles in sensitive contexts (tracked as P1 in [ROADMAP.md](../ROADMAP.md) and [SECURITY.md](../SECURITY.md)).
2. **1D Lumped-Parameter Physics:** Does not model 2D/3D nozzle turbulence, hop-up Magnus spin extraction, cold-weather LiPo Peukert sag, or multi-shot copper winding thermal coupling; single-threaded RK4 scratch buffers (`_eK1.._pK4`).
3. **Legacy `index.html` & `gearboxlab.html`:** The standalone v27 release deliverable is `gearboxlab.html` (`index.html` is retained from the initial Oct–Nov 2026 baseline for existing browser regression compatibility).

### Installation & Usage

1. **Standalone Download (Recommended for Users):** Download `gearboxlab.html` from the release assets and open it directly in any modern Chromium, Firefox, or Safari browser (or serve via `python3 -m http.server 8000` / Windows `python -m http.server 8000`).
2. **From Source & Full CLI Verification (Node.js ≥ 18):**
   ```bash
   node gearboxlab_verify.js
   ```

### Release Assets & Verified SHA-256 Checksums

`gearboxlab.html` (the primary standalone release asset), `gearboxlab_selfdoc.md`, and `gearboxlab_config_schema.json` are deterministic; [`.github/workflows/release-check.yml`](../.github/workflows/release-check.yml) also generates `SHA256SUMS.txt` at tag time for all five artifacts below:

| Artifact | Purpose | SHA-256 (Pre-Tag Candidate) |
| :--- | :--- | :--- |
| `gearboxlab.html` | Standalone zero-build web application (`7,027` lines) | `9FB44AF430367B70598D8953490FE53CDBB28C73EE7729E07C9780A2A12F976E` |
| `gearboxlab_selfdoc.md` | Live auto-generated API & benchmark reference | `8601A629797061A9AA36841D3730A3586CAC1EB6CD9B3068F9EA532E86D64615` |
| `gearboxlab_config_schema.json` | JSON Schema for build configurations | `B6E07CDE4D5F65666AC03DD743FEFF9E80FD0C41924FA00A0BA47EFA1C09697B` |
| `gearboxlab_knowledge_graph.json` | 131-node, 325-edge graph *(regenerated per run with `generatedAt`)* | Generated at tag time by CI |
| `gearboxlab_experiment_bundle.json` | Signed `gearboxlab-repro-v1` baseline bundle *(re-exported per run)* | Generated at tag time by CI |

### Acknowledgments

Built by **Robbie Kohn** (physical research, governing equations, experimental design) and **Argon 4** (original 3D modeling concept and visual rigging), powered by [Three.js r128](https://threejs.org/), classical DC motor electromechanical theory, 1D polytropic gas dynamics, and ISO/IEC Guide 98-3 (GUM).
