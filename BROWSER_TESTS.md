# Browser regression checks

Install `python -m pip install -r tests/requirements-browser.txt`, then `python -m playwright install chromium`. Run `python tests/browser_test.py`. The test serves this checkout on a temporary loopback port under `/preview/` and uses an isolated browser context. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` only to use an existing local Chromium executable.

CI installs the matching Chromium browser and Linux dependencies. Failed checks retain a screenshot and Playwright trace in `test-results/`; CI uploads these for seven days. Tests use synthetic/demo data.

Motion checks count scheduled animation frames on `gearboxlab_argon.html` to verify idle work stops, exercise live reduced-motion changes, and dispatch simulated visibility changes to verify cancellation and resumption deterministically. It also verifies paused redraws for camera and grid changes, and validates the v27 `index.html` 3D Studio callouts, BOM spec rendering, and `23/23` in-browser self-tests with zero `pageerror`s.
