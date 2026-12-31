import * as THREE from 'three';
import skyImage from '../../assets/environment/golden-hour/sky.webp?url';

/** Original low-cost atmospheric dome with broad cloud bands, stable in geographic orientation. */
export function createWawelSky() {
  const texture = new THREE.TextureLoader().load(skyImage);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  const material = new THREE.ShaderMaterial({
    uniforms: { skyMap: { value: texture }, blueHour: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      uniform sampler2D skyMap; uniform float blueHour; varying vec3 d;
      void main(){
       vec3 ray=normalize(d);float h=max(0.,ray.y);
       vec3 color=mix(vec3(.71,.81,.82),vec3(.16,.43,.65),smoothstep(0.,.48,h));
       vec2 p=ray.xz/(max(.06,h)+.22)*2.5;
       float n=.5+.24*sin(p.x*1.1+sin(p.y*.8))+.14*cos(p.y*1.6+p.x*.45)+.08*sin(p.x*3.1-p.y*2.2);
       float cloud=smoothstep(.58,.88,n)*smoothstep(.05,.24,h);
       float streak=sin(ray.x*18.+ray.z*9.)*.008+sin(ray.z*36.)*.003;
       float veil=(1.-smoothstep(.002,.021,abs(h-.067-streak)))*smoothstep(.48,.82,n);
       color=mix(color,vec3(.94,.94,.87),cloud*.88);
       color=mix(color,vec3(1.,.84,.77),veil*.48);
       vec2 uv=vec2(atan(ray.z,ray.x)/6.2831853+.25,asin(clamp(ray.y,0.,1.))/1.570796);
       vec3 sunset=texture2D(skyMap,uv).rgb;
       vec3 twilight=mix(sunset,vec3(.39,.55,.72),smoothstep(.12,.48,h));
       vec3 warm=mix(color,twilight,.48)+cloud*vec3(.10,.035,.01); gl_FragColor=vec4(mix(warm,warm*vec3(.46,.64,.98)+vec3(.03,.055,.10),blueHour),1.);
      }
    `,
  });
  material.userData.ownedTextures = [texture];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(246, 64, 32), material);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}
