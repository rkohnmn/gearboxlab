# Simulation Methodology & Numerical Analysis

## 1. Coupled Two-Stage RK4 Integration
`solveCorePhysics()` (`gearboxlab.html:1775`) solves the gearbox cycle in two coupled fixed-step 4th-order Runge-Kutta (RK4) stages:

1. **Pneumatic Stage (`dtPneu = 10 μs` full / `15 μs` fast):** Integrates piston forward acceleration under linear spring force $F_{\text{spring}}(x)$ against 1D polytropic air compression $P(V) = P_{\text{atm}}(V_0/V)^{1.38}$ and BB barrel acceleration to compute `vActualMs`, `fpsActual`, `muzzleEnergyJ`, and `pistonReturnMs`. Because the pneumatic stroke depends only on `{spring, piston, cylinder, sectorTeeth}`, results are memoized in `PNEU_CACHE` (true LRU, max `160` entries).
2. **Electromechanical Stage (`dtElec = 50 μs` full / `80 μs` fast):** Integrates motor armature current $I(t)$, rotor angular speed $\omega(t)$, and sector gear angle $\theta(t)$ across the full cocking cycle, enforcing brushless ESC current clamps where applicable and calculating `rofRps`, `cycleTimeMs`, `lockTimeMs`, `peakCurrentA`, `steadyCurrentA`, `eBatCycleJ`, and `pmeMarginMs`.

## 2. Timestep Convergence & Fast vs. Full Mode
Every full-precision solve (`fast: false`) runs a coarse `100 μs / 20 μs` reference pass and reports `rk4ConvergencePct`. Comparing `fast: true` (`80 μs / 15 μs`) against `fast: false` (`50 μs / 10 μs`) across all 6 presets yields:
- **FPS / ROF / PME Margin:** `0.00` delta across all 6 presets.
- **Steady Current (`steadyCurrentA`):** `0.00 A` delta on 4 presets, `-0.10 A` on the two highest-speed builds (`v2_dsg_brushless` and `v2_pme_hazard`).
- **Rule:** `OptEngine` uses `fast: true` only for candidate exploration and **independently re-evaluates every Pareto solution at full precision (`fast: false`)** before returning results (`14/14` bit-exact).

## 3. IEEE-754 Floating-Point Integrity
All numerically sensitive operations are centralized in `MathKernel` and audited by `gearboxlab_math_equiv.js`:
- **Factored difference of squares** `(a - b)(a + b)` avoids catastrophic cancellation (`1.35 × 10¹²` ULP saved on adversarial inputs).
- **Endpoint-exact linear interpolation** `(1 - f)a + fb` guarantees exact endpoint hits at $f = 1$ (eliminating `9.0 × 10¹⁵` ULP drift on extreme ranges).
- **Two-pass trace variance** avoids catastrophic cancellation on high-DC-offset oscilloscope traces.
- **Floating-point accumulation (`INV-5`):** On a 5,652-step slow build, electrical energy residual is `0.006%` and virtual-work residual is `0.0049%`.

## 4. Separating Physical Instability from Numerical Instability
The Robustness Laboratory (`gearboxlab_robustness_lab.js`) evaluates `160` adversarial-but-valid builds and explicitly separates:
- **`PHYSICALLY_UNSTABLE` (`4` builds, `2.5%`):** Real mechanical failures (e.g., negative PME margin causing sector-to-piston collision).
- **`NUMERICALLY_UNSTABLE` (`0` builds, `0.0%`):** `NaN`, `Infinity`, RK4 divergence, or non-finite energy residuals.
- **`INSUFFICIENTLY_UNDERSTOOD` (`19` builds, `11.9%`):** Extreme regions outside empirical calibration bounds (flagged explicitly rather than hidden).
- **`INVALID_DOMAIN` (`10` builds, `6.3%`):** Physically impossible or incompatible configurations blocked cleanly.
