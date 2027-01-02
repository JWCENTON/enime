import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { initialProgression } from '../../src/progression.ts';
import { WeaponSystem } from '../../src/systems/weapon-system.ts';
import { AvenuePlates } from '../../src/rendering/avenue-plates.ts';

// Presentation imports use Vite-compatible extensionless paths. Resolve just those in Node.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts'))
        return next(specifier + '.ts', context);
      throw error;
    }
  },
});
const { WeaponAssemblySystem } = await import('../../src/weapon-assembly.ts');
const loader = new GLTFLoader();
const load = async (name) => {
  const data = fs.readFileSync(new URL(`../../assets/models/${name}.glb`, import.meta.url));
  return loader.parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    '',
  );
};
const assets = new Map();
for (const name of ['pistol', 'reinforced-pistol', 'dual-pistol', 'triple-pistol']) {
  assets.set('aleja-nova-weapon-' + name, await load('aleja-nova-weapon-' + name));
  assets.set('aleja-weapon-' + name, await load('aleja-weapon-' + name));
}
let maximum = 0;
for (const pilot of ['kai', 'nova']) {
  const rig = await load(pilot + '-walk');
  const mixer = new THREE.AnimationMixer(rig.scene);
  const clip = rig.animations.find((c) => c.name === 'WalkFire');
  mixer.clipAction(clip).play();
  const armor = new AvenuePlates();
  const kit = await load('aleja-' + pilot + '-plates');
  assert.equal(armor.update(rig.scene, kit, true, 1), true);
  for (const part of kit.scene.children)
    assert.equal(rig.scene.getObjectByName(part.name).visible, true);
  assert.equal(armor.update(rig.scene, kit, false, 1), false);
  for (const part of kit.scene.children)
    assert.equal(rig.scene.getObjectByName(part.name).visible, false);
  armor.update(rig.scene, kit, true, 1);
  const weapon = new WeaponAssemblySystem();
  weapon.attach(rig.scene, pilot);
  for (const [tier, count] of [
    [1, 1],
    [2, 1],
    [1, 2],
    [1, 3],
  ]) {
    const progression = initialProgression();
    progression.weaponLevel = tier;
    progression.projectileCount = count;
    weapon.update(progression, 2, assets, 0, false);
    assert.equal(weapon.current.startsWith('aleja-nova-'), pilot === 'nova');
    const bolts = new WeaponSystem().fire(
      1,
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      progression,
      2,
      [],
      true,
    );
    for (let i = 0; i < 8; i++) {
      mixer.setTime((clip.duration * i) / 8);
      const sockets = weapon.offsets().sort((a, b) => a.x - b.x);
      const launches = bolts.toSorted((a, b) => a.x - b.x);
      assert.equal(sockets.length, count);
      for (const [j, p] of sockets.entries()) {
        const q = launches[j];
        const error = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
        maximum = Math.max(maximum, error);
        assert.ok(error < 0.035, `${pilot} ${weapon.current}: ${error} m`);
      }
    }
  }
}
console.log(
  `PASS: both WalkFire rigs, four Aleja weapons, eight phases; maximum muzzle error ${maximum.toFixed(4)} m`,
);
