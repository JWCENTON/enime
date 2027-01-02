import * as THREE from 'three';

/** Use the original LED geometry, so every arc changes colour without an overlay seam. */
export function guardianLightMaterial(
  name: string,
  material: THREE.Material,
  geometry: THREE.BufferGeometry,
  capacity: number,
) {
  const zadlo = name.startsWith('aleja-zadlo');
  if (
    zadlo
      ? !['Plasma', 'Ion rail'].includes(material.name)
      : !name.startsWith('iskra-armored') || !['Amber', 'EyeCore'].includes(material.name)
  )
    return material;
  const owned = material.clone();
  geometry.setAttribute(
    'guardianFlash',
    new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1),
  );
  owned.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float guardianFlash; varying float vGuardianFlash;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        zadlo
          ? '#include <begin_vertex>\nvGuardianFlash=guardianFlash;'
          : '#include <begin_vertex>\nvGuardianFlash=guardianFlash*step(-0.19,position.y);',
      );
    shader.fragmentShader =
      'varying float vGuardianFlash;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,0.002,0.008),vGuardianFlash);',
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(0.8,0.002,0.008),vGuardianFlash);',
        )
        .replace(
          '#include <tonemapping_fragment>',
          '#include <tonemapping_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.85,0.003,0.012),vGuardianFlash);',
        );
  };
  owned.customProgramCacheKey = () => (zadlo ? 'zadlo-lights' : 'guardian-five-lights');
  return owned;
}

export function updateGuardianFlash(
  mesh: THREE.InstancedMesh,
  items: readonly { guardianFlash?: boolean }[],
  count: number,
) {
  const flash = mesh.geometry.getAttribute('guardianFlash');
  if (!flash) return;
  for (let i = 0; i < count; i++) flash.setX(i, items[i].guardianFlash ? 1 : 0);
  flash.needsUpdate = true;
}
