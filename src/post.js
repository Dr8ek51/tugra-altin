// Görüntü zinciri: HDR çizim + kenar yumuşatma, ışık taşması, ton eşleme, hafif film dokusu
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export function makePost(renderer, scene, cam, over, ocam) {
  const c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  const main = new RenderPass(scene, cam), top = new RenderPass(over, ocam); top.clear = false; top.clearDepth = true;
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .028, .5, 1.5);
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uE: { value: 1 }, uT: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uE,uT,uA; varying vec2 vUv;
      vec3 fit(vec3 v){ vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*fit(I*c/.6),0.,1.); }
      void main(){ vec3 c=max(texture2D(tDiffuse,vUv).rgb,0.)*uE; vec2 q=(vUv-.5)*vec2(min(uA,1.6),1.); c*=1.-.26*smoothstep(.25,1.05,length(q));
        c=aces(c); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
        float g=fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(c+g*.016,1.); }`
  });
  grade.material.toneMapped = false;
  c.addPass(main); c.addPass(top); c.addPass(bloom); c.addPass(grade);
  return { c, top, bloom, grade };
}
