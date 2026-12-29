import * as THREE from 'three';

/** Original low-cost atmospheric dome with broad cloud bands, stable in geographic orientation. */
export function createWawelSky() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec3 d;
      void main(){
       vec3 ray=normalize(d);float h=max(0.,ray.y);
       vec3 color=mix(vec3(.71,.81,.82),vec3(.16,.43,.65),smoothstep(0.,.48,h));
       vec2 p=ray.xz/(max(.06,h)+.22)*2.5;
       float n=.5+.24*sin(p.x*1.1+sin(p.y*.8))+.14*cos(p.y*1.6+p.x*.45)+.08*sin(p.x*3.1-p.y*2.2);
       float cloud=smoothstep(.58,.88,n)*smoothstep(.05,.24,h);
       color=mix(color,vec3(.94,.94,.87),cloud*.88);
       gl_FragColor=vec4(color,1.);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(246, 64, 32), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}
