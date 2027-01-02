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
