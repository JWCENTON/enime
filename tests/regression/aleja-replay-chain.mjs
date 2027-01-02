import assert from 'node:assert/strict';
import { ReplaySession } from '../../src/application/replay-session.ts';
const previous = globalThis.document;
try {
  globalThis.document = { getElementById: () => ({ hidden: false }) };
  for (const fromMenu of [false, true]) {
    const campaign = { level: 4, hp: 79, x: 1, lives: 2, completed: false };
    const save = { ...campaign };
    let current = campaign,
      playing = !fromMenu;
    const noop = () => {};
    const host = {
      current: () => current,
      replace: (v) => {
        current = v;
      },
      saved: () => save,
      prepare: async () => {},
      create: (v) => v,
      world: () => ({ switch: noop }),
      input: () => ({ reset: noop }),
      intro: noop,
      ready: noop,
      cancelIntro: noop,
    };
    const session = {
      get playing() {
        return playing;
      },
      start() {
        playing = true;
      },
      pause: noop,
      resume: noop,
      menu() {
        playing = false;
      },
      closeModal: noop,
      openModal: noop,
    };
    const replay = new ReplaySession(host, { entry: (level) => ({ level }) }, session, {
      draw: noop,
    });
    for (const n of [1, 2, 3, 1, 3, 2]) {
      await replay.begin(n);
      assert.equal(current.level, n);
      assert.equal(replay.campaignBattle, fromMenu ? undefined : campaign);
    }
    await replay.begin(5);
    assert.equal(current.level, 2);
    assert.equal(replay.returnToCampaign(), !fromMenu);
    if (!fromMenu) assert.equal(current, campaign);
    assert.deepEqual(save, { level: 4, hp: 79, x: 1, lives: 2, completed: false });
    console.log('PASS', fromMenu ? 'menu' : 'active campaign', '1 2 3 1 3 2 locked 5, resume');
  }
} finally {
  globalThis.document = previous;
}
const original = globalThis.document;
try {
  globalThis.document = { getElementById: () => ({ hidden: false }) };
  const noop = () => {};
  const live = { level: 4, hp: 71, lives: 2, completed: false };
  const saved = { version: 2, level: 3, hp: 100, lives: 3 };
  let current = live;
  const replay = new ReplaySession(
    {
      current: () => current,
      replace: (v) => {
        current = v;
      },
      saved: () => saved,
      prepare: async () => {},
      create: (v) => v,
      world: () => ({ switch: noop }),
      input: () => ({ reset: noop }),
      intro: noop,
      ready: noop,
      cancelIntro: noop,
    },
    { entry: (level) => ({ level }) },
    { playing: true, start: noop, pause: noop, resume: noop, closeModal: noop, openModal: noop },
    { draw: noop },
  );
  await replay.begin(3);
  assert.equal(
    current.level,
    3,
    'live sector 4 unlocks replay 3 even if persisted checkpoint lags',
  );
  await replay.begin(4);
  assert.equal(current.level, 3, 'active sector cannot be replayed as complete');
  replay.returnToCampaign();
  assert.equal(current, live);
  assert.deepEqual(saved, { version: 2, level: 3, hp: 100, lives: 3 });
  console.log(
    'PASS: live progress takes precedence over stale saved level, original campaign restored',
  );
} finally {
  globalThis.document = original;
}
