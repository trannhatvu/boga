import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import type { BoardProps } from '../board/Board';
import { Cities } from './Cities';
import land from './europe-land.json';
import { TABLE_SIZE, WORLD, Y, reducedMotion, toWorld } from './coords';
import { Land } from './Land';
import { Ocean } from './Ocean';
import { Routes } from './Routes';
import { Ambient } from './Ambient';
import { useI18n } from '../lib/i18n';
import { Landmarks } from './Landmarks';

const FOV = 30;
/** Default tilt: angle down from straight overhead. */
const POLAR = 0.55;
/** Half the table, rim included, in world units. */
const PLAYABLE_HALF = { width: TABLE_SIZE.width / 2, depth: TABLE_SIZE.depth / 2 };
const playableCorners = [-1, 1].flatMap((sx) =>
  [-1, 1].map((sz) => new THREE.Vector3(sx * PLAYABLE_HALF.width, 0.12, sz * PLAYABLE_HALF.depth)),
);
const [worldX0, worldZ0] = toWorld(WORLD.x0, WORLD.y0);
const [worldX1, worldZ1] = toWorld(WORLD.x1, WORLD.y1);
const worldCorners = [
  new THREE.Vector3(worldX0, 0.12, worldZ0),
  new THREE.Vector3(worldX1, 0.12, worldZ0),
  new THREE.Vector3(worldX0, 0.12, worldZ1),
  new THREE.Vector3(worldX1, 0.12, worldZ1),
];
const WORLD_LIMITS = {
  x0: Math.min(...worldCorners.map((point) => point.x)) + 0.3,
  x1: Math.max(...worldCorners.map((point) => point.x)) - 0.3,
  z0: Math.min(...worldCorners.map((point) => point.z)) + 0.3,
  z1: Math.max(...worldCorners.map((point) => point.z)) - 0.3,
};

/** A red, low arc above the table for the currently hovered ticket. */
function TicketArc({ ticket }: { ticket: { from: string; to: string } | null | undefined }) {
  const group = useRef<THREE.Group>(null);
  const geometries = useMemo(() => {
    if (!ticket) return null;
    const a = land.cities[ticket.from as keyof typeof land.cities];
    const b = land.cities[ticket.to as keyof typeof land.cities];
    if (!a || !b) return null;
    const [ax, az] = toWorld(a.x, a.y);
    const [bx, bz] = toWorld(b.x, b.y);
    const start = new THREE.Vector3(ax, Y.slot + 0.02, az);
    const end = new THREE.Vector3(bx, Y.slot + 0.02, bz);
    const distance = start.distanceTo(end);
    const control = new THREE.Vector3(
      (start.x + end.x) / 2,
      Y.slot + Math.min(1.9, Math.max(0.55, distance * 0.19)),
      (start.z + end.z) / 2,
    );
    const curve = new THREE.QuadraticBezierCurve3(start, control, end);
    return {
      glow: new THREE.TubeGeometry(curve, 64, 0.12, 8, false),
      cream: new THREE.TubeGeometry(curve, 64, 0.075, 8, false),
      core: new THREE.TubeGeometry(curve, 64, 0.028, 8, false),
    };
  }, [ticket]);

  useEffect(() => () => {
    geometries?.glow.dispose();
    geometries?.cream.dispose();
    geometries?.core.dispose();
  }, [geometries]);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const pulse = reducedMotion ? 1 : 1 + 0.025 * Math.sin(clock.elapsedTime * 5);
    group.current.scale.setScalar(pulse);
  });

  if (!geometries) return null;
  return (
    <group ref={group} renderOrder={20}>
      <mesh geometry={geometries.glow} renderOrder={20}>
        <meshBasicMaterial color="#ef4444" transparent opacity={0.14} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={geometries.cream} renderOrder={21}>
        <meshBasicMaterial color="#fef3c7" transparent opacity={0.65} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={geometries.core} renderOrder={22}>
        <meshBasicMaterial color="#e11d48" transparent opacity={0.95} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The camera distance at which the tray's four corners just fit the canvas, found by projecting them. */
function fitDistance(camera: THREE.PerspectiveCamera, aspect: number, corners = playableCorners): number {
  const probe = camera.clone();
  probe.aspect = aspect;
  probe.updateProjectionMatrix();
  const spill = (distance: number) => {
    probe.position.set(0, distance * Math.cos(POLAR), distance * Math.sin(POLAR));
    probe.lookAt(0, 0, 0);
    probe.updateMatrixWorld();
    return Math.max(...corners.map((corner) => {
      const p = corner.clone().project(probe);
      return Math.max(Math.abs(p.x), Math.abs(p.y));
    }));
  };
  let near = 1;
  let far = 200;
  for (let i = 0; i < 30; i++) {
    const mid = (near + far) / 2;
    if (spill(mid) > 0.97) near = mid;
    else far = mid;
  }
  return far;
}

/** Put the camera where the whole table fits the canvas, whatever its shape, and keep it there on resize. */
function CameraRig({ resetRef }: { resetRef: React.MutableRefObject<() => void> }) {
  const { camera, size } = useThree();
  // The controls register themselves with makeDefault; read them from the store so this reruns once they exist.
  const c = useThree((state) => state.controls) as OrbitControlsImpl | null;
  const home = useRef(new THREE.Vector3(0, 14, 8));
  const fitted = useRef<number | null>(null);
  // Until the player moves the camera, every resize simply re-frames the whole table.
  const moved = useRef(false);
  useEffect(() => {
    if (!c) return;
    // A click also starts and ends the controls; only a real change of view counts.
    const onEnd = () => {
      if (c.object.position.distanceTo(home.current) > 0.01 || c.target.lengthSq() > 0.0001) moved.current = true;
    };
    resetRef.current = () => {
      camera.position.copy(home.current);
      c.target.set(0, 0, 0);
      c.update();
      moved.current = false;
    };
    c.addEventListener('end', onEnd);
    return () => c.removeEventListener('end', onEnd);
  }, [c, camera, resetRef]);
  useEffect(() => {
    if (!c || size.width <= 0 || size.height <= 0) return;
    const distance = fitDistance(camera as THREE.PerspectiveCamera, size.width / size.height);
    const worldDistance = fitDistance(camera as THREE.PerspectiveCamera, size.width / size.height, worldCorners);
    c.minDistance = distance * 0.35;
    c.maxDistance = worldDistance * 1.02;
    home.current.set(0, distance * Math.cos(POLAR), distance * Math.sin(POLAR));
    if (!moved.current || fitted.current === null) {
      camera.position.copy(home.current);
      c.target.set(0, 0, 0);
      moved.current = false;
    } else {
      const ratio = camera.position.distanceTo(c.target) / fitted.current;
      const offset = camera.position.clone().sub(c.target);
      camera.position.copy(c.target).add(offset.setLength(THREE.MathUtils.clamp(distance * ratio, c.minDistance, c.maxDistance)));
    }
    c.update();
    fitted.current = distance;
  }, [camera, size.width, size.height, c]);
  return null;
}

/** The board as a 3D tabletop. Same props and moves as the 2D board. */
export default function Board3D({ view, claimable, stationCities, highlightCities, highlightTicket = null, lastClaim, colorOf, onRoute, onCity }: BoardProps) {
  const { t } = useI18n();
  const controls = useRef<OrbitControlsImpl>(null);
  const reset = useRef<() => void>(() => {});
  const clampPan = useCallback(() => {
    const c = controls.current;
    if (!c) return;
    const x = THREE.MathUtils.clamp(c.target.x, WORLD_LIMITS.x0, WORLD_LIMITS.x1);
    const z = THREE.MathUtils.clamp(c.target.z, WORLD_LIMITS.z0, WORLD_LIMITS.z1);
    const dx = x - c.target.x;
    const dz = z - c.target.z;
    if (dx === 0 && dz === 0) return;
    c.target.x = x;
    c.target.z = z;
    c.object.position.x += dx;
    c.object.position.z += dz;
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#2a1c13]" style={{ containerType: 'inline-size' }} data-testid="board" onContextMenu={(event) => event.preventDefault()}>
      <Canvas
        shadows
        flat
        dpr={[1, 2]}
        camera={{ fov: FOV, near: 0.3, far: 250, position: [0, 14, 8] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        aria-label={`${t('mapOfEurope')}, 3D`}
      >
        <color attach="background" args={['#246a8a']} />
        {/* Three's lights are physical: a top face gets (hemisphere + sun × cos) / π of its colour. These add up to about 1, so the board shows its true colours. */}
        <hemisphereLight args={['#fff1d6', '#3a2819', 1.5]} />
        {/* The sun, upper left, as on the 2D board. */}
        <directionalLight
          position={[-6, 12, -5]}
          intensity={2.0}
          color="#ffe8c4"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-28}
          shadow-camera-right={28}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
          shadow-camera-near={1}
          shadow-camera-far={80}
        />
        <Ocean />
        <Ambient />
        <Land />
        <Landmarks />
        <Routes routeOwners={view.routeOwners} claimable={claimable} lastClaim={lastClaim} colorOf={colorOf} onRoute={onRoute} />
        <TicketArc ticket={highlightTicket} />
        <Cities
          stationOwners={view.stationOwners}
          stationCities={stationCities}
          highlightCities={highlightCities}
          colorOf={colorOf}
          onCity={onCity}
        />
        <OrbitControls
          ref={controls}
          makeDefault
          enablePan
          screenSpacePanning={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={0.1}
          maxPolarAngle={1.0}
          minAzimuthAngle={-Math.PI / 6}
          maxAzimuthAngle={Math.PI / 6}
          rotateSpeed={0.6}
          mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }}
          touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }}
          onChange={clampPan}
        />
        <CameraRig resetRef={reset} />
      </Canvas>
      <button
        type="button"
        aria-label={t('resetView')}
        title={t('resetView')}
        onClick={() => reset.current()}
        className="absolute right-2 top-2 rounded-lg border border-amber-400/60 bg-[#2a1c13]/90 p-1.5 text-amber-200 hover:bg-slate-700"
      >
        <RotateCcw size={16} aria-hidden />
      </button>
    </div>
  );
}
