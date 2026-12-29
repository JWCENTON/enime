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
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
       vec3 ray=normalize(d);float h=max(0.,ray.y);
       vec3 color=mix(vec3(.71,.81,.82),vec3(.16,.43,.65),smoothstep(0.,.48,h));
       vec2 p=ray.xz/(max(.06,h)+.22)*2.5;
       float n=noise(p)*.55+noise(p*2.03)*.28+noise(p*4.06)*.17;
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
