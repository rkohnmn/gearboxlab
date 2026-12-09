# GearboxLab Documentation Hub

Welcome to the GearboxLab technical documentation. Every guide below is verified against `gearboxlab.html` (v27) and the 8 automated Node.js verification suites.

## For Users & Technicians
- [Getting Started](getting-started.md) — Browser launch, offline mode, and running the CLI verification suite.
- [User Guide](user-guide.md) — Navigating presets, telemetry ±95% CI bars, oscilloscope traces, bench CSV validation, A/B diffing, and the Pareto optimizer.
- [Troubleshooting & FAQ](troubleshooting-and-faq.md) — Common issues, cache behavior, and engineering FAQ.

## For Mechanical & Simulation Engineers
- [Engineering Reference Manual](engineering-reference.md) — Every governing SI equation (`DIM-EQ-01`–`14`) and `MathKernel` primitive with variables, units, domains, line numbers, and tests.
- [Simulation & Numerical Methods](simulation-and-numerics.md) — Coupled RK4 methodology, timestep convergence, IEEE-754 analysis, and operating domain stability.
- [Units & Dimensional Analysis](dimensional-analysis.md) — 5-base-SI `Dim` algebra, 40 registered units, catalog suffixes, and CSV/JSON import/export boundaries.
- [Configuration & Constraints](configuration-and-constraints.md) — Config JSON schema, 8 hardware slots, and the 13-check physics compiler.
- [Known Limitations](known-limitations.md) — Transparent physical, numerical, UI/security, and architectural boundaries.

## For Software Engineers & Contributors
- [System Architecture](architecture.md) — 7 Mermaid diagrams illustrating modules, simulation flow, data flow, 3D rendering, physics dependencies, config lifecycle, and testing.
- [Internal Subsystems](subsystems.md) — Module-by-module guide to all 16 exported namespaces with exact line locations.
- [Testing & Performance Benchmarks](testing-and-benchmarks.md) — All 8 verification harnesses, fuzzing tiers, and measured runtime/memory benchmarks.
- [Architectural Archaeology Report](archaeology-report.md) — Historical codebase excavation (`v4 → v21`).
- [Release Notes (v27) & Metadata](release-notes-v27.md) — Version history, versioning conventions, and GitHub discoverability metadata.
- [Release Policy & Conventions](releasing.md) — SemVer policy, tag conventions, release checklist, and rollback procedure.
- [GitHub Release Draft (`v0.27.0`)](github-release-draft-v0.27.0.md) — Prepared release notes, verified SHA-256 checksums, and release assets.
- [Live Auto-Generated Reference](../gearboxlab_selfdoc.md) — CI drift-checked API, parameter, and benchmark reference.
