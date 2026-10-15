# GearboxLab V2/V3 — Screenshot Manifest & Asset Documentation

This directory contains the curated high-resolution visual assets for the GearboxLab repository. These screenshots illustrate the application's interactive 3D mechanics, electromechanical solver, comparative workbench, diagnostic failure simulations, and architectural comparisons.

---

## Screenshot Inventory

| File | Resolution | Subject / Feature | Engineering Purpose |
|---|---|---|---|
| [`01-overview-3d-rig.png`](01-overview-3d-rig.png) | 1440 × 1020 | **Interactive 3D Gearbox Rig & Live Telemetry HUD** | Flagship interface view displaying the cutaway 3D mechanical assembly, 8-subassembly slots with visual leader lines, cycle phase scrubber, and the 10-channel Kinematics/Electromechanics telemetry panel. |
| [`02-ab-build-comparator.png`](02-ab-build-comparator.png) | 1440 × 920 | **Dual-Channel A/B Build Comparator** | Core user workflow contrasting Channel A (Factory Stock TM V2 M4: 18.72:1, 18k ferrite motor, 7.4V) against Channel B (Aftermarket High-Speed DSG: CNC 7075-T6, 8T DSG 9.36:1, 36k brushless, 11.1V) with differential KPI badges (+50.2 RPS, -73.8 ms lock time, 29% window stress). |
| [`03-oscilloscope-and-sweeps.png`](03-oscilloscope-and-sweeps.png) | 1440 × 870 | **Virtual Oscilloscope & Parameter Sensitivity Sweeps** | Real-time dual waveform generator showing Piston Displacement (mm) and Armature Current Inrush (A) vs. Time (ms) with physical bench shunt-resistor CSV data overlaid (RMS current residual: 16.64 A), side-by-side with a Gear Ratio vs. Cyclic Rate (RPS ± 8%) sensitivity sweep curve. |
| [`04-diagnostic-pme-collision.png`](04-diagnostic-pme-collision.png) | 1440 × 1120 | **Diagnostic Engineering: PME Failure Mode & Challenge** | Interactive diagnostic failure scenario simulating Premature Engagement (PME). Highlights a critical -1.8 ms mechanical collision banner, telemetry alert badges, and physics guidance for resolving gear-to-piston teeth collisions. |
| [`05-bom-and-fitment-advisories.png`](05-bom-and-fitment-advisories.png) | 1440 × 970 | **8-Subassembly BOM & Fitment Constraint Engine** | Searchable engineering bill of materials with exact alloy specifications (Die-Cast Zamak-5, C26000 Brass, MIM 4140 steel, 7075-T6 billet) and 3D isolation controls, paired with automated V2/V3 platform fitment advisories. |
| [`06-v3-caged-architecture.png`](06-v3-caged-architecture.png) | 1440 × 1020 | **Version 3 (AK-74 / G36) Caged Architecture** | Technical demonstration of the V3 platform differences from V2: rigid bolt-on motor cage, short-neck motor alignment, 2-piece AK trigger linkage, 14mm wide-ear spring guide, and 35% shell stress utilization. |

---

## Capture Details & Environment

- **Rendering Engine:** WebGL / Canvas 2D projection with procedural geometry shading
- **Color Theme:** Dark mode (`data-theme="dark"`) with high-contrast mechanical accents
- **Standard Desktop Viewport:** 1440px width (heights tuned between 870px and 1120px to prevent awkward section clipping)
- **Browser Environment:** Chromium headless with WebGL acceleration (`--enable-webgl`, `--use-gl=angle`) via Playwright
- **Demo Data Profiles Used:**
  - `v2_stock_m4`: Tokyo Marui V2 Stock M4A1 Baseline (18.72:1 sintered steel, M100, Long 18k ferrite motor, 7.4V LiPo)
  - `v2_dsg_brushless`: CNC 7075-T6 Billet Dual Sector Gear Build (Siegetek 8T DSG 9.36:1, M150, Warhead 36k brushless motor, 11.1V 65C LiPo)
  - `v2_pme_hazard`: Diagnostic Fault Demonstration (13.65:1 gears + 36k brushless motor + weak M100 spring causing -1.8 ms PME crash)
  - `v3_stock_ak74`: TM V3 Stock AK-74 / G36 Baseline (Caged Short-Neck motor, Type-0 brass cylinder, M110 spring)
  - `sample_bench_shunt.csv`: 16-point digitized shunt-resistor current and optical displacement bench profile

---

## Regeneration Script

Future maintainers can re-generate this exact set of assets by running:

```bash
# Ensure local HTTP server is running
python -m http.server 8080

# Execute automated Playwright capture pipeline
python .system_generated/scripts/capture_screenshots.py
```
