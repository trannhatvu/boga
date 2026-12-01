import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { reducedMotion } from './coords';

const SPAN = 12;

function CloudShadows() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    [],
  );
  const puffs = useMemo(() => [
    [[0, 0, 0.8], [0.7, 0.1, 0.6], [-0.65, -0.1, 0.55]],
    [[0, 0, 0.7], [0.8, 0.2, 0.55], [-0.55, 0.1, 0.5], [0.2, -0.45, 0.42]],
  ], []);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    refs.current.forEach((group, i) => {
      if (!group) return;
      group.position.x = (((clock.elapsedTime * (i ? 0.12 : 0.16)) + (i ? 3 : 11)) % SPAN) - SPAN / 2;
    });
  });

  if (reducedMotion) return null;
  return (
    <>
      {puffs.map((items, i) => (
        <group key={i} ref={(node) => { refs.current[i] = node; }} position={[-SPAN / 2, 5.5, i ? 1.8 : -1.4]}>
          {items.map(([x, z, r], j) => (
            <mesh key={j} material={material} position={[x, 0, z]} scale={[r, r * 0.3, r * 0.8]} castShadow>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

const wing = (() => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, -0.03, 0, 0, 0.05, 0.16, 0, -0.04], 3),
  );
  geometry.computeVertexNormals();
  return geometry;
})();

function Gulls() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const left = useRef<(THREE.Mesh | null)[]>([]);
  const right = useRef<(THREE.Mesh | null)[]>([]);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f3f5f7', side: THREE.DoubleSide, roughness: 0.8 }),
    [],
  );
  const birds = useMemo(
    () => [
      { radius: 5.5, height: 1.25, speed: 0.18, phase: 0 },
      { radius: 6.2, height: 1.45, speed: 0.16, phase: 1.4 },
      { radius: 5.8, height: 1.55, speed: -0.14, phase: 2.7 },
    ],
    [],
  );

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.elapsedTime;
    birds.forEach((bird, i) => {
      const group = refs.current[i];
      if (!group) return;
      const angle = t * bird.speed + bird.phase;
      group.position.set(
        Math.cos(angle) * bird.radius,
        bird.height + Math.sin(t * 0.7 + i) * 0.08,
        Math.sin(angle) * bird.radius * 0.75,
      );
      group.rotation.y = -angle + (bird.speed > 0 ? 0 : Math.PI);
      const flap = Math.sin(t * 12 + i) * 0.5;
      if (left.current[i]) left.current[i].rotation.z = flap;
      if (right.current[i]) right.current[i].rotation.z = -flap;
    });
  });

  if (reducedMotion) return null;
  return (
    <>
      {birds.map((_, i) => (
        <group key={i} ref={(node) => { refs.current[i] = node; }} scale={0.6}>
          <mesh
            ref={(node) => { left.current[i] = node; }}
            geometry={wing}
            material={material}
            castShadow
          />
          <mesh
            ref={(node) => { right.current[i] = node; }}
            geometry={wing}
            material={material}
            scale-x={-1}
            castShadow
          />
        </group>
      ))}
    </>
  );
}

export function Ambient() {
  return (
    <group>
      <CloudShadows />
      <Gulls />
    </group>
  );
}
