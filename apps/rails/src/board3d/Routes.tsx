import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ROUTES } from '../../shared/maps/europe';
import type { PlayerId } from '../../shared/types';
import { CAR_WIDTH, ferryLocomotiveIndexes, routeLanes, type Car } from '../board/geometry';
import { ROUTE_FILL } from '../lib/colors';
import land from './europe-land.json';
import { TABLE, Y, clamp01, easeOutBounce, reducedMotion, toWorld, useDrop, worldLength, yawFromBoard } from './coords';
import { NormalizedPiece } from './Pieces';

const LANES = routeLanes(ROUTES);
const CITY_RADIUS = 15;
const DOUBLE_OFFSET = 9;
const CAR_GAP = 2.5;

type Point = { x: number; y: number };

function curvePoint(a: Point, control: Point, b: Point, t: number) {
  const inverse = 1 - t;
  return {
    x: inverse * inverse * a.x + 2 * inverse * t * control.x + t * t * b.x,
    y: inverse * inverse * a.y + 2 * inverse * t * control.y + t * t * b.y,
  };
}

function curveTangent(a: Point, control: Point, b: Point, t: number) {
  return {
    x: 2 * (1 - t) * (control.x - a.x) + 2 * t * (b.x - control.x),
    y: 2 * (1 - t) * (control.y - a.y) + 2 * t * (b.y - control.y),
  };
}

function curvedRouteShape(route: (typeof ROUTES)[number], lane: -1 | 0 | 1, bend: number, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const nx = -dy / distance;
  const ny = dx / distance;
  const control = {
    x: (a.x + b.x) / 2 + nx * bend,
    y: (a.y + b.y) / 2 + ny * bend,
  };
  const samples: { point: Point; tangent: Point; distance: number }[] = [];
  let traversed = 0;
  let previous = a;
  for (let i = 0; i <= 600; i++) {
    const t = i / 600;
    const point = curvePoint(a, control, b, t);
    const tangent = curveTangent(a, control, b, t);
    const tangentLength = Math.hypot(tangent.x, tangent.y);
    traversed += i === 0 ? 0 : Math.hypot(point.x - previous.x, point.y - previous.y);
    const offset = lane * DOUBLE_OFFSET;
    samples.push({
      point: {
        x: point.x - (tangent.y / tangentLength) * offset,
        y: point.y + (tangent.x / tangentLength) * offset,
      },
      tangent,
      distance: traversed,
    });
    previous = point;
  }
  const trim = Math.min(CITY_RADIUS, traversed * 0.22);
  const span = traversed - trim * 2;
  const gap = Math.min(CAR_GAP, span / (route.length * 4));
  const length = (span - gap * (route.length - 1)) / route.length;
  const atDistance = (distance: number) => {
    const next = samples.findIndex((sample) => sample.distance >= distance);
    if (next <= 0) return samples[0];
    const after = samples[next];
    const before = samples[next - 1];
    const amount = (distance - before.distance) / Math.max(0.0001, after.distance - before.distance);
    const tangent = {
      x: before.tangent.x + (after.tangent.x - before.tangent.x) * amount,
      y: before.tangent.y + (after.tangent.y - before.tangent.y) * amount,
    };
    return {
      point: {
        x: before.point.x + (after.point.x - before.point.x) * amount,
        y: before.point.y + (after.point.y - before.point.y) * amount,
      },
      tangent,
      distance,
    };
  };
  const cars: Car[] = [];
  for (let i = 0; i < route.length; i++) {
    const along = trim + length / 2 + i * (length + gap);
    const { point, tangent } = atDistance(along);
    cars.push({
      x: point.x,
      y: point.y,
      angle: (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI,
      length,
    });
  }
  return { cars, mid: atDistance(traversed / 2).point };
}

function geoRouteShape(route: (typeof ROUTES)[number], lane: -1 | 0 | 1) {
  const a = land.cities[route.from as keyof typeof land.cities];
  const b = land.cities[route.to as keyof typeof land.cities];
  if (!a || !b) return { cars: [] as Car[], mid: { x: 0, y: 0 } };
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return { cars: [] as Car[], mid: { x: a.x, y: a.y } };
  const bend = land.routeBends[route.id as keyof typeof land.routeBends];
  if (bend !== undefined) return curvedRouteShape(route, lane, bend, a, b);
  const ux = dx / distance;
  const uy = dy / distance;
  const offset = lane * DOUBLE_OFFSET;
  const trim = Math.min(CITY_RADIUS, distance * 0.22);
  const from = { x: a.x + ux * trim - uy * offset, y: a.y + uy * trim + ux * offset };
  const to = { x: b.x - ux * trim - uy * offset, y: b.y - uy * trim + ux * offset };
  const span = Math.hypot(to.x - from.x, to.y - from.y);
  const gap = Math.min(CAR_GAP, span / (route.length * 4));
  const length = (span - gap * (route.length - 1)) / route.length;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const cars: Car[] = [];
  for (let i = 0; i < route.length; i++) {
    const along = length / 2 + i * (length + gap);
    cars.push({
      x: from.x + ux * along,
      y: from.y + uy * along,
      angle,
      length,
    });
  }
  return { cars, mid: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 } };
}

const SHAPES = Object.fromEntries(ROUTES.map((route) => [route.id, geoRouteShape(route, LANES[route.id])]));

type Slot = { routeId: string; car: Car; index: number };
const SLOTS: Slot[] = ROUTES.flatMap((route) => SHAPES[route.id].cars.map((car, index) => ({ routeId: route.id, car, index })));
const ROUTE_BY_ID = Object.fromEntries(ROUTES.map((route) => [route.id, route]));

const SLOT_HEIGHT = 0.024;
const WIDTH = worldLength(CAR_WIDTH);

const matrixFor = (car: Car, y: number, grow = 0, out = new THREE.Matrix4()) => {
  const [x, z] = toWorld(car.x, car.y);
  return out.compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawFromBoard(car.angle)),
    new THREE.Vector3(worldLength(car.length) + grow, 1, WIDTH + grow),
  );
};

/** Every wagon space on the map as two instanced meshes: a rim and a coloured top. Claimable routes glow. */
function Slots({
  claimable,
  lastClaim,
  onRoute,
}: {
  claimable: ReadonlySet<string>;
  lastClaim: string | null;
  onRoute: (routeId: string) => void;
}) {
  const rims = useRef<THREE.InstancedMesh>(null);
  const tops = useRef<THREE.InstancedMesh>(null);
  const glow = useRef<THREE.InstancedMesh>(null);
  const glowMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const glowing = useMemo(
    () => SLOTS.filter((slot) => claimable.has(slot.routeId) || slot.routeId === lastClaim),
    [claimable, lastClaim],
  );
  const opening = useRef<number | null>(null);
  const openingDone = useRef(reducedMotion);

  useEffect(() => {
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    SLOTS.forEach((slot, i) => {
      const route = ROUTE_BY_ID[slot.routeId];
      rims.current!.setMatrixAt(i, matrixFor(slot.car, Y.land + SLOT_HEIGHT / 2, 0.02, m));
      tops.current!.setMatrixAt(i, matrixFor(slot.car, Y.land + SLOT_HEIGHT, -0.018, m));
      tops.current!.setColorAt(i, color.set(ROUTE_FILL[route.color]));
    });
    for (const mesh of [rims.current!, tops.current!]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, []);

  useEffect(() => {
    const color = new THREE.Color();
    SLOTS.forEach((slot, i) => {
      const route = ROUTE_BY_ID[slot.routeId];
      const rim = claimable.has(slot.routeId)
        ? '#f5b82e'
        : route.color === 'black'
          ? '#a3a8b2'
          : route.kind === 'tunnel'
            ? '#e9dfc8'
            : '#2b1d12';
      rims.current!.setColorAt(i, color.set(rim));
    });
    if (rims.current!.instanceColor) rims.current!.instanceColor.needsUpdate = true;
  }, [claimable]);

  useEffect(() => {
    const mesh = glow.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    glowing.forEach((slot, i) => mesh.setMatrixAt(i, matrixFor(slot.car, Y.land + 0.003, 0.13, m)));
    mesh.count = glowing.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [glowing]);

  useFrame(({ clock }) => {
    if (!openingDone.current) {
      if (opening.current === null) opening.current = clock.elapsedTime;
      const elapsed = clock.elapsedTime - opening.current;
      const m = new THREE.Matrix4();
      let settled = true;
      SLOTS.forEach((slot, i) => {
        const centerX = (TABLE.x0 + TABLE.x1) / 2;
        const centerY = (TABLE.y0 + TABLE.y1) / 2;
        const distance = Math.hypot(slot.car.x - centerX, slot.car.y - centerY) / 900;
        const delay = Math.min(0.8, Math.max(0, distance) * 0.8);
        const p = clamp01((elapsed - delay) / 0.58);
        if (p < 1) settled = false;
        const lift = 1.45 * (1 - easeOutBounce(p));
        rims.current!.setMatrixAt(i, matrixFor(slot.car, Y.land + SLOT_HEIGHT / 2 + lift, 0.02, m));
        tops.current!.setMatrixAt(i, matrixFor(slot.car, Y.land + SLOT_HEIGHT + lift, -0.018, m));
      });
      rims.current!.instanceMatrix.needsUpdate = true;
      tops.current!.instanceMatrix.needsUpdate = true;
      if (settled) openingDone.current = true;
    }

    if (glowMaterial.current) {
      const strong = lastClaim ? 0.75 + 0.25 * Math.sin(clock.elapsedTime * 5.2) : 0.45 + 0.35 * Math.sin(clock.elapsedTime * 4.8);
      glowMaterial.current.opacity = strong;
    }
  });

  const click = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6 || event.instanceId === undefined) return;
    const routeId = SLOTS[event.instanceId].routeId;
    if (!claimable.has(routeId)) return;
    event.stopPropagation();
    onRoute(routeId);
  };
  const hover = (event: ThreeEvent<PointerEvent>) => {
    const routeId = event.instanceId === undefined ? null : SLOTS[event.instanceId].routeId;
    document.body.style.cursor = routeId && claimable.has(routeId) ? 'pointer' : '';
  };

  return (
    <group>
      <instancedMesh ref={rims} args={[undefined, undefined, SLOTS.length]} castShadow receiveShadow>
        <boxGeometry args={[1, SLOT_HEIGHT, 1]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh
        ref={tops}
        args={[undefined, undefined, SLOTS.length]}
        receiveShadow
        onClick={click}
        onPointerMove={hover}
        onPointerOut={() => { document.body.style.cursor = ''; }}
      >
        <boxGeometry args={[1, 0.006, 1]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
      <instancedMesh ref={glow} args={[undefined, undefined, SLOTS.length]} renderOrder={1}>
        <boxGeometry args={[1, 0.004, 1]} />
        <meshBasicMaterial ref={glowMaterial} color="#f0b429" transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

const PUFFS = 7;

function WagonDust({ delay, active }: { delay: number; active: boolean }) {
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
    if (started.current === null) started.current = clock.elapsedTime + delay;
    const p = clamp01((clock.elapsedTime - started.current) / 0.65);
    group.visible = p > 0 && p < 1;
    if (p >= 1) done.current = true;
    const spread = 1 - Math.pow(1 - p, 3);
    group.children.forEach((child, i) => {
      const angle = (i / PUFFS) * Math.PI * 2 + i * 0.38;
      const radius = 0.018 + spread * 0.07;
      child.position.set(Math.cos(angle) * radius, 0.04 + p * 0.08, Math.sin(angle) * radius);
      child.scale.setScalar(0.014 + p * 0.018);
    });
    material.opacity = 0.7 * (1 - p);
  });

  useEffect(() => () => material.dispose(), [material]);
  if (reducedMotion) return null;
  return (
    <group ref={ref} visible={false}>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh key={i} material={material}>
          <icosahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  );
}

/** A toy wagon in a player's colour: a chassis, a body with a lighter roof, and four wheels. */
function Wagon({ car, color, delay, drop, locomotive }: { car: Car; color: string; delay: number; drop: boolean; locomotive: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useDrop(ref, delay, drop);
  const [x, z] = toWorld(car.x, car.y);
  const length = worldLength(car.length) - 0.02;
  const model = locomotive ? 'locomotive' : color.toLowerCase() === '#17508a' ? 'blue-wagon' : 'red-wagon';
  return (
    <group position={[x, Y.land + SLOT_HEIGHT, z]} rotation={[0, yawFromBoard(car.angle), 0]}>
      <group ref={ref} visible={!drop}>
        <NormalizedPiece
          model={model}
          height={length > 0.2 ? 0.12 : 0.09}
          position={[0, 0, 0]}
          tint={locomotive ? undefined : color}
        />
      </group>
      <WagonDust delay={delay + 0.55} active={drop} />
    </group>
  );
}

function FerryLocomotiveMarkers({ routeOwners }: { routeOwners: Record<string, PlayerId> }) {
  return (
    <group>
      {ROUTES.filter((route) => route.kind === 'ferry' && !routeOwners[route.id]).flatMap((route) =>
        ferryLocomotiveIndexes(route).map((index) => {
          const car = SHAPES[route.id].cars[index];
          if (!car) return null;
          const [x, z] = toWorld(car.x, car.y);
          const length = worldLength(car.length) - 0.02;
          return (
            <group
              key={`${route.id}-${index}`}
              position={[x, Y.land + SLOT_HEIGHT + 0.008, z]}
              rotation={[0, yawFromBoard(car.angle), 0]}
            >
              <NormalizedPiece
                model="locomotive"
                height={length > 0.2 ? 0.16 : 0.12}
                position={[0, 0, 0]}
              />
            </group>
          );
        }),
      )}
    </group>
  );
}

export function Routes({
  routeOwners,
  claimable,
  lastClaim,
  colorOf,
  onRoute,
}: {
  routeOwners: Record<string, PlayerId>;
  claimable: ReadonlySet<string>;
  lastClaim: string | null;
  colorOf: (id: PlayerId) => string;
  onRoute: (routeId: string) => void;
}) {
  // Routes already claimed when the board opens are simply there; later claims drop in.
  const [atLoad] = useState(() => new Set(Object.keys(routeOwners)));
  return (
    <group>
      <Slots claimable={claimable} lastClaim={lastClaim} onRoute={onRoute} />
      <FerryLocomotiveMarkers routeOwners={routeOwners} />
      {Object.entries(routeOwners).map(([routeId, owner]) =>
        SHAPES[routeId].cars.map((car, index) => {
          const route = ROUTE_BY_ID[routeId];
          const locomotive = route.kind === 'ferry' && index < (route.ferry ?? 0);
          return (
            <Wagon
              key={`${routeId}-${index}`}
              car={car}
              color={colorOf(owner)}
              delay={index * 0.09}
              drop={!atLoad.has(routeId)}
              locomotive={locomotive}
            />
          );
        }),
      )}
    </group>
  );
}
