import * as THREE from "three";

const C1A_SHAPES = {
  leftLeg: [
    [37, 11.5],
    [57, 11.5],
    [35.22, 58.07],
    [18, 87.5],
    [8, 73.5],
  ],
  crossbar: [
    [18, 87.5],
    [35.22, 58.07],
    [59.07, 45.51],
    [67.23, 61.59],
  ],
  rubyCrown: [
    [57, 11.5],
    [73.97, 43.5],
    [47.82, 31.13],
  ],
  midSlab: [
    [50.69, 36.55],
    [76.09, 47.49],
    [83.55, 61.56],
    [58.15, 50.62],
  ],
  botSlab: [
    [60.27, 54.61],
    [85.67, 65.56],
    [92, 76.5],
    [83, 88.5],
    [70.25, 65.94],
  ],
};

function toExtrudedMesh(points, depth, material, zOffset) {
  const scale = 0.044;
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => {
    const sx = (x - 50) * scale;
    const sy = -(y - 50) * scale;
    if (index === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.026,
    bevelThickness: 0.028,
  });
  geometry.translate(0, 0, -depth / 2 + zOffset);

  const mesh = new THREE.Mesh(geometry, material);
  return mesh;
}

export function createC1ASculpture(materials) {
  const group = new THREE.Group();

  const parts = [
    { name: "leftLeg", pts: C1A_SHAPES.leftLeg, depth: 0.42, mat: materials.obsidian, z: 0.0 },
    { name: "crossbar", pts: C1A_SHAPES.crossbar, depth: 0.3, mat: materials.titanium, z: -0.14 },
    { name: "botSlab", pts: C1A_SHAPES.botSlab, depth: 0.36, mat: materials.platinum, z: 0.03 },
    { name: "midSlab", pts: C1A_SHAPES.midSlab, depth: 0.38, mat: materials.garnet, z: 0.09 },
    { name: "rubyCrown", pts: C1A_SHAPES.rubyCrown, depth: 0.4, mat: materials.ruby, z: 0.15 },
  ];

  const layerMap = {};
  for (const part of parts) {
    const mesh = toExtrudedMesh(part.pts, part.depth, part.mat, part.z);
    mesh.name = part.name;
    mesh.userData.baseZ = part.z;
    group.add(mesh);
    layerMap[part.name] = mesh;
  }

  return { group, layerMap };
}
