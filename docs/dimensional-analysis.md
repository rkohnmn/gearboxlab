# Units & Dimensional Analysis

GearboxLab enforces dimensional consistency via **`Dim`** (`gearboxlab.html:1609`), a frozen 5-base-SI dimensional algebra tracking exponents $[L, M, T, I, \Theta] = [\text{m}, \text{kg}, \text{s}, \text{A}, \text{K}]$ across **40 registered units**.

## 1. Operations Checked at Runtime
- **Addition / Subtraction (`Dim.add`, `Dim.sub`):** Throws `DimensionalError` on any exponent mismatch (e.g., `V + A`, `m + s`, `J + W`, `N + Pa`).
- **Comparisons & Conversions (`Dim.compare`, `Dim.fromSI`):** Rejects cross-dimension comparisons and invalid target units.
- **Exponents & Roots (`Dim.pow`, `Dim.sqrt`):** Rejects odd-exponent square roots and fractional powers on dimensioned quantities while allowing dimensionless polytropic exponents ($P_0(V_0/V)^{1.38}$) and valid roots ($\sqrt{\text{J}/\text{kg}} = \text{m/s}$).

## 2. Live Equation Verification (`DIM-05`)
`Dim.verifyPhysicsEquations()` evaluates all **14 governing equations** across all **6 reference presets** (`84/84` live SI proofs).

## 3. Catalog Unit Naming Discipline (`DIM-07`)
Every numeric field in `Catalog.PARTS_CATALOG` is audited by `gearboxlab_dim_audit.js`:
- **30 distinct numeric fields audited:** `26` carry explicit SI/engineering unit suffixes (`preloadN`, `fullCompressedN`, `mohm`, `kvRpmV`, `capacityMah`, `lengthMm`, etc.), `4` are dimensionless counts/ratios (`coils`, `sectorTeeth`, `cyclesPerRev`, `cRating`), and **`0` are ambiguous**.
- **Historical ambiguity eliminated (v19):** Motor constants are exposed as `keMnma` and `ktMnma` ($\text{mN}\cdot\text{m/A}$) to eliminate the $1000\times$ ambiguity of the legacy `keNmA` name.

## 4. Import / Export Boundary Enforcement (`DIM-08`, `DIM-09`)
- **CSV Import (`parseAndCompareBenchCsv`):** Inspects column headers and converts `s → ms`, `mA → A`, and `cm / m → mm` identically to native `ms / A / mm`. Headerless CSVs whose time axis looks like seconds trigger an explicit unit warning.
- **JSON Export (`exportExperimentManifest`):** Emits an explicit `unitRegistry` binding all **19** exported physical metrics to verified SI units.
