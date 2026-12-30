# Evolution system

## Current design (V0.9.3)

The player retains one pilot, KAI or NOVA, with a fixed human height of 1.7 m. Eliminations do not grant development resources or automatic evolution. Explicit in-world capsule choices control equipment, armor, health, shields and weapon attributes independently. Older human saves are normalized to 1.7 m.

Throughout the fifteen Krakow sectors the pilot remains human. Tactical armor changes visible equipment, not height. The checkpoint stores the chosen pilot, campaign level, lives and equipment. Collecting one capsule invalidates its matching alternative.

## Target evolution sequence

1. Human
2. Armored Human
3. Powered Armor
4. Exoskeleton
5. Robot
6. Flying Robot
7. Combat Spacecraft
8. Super Spacecraft

Later mechanical constructions must use distinct geometry and mechanics, maintain the pilot's identity and respect metre-based world scale. Dedicated exoskeleton and light-mech GLBs already exist as earlier development assets. The later sequence is planned; all final forms and transitions are not implemented.

## Visual implementation

NOVA and KAI have distinct pilot-specific model families. V0.9.3 adds presentation-only GLBs with additional mesh detail and seven animation clips each, while normal gameplay uses the existing lower-complexity pilot geometry. Armor and weapon assembly remain independent. Camera framing accounts for model bounds and geographic route context.
