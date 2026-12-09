# Release Engineering Policy & Conventions

This document defines GearboxLab's lightweight, reproducible release process proportionate to a zero-build single-file engineering application ([`gearboxlab.html`](../gearboxlab.html)).

---

## 1. Versioning Policy

GearboxLab tracks three distinct, explicit version identifiers so physics changes, UI releases, and saved-artifact compatibility are never conflated:

1. **GitHub Release Version (`vMAJOR.MINOR.PATCH`, SemVer):**
   - Pre-1.0 releases use `v0.x.y` (starting with **`v0.27.0`**, corresponding to engineering revision `v27`).
   - `v1.0.0` is reserved until P1 `escHtml()` UI sanitization in [ROADMAP.md](../ROADMAP.md) is resolved.
   - `PATCH` (`v0.27.1`): bug fixes, documentation updates, or non-breaking UI fixes that preserve solver `stateHash` outputs.
   - `MINOR` (`v0.28.0`): new features, new catalog parts, or opt-in `LabKernel` models.
   - `MAJOR` (`v1.0.0`+): breaking schema changes or intentional changes to baseline solver physics (`stateHash`).
2. **Physics Kernel Version (`Solver.SOLVER_VERSION`):** Currently `'3.0.0-RK4-TWIN'`. Bumped only when core RK4 equations or numerical integration semantics change.
3. **Artifact & Config Schemas:** Explicitly versioned (`Catalog.SCHEMA_VERSION = '2.6.0'`, `'gearboxlab-repro-v1'`, `'gearboxlab-experiment-v2'`, `'gearboxlab-kg-v1'`) and upgradable via `LabKernel.migrateArtifact()`.

---

## 2. Branch & Tag Conventions

- **Branching:** Trunk-based workflow on `main`. Short-lived `release/vX.Y.Z` stabilization branches are optional for multi-PR release candidates; bug fixes land on `main` first (or cherry-picked cleanly).
- **Tags:** Annotated Git tags prefixed with `v` (e.g., `git tag -a v0.27.0 -m "GearboxLab v0.27.0"`).
- **Automated Tag Gate:** Every `v*` tag triggers [`.github/workflows/release-check.yml`](../.github/workflows/release-check.yml), which executes all 8 verification harnesses and generates `SHA256SUMS.txt`.

---

## 3. Pre-Release Checklist (Mandatory Gates)

1. **Self-Documentation & Schema Sync:**
   ```bash
   node gearboxlab_selfdoc.js --generate
   node gearboxlab_selfdoc.js --check
   ```
2. **Unified CI Verification Gate:**
   ```bash
   node gearboxlab_verify.js
   ```
   Must pass: JS syntax checks, Markdown link/media integrity, doc-vs-code symbol & line-count checks, offline boot (`THREE` undefined), and all 8 suites (`23/23` self-tests, `9/9` SI proofs, `1,122,536`-eval fuzzer with `0` failures).
3. **Standalone Artifact Verification:**
   Copy [`gearboxlab.html`](../gearboxlab.html) alone into an empty directory and verify in a Chromium browser:
   - Online HTTP: 3D WebGL cutaway, 8 tethered callout nodes, 0 console/page errors, BOM table without `undefined`, JSON/CSV export & import, `Repro` capture/replay (`BIT_EXACT_MATCH`), and `23/23` self-tests.
   - Air-gapped offline (external CDN blocked): offline 3D fallback notice renders and `23/23` self-tests pass.
   - Direct `file://` open from disk: boots with 0 errors and `23/23` self-tests pass.
4. **Release Hygiene Audit:**
   - Confirm zero secrets, tokens, or local user paths (`C:\Users\...`, `/home/...`) exist in tracked files.
   - Confirm `CHANGELOG.md` and release notes accurately distinguish new changes from existing capabilities and disclose known limitations.
   - Confirm `LICENSE` is committed and repository URLs (`https://github.com/rkohnmn/gearboxlab`) are finalized prior to public announcement.
5. **Checksums:**
   Generate `SHA256SUMS.txt` covering `gearboxlab.html`, `gearboxlab_selfdoc.md`, `gearboxlab_config_schema.json`, `gearboxlab_knowledge_graph.json`, and `gearboxlab_experiment_bundle.json`.

---

## 4. Rollback Procedure

Never force-delete or overwrite a published `v*` SemVer tag or alter historical release assets in place:

1. If a critical regression is discovered in a published release, mark the GitHub Release as **Pre-release** (or add a prominent warning banner at the top of its release notes).
2. Revert the offending commit(s) on `main` via `git revert <commit>` (or apply a minimal hotfix).
3. Run `node gearboxlab_verify.js` and the standalone browser smoke test.
4. Tag and publish a new patch release (`v0.27.1`) documenting the revert and root cause in `CHANGELOG.md`.
