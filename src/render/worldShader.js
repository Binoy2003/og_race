// ==========================================
// OG_RACE - SHARED WORLD UNIFORMS & ROAD CURVATURE
// Gameplay stays on a simple straight 3-lane track; every built-in material
// wraps that track around true circular arcs in its vertex shader, so corners
// stay fixed in the world while the player drives round them.
// ==========================================

import * as THREE from 'three';

// Plain objects (not THREE.Vector3) so three's uniform cloning keeps the shared reference
// x = camera X, y = hill amount, z = player Z relative to the camera
export const curve = { x: 0, y: 0, z: 0 };
// The next two corners: x, y = start and end in metres ahead, z = curvature (1/radius, + is right)
export const FAR_TURN = { x: 2000, y: 2001, z: 0.001 };
export const turns = [{ ...FAR_TURN }, { ...FAR_TURN }];
export const world = {
  time: { value: 0 },
  night: { value: 0 },
  wet: { value: 0.1 }
};

const PARS = /* glsl */`
uniform vec3 uCurve; uniform vec3 uTurnA; uniform vec3 uTurnB;
// p = (metres right of the centre line, metres ahead)
vec2 wrapTurn( vec2 p, vec3 t ) {
  float s = clamp( p.y, t.x, t.y ), h = 0.5 * t.z * ( s - t.x );
  vec2 centre = vec2( 0.0, t.x ) + 2.0 * sin( h ) / t.z * vec2( sin( h ), cos( h ) );
  float a = 2.0 * h; vec2 dir = vec2( sin( a ), cos( a ) );
  return centre + p.x * vec2( dir.y, - dir.x ) + dir * ( p.y - s );
}
`;

const CURVED_PROJECT = /* glsl */`
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
{
  vec3 wcRel = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;
  vec2 wcRoad = vec2( wcRel.x + uCurve.x, uCurve.z - wcRel.z );
  float wcDist = max( wcRoad.y, 0.0 );
  vec2 wcBent = wrapTurn( wrapTurn( wcRoad, uTurnB ), uTurnA );
  mvPosition.xyz += ( viewMatrix * vec4( wcBent.x - wcRoad.x, uCurve.y * wcDist * wcDist, wcRoad.y - wcBent.y, 0.0 ) ).xyz;
}
gl_Position = projectionMatrix * mvPosition;
`;

// Must run before any material is compiled. The depth (shadow) shader is left
// alone on purpose: shadows are computed in the un-bent world on both sides.
let installed = false;
export function installWorldCurve() {
  if (installed) return;
  installed = true;
  ['basic', 'lambert', 'standard', 'physical'].forEach((id) => {
    const lib = THREE.ShaderLib[id];
    lib.vertexShader = PARS +
      lib.vertexShader.replace('#include <project_vertex>', CURVED_PROJECT);
    lib.uniforms.uCurve = { value: curve };
    lib.uniforms.uTurnA = { value: turns[0] };
    lib.uniforms.uTurnB = { value: turns[1] };
  });
}
