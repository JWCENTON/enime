import assert from 'node:assert/strict';
import { GuardianFinale } from '../../src/rendering/guardian-finale.ts';
import { ReplaySession } from '../../src/application/replay-session.ts';
import { GameSessionController } from '../../src/core/game-session-controller.ts';
for (const fps of [15, 30, 60, 120]) {
  const f = new GuardianFinale(),
    b = { sector: { routeId: 'krk-01' }, threats: [{ bossPart: 'guardian', x: 3, y: 4, z: 5 }] };
  f.advance(b, 1 / fps);
  b.completed = true;
  b.guardianDefeat = Object.freeze({ x: 3, y: 4, z: 5, eye: Object.freeze({ x: 3, y: 4, z: 6 }) });
  b.threats = [];
  f.advance(b, 1 / fps);
  assert.equal(f.burst.x, 3);
  assert.equal(f.eyeFlash.z, 6);
  assert.ok(f.pending);
  for (let i = 0; i < fps; i++) f.advance(b, 0);
  assert.equal(f.burst.age, 0);
  for (let i = 0; i < fps; i++) f.advance(b, 1 / fps);
  assert.ok(f.pending);
  assert.ok(f.burst);
  assert.equal(f.eyeFlash, undefined);
  for (let i = 0; i < fps / 3; i++) f.advance(b, 1 / fps);
  assert.ok(!f.pending && !f.burst);
  f.advance({ ...b, guardianDefeat: undefined }, 0.016);
  assert.ok(!f.pending);
}
const nodes = {};
globalThis.document = {
  getElementById(id) {
    return (nodes[id] ??= {});
  },
};
for (const playing of [false, true])
  for (const dest of ['menu', 'map']) {
    const s = new GameSessionController();
    if (playing) s.start();
    const campaign = { level: 2 };
    let current = campaign;
    const r = new ReplaySession(
      {
        saved: () => campaign,
        current: () => current,
        replace: (v) => (current = v),
        prepare: async () => {},
        intro() {},
        ready() {},
        create: () => ({ level: 1 }),
        world: () => ({ switch() {} }),
        input: () => ({ reset() {} }),
      },
      { entry: () => ({}) },
      s,
      { draw() {} },
    );
    await r.begin(1);
    r.finish(dest);
    assert.equal(nodes['campaign-map'].hidden, dest === 'menu');
    assert.ok(!r.active);
    if (playing) assert.equal(current, campaign);
    if (dest === 'menu') assert.equal(s.state, 'MAIN_MENU');
  }
console.log('PASS');
