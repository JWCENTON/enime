module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'domain-no-presentation', severity: 'error', from: {path:'^src/(ai|campaign|config|core|physics|systems|world|persistence)/|^src/(ascension|ascension-types|progression|steering|projectiles|drone-grid|navigation|route-metrics|campaign|krakow|battle)\\.ts$'}, to: {path:'^src/(rendering|ui|input|application|diagnostics)/|(^|/)node_modules/(three|@playwright)/'} },
  ],
  options: { tsConfig: { fileName: 'tsconfig.json' }, doNotFollow: { path: 'node_modules' } }
};
