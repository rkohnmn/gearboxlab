# Security Policy

## Architecture & Threat Model

GearboxLab (`gearboxlab.html`) is a **client-side, zero-backend** single-file web application. It does not transmit build configurations, oscilloscope CSVs, or experiment bundles to any remote server.

The primary security boundaries are:
1. **Untrusted File Imports**: Importing JSON build files, `gearboxlab-repro-v1` experiment bundles, or bench oscilloscope CSV files from third parties.
2. **DOM Rendering (`innerHTML`)**: As transparently noted in [ROADMAP.md](ROADMAP.md) and [docs/known-limitations.md](docs/known-limitations.md), `gearboxlab.html` currently uses `innerHTML` in 45 UI render paths without a universal `escHtml()` sanitizer. Until P1 sanitization is completed, **do not import untrusted third-party JSON/custom-part bundles in a sensitive browser context**.
3. **External CDN Asset (Three.js r128)**: `gearboxlab.html` references `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js` for the 3D CAD viewport. Air-gapped users can block external requests; GearboxLab boots and runs all physics/analysis tools offline.

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `v27` (current) | Yes |
| `≤ v26` | No (upgrade to `v27` for offline resilience, cache immutability, and strict optimizer input validation) |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities (such as DOM XSS via imported JSON/CSV or supply-chain issues). Instead:
1. Use GitHub's **Private Vulnerability Reporting** ("Security" → "Report a vulnerability").
2. Include a minimal reproduction payload (JSON/CSV snippet or browser steps) and expected vs. observed behavior.
3. Maintainers will acknowledge reports within **5 business days** and coordinate a fix and disclosure timeline.
