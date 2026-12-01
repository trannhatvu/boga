import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GEOMETRY, GEOMETRY_SIZE, Y, reducedMotion, toWorld } from './coords';

const vertex = /* glsl */ `
  uniform float uTime;
  varying vec2 vXZ;
  varying float vH;
  void main() {
    vec3 p = position;
    vXZ = p.xy;
    float h = sin(p.x * 1.1 + uTime * 0.65) * 0.018
            + sin(p.y * 1.5 - uTime * 0.52) * 0.014
            + sin((p.x + p.y) * 2.4 + uTime * 1.1) * 0.006;
    p.z += h;
    vH = h;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vXZ;
  varying float vH;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 deep = vec3(0.11, 0.36, 0.50);
    vec3 shallow = vec3(0.16, 0.43, 0.53);
    vec3 col = mix(deep, shallow, smoothstep(-0.018, 0.018, vH));
    col += vec3(0.28, 0.36, 0.38) * smoothstep(0.012, 0.024, vH) * 0.30;

    float n = noise(vXZ * 2.2 + vec2(uTime * 0.16, -uTime * 0.11));
    float line = smoothstep(0.62, 0.82, n + sin(uTime * 0.45 + vXZ.x * 1.8) * 0.10);
    col = mix(col, vec3(0.82, 0.95, 1.00), line * 0.12);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function Ocean() {
  const { width, depth } = GEOMETRY_SIZE;
  const [cx, cz] = toWorld((GEOMETRY.x0 + GEOMETRY.x1) / 2, (GEOMETRY.y0 + GEOMETRY.y1) / 2);
  const material = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (reducedMotion || !material.current) return;
    material.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, Y.sea, cz]} receiveShadow>
        <planeGeometry args={[width + 1.2, depth + 1.2, 48, 48]} />
        <shaderMaterial
          ref={material}
          vertexShader={vertex}
          fragmentShader={fragment}
          uniforms={uniforms}
        />
      </mesh>
    </group>
  );
}
