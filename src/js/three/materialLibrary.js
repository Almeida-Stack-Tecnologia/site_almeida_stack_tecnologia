import * as THREE from "three";

export function createMaterialLibrary() {
  return {
    obsidian: new THREE.MeshPhysicalMaterial({
      color: 0xe6e3dc,
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x9b9890,
      metalness: 0.85,
      roughness: 0.32,
    }),
    platinum: new THREE.MeshPhysicalMaterial({
      color: 0xf0ede6,
      metalness: 0.58,
      roughness: 0.22,
      clearcoat: 0.4,
    }),
    garnet: new THREE.MeshPhysicalMaterial({
      color: 0x7a0b1a,
      emissive: 0x1e0206,
      emissiveIntensity: 0.42,
      metalness: 0.28,
      roughness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
    ruby: new THREE.MeshPhysicalMaterial({
      color: 0xb51225,
      emissive: 0x2a0308,
      emissiveIntensity: 0.48,
      metalness: 0.22,
      roughness: 0.1,
      clearcoat: 0.95,
      clearcoatRoughness: 0.07,
    }),
  };
}

export function disposeMaterialLibrary(materials) {
  Object.values(materials).forEach((material) => material.dispose());
}
