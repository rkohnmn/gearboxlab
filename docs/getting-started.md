# Getting Started

GearboxLab requires **no build toolchain**, **no bundler**, and **no npm packages**.

## 1. Prerequisites
- **To run the interactive workbench:** Any modern desktop browser (Chromium, Firefox, Safari, Edge).
- **To run automated verification suites & CLI tools:** **Node.js ≥ 18**.

## 2. Launch the Interactive Application

### Option A: Open Directly from Disk
Clone or unzip the repository and double-click `gearboxlab.html` (or open it from your browser's File menu).

### Option B: Serve via Local HTTP
```bash
python3 -m http.server 8000    # Windows: python -m http.server 8000
# Open http://localhost:8000/gearboxlab.html
```

## 3. Running Offline / Air-Gapped
The 3D cutaway viewport (`Gearbox3DStage`) loads Three.js r128 from `cdnjs.cloudflare.com`. If you open `gearboxlab.html` on an air-gapped workstation or with external scripts blocked, v27 detects `typeof THREE === 'undefined'`, displays a clean offline notice in the 3D pane, and keeps **100% of the RK4 physics solver, oscilloscope, Pareto optimizer, knowledge graph, and research workbench active**.

## 4. Verify Your Checkout via CLI
Run the self-documentation drift gate and built-in `23/23` self-test suite (or `node gearboxlab_verify.js` for all checks in one command):

```bash
node gearboxlab_selfdoc.js --check
# Or run all suites + offline boot + doc integrity checks:
node gearboxlab_verify.js
```

Expected summary:
```text
Documentation Sync       : IN_SYNC (hash=79F8B3845D154D41)
Config Schema Sync       : IN_SYNC
Negative Drift Injection : CAUGHT (10. Reproducible Benchmark Examples (Live Executed))
Built-In Self-Test Suite : 23/23 PASS
```

To run the full 8-suite verification battery (including the 1.12M-eval fuzzer), see [Testing & Benchmarks](testing-and-benchmarks.md).
