# ADR 001 — Independent world coordinates
Accepted. The prior route-relative entity representation made both bullets and drones follow road curvature. Keep route distance exclusively as player progress and authored static placement. Store moving entities in sector-world coordinates; apply a rigid view transform to all geometry and entities. Current disconnected geographic sector origins require retiring transient entities at transitions until a common geographic frame exists. This avoids inappropriate coordinate carryover and preserves persistent equipment/lives.

# ADR 002 — Quality tooling
Accepted. TypeScript 6.0.3 satisfies the published typescript-eslint 8.77 peer dependency range; the former TypeScript 7.1.2 did not. Adopt ESLint, Prettier, c8 and dependency-cruiser without forcing incompatible peers. Preserve strict mode. Review complexity and size as visible warnings and incrementally eliminate debt.
