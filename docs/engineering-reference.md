# GearboxLab Engineering Reference Manual

This manual documents every governing physical equation and canonical mathematical primitive implemented in `gearboxlab.html` (v27, `Solver.SOLVER_VERSION = '3.0.0-RK4-TWIN'`). Every equation, variable, unit, line number, and test ID corresponds directly to the live codebase so an engineer can independently verify every calculation.

---

## 1. Fundamental Constants & Conventions

| Constant | Symbol | Value | SI Units | Source Location |
| :--- | :--- | :--- | :--- | :--- |
| Atmospheric Pressure | `P_ATM` | `101325` | $\text{Pa}$ | `gearboxlab.html:1466` |
| Polytropic Exponent | `POLY_N` | `1.38` | dimensionless | `gearboxlab.html:1467` |
| Electromechanical RK4 Step (Full / Fast) | `dtElec` | `50 μs` / `80 μs` | $\text{s}$ | `gearboxlab.html:2544` |
| Pneumatic RK4 Step (Full / Fast) | `dtPneu` | `10 μs` / `15 μs` | $\text{s}$ | `gearboxlab.html:2544` |

SI Base Vector tracked by `Dim` (`gearboxlab.html:1609`): $[L, M, T, I, \Theta] = [\text{m}, \text{kg}, \text{s}, \text{A}, \text{K}]$.

---

## 2. Governing Physical Equations (`DIM-EQ-01` – `DIM-EQ-14`)

All 14 governing equations are dimensionally verified at runtime across all 6 presets (`84/84` live proofs) by `Dim.verifyPhysicsEquations()` (`gearboxlab.html:1609`) and `gearboxlab_dim_audit.js` (`DIM-05`).

### EQ-01: Operating Battery Voltage (`DIM-EQ-01`)
- **Expression:** $V_{\text{op}} = (1 - 0.45) V_{\text{nom}} + 0.45 V_{\text{chg}}$
- **Variables:** $V_{\text{nom}}$ (nominal pack voltage, $\text{V}$), $V_{\text{chg}}$ (charged pack voltage, $\text{V}$).
- **Physical Interpretation:** Representative mid-discharge open-circuit pack voltage under active skirmish load.
- **Assumptions & Domain:** Valid for 2S–3S LiPo / Li-Ion packs ($6.0\text{–}14.8\text{ V}$). Does not model cell state-of-charge depletion over hundreds of shots.
- **Numerical Notes:** Implemented via endpoint-exact `MathKernel.batteryOpVoltage` / `MathKernel.lerp` (`0` ULP error vs. naive form).
- **Source & Tests:** `gearboxlab.html:1588`, `gearboxlab.html:1775` · `EQ-08`, `DIM-05`, `TEST-14`, `TEST-15`.

### EQ-02: Total Series Circuit Resistance (`DIM-EQ-02`)
- **Expression:** $R_{\text{tot}} = R_{\text{bat}} + R_{\text{wire}} + R_{\text{mosfet}} + R_{\text{motor}}$
- **Variables:** Battery internal resistance, harness resistance, MOSFET/switch contact resistance, and motor armature winding resistance ($\Omega$, stored in catalog as $\text{m}\Omega$ and converted via `× 1e-3`).
- **Physical Interpretation:** Lumped DC series impedance governing voltage sag and locked-rotor stall current.
- **Limitations:** Constant room-temperature resistance; does not yet couple copper $\alpha_{\text{Cu}}$ thermal resistance rise across sustained 100-shot bursts.
- **Source & Tests:** `gearboxlab.html:1775` · `DIM-05`, `TEST-15`.

### EQ-03: Locked-Rotor / Instantaneous Ohm's Law (`DIM-EQ-03`)
- **Expression:** $I_{\text{peak}} \le \frac{V_{\text{op}}}{R_{\text{tot}}}$ (subject to brushless ESC current clamp $I_{\text{max}}$, e.g. `85 A`).
- **Units:** $\text{V} / \Omega = \text{A}$.
- **Physical Interpretation:** Upper bound on inrush current at zero motor angular velocity ($\omega = 0$) before back-EMF builds.
- **Source & Tests:** `gearboxlab.html:1775` · `DIM-05`, `TEST-15`.

### EQ-04: Motor Back-EMF & Torque Constant (`DIM-EQ-04`)
- **Expression:** $K_e = K_t = \frac{60}{2\pi \cdot K_v}$
- **Variables:** $K_v$ (no-load motor speed constant, $\text{RPM/V}$); $K_e$ ($\text{V}\cdot\text{s/rad}$); $K_t$ ($\text{N}\cdot\text{m/A}$). Displayed as `keMnma` / `ktMnma` in $\text{mN}\cdot\text{m/A}$ to eliminate the $1000\times$ unit ambiguity fixed in v19.
- **Assumptions:** Ideal SI identity $K_e = K_t$ for permanent-magnet DC and trapezoidal BLDC motors without magnetic saturation.
- **Source & Tests:** `gearboxlab.html:1775` (`solveCorePhysics`, using `MathKernel.rpmToRadS` for motor speed conversion) · `DIM-05`, `DIM-06`, `TEST-15`.

### EQ-05: Electromechanical Armature & Rotor ODEs (`DIM-EQ-05`, `DIM-EQ-06`)
- **Expressions:**
  $$\frac{dI}{dt} = \frac{V_{\text{op}} - I R_{\text{tot}} - K_e \omega}{L_{\text{arm}}}, \qquad \frac{d\omega}{dt} = \frac{K_t I - \tau_{\text{load}}(\theta) - b\omega}{J_{\text{eq}}}$$
- **Variables:** $I$ (current, $\text{A}$), $\omega$ (motor angular speed, $\text{rad/s}$), $L_{\text{arm}}$ (armature inductance, $\text{H}$), $\tau_{\text{load}}(\theta)$ (reflected spring + friction torque at motor shaft, $\text{N}\cdot\text{m}$), $J_{\text{eq}}$ (reflected rotor + gearset inertia, $\text{kg}\cdot\text{m}^2$).
- **Numerical Considerations:** Integrated with fixed-step 4th-order Runge-Kutta (`50 μs` full, `80 μs` fast) using pre-allocated `Float64Array` scratch buffers `_eK1.._eK4`. Convergence verified by running a `100 μs` coarse reference pass (`rk4ConvergencePct`).
- **Source & Tests:** `gearboxlab.html:1775` (`solveCorePhysics`) · `TEST-01`–`TEST-06`, `DIM-05`, `INV-5` (`elecRes = 0.006%`).

### EQ-06: Exact Rational Gear Train Ratio (`DIM-EQ-07`)
- **Expression:** $G = \frac{n_1 n_2 n_3}{d_1 d_2 d_3}$
- **Variables:** Integer tooth counts $(d_i, n_i)$ for bevel, spur, and sector stages (e.g., TM stock `10:30`, `10:32`, `20:39` $\rightarrow 18.72$).
- **Numerical Considerations:** Single rational division via `MathKernel.gearTrainRatio` reduces floating-point rounding drift by up to `1 ULP` (`1.90e-16` relative error) compared to three sequential divisions.
- **Source & Tests:** `gearboxlab.html:1588` · `EQ-01`, `TEST-14`.

### EQ-07: Linear Spring Force & Stored Potential Energy (`DIM-EQ-08`)
- **Expressions:**
  $$F_{\text{spring}}(x) = F_0 + k x, \qquad E_{\text{spring}} = \frac{1}{2}(F_0 + F_{\text{pk}}) L_{\text{stroke}}$$
- **Variables:** $F_0$ (`preloadN`, $\text{N}$), $F_{\text{pk}}$ (`fullCompressedN`, $\text{N}$), $L_{\text{stroke}}$ (`strokeMm × 1e-3`, $\text{m}$).
- **Physical Interpretation:** Total elastic potential energy stored in the main spring at full sector-gear cocking.
- **Limitations:** Approximates progressive/variable-pitch springs as an equivalent linear stiffness between $F_0$ and $F_{\text{pk}}$.
- **Source & Tests:** `gearboxlab.html:1588` (`MathKernel.springEnergy`) · `EQ-05`, `DIM-05`, `TEST-14`.

### EQ-08: Swept Cylinder Volume (`DIM-EQ-09`)
- **Expression:** $V_{\text{cyl}} = \pi \left(\frac{D_{\text{cyl}}}{2}\right)^2 L_{\text{eff}}$
- **Variables:** $D_{\text{cyl}}$ (cylinder bore diameter, $\text{m}$), $L_{\text{eff}}$ (effective ported compression stroke, $\text{m}$).
- **Physical Interpretation:** Active air volume compressed ahead of the piston once it passes the cylinder port slot.
- **Source & Tests:** `gearboxlab.html:1775` · `DIM-05`, `TEST-15`.

### EQ-09: 1D Polytropic Air Compression (`DIM-EQ-10`)
- **Expression:** $P(V) = P_{\text{atm}} \left(\frac{V_0}{V}\right)^n, \quad n = 1.38$
- **Variables:** $P_{\text{atm}} = 101325\text{ Pa}$, $V_0$ (initial cylinder + dead volume, $\text{m}^3$), $V$ (instantaneous volume behind BB, $\text{m}^3$), $n = 1.38$ (near-adiabatic polytropic index accounting for brief wall heat transfer).
- **Valid Domain:** Subsonic expansion ($M < 0.8$) with positive remaining volume $V > V_{\text{dead}}$.
- **Limitations:** Does not model transient shock waves, 2D nozzle turbulence, or hop-up bucking seal blow-by.
- **Numerical Considerations:** Computed via `MathKernel.polytropicPressure` (`4 ULP` max delta vs. `exp(n*log(V0/V))` at compression ratio `21.95×`).
- **Source & Tests:** `gearboxlab.html:1588`, `gearboxlab.html:1775` · `EQ-04`, `DIM-04`, `DIM-05`, `TEST-14`.

### EQ-10: Projectile Kinetic Energy & 0.20g Equivalent FPS (`DIM-EQ-11`, `DIM-EQ-12`)
- **Expressions:**
  $$E_{\text{muzzle}} = \frac{1}{2} m_{\text{BB}} v_{\text{actual}}^2, \qquad \text{FPS}_{0.20} = \frac{1}{0.3048} \sqrt{\frac{2 E_{\text{muzzle}}}{0.0002}}$$
- **Variables:** $m_{\text{BB}}$ (projectile mass, $\text{kg}$), $v_{\text{actual}}$ (muzzle exit velocity, $\text{m/s}$).
- **Numerical Considerations:** Computed via `MathKernel.kineticEnergy` and `MathKernel.msToFps` / `MathKernel.MPS_TO_FPS` (`2 ULP` max delta vs. velocity-scaled form).
- **Source & Tests:** `gearboxlab.html:1588`, `gearboxlab.html:1775` · `EQ-07`, `DIM-05`, `TEST-14`.

### EQ-11: Cycle Frequency, Electrical Energy & BB Impulse (`DIM-EQ-13`, `DIM-EQ-14`)
- **Expressions:**
  $$f_{\text{ROF}} = \frac{1}{T_{\text{cycle}}}, \qquad E_{\text{bat,cycle}} = \int_0^{T_{\text{cycle}}} V_{\text{op}} I(t)\,dt, \qquad J_{\text{BB}} = m_{\text{BB}} v_{\text{actual}}$$
- **Units:** $f_{\text{ROF}}$ ($\text{Hz}$ / RPS), $E_{\text{bat,cycle}}$ ($\text{J}$), $J_{\text{BB}}$ ($\text{N}\cdot\text{s}$, displayed as $\text{mN}\cdot\text{s}$).
- **Source & Tests:** `gearboxlab.html:1775` · `DIM-05`, `DIM-06`, `TEST-15`.

### EQ-12: Premature Engagement (PME) Timing Margin
- **Expression:** $\Delta t_{\text{PME}} = t_{\text{sector,free}} - t_{\text{piston,return}}$
- **Physical Interpretation:** Time margin ($\text{ms}$) between the piston completing its forward return stroke and the sector gear's first tooth rotating back around to re-engage the piston rack. Negative values ($\Delta t_{\text{PME}} < 0$) indicate mechanical collision (catastrophic piston/gear stripping).
- **Source & Tests:** `gearboxlab.html:1775` · `v2_pme_hazard` (`-1.8 ms`), `gearboxlab_robustness_lab.js` (`4` PME detections), `TEST-20`.

---

## 3. Canonical `MathKernel` Primitives (`gearboxlab.html:1588`)

All 13 primitives are `Object.freeze`-protected and verified duplicate-free across `gearboxlab.html` (`8/8` static audit in `gearboxlab_math_equiv.js`):

| Primitive | Purpose | Numerical Guarantee |
| :--- | :--- | :--- |
| `MPS_TO_FPS` | Exact `3.28084` (`1 / 0.3048`) constant | Consistent with `Dim.UNITS.fps` |
| `gearTrainRatio` | Exact rational 3-stage gear ratio | `≤ 1 ULP` (`1.90e-16` rel err) |
| `diffOfSquares` | Factored $(a-b)(a+b)$ | Eliminates catastrophic cancellation (`1.35e12` ULP saved) |
| `lerp` | Endpoint-exact $(1-f)a + fb$ | Eliminates endpoint drift at $f=1$ |
| `crossingFraction` | Clamped linear threshold fraction | Safe zero-crossing interpolation |
| `polytropicPressure` | $P_0 (V_0/V)^n$ | `≤ 4 ULP` at CR `21.95×` |
| `springEnergy` | Trapezoidal $\frac{1}{2}(F_0 + (F_0 + kL))L$ | `0 ULP` exact identity |
| `batteryOpVoltage` | $0.55\,V_{\text{nom}} + 0.45\,V_{\text{chg}}$ | `0 ULP` vs. naive differential form |
| `batteryMaxContinuousA` | $(C_{\text{mAh}} / 1000) \cdot C_{\text{rating}}$ | Single canonical C-rate formula |
| `kineticEnergy` | $\frac{1}{2} m v^2$ | Canonical SI Joules |
| `rpmToRadS` | $(\text{RPM} \cdot 2\pi) / 60$ | Exact angular velocity conversion |
| `msToFps` | $v \cdot 3.28084$ | Canonical $\text{m/s} \rightarrow \text{FPS}$ conversion |
| `wrapAngle` | Positive modulo $(( \theta \bmod P ) + P) \bmod P$ | Branch-free periodic phase wrapping |
