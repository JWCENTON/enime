# Test strategy

Use npm test for the existing characterization suites plus world-physics regressions. Use npm run test:unit and test:integration for the split suites, test:coverage for V8 coverage, test:e2e for the actual Chromium game, test:cycles for dependency analysis, and test:performance for measured desktop hardware/SwiftShader profiling. npm run quality aggregates compilation, formatting, lint, dependency checks, tests and production build. CI runs on develop and pull requests with read-only repository permission.

Gameplay systems use seeded random values and the fixed simulation step. Physics fixture tests vary frame rate and route angle without rendering; geographic tests inject the actual sector geometry. Browser captures verify real rendered behavior separately. Coverage is reported before introducing numeric thresholds; long-term targets remain 80% gameplay and 90% critical combat/physics.

The turn regression begins at 2 m and crosses the turn at 3 m, checks that the forward tangent actually changes, and asserts the exact expected bullet position after one second at 15/30/60/120 FPS. Additional checks verify that a formation drone retains identical position/velocity through a heading change and that diagonal elevated aim does not alter locomotion. Browser shot scenarios verify actual hits from 5 to 50 metres. Coverage categories use module line/branch totals; reward rules share progression.ts with other upgrades. Browser rendering tests are separate from Node coverage.

## V0.9.4.1

The original route fixture confirms rejection at both reviewed solid buildings, including a large-dt swept thin-wall case. Full traversal of all 15 geographic centerlines validates that the collision fix does not permanently block progress. Road-index membership is checked against an exhaustive segment search. The twelve additional Playwright tests exercise pilot previews, campaign start, actual reward/weapon/armor acquisition in isolated setup, death and reload/retry, launched projectile and drone movement near the real turn, corrected surface route, completion UI and Watcher. The development scenario hooks only establish repeatable starting state; normal simulation and rendering execute the tested actions. The final normal-speed capture and benchmark runs are separate from E2E.

The final additional campaign-hardening regression validates retry of failed boss-part and core spawns, duplicate part-destruction rejection and defensive checkpoint snapshot cloning.

## V0.9.5 verification status

Forward-only unit regression, payload source and medal tests pass. Staged transitions 1–15 passed across the complete initial test run plus one targeted retry following a Vite reload. Full balance, sustained mixed load, real-time capture and visual acceptance remain release gates. See ACTIVE_TASK.md for current scope and evidence.
