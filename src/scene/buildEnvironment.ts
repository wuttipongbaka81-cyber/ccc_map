import * as THREE from 'three';
import { createRoadTexture, createSoftShadowTexture } from './textures';

export interface EnvironmentBuildResult {
  streetLampBulbMat: THREE.MeshStandardMaterial;
  streetLights: THREE.PointLight[];
  carHeadlightMat: THREE.MeshStandardMaterial;
  cloudGroup: THREE.Group;
  starPoints: THREE.Points;
  starMaterial: THREE.PointsMaterial;
  songthaewGroup: THREE.Group;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

export function buildCampusEnvironment(
  scene: THREE.Scene,
  maxAnisotropy: number
): EnvironmentBuildResult {
  const disposables: EnvironmentBuildResult['disposables'] = {
    geometries: [],
    materials: [],
    textures: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  // 1. Extended outer Chiang Mai ground plane (no void edges!)
  const outerGroundGeo = trackGeo(new THREE.PlaneGeometry(420, 420));
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe7d0,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const outerGround = new THREE.Mesh(outerGroundGeo, outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // 2. Campus paved courtyard base (y = 0.015)
  const campusPadGeo = trackGeo(new THREE.BoxGeometry(66, 0.06, 48));
  const campusPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const campusPad = new THREE.Mesh(campusPadGeo, campusPadMat);
  campusPad.position.set(2, 0.0, -1);
  campusPad.receiveShadow = true;
  scene.add(campusPad);

  // 3. Green lawn courtyard (Front-Right inside campus, y >= 0.05 above pad)
  const lawnBorderGeo = trackGeo(new THREE.BoxGeometry(11.6, 0.14, 15.2));
  const lawnBorderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.05 })
  );
  const lawnBorder = new THREE.Mesh(lawnBorderGeo, lawnBorderMat);
  lawnBorder.position.set(8.8, 0.08, 12.2);
  lawnBorder.receiveShadow = true;
  scene.add(lawnBorder);

  const lawnGeo = trackGeo(new THREE.BoxGeometry(10.8, 0.12, 14.4));
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.position.set(8.8, 0.12, 12.2);
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Decorative plaza paving around flagpole in front of ED-TECH (y = 0.04)
  const plazaGeo = trackGeo(new THREE.CylinderGeometry(3.0, 3.0, 0.06, 24));
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78, metalness: 0.04 })
  );
  const plaza = new THREE.Mesh(plazaGeo, plazaMat);
  plaza.position.set(-15.0, 0.04, -4.5);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 4. Kochasan Road (ถนนคชสาร) along South front (+Z) + West side road
  const roadTex = createRoadTexture(maxAnisotropy);
  disposables.textures.push(roadTex);
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.84,
      metalness: 0.05,
    })
  );

  // Front road (Kochasan Rd)
  const frontRoadGeo = trackGeo(new THREE.BoxGeometry(120, 0.08, 7.2));
  const frontRoad = new THREE.Mesh(frontRoadGeo, roadMat);
  frontRoad.position.set(0, 0.01, 28.2);
  frontRoad.receiveShadow = true;
  scene.add(frontRoad);

  // West side road
  const westRoadGeo = trackGeo(new THREE.BoxGeometry(110, 0.08, 6.2));
  const westRoad = new THREE.Mesh(westRoadGeo, roadMat);
  westRoad.rotation.y = Math.PI / 2;
  westRoad.position.set(-34.2, 0.01, -4);
  westRoad.receiveShadow = true;
  scene.add(westRoad);

  // Sidewalk curb along front campus edge
  const sidewalkGeo = trackGeo(new THREE.BoxGeometry(72, 0.16, 2.4));
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82, metalness: 0.04 })
  );
  const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk.position.set(1, 0.08, 23.6);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  // Blue Chiang Mai Moat / Canal (คูน้ำ) south of Kochasan Road
  const canalBankGeo = trackGeo(new THREE.BoxGeometry(120, 0.25, 5.2));
  const canalBankMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82, metalness: 0.05 })
  );
  const canalBank = new THREE.Mesh(canalBankGeo, canalBankMat);
  canalBank.position.set(0, 0.06, 34.4);
  canalBank.receiveShadow = true;
  scene.add(canalBank);

  const canalWaterGeo = trackGeo(new THREE.BoxGeometry(120, 0.18, 3.8));
  const canalWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );
  const canalWater = new THREE.Mesh(canalWaterGeo, canalWaterMat);
  canalWater.position.set(0, 0.14, 34.4);
  scene.add(canalWater);

  // 5. Brick Perimeter Walls with Pillars (matching Image 1!)
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82, metalness: 0.03 })
  );
  const wallPostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72, metalness: 0.05 })
  );
  const wallSegGeo = trackGeo(new THREE.BoxGeometry(0.35, 1.35, 5.4));
  const wallPostGeo = trackGeo(new THREE.BoxGeometry(0.62, 1.75, 0.62));

  // West perimeter wall along X = -30.2
  for (let z = -22; z <= 20; z += 6) {
    const post = new THREE.Mesh(wallPostGeo, wallPostMat);
    post.position.set(-30.2, 0.875, z);
    post.castShadow = true;
    scene.add(post);

    if (z < 20) {
      const seg = new THREE.Mesh(wallSegGeo, brickMat);
      seg.position.set(-30.2, 0.675, z + 3);
      seg.castShadow = true;
      scene.add(seg);
    }
  }

  // Front perimeter fence segments on left & right of entrance gate
  const frontWallSegGeo = trackGeo(new THREE.BoxGeometry(5.2, 1.25, 0.35));
  for (const fx of [-27, -21, -15, -9, 13, 19, 25, 31]) {
    const seg = new THREE.Mesh(frontWallSegGeo, brickMat);
    seg.position.set(fx, 0.625, 22.8);
    seg.castShadow = true;
    scene.add(seg);

    const post = new THREE.Mesh(wallPostGeo, wallPostMat);
    post.position.set(fx + 2.8, 0.875, 22.8);
    post.castShadow = true;
    scene.add(post);
  }

  // 6. InstancedMesh Low-Poly Stylized Trees (>20 trees for smooth performance!)
  const treePositions: [number, number, number][] = [
    // Along West brick wall
    [-28.4, 0, 20.5],
    [-28.4, 0, 15.0],
    [-28.4, 0, 9.5],
    [-28.4, 0, 4.0],
    [-28.4, 0, -1.5],
    [-28.4, 0, -7.0],
    [-28.4, 0, -12.5],
    [-28.4, 0, -18.0],
    // Along Front Kochasan Road sidewalk
    [-24.5, 0, 24.4],
    [-16.5, 0, 24.4],
    [-10.5, 0, 24.4],
    [13.5, 0, 24.4],
    [20.5, 0, 24.4],
    [27.5, 0, 24.4],
    [33.5, 0, 24.4],
    // Courtyard & Campus accents
    [-12.5, 0, 4.2],
    [-12.5, 0, -9.2],
    [10.8, 0, 5.8],
    [12.8, 0, 18.2],
    [4.6, 0, 17.8],
    [22.0, 0, 19.5],
    [32.0, 0, 14.0],
    [32.0, 0, 4.0],
    [-38.5, 0, 16.0],
    [-38.5, 0, 2.0],
    [-38.5, 0, -14.0],
    [18.0, 0, -22.5],
    [-14.0, 0, -24.5],
    [2.0, 0, -24.5],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 7));
  trunkGeo.translate(0, 0.8, 0);
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9, metalness: 0.0 })
  );

  // Layered low-poly tree crown (combined faceted foliage)
  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.35, 1));
  crownGeo.translate(0, 2.55, 0);
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
      flatShading: true,
    })
  );

  const shadowTex = createSoftShadowTexture();
  disposables.textures.push(shadowTex);
  const contactShadowGeo = trackGeo(new THREE.PlaneGeometry(3.2, 3.2));
  contactShadowGeo.rotateX(-Math.PI / 2);
  contactShadowGeo.translate(0, 0.06, 0);
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );

  const count = treePositions.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, count);
  const shadowInst = new THREE.InstancedMesh(contactShadowGeo, contactShadowMat, count);

  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const greenPalette = [0x16a34a, 0x22c55e, 0x15803d, 0x4d7c0f, 0x65a30d];

  for (let i = 0; i < count; i++) {
    const [tx, ty, tz] = treePositions[i];
    const s = 0.85 + ((i * 37) % 30) / 100; // ±15% deterministic variation
    dummy.position.set(tx, ty, tz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.set(s, s * (0.95 + (i % 3) * 0.08), s);
    dummy.updateMatrix();

    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
    shadowInst.setMatrixAt(i, dummy.matrix);

    color.setHex(greenPalette[i % greenPalette.length]);
    crownInst.setColorAt(i, color);
  }

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  shadowInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  shadowInst.computeBoundingSphere();

  scene.add(shadowInst, trunkInst, crownInst);

  // 7. Street Lamps (เสาไฟถนนและไฟทางเดิน — สว่างขึ้นตอนกลางคืน!)
  const streetLampBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.25,
      metalness: 0.1,
      emissive: new THREE.Color(0xffd166),
      emissiveIntensity: 0.05,
    })
  );

  const lampPostMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 })
  );
  const lampPositions: [number, number, boolean][] = [
    [-26, 24.4, true],
    [-14, 24.4, false],
    [-4.5, 24.4, true],
    [7.5, 24.4, false],
    [18, 24.4, true],
    [29, 24.4, false],
    // Campus inner walkways
    [-12, 16, true],
    [-12, 3, false],
    [8.5, 3.8, true],
    [13.5, -13, false],
    [-13.5, -13, true],
  ];

  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8));
  const lampArmGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.08));
  const lampHeadGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const streetLights: THREE.PointLight[] = [];

  for (const [lx, lz, addRealLight] of lampPositions) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, 0, lz);

    const pole = new THREE.Mesh(lampPoleGeo, lampPostMat);
    pole.position.y = 1.8;
    pole.castShadow = true;
    lampGroup.add(pole);

    const arm = new THREE.Mesh(lampArmGeo, lampPostMat);
    arm.position.set(0, 3.55, 0.3);
    arm.rotation.y = Math.PI / 2;
    lampGroup.add(arm);

    const bulb = new THREE.Mesh(lampHeadGeo, streetLampBulbMat);
    bulb.position.set(0, 3.45, 0.6);
    lampGroup.add(bulb);

    if (addRealLight) {
      const pl = new THREE.PointLight(0xffcf70, 0, 18, 1.6);
      pl.position.set(0, 3.3, 0.6);
      lampGroup.add(pl);
      streetLights.push(pl);
    }

    scene.add(lampGroup);
  }

  // 8. Cute Low-Poly Chiang Mai Red Songthaew (รถแดง) on Kochasan Road!
  const carHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.2,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.1,
    })
  );
  const songthaewGroup = createSongthaewVehicle(disposables, carHeadlightMat);
  songthaewGroup.position.set(-18, 0.06, 29.6);
  scene.add(songthaewGroup);

  // 9. Fluffy Low-Poly Clouds for Daytime
  const cloudGroup = new THREE.Group();
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    })
  );
  const puffGeo = trackGeo(new THREE.IcosahedronGeometry(1.8, 1));
  const cloudCoords: [number, number, number, number][] = [
    [-28, 32, -32, 1.3],
    [16, 35, -36, 1.6],
    [38, 31, -10, 1.2],
    [-38, 33, 18, 1.4],
  ];
  for (const [cx, cy, cz, scale] of cloudCoords) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(scale);

    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(1.6, -0.3, 0.2);
    p2.scale.setScalar(0.78);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-1.5, -0.4, -0.2);
    p3.scale.setScalar(0.72);
    cg.add(p1, p2, p3);
    cloudGroup.add(cg);
  }
  scene.add(cloudGroup);

  // 10. Starry Sky Dome (Points) for Night Mode
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 135 + Math.random() * 25;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMaterial = trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.4,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
    })
  );
  const starPoints = new THREE.Points(starGeo, starMaterial);
  scene.add(starPoints);

  return {
    streetLampBulbMat,
    streetLights,
    carHeadlightMat,
    cloudGroup,
    starPoints,
    starMaterial,
    songthaewGroup,
    disposables,
  };
}

function createSongthaewVehicle(
  disposables: EnvironmentBuildResult['disposables'],
  headlightMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.25,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.15,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.15,
    metalness: 0.3,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.05,
  });
  disposables.materials.push(redMat, roofMat, glassMat, wheelMat);

  // Chassis + cab
  const cabGeo = new THREE.BoxGeometry(1.4, 1.0, 1.55);
  const backGeo = new THREE.BoxGeometry(2.3, 1.25, 1.6);
  const roofGeo = new THREE.BoxGeometry(2.4, 0.14, 1.66);
  const winGeo = new THREE.BoxGeometry(0.15, 0.45, 1.3);
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateX(Math.PI / 2);
  const hlGeo = new THREE.BoxGeometry(0.08, 0.2, 0.24);
  disposables.geometries.push(cabGeo, backGeo, roofGeo, winGeo, wheelGeo, hlGeo);

  const cab = new THREE.Mesh(cabGeo, redMat);
  cab.position.set(1.25, 0.72, 0);
  cab.castShadow = true;
  group.add(cab);

  const back = new THREE.Mesh(backGeo, redMat);
  back.position.set(-0.55, 0.85, 0);
  back.castShadow = true;
  group.add(back);

  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(-0.55, 1.54, 0);
  group.add(roof);

  const windshield = new THREE.Mesh(winGeo, glassMat);
  windshield.position.set(1.9, 0.92, 0);
  group.add(windshield);

  for (const wx of [-0.95, 1.25]) {
    for (const wz of [-0.82, 0.82]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.32, wz);
      group.add(w);
    }
  }

  for (const hz of [-0.5, 0.5]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(1.96, 0.52, hz);
    group.add(hl);
  }

  return group;
}
