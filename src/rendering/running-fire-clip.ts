import * as THREE from 'three';

/** Combine independent lower-body locomotion and upper-body weapon pose tracks. */
export function runningFireClip(clips: readonly THREE.AnimationClip[]) {
  const run = clips.find((clip) => clip.name === 'Run');
  const shoot = clips.find((clip) => clip.name === 'Shoot');
  if (!run || !shoot) return shoot ?? run ?? clips[0];
  const lowerBody = (track: THREE.KeyframeTrack) =>
    /(?:root|thigh[LR]|shin[LR])\./i.test(track.name);
  return new THREE.AnimationClip(
    'RunningFire',
    Math.max(run.duration, shoot.duration),
    [...run.tracks.filter(lowerBody), ...shoot.tracks.filter((track) => !lowerBody(track))].map(
      (track) => track.clone(),
    ),
  );
}
