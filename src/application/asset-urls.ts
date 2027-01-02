export const urls = import.meta.glob(
  '../../assets/models/{iskra*,wawel-capsule*,wawel-icon-*,kai-v097,nova-v097,kai-walk,nova-walk,wawel-v09810,aleja-*,campaign-vessels,smok-v0971,kai,nova,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,kai-armor-kit,nova-armor-kit,scout-drone,scout-drone-lod1,scout-drone-lod2,heavy-drone,heavy-drone-lod*,missile-lod*,drone-*-lod*,drone-flanker,drone-kamikaze,drone-hunter,drone-shield,drone-sniper,drone-carrier,drone-elite,missile,choice-capsule,wawel-castle,smok,sukiennice,mariacki,florian-gate,barbican,tram,townhouse,watcher,relay,gatekeeper,wawel-survey-v0986,weapon-pistol,weapon-reinforced-pistol,weapon-dual-pistol,weapon-triple-pistol,weapon-smg,weapon-assault,weapon-railgun,weapon-minigun,weapon-plasma}.glb',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;
Object.assign(
  urls,
  import.meta.glob('../../assets/models/{bulwary-v098,capsules-v0981,wawel-modules-v0981}/*.glb', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
Object.assign(
  urls,
  import.meta.glob(
    '../../assets/models/stage1-v0982/{brick-watchtower,flower-trough,maple,maple-low,poplar,poplar-low,river-launch}.glb',
    { eager: true, query: '?url', import: 'default' },
  ),
);
Object.assign(
  urls,
  import.meta.glob('../../assets/models/golden-hour/*.glb', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
