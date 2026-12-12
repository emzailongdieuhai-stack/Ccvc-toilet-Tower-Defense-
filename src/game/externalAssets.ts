import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type ExternalModelKey = 'robot_guard' | 'soldier_guard' | 'cyber_helmet';

const EXTERNAL_MODEL_URLS: Record<ExternalModelKey, string> = {
  robot_guard:
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/RobotExpressive/RobotExpressive.glb',
  soldier_guard:
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/Soldier.glb',
  cyber_helmet:
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/models/gltf/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
};

interface CachedGltf {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const loader = new GLTFLoader();
THREE.Cache.enabled = true;

const modelCache = new Map<ExternalModelKey, CachedGltf>();
const pendingLoads = new Map<ExternalModelKey, Promise<CachedGltf | null>>();

function loadGltfWithTimeout(url: string, timeoutMs = 8000): Promise<CachedGltf | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    loader.load(
      url,
      (gltf) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ scene: gltf.scene, animations: gltf.animations || [] });
      },
      undefined,
      () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

export async function loadExternalModel(
  key: ExternalModelKey,
  targetHeight: number,
  enableShadows = false,
): Promise<{ group: THREE.Group; mixer: THREE.AnimationMixer | null } | null> {
  let cached = modelCache.get(key) || null;
  if (!cached) {
    let promise = pendingLoads.get(key);
    if (!promise) {
      promise = loadGltfWithTimeout(EXTERNAL_MODEL_URLS[key]);
      pendingLoads.set(key, promise);
    }
    cached = await promise;
    if (cached) {
      modelCache.set(key, cached);
    }
  }

  if (!cached) return null;

  const clone = cached.scene.clone(true);
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = enableShadows;
      m.receiveShadow = true;
    }
  });

  // Normalize bottom-center to y = 0 and scale to targetHeight
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const scale = size.y > 0.001 ? targetHeight / size.y : 1;
  clone.scale.setScalar(scale);

  const wrapper = new THREE.Group();
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  wrapper.add(clone);

  let mixer: THREE.AnimationMixer | null = null;
  if (cached.animations.length > 0) {
    mixer = new THREE.AnimationMixer(clone);
    const idleClip =
      cached.animations.find((c) => /idle|wave|walk/i.test(c.name)) || cached.animations[0];
    if (idleClip) {
      mixer.clipAction(idleClip).play();
    }
  }

  return { group: wrapper, mixer };
}
