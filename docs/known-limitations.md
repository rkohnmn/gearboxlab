# Known Limitations & Modeling Boundaries

GearboxLab is transparent about what its models **do not** capture. Do not use simulated outputs as a substitute for certified chronograph or safety testing.

## 1. Physical Model Limitations
1. **1D Lumped-Parameter Pneumatics:** Cylinder compression and barrel acceleration are modeled as a 1D polytropic process (`n = 1.38`). 2D/3D nozzle-to-bucking air leakage, turbulent orifice losses, hop-up backspin energy extraction, and supersonic choking are not modeled.
2. **Constant Room-Temperature Electrical Resistance:** `R_tot` does not dynamically couple copper winding thermal rise (`α_Cu`) back into multi-shot resistance during sustained 100+ round bursts; thermal rise is reported as an uncoupled estimate (`armatureTempRise100ShotsC`).
3. **Linearized Spring Rate:** Progressive/variable-pitch springs are represented by an equivalent linear stiffness between `preloadN` and `fullCompressedN`.
4. **Limited Empirical Bench Corpus:** The repository currently ships with a single built-in oscilloscope CSV trace (`SAMPLE_BENCH_CSV`). Expanding multi-build empirical calibration data is a P2 priority.

## 2. Numerical & Concurrency Limitations
- **Non-Reentrant RK4 Scratch Buffers:** `_eK1.._pK4` `Float64Array` buffers in `Solver` are module-scoped for zero-allocation speed in single-threaded JavaScript. Running concurrent solves in the same JS thread is unsafe until refactored into per-instance Web Worker contexts.
- **Fast-Mode Current Drift:** `fast: true` (`dtElec = 80 μs`) can diverge by `-0.10 A` on `steadyCurrentA` for ultra-high-speed DSG/PME builds; always use `fast: false` (or let `OptEngine` re-evaluate Pareto candidates at full precision) for final numbers.

## 3. UI, Security & Maintainability Limitations
- **45 `innerHTML` Paths Without Universal `escHtml()`:** Importing untrusted third-party JSON or custom part definitions with raw HTML payloads poses a client-side DOM XSS risk (tracked as P1 in [ROADMAP.md](../ROADMAP.md) and disclosed in [SECURITY.md](../SECURITY.md)).
- **No Headless Browser CI Yet:** All 8 verification harnesses run in Node.js VM sandboxes; real browser DOM/WebGL interactions are not yet covered by Playwright CI.
- **Single-File Monolith (`7,027` lines):** Convenient for zero-build distribution, but requires care when merging concurrent multi-developer PRs.
- **External Three.js r128 CDN:** The 3D viewport relies on `cdnjs.cloudflare.com` without a Subresource Integrity (`integrity=`) hash (though v27 degrades gracefully offline).
