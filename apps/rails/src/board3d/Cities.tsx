import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { CITIES } from '../../shared/maps/europe';
import type { PlayerId } from '../../shared/types';
import land from './europe-land.json';
import { Y, clamp01, reducedMotion, toWorld, useDrop } from './coords';
import { NormalizedPiece } from './Pieces';

const BASE = 0.075;
const TOP = Y.land + 0.02;

/** A pulsing ring around a city: brass for "build here", red for a ticket's ends. */
function Ring({ color, pulse }: { color: string; pulse: boolean }) {
  const material = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (pulse && material.current) material.current.opacity = 0.55 + 0.4 * Math.sin(clock.elapsedTime * 4.8);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
      <ringGeometry args={[BASE * 1.45, BASE * 1.85, 32]} />
      <meshBasicMaterial ref={material} color={color} transparent toneMapped={false} />
    </mesh>
  );
}

/** A station: a little house in the owner's colour that drops onto the city. */
function Station({ color, drop }: { color: string; drop: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useDrop(ref, 0, drop);
  return (
    <group ref={ref} visible={!drop}>
      <NormalizedPiece model="station" height={0.14} position={[0, 0, 0]} tint={color} />
    </group>
  );
}

const STATION_DUST_PUFFS = 7;

function StationDust({ active }: { active: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#d9c8a6', transparent: true, opacity: 0.7, depthWrite: false }),
    [],
  );
  const started = useRef<number | null>(null);
  const done = useRef(!active);

  useFrame(({ clock }) => {
    const group = ref.current;
    if (!group || done.current) return;
    if (started.current === null) started.current = clock.elapsedTime;
    const p = clamp01((clock.elapsedTime - started.current - 0.55) / 0.6);
    group.visible = p > 0 && p < 1;
    if (p >= 1) done.current = true;
    const spread = 1 - Math.pow(1 - p, 3);
    group.children.forEach((child, i) => {
      const angle = (i / STATION_DUST_PUFFS) * Math.PI * 2;
      const radius = 0.05 + spread * 0.12;
      child.position.set(Math.cos(angle) * radius, 0.02 + p * 0.12, Math.sin(angle) * radius);
      child.scale.setScalar(0.018 + p * 0.025);
    });
    material.opacity = 0.7 * (1 - p);
  });

  useEffect(() => () => material.dispose(), [material]);
  if (reducedMotion) return null;
  return (
    <group ref={ref} visible={false}>
      {Array.from({ length: STATION_DUST_PUFFS }, (_, i) => (
        <mesh key={i} material={material}>
          <icosahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}

export function Cities({
  stationOwners,
  stationCities,
  highlightCities,
  colorOf,
  onCity,
}: {
  stationOwners: Record<string, PlayerId>;
  stationCities: ReadonlySet<string> | null;
  highlightCities: ReadonlySet<string>;
  colorOf: (id: PlayerId) => string;
  onCity: (city: string) => void;
}) {
  // Stations already built when the board opens are simply there; new ones drop in.
  const [atLoad] = useState(() => new Set(Object.keys(stationOwners)));
  return (
    <group>
      {CITIES.map((city) => {
        const projected = land.cities[city as keyof typeof land.cities];
        if (!projected) return null;
        const { x, y } = projected;
        const label = projected.label;
        const [wx, wz] = toWorld(x, y);
        const pickable = stationCities?.has(city) ?? false;
        const owner = stationOwners[city];
        const click = (event: ThreeEvent<MouseEvent>) => {
          if (!pickable || event.delta > 6) return;
          event.stopPropagation();
          onCity(city);
        };
        return (
          <group key={city} position={[wx, TOP, wz]}>
            <mesh
              castShadow
              onClick={click}
              onPointerOver={() => pickable && (document.body.style.cursor = 'pointer')}
              onPointerOut={() => (document.body.style.cursor = '')}
            >
              <cylinderGeometry args={[BASE, BASE * 1.08, 0.04, 24]} />
              <meshStandardMaterial color="#efe3c6" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.022, 0]}>
              <cylinderGeometry args={[BASE * 0.4, BASE * 0.4, 0.008, 16]} />
              <meshStandardMaterial color="#b1502e" roughness={0.6} />
            </mesh>
            {pickable && <Ring color="#f0b429" pulse />}
            {highlightCities.has(city) && <Ring color="#e11d48" pulse={false} />}
            {owner && <Station color={colorOf(owner)} drop={!atLoad.has(city)} />}
            {owner && <StationDust active={!atLoad.has(city)} />}
            <Html
              position={[(label.dx + 4) / 100, 0.03, (label.dy + 4) / 100]}
              zIndexRange={[20, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <span className="city-label-3d">{city}</span>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
