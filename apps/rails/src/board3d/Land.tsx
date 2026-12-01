import { useMemo } from 'react';
import * as THREE from 'three';
import land from './europe-land.json';
import { LAND_BEVEL, LAND_DEPTH, Y, toWorld } from './coords';

const EDGE = '#2b1d12';

/** One Natural Earth country polygon: an extruded tile with a soft bevel and a dark outline on top. */
function CountryTile({ polygon, color }: { polygon: { ring: number[][]; holes: number[][][] }; color: string }) {
  const { geometry, outlines } = useMemo(() => {
    // The shape lies in the XY plane and is turned flat, so its y becomes the table's -z.
    const shape = new THREE.Shape(polygon.ring.map(([x, y]) => {
      const [wx, wz] = toWorld(x, y);
      return new THREE.Vector2(wx, -wz);
    }));
    for (const hole of polygon.holes) {
      shape.holes.push(new THREE.Path(hole.map(([x, y]) => {
        const [wx, wz] = toWorld(x, y);
        return new THREE.Vector2(wx, -wz);
      })));
    }
    const depth = LAND_DEPTH;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: LAND_BEVEL,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 1,
    });
    const top = depth + LAND_BEVEL + 0.001;
    const outlines = [polygon.ring, ...polygon.holes].map((ring) =>
      new THREE.BufferGeometry().setFromPoints(
        ring.map(([x, y]) => {
          const [wx, wz] = toWorld(x, y);
          return new THREE.Vector3(wx, -wz, top);
        }),
      ),
    );
    return { geometry, outlines };
  }, [polygon]);

  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, Y.sea, 0]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.85} metalness={0} />
      </mesh>
      {outlines.map((outline, i) => (
        <lineLoop key={i} geometry={outline}>
          <lineBasicMaterial color={EDGE} transparent opacity={0.7} />
        </lineLoop>
      ))}
    </group>
  );
}

/** The Natural Earth countries of the map, extruded from the projected coastline. */
export function Land() {
  return (
    <group>
      {land.countries.flatMap((country, i) =>
        country.polygons.map((polygon, j) => (
          <CountryTile
            key={`${i}-${j}`}
            polygon={polygon}
            color={country.fill}
          />
        )),
      )}
    </group>
  );
}
