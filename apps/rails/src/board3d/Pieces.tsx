import { useMemo } from 'react';
import { appUrl } from '@boga/game-client';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export type PieceModel = 'red-wagon' | 'blue-wagon' | 'station' | 'locomotive';

const MODEL_URLS: Record<PieceModel, string> = {
  'red-wagon': appUrl('/models/red-wagon.glb'),
  'blue-wagon': appUrl('/models/blue-wagon.glb'),
  station: appUrl('/models/station.glb'),
  locomotive: appUrl('/models/locomotive.glb'),
};

export function usePieceModel(model: PieceModel) {
  const { scene: source } = useGLTF(MODEL_URLS[model]) as { scene: THREE.Object3D };
  return useMemo(() => {
    const clone = source.clone(true);
    clone.updateMatrixWorld(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [model, source]);
}

export function NormalizedPiece({
  model,
  height,
  position,
  rotation,
  visible = true,
  tint,
}: {
  model: PieceModel;
  height: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  visible?: boolean;
  tint?: string;
}) {
  const modelObject = usePieceModel(model);
  const normalized = useMemo(() => {
    const clone = modelObject.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0.001) return clone;
    clone.scale.setScalar(height / size.y);
    clone.updateMatrixWorld(true);
    const normalizedBox = new THREE.Box3().setFromObject(clone);
    const center = normalizedBox.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -normalizedBox.min.y, -center.z);
    if (tint) {
      clone.traverse((object) => {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          object.material = object.material.clone();
          object.material.color.set(tint);
        }
      });
    }
    return clone;
  }, [height, modelObject, tint]);

  return (
    <group position={position} rotation={rotation}>
      <primitive object={normalized} visible={visible} />
    </group>
  );
}

for (const url of Object.values(MODEL_URLS)) useGLTF.preload(url);
