# Configuration Parameters, Constraints & Invariants

## 1. Build Configuration Schema
The authoritative, machine-generated JSON Schema lives in [`gearboxlab_config_schema.json`](../gearboxlab_config_schema.json) (CI-verified `IN_SYNC` by `gearboxlab_selfdoc.js --check`).

A standard build configuration specifies:
- `gbType`: `'V2'` or `'V3'`
- `slots`: `{ shell, spring, piston, cylinder, motor, gears, etu, battery }` (IDs from `Catalog.PARTS_CATALOG` or runtime parts registered via `LabKernel.registerPart`)
- Optional ballistic overrides: `bbWeightG` (default `0.25` g), `barrelLengthMm`, `barrelBoreMm`

## 2. Physics Compiler Constraints (13 Live Checks)
Every full simulation executes the 13-check `physicsCompiler` (`gearboxlab.html:2252`), synced directly into `KnowledgeGraph` (`SYNC-05`), covering:
- **Premature Engagement (PME) timing margin** ($\Delta t_{\text{PME}} > 0$)
- **Motor stall / minimum torque margin** (`rofRps > 0`)
- **Shell structural load utilization & safety factor** (radiused vs. square cylinder window)
- **Peak inrush current vs. battery C-rating & MOSFET rating**
- **Cylinder-to-barrel volume ratio** (over-voluming / under-voluming / Joule creep)
- **100-shot armature thermal rise bounds**
- **RK4 timestep convergence** (`rk4ConvergencePct`) and **energy conservation residuals** (`elecEnergyResidualPct`)

## 3. Optimizer Constraints (`OptEngine`)
As of v27, `OptEngine.evaluateConstraints` and `OptEngine.evaluateRobustness` enforce a strict allow-list of constraint keys (throwing an explicit `Error` on typos or unknown keys):
- `minPmeMs`, `minEnergyJ`, `maxEnergyJ`, `minFps`, `maxFps`, `maxShellLoadPct`, `maxSteadyCurrentA`

## 4. Core Architectural Invariants
- **Bit-exact determinism:** Identical inputs + solver version produce identical 64-bit FNV-1a `stateHash`.
- **Immutable cached results:** `Solver.simulateBuild()` returns `Object.freeze`d results and `digitalTwin` objects; `LabKernel.registerPart` / `unregisterPart` automatically call `Solver.clearCache()` and `Discovery.clearCache()`.
- **Zero-duplicate math:** All 13 canonical formulas live exclusively in `MathKernel`.
