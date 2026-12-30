module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'domain-no-presentation', severity: 'error', from: {path:'^src/(ai|campaign|config|core|physics|systems|world|persistence)/|^src/(ascension|ascension-types|progression|steering|projectiles|drone-grid|navigation|route-metrics|campaign|krakow|battle|legacy-battle-combat)\\.ts$'}, to: {path:'^src/(rendering|ui|input|application|diagnostics)/|^src/(armor-assembly|chapter-world|city|models|pilot-model|reward-display|street-props|surfaces|wawel-terrain|wawel|weapon-assembly|main)\\.ts$|(^|/)node_modules/(three|@playwright)/'} },
  ],
  options: { tsConfig: { fileName: 'tsconfig.json' }, doNotFollow: { path: 'node_modules' } }
};
