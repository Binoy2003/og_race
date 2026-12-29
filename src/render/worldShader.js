// ==========================================
// OG_RACE - SHARED WORLD UNIFORMS & ROAD CURVATURE
// Gameplay stays on a simple straight 3-lane track; every built-in material
// bends the world in its vertex shader so the highway sweeps left, right,
// up and down ahead of the player.
// ==========================================

import * as THREE from 'three';

// Plain objects (not THREE.Vector3) so three's uniform cloning keeps the shared reference
export const curve = { x: 0, y: 0, z: 0 }; // z = player Z relative to the camera
export const world = {
  time: { value: 0 },
  night: { value: 0 },
  wet: { value: 0.3 },
  rain: { value: 0 }
};

const CURVED_PROJECT = /* glsl */`
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
{
  vec3 wcRel = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;
  float wcDist = max( uCurve.z - wcRel.z, 0.0 );
  mvPosition.xyz += ( viewMatrix * vec4( uCurve.xy * wcDist * wcDist, 0.0, 0.0 ) ).xyz;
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
    lib.vertexShader = 'uniform vec3 uCurve;\n' +
      lib.vertexShader.replace('#include <project_vertex>', CURVED_PROJECT);
    lib.uniforms.uCurve = { value: curve };
  });
}
