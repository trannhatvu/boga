import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import land from './europe-land.json';

/** Board units in the generated map coordinate system per world unit. */
const UNIT = 100;
export const TABLE = land.table;
export const WORLD = land.world;
export const GEOMETRY = land.geometryBounds;
const CX = (TABLE.x0 + TABLE.x1) / 2;
const CY = (TABLE.y0 + TABLE.y1) / 2;

/** A board point (x right, y down) on the table (x right, z towards the viewer). */
export const toWorld = (x: number, y: number): [number, number] => [(x - CX) / UNIT, (y - CY) / UNIT];
export const worldLength = (boardLength: number) => boardLength / UNIT;
export const TABLE_SIZE = { width: (TABLE.x1 - TABLE.x0) / UNIT, depth: (TABLE.y1 - TABLE.y0) / UNIT };
export const WORLD_SIZE = { width: (WORLD.x1 - WORLD.x0) / UNIT, depth: (WORLD.y1 - WORLD.y0) / UNIT };
export const GEOMETRY_SIZE = { width: (GEOMETRY.x1 - GEOMETRY.x0) / UNIT, depth: (GEOMETRY.y1 - GEOMETRY.y0) / UNIT };

/** Heights of the layers, bottom to top. */
export const LAND_DEPTH = 0.06;
export const LAND_BEVEL = 0.012;
export const Y = {
  sea: 0,
  /** The top of a country tile, bevel included: where routes and cities stand. */
  land: LAND_DEPTH + LAND_BEVEL,
  slot: 0.085,
  piece: 0.09,
};

/** An angle on the 2D board (degrees, clockwise with y down) as a turn about the table's up axis. */
export const yawFromBoard = (angleDeg: number) => (-angleDeg * Math.PI) / 180;

export const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function easeOutBounce(x: number): number {
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
}

/** Drop a group onto the table with a bounce; it should rest at y=0 in its parent. */
export function useDrop(ref: React.RefObject<THREE.Object3D>, delay = 0, enabled = true, height = 0.9, duration = 0.7) {
  const start = useRef<number | null>(null);
  const done = useRef(!enabled);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g || done.current) return;
    if (start.current === null) start.current = clock.elapsedTime + delay;
    if (reducedMotion) {
      g.visible = true;
      g.position.y = 0;
      done.current = true;
      return;
    }
    const t = clock.elapsedTime - start.current;
    g.visible = t >= 0;
    const p = Math.min(1, Math.max(0, t / duration));
    g.position.y = height * (1 - easeOutBounce(p));
    if (p >= 1) done.current = true;
  });
}
