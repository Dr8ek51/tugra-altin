// Cam: açıya göre artan yansıma, iki yüzeyden hafif kayık çift görüntü, yeşilimsi kesim kenarı
import * as THREE from 'three';

export const PROBE = [.4, 1.5, -3.9]; // odanın yansıma küresinin çekildiği nokta
export const BOX = { min: [-4.6, 0, -10], max: [5.6, 3.3, -.3] };
const v3 = a => `vec3( ${a.map(x => x.toFixed(3)).join(', ')} )`;
// Yansımayı sonsuzdaki bir küre yerine odanın gerçek duvarlarına oturtur
export const KUTU = `vec3 kutu( vec3 p, vec3 d ) { p = clamp( p, ${v3(BOX.min)} + .001, ${v3(BOX.max)} - .001 ); d += vec3( equal( d, vec3( 0. ) ) ) * 1e-5; vec3 t = max( ( ${v3(BOX.min)} - p ) / d, ( ${v3(BOX.max)} - p ) / d ); return p + d * min( t.x, min( t.y, t.z ) ) - ${v3(PROBE)}; }`;
// Meydan panoraması 8 bitte sıkıştırılmış HDR'dir; burada açılır
export const MEYDAN = `vec3 meydan( sampler2D m, vec3 d ) { vec3 c = pow( textureLod( m, vec2( atan( d.z, d.x ) / 6.2832 + .37, asin( clamp( d.y, -1., 1. ) ) / 3.1416 + .5 ), 0. ).rgb, vec3( 2.2 ) ); return min( c / max( 1. - c, .03 ), vec3( 3. ) ) * vec3( .17, .2, .3 ); }`;

const u = { uOda: { value: null }, uMeydan: { value: null } };
export const glassUniforms = u;

export function glassMaterial(tur) { // 0 tezgâh camı, 1 vitrin/kapı camı, 2 kesim kenarı, 3 kristal
  return new THREE.ShaderMaterial({
    uniforms: u, defines: { TUR: tur }, transparent: true, depthWrite: false, side: tur === 3 ? THREE.DoubleSide : THREE.FrontSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; vN = mat3( modelMatrix ) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform samplerCube uOda; uniform sampler2D uMeydan; varying vec3 vW, vN; ${KUTU} ${MEYDAN}
    vec3 cevre( vec3 d, float lod ) {
      #if TUR == 1
        if ( cameraPosition.z > .02 ) return meydan( uMeydan, d );
      #endif
      return min( textureLod( uOda, kutu( vW, d ), lod ).rgb, vec3( 10. ) );
    }
    void main() {
      vec3 v = normalize( cameraPosition - vW ), n = normalize( vN ); if ( dot( n, v ) < 0. ) n = - n;
      #if TUR == 1
        n = normalize( n + .0022 * vec3( sin( vW.y * 5.1 + 1.7 * sin( vW.x * 3.3 ) ), sin( vW.x * 4.3 + 1.3 * sin( vW.y * 2.9 ) ), 0. ) );
      #endif
      float c = clamp( dot( n, v ), 0., 1. ), F = .042 + .958 * pow( 1. - c, 5. ), R = 2. * F / ( 1. + F );
      vec3 r = reflect( - v, n ), yan = .55 * cevre( r, 0. ) + .45 * cevre( normalize( r + vec3( .0035, .0045, .002 ) ), 0. );
      #if TUR == 2
        vec3 ic = cevre( normalize( - v + n * .4 ), 4. ); gl_FragColor = vec4( ic * vec3( .10, .34, .27 ) * .8 + yan * R, .8 );
      #elif TUR == 3
        float k = pow( 1. - c, 1.6 ), a = .16 + .62 * k; vec3 ic = cevre( refract( - v, n, .66 ), 1. ); gl_FragColor = vec4( ic * vec3( .93, .97, .97 ) * a + yan * R, a );
      #else
        float em = min( .035 / max( c, .12 ), .22 ); gl_FragColor = vec4( yan * R + vec3( .006, .012, .010 ) * em, 1. - ( 1. - R ) * ( 1. - em ) );
      #endif
    }`
  });
}
