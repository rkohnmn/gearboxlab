# Troubleshooting & FAQ

## Troubleshooting

### The 3D viewport says "3D Viewport Offline (Three.js Unavailable)"
You are opening `gearboxlab.html` offline or on a network blocking `cdnjs.cloudflare.com`. All physics, telemetry, oscilloscope, optimizer, knowledge graph, and reproducibility features remain 100% functional. Connect to the internet (or serve a local copy of Three.js r128) to enable the WebGL 3D cutaway.

### `node gearboxlab_selfdoc.js --check` fails with `DRIFT_DETECTED`
You modified exported functions, tests, or schema fields in `gearboxlab.html` without regenerating the auto-generated docs. Run:
```bash
node gearboxlab_selfdoc.js --generate && node gearboxlab_selfdoc.js --check
```
and commit the updated `gearboxlab_selfdoc.md` and `gearboxlab_config_schema.json`.

### `OptEngine.optimize` throws `Unknown OptEngine constraint key`
As of v27, `OptEngine` rejects unrecognized constraint keys instead of silently ignoring them. Supported keys are: `minPmeMs`, `minEnergyJ`, `maxEnergyJ`, `minFps`, `maxFps`, `maxShellLoadPct`, `maxSteadyCurrentA`.

### My bench CSV shows a unit warning on import
If your CSV lacks explicit column headers (such as `tMs,currentA` or `t_s,current_mA`) and the time column spans `< 0.5`, GearboxLab warns that your time axis may be in seconds rather than milliseconds. Add explicit unit headers (`t_s,current_mA`) so `Dim.parseUnitHeader` converts them automatically.

---

## Frequently Asked Questions

**Why is everything in a single `gearboxlab.html` file?**
So any mechanical engineer, researcher, or technician can download one file and run a full RK4 digital twin in a browser or Node.js with zero build toolchain, zero npm dependency tree, and zero bit-rot.

**Why does a 2D plot of the Pareto frontier look non-monotonic?**
`OptEngine` optimizes **three** competing objectives simultaneously (`maximize rofRps`, `minimize steadyCurrentA`, `minimize lockTimeMs`). A solution with slightly lower ROF and higher current can still be Pareto-optimal if it achieves a significantly faster trigger `lockTimeMs`.

**Can I test my own prototype spring or alternative physics model without editing `gearboxlab.html`?**
Yes. Use `LabKernel.registerPart(slot, partDef)` for custom hardware and `LabKernel.registerModel(id, { solve })` + `LabKernel.compareModels(...)` to benchmark alternative models directly against `rk4_coupled_v3` and bench CSV traces.

**Why is there no `LICENSE` file in the repository yet?**
Licensing terms are pending confirmation by the repository owner (recommended: MIT or Apache-2.0). See [README.md](../README.md) for current status.
