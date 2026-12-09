# User Guide

## 1. Selecting a Gearbox Platform & Reference Preset
GearboxLab supports **V2** (M4/AR-15) and **V3** (AK/G36) platforms across 8 hardware slots (`shell`, `spring`, `piston`, `cylinder`, `motor`, `gears`, `etu`, `battery`). Start with any of the 6 validated presets:

| Preset ID | Platform | Key Characteristics | Verified Baseline (`v27`) |
| :--- | :--- | :--- | :--- |
| `v2_stock_m4` | V2 | 18.72:1 gears, 18k ferrite motor, M100, 7.4V LiPo | `294 FPS`, `1.00 J`, `12.5 RPS`, `PME +28.8 ms` |
| `v2_g2_ssg_crisp` | V2 | 13:1 CNC gears, 22-TPA neodymium, M110, 11.1V | `317 FPS`, `1.17 J`, `22.2 RPS`, `PME +17.6 ms` |
| `v3_stock_ak74` | V3 | Stock V3 AK baseline | `341 FPS`, `1.51 J`, `12.1 RPS`, `PME +29.6 ms` |
| `v3_cnc_13_1_ak` | V3 | High-speed 13:1 V3 AK | `351 FPS`, `1.43 J`, `29.4 RPS`, `PME +12.2 ms` |
| `v2_dsg_brushless` | V2 | 8T×2 DSG + 36k brushless (85 A clamp) | `317 FPS`, `1.17 J`, `61.6 RPS`, `PME +1.7 ms` |
| `v2_pme_hazard` | V2 | Intentional Premature Engagement failure case | `308 FPS`, `1.23 J`, `43.3 RPS`, `PME -1.8 ms` |

## 2. Reading Telemetry & ±95% Confidence Intervals
Every modeled telemetry bar renders a hatched **±95% ISO GUM confidence band** showing uncertainty propagated from component tolerances (spring rate ±4%, motor $K_e$ ±3%, battery $R_{\text{int}}$ ±12%). Click any metric to open the **Metric Audit** drawer, which queries `KnowledgeGraph.traceOutput()` live to display the exact equations, assumptions, limitations, and validation tests behind that number.

Toggle **Guide / Eng** mode to reveal inline SI equations (`K_t`, `R_tot`), the Operating Regime Strip, and structured **Cause → Consequence → Fix** diagnostics on warnings.

## 3. Oscilloscope & Empirical Bench CSV Comparison
Switch to the Oscilloscope panel to inspect the `50 μs` RK4 motor current and piston displacement waveforms alongside their shaded ±95% model CI envelope.

To compare against real bench hardware, import a CSV file with headers such as `tMs,currentA` (or `t_s,current_mA` — the boundary parser automatically converts `s → ms`, `mA → A`, and `cm/m → mm`). GearboxLab overlays your measured waveform and computes **RMSE (A)**, **MAE (A)**, and **$R^2$**.

## 4. A/B Build Comparison & Multi-Objective Pareto Explorer
- **A/B Diff:** Snapshot a baseline build to inspect exact per-part diffs and metric deltas (`ΔFPS`, `ΔRPS`, `ΔPME`, `ΔCurrent`) in real time.
- **Pareto Frontier Canvas (BOM / Analytics View):** Run `OptEngine` under field constraints (e.g., `maxEnergyJ`, `maxFps`, `minPmeMs`, `maxSteadyCurrentA`) to visualize non-dominated tradeoffs between cyclic ROF, steady-state current draw, and trigger lock time—distinguishing nominal Pareto builds from **strictly robust (±95% CI)** builds.

## 5. Exporting Reproducible Experiment Bundles
Export any experiment as a signed `gearboxlab-repro-v1` JSON bundle (`Repro.captureExperiment` / `exportBundle`). Any collaborator can import and replay that bundle (`Repro.importBundle` / `replayExperiment`)—even if it uses custom `LabKernel` parts—and receive a cryptographic integrity check plus 4-way root-cause attribution if outputs ever differ.
