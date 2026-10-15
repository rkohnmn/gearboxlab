# GearboxLab V2/V3

<p align="center">
  <strong>Interactive 3D Airsoft Gearbox Explainer & Drivetrain Sandbox</strong><br>
  <em>A research-led experiment in browser-based AI-assisted mechanical visualization and electromechanical simulation.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-v2.6.0--V2V3-blue.svg" alt="Version 2.6.0">
  <img src="https://img.shields.io/badge/Architecture-V2%20(M4)%20%2F%20V3%20(AK)-orange.svg" alt="Architecture V2/V3">
  <img src="https://img.shields.io/badge/Engine-WebGL%20%2F%20Canvas%203D-success.svg" alt="WebGL 3D">
  <img src="https://img.shields.io/badge/Build-Zero%20Dependencies%20(Single%20HTML)-green.svg" alt="Zero Dependencies">
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages%20Ready-brightgreen.svg" alt="GitHub Pages">
</p>

---

## Live Demo

> **Live Demo:** [rkohnmn.github.io/gearboxlab](https://rkohnmn.github.io/gearboxlab/)

GearboxLab is an interactive, browser-based mechanical visualization and electromechanical simulation sandbox for airsoft electric guns (AEGs). It unifies procedural 3D component visualization, a lumped-parameter physical solver, an A/B comparative workbench, virtual oscilloscope motor telemetry, and an automated fitment constraint engine into a single, self-contained HTML application.

**No build step, Node.js installation, or bundler is required**—simply open `index.html` in any modern web browser or deploy directly to GitHub Pages.

---

## Visual Showcase

### 1. Interactive 3D Gearbox Rig & Live Telemetry HUD

The core simulation bay features an interactive 3D cutaway mechanism with animated internal gearing, spring compression, and piston cycling. Dynamic 3D leader lines connect each of the eight subassemblies directly to their physical positions in space, paired with a 10-channel live Kinematics and Electromechanics telemetry panel.

![01 - Interactive 3D Gearbox Rig](docs/screenshots/01-overview-3d-rig.png)

*Key Highlights:*
- **Real-Time Mechanical Stages:** Step through individual firing cycle phases—Stage 1 (0°–45° Inrush & Bevel Mesh), Stage 2 (45°–168° Sector Pickup & Cocking), Stage 3 (140°–210° Tappet Chambering), and Stage 4 (169°–360° Release & Air Slam)—or run continuous 60 FPS simulation.
- **10-Point Engineering Telemetry:** Real-time calculation of gear reduction ratio, piston linear stroke, cyclic rate of fire (RPS), semi-auto trigger lock time, muzzle velocity, PME timing clearance, peak motor inrush current, average cycle current, shell window stress, and cylinder-to-barrel volumetric ratio.
- **Epistemic Classification:** Visual badges explicitly distinguish deterministic geometry from approximate electromechanical modeling and heuristic structural stress estimates.

---

### 2. Dual-Channel A/B Build Comparator

Compare two complete gearbox configurations side by side to evaluate performance tradeoffs, component differentials, and electrical margins before turning a screw on a physical build.

![02 - Dual-Channel A/B Build Comparator](docs/screenshots/02-ab-build-comparator.png)

*Key Highlights:*
- **Factory Baseline vs. High-Performance DSG:** Evaluate stock Tokyo Marui specifications against extreme aftermarket builds (e.g., Siegetek 8T Dual Sector Gear, Warhead 36k brushless motor, and 11.1V LiPo).
- **Differential KPI Audit:** Instantaneous delta badges show rate-of-fire gains (+50.2 RPS), trigger response improvements (-73.8 ms lock time), and mechanical safety margins.
- **8-Subassembly Mapping:** Side-by-side slot configuration covering shell metallurgy, spring rating, piston teeth, cylinder porting, motor winding/TPA, gear reduction, trigger switch/ETU, and battery chemistry.

---

### 3. Virtual Oscilloscope & Parameter Sensitivity Sweeps

Analyze armature current draw transients, motor counter-electromotive force (CEMF), and piston displacement profiles over time, validated with real-world physical shunt-resistor test data.

![03 - Virtual Oscilloscope & Sweeps](docs/screenshots/03-oscilloscope-and-sweeps.png)

*Key Highlights:*
- **Dual-Trace Oscilloscope:** Correlates mechanical piston displacement (mm) against electrical current draw (A) across milliseconds of cycle time.
- **Physical Bench CSV Overlay:** Import custom bench oscilloscope CSV captures or load the built-in 16-point digitized shunt-resistor reference profile to compute real-time RMS residuals against the mathematical model.
- **Parametric Sensitivity Sweeps:** Graph continuous sensitivity curves for Gear Ratio vs. Cyclic Rate (RPS ± 8%), Spring Rating vs. Velocity (FPS), and Motor Torque vs. Lock Time (ms).

---

### 4. Diagnostic Engineering: Premature Engagement (PME) Failure Challenge

Simulate catastrophic mechanical failure modes, understand the physical root causes, and solve timing collisions using interactive diagnostic challenges.

![04 - Diagnostic PME Collision Challenge](docs/screenshots/04-diagnostic-pme-collision.png)

*Key Highlights:*
- **Real-Time Fault Simulation:** Demonstrates the consequence of pairing high-speed gearing (13.65:1) and a high-RPM brushless motor with a weak M100 spring and a full-weight 15-tooth piston, resulting in a critical -1.8 ms sector-to-piston teeth collision.
- **Visual Alert Banners:** Immediate diagnostic feedback alerts the user when the sector gear free-rotation window is shorter than the pneumatic piston forward return time.
- **Interactive Remediation:** Guided exercises teach builders how to eliminate PME through piston short-stroking, swiss-cheesing for mass reduction, or upgrading to progressive return springs.

---

### 5. 8-Subassembly Bill of Materials (BOM) & Fitment Engine

Inspect complete manufacturing specifications, materials, dimensional tolerances, and automated cross-platform fitment constraint warnings.

![05 - BOM & Fitment Engine](docs/screenshots/05-bom-and-fitment-advisories.png)

*Key Highlights:*
- **Searchable Material BOM:** Comprehensive breakdown covering Die-Cast Zamak-5 zinc alloy, C26000 cartridge brass, MIM 4140 steel, CNC 7075-T6 aluminum, and polyacetal components.
- **3D Viewport Hierarchy:** Isolate or hide individual subassemblies in the 3D viewport directly from the BOM table.
- **Automated Engineering Constraint Engine:** Real-time validation checks for platform incompatibilities (e.g., V2 long-shaft motors in V3 cages, 11mm vs. 14mm spring guide ears, un-radiused shell window stress concentration, and contact arcing under high-discharge LiPo batteries).

---

### 6. Architectural Differentiation: Version 3 (AK-74 / G36) Caged Platform

Explore the foundational mechanical and structural design differences between the AR-15 based Version 2 and the AK / G36 based Version 3 airsoft gearbox architectures.

![06 - V3 Caged Architecture](docs/screenshots/06-v3-caged-architecture.png)

*Key Highlights:*
- **Rigid Motor Cage Architecture:** Visualizes the bolt-on motor cage that locks the short-neck motor to the gearbox shell independently of the weapon's external grip.
- **Two-Piece Trigger Linkage:** Demonstrates the sliding mechanical trigger block used in AK platforms versus the internal switch trolley of V2 systems.
- **14mm Wide-Ear Guide & Shell Stress:** Illustrates reinforced top-cover sliding rails and wide-ear spring guide fitment with updated structural load factor estimates.

---

## Architectural Comparison: V2 vs. V3 Gearboxes

| Design Attribute | Version 2 (M4 / AR Platform) | Version 3 (AK-74 / G36 Platform) | Engineering Tradeoff |
|---|---|---|---|
| **Motor Mounting** | Long-neck shaft inside pistol grip | Short-neck shaft in bolted rigid motor cage | V3 maintains consistent pinion-to-bevel gear mesh regardless of grip screw tension or receiver play. |
| **Trigger Mechanism** | Internal sliding trolley switch / Optical ETU | External two-piece mechanical linkage / V3 ETU | V2 trigger assemblies are enclosed; V3 linkages articulate externally along the gearbox flank. |
| **Spring Guide Interface** | 11.0 mm cylindrical base with 2 locking lugs | 14.0 mm wide-eared rectangular locking collar | V3 spring guides distribute torsional recoil over a wider rear surface area. |
| **Nozzle Length** | Typically 21.40 mm standard | Typically 19.70 mm to 20.70 mm standard | Nozzles are platform-specific to ensure airtight hop-up bucking seal. |
| **Front Window Stress** | Sharp 90° corners susceptible to fatigue fracture | Reinforced radiused geometry and top reinforcement bar | V2 shells benefit significantly from manual radius work when running springs exceeding M120. |

---

## Governing Physical Equations & Modeling Scope

GearboxLab makes a rigorous epistemic distinction between deterministic physical relationships, lumped-parameter electromechanical simulations, and heuristic stress estimates:

### 1. Deterministic Mechanical Relationships
- **Compound Gear Reduction:**
  $$\text{Ratio} = \left(\frac{Z_{\text{spur,outer}}}{Z_{\text{bevel,inner}}}\right) \times \left(\frac{Z_{\text{sector,outer}}}{Z_{\text{spur,inner}}}\right)$$
- **Piston Linear Displacement:**
  $$\Delta x = N_{\text{teeth}} \times p_{\text{linear}} \quad (p_{\text{linear}} \approx 3.15\text{ mm/tooth})$$
- **Cylinder to Barrel Volume Ratio:**
  $$V_{\text{ratio}} = \frac{\pi \cdot r_{\text{cyl}}^2 \cdot L_{\text{effective}}}{\pi \cdot r_{\text{barrel}}^2 \cdot L_{\text{barrel}}}$$

### 2. Lumped-Parameter Electromechanical Approximations
- **Motor Electrical Transient:**
  $$V_{\text{batt}} - I(t) \cdot (R_{\text{batt}} + R_{\text{wire}} + R_{\text{motor}}) - K_e \cdot \omega(t) = L \frac{dI}{dt}$$
- **Cyclic Rate of Fire (RPS):**
  $$\text{RPS} \approx \frac{\omega_{\text{loaded}}}{2\pi \cdot \text{Ratio}}$$
- **PME Critical Timing Criterion:**
  $$t_{\text{return}} < t_{\text{free\_window}} \quad \text{where } t_{\text{free\_window}} = \frac{360^\circ - \theta_{\text{engagement}}}{360^\circ \cdot \text{RPS}}$$

### 3. Heuristic Structural Calculations
- **Shell Window Load Factor:** Evaluates cyclic impact force derived from spring potential energy and piston mass against the tensile yield strength of Zamak-5 ($330\text{ MPa}$) or 7075-T6 ($572\text{ MPa}$).

---

## Technology Stack & Zero-Build Design

- **Core Technologies:** HTML5, Vanilla JavaScript (ES6+), Vanilla CSS3
- **3D Graphics:** Canvas 2D projection and procedural WebGL rendering pipeline
- **Audio Synthesizer:** Web Audio API generating dynamic motor winding, gear whir, piston slam, and mechanical cycle acoustic signatures
- **Data Formats:** JSON build export/import, CSV bench test profile import/export, and DOM PNG snapshot generation
- **Dependencies:** **Zero external dependencies or CDN links required.** The entire application is self-contained in `index.html`.

---

## Quick Start & Deployment

### Run Locally

Because GearboxLab has zero external build dependencies, you can run it immediately with any static file server:

```bash
# Clone the repository
git clone https://github.com/rkohnmn/gearboxlab.git
cd gearboxlab

# Start a local web server (Python 3)
python -m http.server 8080

# Open in your browser
# Navigate to http://localhost:8080/
```

### Publish to GitHub Pages

1. Push this repository to GitHub.
2. In your repository settings, navigate to **Settings → Pages**.
3. Under **Build and deployment → Branch**, select `main` (or `master`) and `/ (root)`, then click **Save**.
4. GitHub Pages will build and deploy the application within seconds.
5. Update the live demo link at the top of this `README.md` with your published URL.

---

## Authorship & AI Attribution

- **Robbie Kohn:** Project direction, physical research into airsoft gearbox mechanics, formulation and interpretation of governing equations, physical assumptions, and experimental design.
- **Argon 4:** All procedural 3D modeling, component geometry, mechanical rigging, cycle animations, and interactive visual simulation code.
- **Third-Party Citations & Reference Data:** Primary engineering references, JVAN compound gear tooth counts, spring Hooke force constants, and shunt oscilloscope telemetry sources are cataloged in detail in Section 04 of the application.

---

## Educational Disclaimer

GearboxLab is an **educational visualization and engineering exploration tool**, not a validated CAD system or certified finite-element analysis suite. Component geometries, rate of fire predictions, current inrush curves, and structural load metrics are simplified analytical approximations intended for conceptual learning. Always verify quantitative specifications against primary manufacturer data and physical testing before modifying high-energy mechanical equipment.

---

## License

This project is made available for educational and non-commercial research purposes. Refer to the repository license configuration for reuse permissions.
