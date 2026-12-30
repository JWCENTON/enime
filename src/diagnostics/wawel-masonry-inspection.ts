import * as THREE from 'three';

/** Local render-only inspection of the actual tower and its generated plinth. */
export function inspectWawelMasonry(group: THREE.Group) {
  const mode = new URLSearchParams(location.search).get('masonryInspection');
  if (mode !== 'without-plinth' && mode !== 'normals') return;
  const normal = new THREE.MeshNormalMaterial();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const foundation = object.name.startsWith('Foundation-');
    const tower = /Baszta_Sandomierska|Baszta Sandomierska|Tower_foundation/.test(object.name);
    if (mode === 'without-plinth' && foundation) object.visible = false;
    if (mode === 'normals' && (foundation || tower)) {
      if (object.userData.sharedAsset) object.geometry = object.geometry.clone();
      object.material = normal;
      object.userData.sharedAsset = false;
    }
  });
  if (mode !== 'normals') normal.dispose();
}
