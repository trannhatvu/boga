import { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { appUrl } from '@boga/game-client';
import * as THREE from 'three';
import land from './europe-land.json';
import { Y, toWorld } from './coords';

type Landmark = {
  name: string;
  country: string;
  file: string;
  lon: number;
  lat: number;
  height: number;
  yaw: number;
  x: number;
  y: number;
};

function LandmarkModel({ landmark }: { landmark: Landmark }) {
  const url = appUrl(`/models/landmarks/${landmark.file}`);
  const { scene: source } = useGLTF(url) as { scene: THREE.Object3D };
  const model = useMemo(() => {
    const clone = source.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0.001) return clone;

    clone.scale.setScalar(landmark.height / size.y);
    clone.updateMatrixWorld(true);

    const normalized = new THREE.Box3().setFromObject(clone);
    const center = normalized.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, Y.land - normalized.min.y, -center.z);

    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [landmark, source]);

  const [x, z] = toWorld(landmark.x, landmark.y);
  return (
    <group position={[x, Y.sea, z]} rotation={[0, THREE.MathUtils.degToRad(landmark.yaw), 0]}>
      <primitive object={model} />
    </group>
  );
}

export function Landmarks() {
  return (
    <group>
      {(land.landmarks as Landmark[]).map((landmark) => (
        <Suspense key={landmark.name} fallback={null}>
          <LandmarkModel landmark={landmark} />
        </Suspense>
      ))}
    </group>
  );
}
