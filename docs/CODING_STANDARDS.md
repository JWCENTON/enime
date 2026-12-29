# Coding standards

Root AGENTS.md is authoritative. Strict TypeScript, descriptive English identifiers, immutable configuration, deterministic pure calculations, explicit ownership and small cohesive modules are mandatory. Classes encapsulate meaningful state or lifecycle. Prefer composition to inheritance. Avoid artificial abstractions and circular dependencies. Review near 100 characters per line, 50 lines per function, 300 per class and 500 per file; record justified exceptions.

Use npm run quality before shipping. ESLint complexity and file size are review warnings, not hidden or suppressed errors. Prettier handles formatting. TypeScript 6.0.3 is currently pinned by the compatible typescript-eslint peer range; the previous TypeScript 7 compiler was outside that range. Extra strict index/optional checks are evaluated independently because generated GIS arrays and existing interfaces need incremental migration.

Architecture-only releases require a baseline characterization and exact individual seeded parity. Keep one rule definition per reward/weapon, explicit dependencies and typed read models. Domain modules may not import browser presentation, application or diagnostics modules. New tests are discovered by responsibility; preserve historical assertions. Independent gameplay defects are documented separately.

## Strict release quality gate

Run `npm run test:domain` to compile simulation modules under ES2022 and Node types without DOM. `npm run lint` fails on every warning. Do not expose unsafe test setup through production operations; use an explicit capability granted during fixture construction and keep live rendering views typed readonly. Compare full per-seed records after changes to deterministic simulation code.

Final separate compiler audits on a9a1896: noUncheckedIndexedAccess reports 201 diagnostics (previous review 203); exactOptionalPropertyTypes reports 36 (previous review 31). The additional explicitly injectable contexts contribute optional-field diagnostics. Migration plan: first distinguish absent versus undefined values in entity/diagnostic contracts, then fix optional assignments in lifecycle controllers, then introduce checked indexing at geographic parsing and indexed data boundaries, and finally enable each flag independently with characterization and campaign parity. Strict TypeScript, noImplicitReturns, noFallthroughCasesInSwitch and the DOM-free domain compile are enforced now. No global assertions or suppressions were introduced for these candidate flags.
