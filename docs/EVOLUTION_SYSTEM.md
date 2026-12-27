# Evolution system

Implemented: human, combat-suit/exoskeleton model, light-mech model, energy thresholds, stage-dependent weapon damage and health, flight movement from stage 7. Later stages reuse the light-mech model and need individual mechanical assemblies and transformation animation work.
Physical model heights in metres: 1.7, 2, 2.8, 4, 7, 12, 18, 30, 50, 80, 120, 200. Camera responds to the stage; independent designs for all twelve tiers remain planned.
V0.8.4 uses separate Kai and Nova model families for human, armor, exoskeleton and light mech. Each model retains the original pilot head, hair and individual palette. Stages above light mech reuse the corresponding pilot-specific mech until unique assets are developed.
V0.8.5: kills grant no development resources. Growth and transformation require explicit capsule selection, subject to regional metre limits. Weapon rate, damage, projectile count, armor and shield are independent. Legacy saves retain pilot, level and lives; automatically accumulated weapon power is reset to the new baseline.
