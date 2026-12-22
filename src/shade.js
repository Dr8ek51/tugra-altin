// Hazır hesaplanmış ışık, zemin yansıması ve taşların ışık kırması için gölgelendirici ekleri
import * as THREE from 'three';
import { gemPlanes } from './jewelry.js';
import { KUTU } from './glass.js';

export const LIGHT_SCALE = 14; // bake.mjs ile aynı
const C = THREE.ShaderChunk, chunk = C.lights_fragment_maps;
const HASH = 'vec2 kh( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( .1031, .1030, .0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }';
// Karolar tekrar etmesin: her karo dokunun başka bir yerinden kesilir
const KARO = {
  marble: 'vec2 karo( vec2 u ) { vec2 g = u * 3.; return ( fract( g ) + floor( kh( floor( g ) + 91. ) * 2.999 ) ) / 3.; }',
  travertine: 'vec2 karo( vec2 u ) { vec2 g = u * vec2( 1., 2. ); return fract( g ) * vec2( 1., .5 ) + kh( floor( g ) + 57. ); }'
};
const DERZ = '\nvec2 dg = vMapUv * vec2( 1., 2. ), de = min( fract( dg ), 1. - fract( dg ) ) * vec2( 1.2, .6 ), dw = fwidth( vMapUv ) * 1.2; vec2 dk = 1. - smoothstep( vec2( .0011 ), vec2( .0011 ) + max( dw, vec2( .0006 ) ), de ); diffuseColor.rgb *= ( 1. - .6 * max( dk.x, dk.y ) * min( 1., .0022 / max( max( dw.x, dw.y ), .0011 ) ) ) * ( .94 + .1 * kh( floor( dg ) + 13. ).x );';
const kes = ( s, t, uv ) => s.replace( `texture2D( ${t}, ${uv} )`, `textureGrad( ${t}, karo( ${uv} ), dFdx( ${uv} ), dFdy( ${uv} ) )` );

// Köşelerde saklı, sekmeleri de içeren ışık: çevre haritasının dağınık ışığının yerini alır
export function patchBaked(m) {
  m.defines = { ...m.defines, FIRIN: 1 };
  m.onBeforeCompile = s => {
    if (m.userData.refl) Object.assign(s.uniforms, m.userData.refl);
    const karo = m.map && KARO[m.name], oda = m.userData.oda;
    if (karo) s.fragmentShader = s.fragmentShader.replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${HASH}\n${karo}`).replace('#include <map_fragment>', kes(C.map_fragment, 'map', 'vMapUv') + (m.name === 'travertine' ? DERZ : ''))
      .replace('#include <roughnessmap_fragment>', kes(C.roughnessmap_fragment, 'roughnessMap', 'vRoughnessMapUv')).replace('#include <normal_fragment_maps>', kes(C.normal_fragment_maps, 'normalMap', 'vNormalMapUv'));
    if (!oda) { // akşam: gündüz hesabı söner; vitrin kendi ışığında kalır, sokağa ve duvara sıcak ışık vurur
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDis;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDis = ( modelMatrix * vec4( position, 1. ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDis;
      vec3 aksam( vec3 e, vec3 p ) {
        if ( p.z < -.02 && p.z > -1. && p.x > -2.1 && p.x < 1.1 && p.y > .9 && p.y < 2.56 ) return e * vec3( 1.75, 1.4, 1. );
        vec3 s = e * vec3( .075, .088, .135 ), sicak = vec3( 1., .62, .3 ); vec3 d = p - vec3( -.5, 1.75, 0. ); d.x = sign( d.x ) * max( abs( d.x ) - 1.2, 0. ); float r2 = dot( d, d ) + .35;
        if ( p.z > .32 ) s += sicak * 42. * max( d.z, 0. ) * max( - d.y, 0. ) / ( r2 * r2 );
        else for ( int i = 0; i < 4; i ++ ) { float x = float[4]( -8.6, -5.05, 5.05, 8.6 )[ i ], y = max( p.y, 0. ), w = .34 + .2 * y, q = ( p.x - x ) / w; s += sicak * 6. * exp( - q * q ) * exp( - y * .42 ) * smoothstep( -.05, .5, y ); }
        if ( p.z > 0. && p.z < .32 && p.y < .95 && abs( p.x + .5 ) < 1.7 ) s += sicak * .5 * p.y; // vitrin altı taş
        return s;
      }`); }
    if (oda) { const q = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );';
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOda;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOda = ( modelMatrix * vec4( position, 1. ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', `varying vec3 vOda;\n${KUTU}\n` + C.envmap_physical_pars_fragment.replace(q, q + ' reflectVec = normalize( kutu( vOda, reflectVec ) );')); }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 isik; varying vec3 vIsik;${m.userData.refl ? 'uniform mat4 uReflM; varying vec4 vRefl;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvIsik = isik.rgb;${m.userData.refl ? 'vRefl = uReflM * modelMatrix * vec4(position,1.);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vIsik;${m.userData.refl ? `uniform sampler2D uRefl; uniform float uReflOn; varying vec4 vRefl;` : ''}`)
      .replace('#include <lights_fragment_maps>', chunk.replace('irradiance += getIBLIrradiance( geometryNormal );', `vec3 isikE = vIsik * vIsik * ${LIGHT_SCALE.toFixed(1)}; ${oda ? '' : 'isikE = aksam( isikE, vDis );'} irradiance += isikE;`)
        .replace('radiance += iblRadiance;', `iblRadiance *= clamp( dot( vIsik * vIsik * ${LIGHT_SCALE.toFixed(1)}, vec3( .33 ) ) / 1.6, .06, 1. );
        ${m.userData.refl ? `{ vec2 rc = vRefl.xy / vRefl.w + ( normal - nonPerturbedNormal ).xy * .05; float lod = material.roughness * 14.; vec3 rs = vec3( 0. ); float rw = 0.;
          for ( int i = -1; i <= 1; i ++ ) for ( int j = -1; j <= 1; j ++ ) { float w = ( i == 0 ? 2. : 1. ) * ( j == 0 ? 2. : 1. ); rs += w * textureLod( uRefl, rc + vec2( i, j ) * lod * .0011, lod ).rgb; rw += w; }
          iblRadiance = mix( iblRadiance, min( rs / rw, vec3( 6. ) ) * 1.9, uReflOn ); }` : ''}
        radiance += iblRadiance;`));
  };
  m.customProgramCacheKey = () => 'firin' + (m.userData.refl ? 'R' : '') + (m.userData.oda ? 'O' : '') + (m.map && KARO[m.name] ? m.name : '');
}

// Pırlanta: ışın taşın içinde yüzeyden yüzeye sekerek izlenir, üç renk ayrı kırılır
export function patchGem(m) {
  const P = gemPlanes(), N = P.length;
  m.onBeforeCompile = s => {
    s.uniforms.uP = { value: P };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gp; varying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = gp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGp; uniform vec4 uP[${N}];`)
      .replace('void main() {', `
      vec3 tasEnv( vec3 d ) { return min( textureLod( envMap, envMapRotation * normalize( ( vec4( d, 0. ) * viewMatrix ).xyz ), 0. ).rgb * envMapIntensity, vec3( 14. ) ); }
      vec3 tas( vec3 vp ) {
        vec3 lx = dFdx( vGp ), ly = dFdy( vGp ), wx = dFdx( vp ), wy = dFdy( vp );
        vec3 nl = cross( lx, ly ), nw = cross( wx, wy ); float q = dot( nl, nl );
        if ( ! ( q > 1e-16 ) ) return vec3( .8 );
        nl = normalize( nl ); nw = normalize( nw ); vec3 tl = normalize( lx ), tw = normalize( wx );
        mat3 L = mat3( tl, cross( nl, tl ), nl ), W = mat3( tw, cross( nw, tw ), nw ); mat3 R = W * transpose( L );
        vec3 d = transpose( R ) * normalize( vp ), n = dot( nl, d ) > 0. ? - nl : nl, o = vGp;
        float c = clamp( - dot( n, d ), 0., 1. ), F = .17 + .83 * pow( 1. - c, 5. );
        vec3 col = F * tasEnv( R * reflect( d, n ) ), thr = vec3( 1. - F ); d = refract( d, n, 1. / 2.42 );
        for ( int k = 0; k < 6; k ++ ) {
          float t = 1e3; vec3 h = n; for ( int i = 0; i < ${N}; i ++ ) { float dn = dot( uP[ i ].xyz, d ); if ( dn > 1e-4 ) { float x = ( uP[ i ].w - dot( uP[ i ].xyz, o ) ) / dn; if ( x > 1e-4 && x < t ) { t = x; h = uP[ i ].xyz; } } }
          if ( t > 900. ) break; o += d * t; vec3 r = refract( d, - h, 2.42 );
          if ( dot( r, r ) > 0. ) { float f = .17 + .83 * pow( 1. - clamp( dot( d, h ), 0., 1. ), 5. );
            vec3 a = refract( d, - h, 2.38 ), b = refract( d, - h, 2.47 ); if ( dot( b, b ) == 0. ) b = r;
            col += thr * ( 1. - f ) * vec3( tasEnv( R * a ).r, tasEnv( R * r ).g, tasEnv( R * b ).b ); thr *= f; }
          d = reflect( d, h );
        }
        return min( col + thr * tasEnv( R * d ), vec3( 12. ) );
      }
      void main() {`)
      .replace('#include <opaque_fragment>', 'outgoingLight = tas( - vViewPosition );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'tas';
}
