import * as THREE from 'three';
import { createCollegeSignTexture, createCourtTexture, createThaiFlagTexture } from './textures';

export interface CampusBuildContext {
  warmWindowMat: THREE.MeshStandardMaterial;
  coolWindowMat: THREE.MeshStandardMaterial;
  domeSpotLightMat: THREE.MeshStandardMaterial;
  signSpotMat: THREE.MeshStandardMaterial;
  nightPointLights: THREE.PointLight[];
  clickableRoots: THREE.Object3D[];
  flagMesh: THREE.Mesh | null;
  flagBasePositions: Float32Array | null;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

function registerGeo<T extends THREE.BufferGeometry>(ctx: CampusBuildContext, geo: T): T {
  ctx.disposables.geometries.push(geo);
  return geo;
}

function registerMat<T extends THREE.Material>(ctx: CampusBuildContext, mat: T): T {
  ctx.disposables.materials.push(mat);
  return mat;
}

/**
 * Creates a faceted low-poly hipped roof mesh with rectangular footprint.
 */
function createHippedRoof(
  ctx: CampusBuildContext,
  width: number,
  depth: number,
  height: number,
  color: number,
  ridgeShrink = 0.45
): THREE.Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const rw = Math.max(0.2, hw - Math.min(hw * 0.6, hd * ridgeShrink));
  const rd = Math.max(0.2, hd - Math.min(hd * 0.6, hw * ridgeShrink));

  // If width >= depth, ridge runs along X; else along Z
  const topHW = width >= depth ? rw : 0.12;
  const topHD = depth > width ? rd : 0.12;

  // Build 4 trapezoid/triangle faces + bottom cap using indexed BufferGeometry
  const positions = new Float32Array([
    // Bottom 4 corners (0..3)
    -hw, 0, hd,
    hw, 0, hd,
    hw, 0, -hd,
    -hw, 0, -hd,
    // Top ridge 4 corners (4..7)
    -topHW, height, topHD,
    topHW, height, topHD,
    topHW, height, -topHD,
    -topHW, height, -topHD,
  ]);

  const indices = [
    // Front (+Z)
    0, 1, 5, 0, 5, 4,
    // Right (+X)
    1, 2, 6, 1, 6, 5,
    // Back (-Z)
    2, 3, 7, 2, 7, 6,
    // Left (-X)
    3, 0, 4, 3, 4, 7,
    // Top cap (tiny ridge face)
    4, 5, 6, 4, 6, 7,
    // Bottom overhang face
    0, 3, 2, 0, 2, 1,
  ];

  const nonIndexed = new THREE.BufferGeometry();
  nonIndexed.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  nonIndexed.setIndex(indices);
  const flatGeo = nonIndexed.toNonIndexed();
  nonIndexed.dispose();
  flatGeo.computeVertexNormals();
  registerGeo(ctx, flatGeo);

  const roofMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.42,
      metalness: 0.08,
      flatShading: true,
    })
  );

  const mesh = new THREE.Mesh(flatGeo, roofMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function tagBuildingGroup(ctx: CampusBuildContext, group: THREE.Group, buildingId: string) {
  group.userData.buildingId = buildingId;
  group.traverse((obj) => {
    obj.userData.buildingId = buildingId;
  });
  ctx.clickableRoots.push(group);
}

/**
 * Helper to create a multi-part low-poly academic/office building.
 */
function createAcademicBuilding(
  ctx: CampusBuildContext,
  opts: {
    id: string;
    width: number;
    depth: number;
    floors: number;
    floorHeight: number;
    roofColor: number;
    roofHeight: number;
    wallColor: number;
    trimColor: number;
    windowMat: THREE.MeshStandardMaterial;
    hasFrontColonnade?: boolean;
    hasSolarPanels?: boolean;
    rotationY?: number;
  }
): THREE.Group {
  const group = new THREE.Group();
  const totalWallH = opts.floors * opts.floorHeight;

  const wallMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color: opts.wallColor,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const trimMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color: opts.trimColor,
      roughness: 0.65,
      metalness: 0.08,
    })
  );

  const frameMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.35,
    })
  );

  // 1. Plinth base
  const plinthGeo = registerGeo(ctx, new THREE.BoxGeometry(opts.width + 0.8, 0.35, opts.depth + 0.8));
  const plinth = new THREE.Mesh(plinthGeo, trimMat);
  plinth.position.y = 0.175;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Main building body
  const bodyGeo = registerGeo(ctx, new THREE.BoxGeometry(opts.width, totalWallH, opts.depth));
  const body = new THREE.Mesh(bodyGeo, wallMat);
  body.position.y = 0.35 + totalWallH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 3. Floor band moldings
  for (let f = 1; f <= opts.floors; f++) {
    const bandGeo = registerGeo(
      ctx,
      new THREE.BoxGeometry(opts.width + 0.28, 0.18, opts.depth + 0.28)
    );
    const band = new THREE.Mesh(bandGeo, trimMat);
    band.position.y = 0.35 + f * opts.floorHeight - 0.09;
    band.castShadow = true;
    group.add(band);
  }

  // 4. Hipped roof with overhang
  const roof = createHippedRoof(
    ctx,
    opts.width + 1.4,
    opts.depth + 1.4,
    opts.roofHeight,
    opts.roofColor
  );
  roof.position.y = 0.35 + totalWallH;
  group.add(roof);

  // 5. Window bays along front and back
  const winCountX = Math.max(3, Math.floor(opts.width / 2.3));
  const spacingX = (opts.width - 1.4) / Math.max(1, winCountX - 1);
  const winGeo = registerGeo(ctx, new THREE.BoxGeometry(1.15, opts.floorHeight * 0.48, 0.12));
  const sillGeo = registerGeo(ctx, new THREE.BoxGeometry(1.3, 0.12, 0.22));

  for (let f = 0; f < opts.floors; f++) {
    const wy = 0.35 + f * opts.floorHeight + opts.floorHeight * 0.54;
    for (let i = 0; i < winCountX; i++) {
      const wx = -((winCountX - 1) * spacingX) / 2 + i * spacingX;

      // Front window
      const winF = new THREE.Mesh(winGeo, opts.windowMat);
      winF.position.set(wx, wy, opts.depth / 2 + 0.04);
      group.add(winF);

      const sillF = new THREE.Mesh(sillGeo, frameMat);
      sillF.position.set(wx, wy - opts.floorHeight * 0.26, opts.depth / 2 + 0.06);
      group.add(sillF);

      // Back window
      const winB = new THREE.Mesh(winGeo, opts.windowMat);
      winB.position.set(wx, wy, -opts.depth / 2 - 0.04);
      group.add(winB);
    }
  }

  // Side windows
  const winCountZ = Math.max(2, Math.floor(opts.depth / 2.6));
  const spacingZ = (opts.depth - 1.4) / Math.max(1, winCountZ - 1);
  const sideWinGeo = registerGeo(ctx, new THREE.BoxGeometry(0.12, opts.floorHeight * 0.48, 1.1));
  for (let f = 0; f < opts.floors; f++) {
    const wy = 0.35 + f * opts.floorHeight + opts.floorHeight * 0.54;
    for (let i = 0; i < winCountZ; i++) {
      const wz = -((winCountZ - 1) * spacingZ) / 2 + i * spacingZ;
      const winL = new THREE.Mesh(sideWinGeo, opts.windowMat);
      winL.position.set(-opts.width / 2 - 0.04, wy, wz);
      group.add(winL);

      const winR = new THREE.Mesh(sideWinGeo, opts.windowMat);
      winR.position.set(opts.width / 2 + 0.04, wy, wz);
      group.add(winR);
    }
  }

  // 6. Optional front colonnade pillars & corridor overhang (matches image 1 buildings!)
  if (opts.hasFrontColonnade) {
    const colCount = Math.max(4, Math.floor(opts.width / 2.4));
    const colSpacing = (opts.width - 1.0) / (colCount - 1);
    const colGeo = registerGeo(ctx, new THREE.BoxGeometry(0.32, totalWallH, 0.32));
    for (let i = 0; i < colCount; i++) {
      const cx = -((colCount - 1) * colSpacing) / 2 + i * colSpacing;
      const col = new THREE.Mesh(colGeo, wallMat);
      col.position.set(cx, 0.35 + totalWallH / 2, opts.depth / 2 + 0.65);
      col.castShadow = true;
      group.add(col);
    }
    const canopyGeo = registerGeo(ctx, new THREE.BoxGeometry(opts.width + 0.5, 0.22, 0.95));
    const canopy = new THREE.Mesh(canopyGeo, trimMat);
    canopy.position.set(0, 0.35 + opts.floorHeight, opts.depth / 2 + 0.45);
    canopy.castShadow = true;
    group.add(canopy);
  }

  // 7. Front entrance glass doorway & steps
  const doorGeo = registerGeo(ctx, new THREE.BoxGeometry(1.9, opts.floorHeight * 0.72, 0.16));
  const doorMesh = new THREE.Mesh(doorGeo, opts.windowMat);
  doorMesh.position.set(0, 0.35 + opts.floorHeight * 0.36, opts.depth / 2 + 0.06);
  group.add(doorMesh);

  const stepGeo = registerGeo(ctx, new THREE.BoxGeometry(2.6, 0.22, 0.9));
  const stepMesh = new THREE.Mesh(stepGeo, trimMat);
  stepMesh.position.set(0, 0.11, opts.depth / 2 + 0.6);
  stepMesh.receiveShadow = true;
  group.add(stepMesh);

  // 8. Optional rooftop solar panels for ED-TECH
  if (opts.hasSolarPanels) {
    const solarMat = registerMat(
      ctx,
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.2,
        metalness: 0.8,
      })
    );
    const panelGeo = registerGeo(ctx, new THREE.BoxGeometry(2.1, 0.08, 1.3));
    for (let i = -1; i <= 1; i++) {
      const panel = new THREE.Mesh(panelGeo, solarMat);
      panel.position.set(i * 2.5, 0.35 + totalWallH + opts.roofHeight * 0.52, opts.depth * 0.2);
      panel.rotation.x = 0.42;
      panel.castShadow = true;
      group.add(panel);
    }
  }

  if (opts.rotationY) {
    group.rotation.y = opts.rotationY;
  }

  tagBuildingGroup(ctx, group, opts.id);
  return group;
}

export function buildAllCampusBuildings(
  parentScene: THREE.Scene,
  maxAnisotropy: number
): CampusBuildContext {
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    roughness: 0.16,
    metalness: 0.25,
    emissive: new THREE.Color(0xffca63),
    emissiveIntensity: 0.04,
  });

  const coolWindowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.35,
    emissive: new THREE.Color(0x93c5fd),
    emissiveIntensity: 0.05,
  });

  const domeSpotLightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.2,
    metalness: 0.3,
    emissive: new THREE.Color(0xfff1c9),
    emissiveIntensity: 0.1,
  });

  const signSpotMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.25,
    metalness: 0.2,
    emissive: new THREE.Color(0xfde68a),
    emissiveIntensity: 0.1,
  });

  const ctx: CampusBuildContext = {
    warmWindowMat,
    coolWindowMat,
    domeSpotLightMat,
    signSpotMat,
    nightPointLights: [],
    clickableRoots: [],
    flagMesh: null,
    flagBasePositions: null,
    disposables: {
      geometries: [],
      materials: [warmWindowMat, coolWindowMat, domeSpotLightMat, signSpotMat],
      textures: [],
    },
  };

  // =========================================================================
  // 1. MAIN 3-STORY BLUE ROOF BUILDING (อาคารจันทร) - Center Back (-Z)
  // =========================================================================
  const mainBlue = createAcademicBuilding(ctx, {
    id: 'main_blue',
    width: 34,
    depth: 6.8,
    floors: 3,
    floorHeight: 2.35,
    roofColor: 0x1d4ed8,
    roofHeight: 2.8,
    wallColor: 0xf8fafc,
    trimColor: 0xdbeafe,
    windowMat: warmWindowMat,
    hasFrontColonnade: true,
  });
  mainBlue.position.set(-2, 0, -18.5);
  parentScene.add(mainBlue);

  // =========================================================================
  // 2. ADMIN BUILDING (อาคารอำนวยการ) - West Front (-X, +Z)
  // =========================================================================
  const adminBuilding = createAcademicBuilding(ctx, {
    id: 'admin',
    width: 13.5,
    depth: 6.4,
    floors: 2,
    floorHeight: 2.5,
    roofColor: 0xf59e0b,
    roofHeight: 2.6,
    wallColor: 0xfffbeb,
    trimColor: 0xfde68a,
    windowMat: warmWindowMat,
    hasFrontColonnade: true,
    rotationY: Math.PI / 2,
  });
  adminBuilding.position.set(-22.0, 0, 11);
  parentScene.add(adminBuilding);

  // =========================================================================
  // 3. ED-TECH BUILDING (อาคาร ED-TECH) - West Mid (-X, -Z)
  // =========================================================================
  const edtechBuilding = createAcademicBuilding(ctx, {
    id: 'edtech',
    width: 12.2,
    depth: 6.2,
    floors: 2,
    floorHeight: 2.45,
    roofColor: 0xea580c,
    roofHeight: 2.45,
    wallColor: 0xf8fafc,
    trimColor: 0xfed7aa,
    windowMat: coolWindowMat,
    hasFrontColonnade: true,
    hasSolarPanels: true,
    rotationY: Math.PI / 2,
  });
  edtechBuilding.position.set(-22.0, 0, -4.5);
  parentScene.add(edtechBuilding);

  // Cute front-left corner Sala next to Admin Building (from Image 1!)
  const cornerSala = createSalaPavilion(ctx, 0xea580c);
  cornerSala.position.set(-22.0, 0, 20);
  parentScene.add(cornerSala);

  // =========================================================================
  // 4. SOMBOON BUILDING (อาคารสมบูรณ์) - East Front (+X, +Z)
  // =========================================================================
  const somboonBuilding = createAcademicBuilding(ctx, {
    id: 'somboon',
    width: 11.5,
    depth: 6.2,
    floors: 2,
    floorHeight: 2.45,
    roofColor: 0xf59e0b,
    roofHeight: 2.4,
    wallColor: 0xfefce8,
    trimColor: 0xfef08a,
    windowMat: warmWindowMat,
    hasFrontColonnade: true,
    rotationY: -Math.PI / 2,
  });
  somboonBuilding.position.set(18.5, 0, 12);
  parentScene.add(somboonBuilding);

  // =========================================================================
  // 5. MORAKOT BUILDING (อาคารมรกต) - East Mid (+X)
  // =========================================================================
  const morakotBuilding = createAcademicBuilding(ctx, {
    id: 'morakot',
    width: 14.2,
    depth: 6.4,
    floors: 2,
    floorHeight: 2.45,
    roofColor: 0xdc2626,
    roofHeight: 2.6,
    wallColor: 0xfafafa,
    trimColor: 0xfecaca,
    windowMat: warmWindowMat,
    hasFrontColonnade: true,
    rotationY: -Math.PI / 2,
  });
  morakotBuilding.position.set(16.5, 0, -4);
  parentScene.add(morakotBuilding);

  // =========================================================================
  // 6. CAFETERIA BUILDING (อาคารโรงอาหาร) - Far East (+X)
  // =========================================================================
  const cafeteria = createCafeteriaBuilding(ctx);
  cafeteria.position.set(26.8, 0, -4);
  parentScene.add(cafeteria);

  // =========================================================================
  // 7. COVERED BASKETBALL DOME (สนามบาส) - Center
  // =========================================================================
  const dome = createBasketballDome(ctx, maxAnisotropy);
  dome.position.set(-2, 0, -2.5);
  parentScene.add(dome);

  // =========================================================================
  // 8. NATIONAL FLAGPOLE PLAZA (เสาธงชาติ) - In Front of ED-TECH Building
  // =========================================================================
  const flagpoleGroup = createFlagpolePlaza(ctx, maxAnisotropy);
  flagpoleGroup.position.set(-15.0, 0, -4.5);
  flagpoleGroup.scale.set(0.84, 0.92, 0.84);
  parentScene.add(flagpoleGroup);

  // =========================================================================
  // 9. FRONT GATE & COLLEGE SIGN (ประตูหน้า & ป้ายชื่อวิทยาลัย) - South
  // =========================================================================
  const gateGroup = createFrontGateAndSign(ctx, maxAnisotropy);
  gateGroup.position.set(-2, 0, 22.8);
  parentScene.add(gateGroup);

  // =========================================================================
  // 10. GREEN COURTYARD WITH 2 BLUE TENTS, POND & SALA (From Image 1 & 2)
  // =========================================================================
  const courtyard = createGreenCourtyardProps(ctx);
  courtyard.position.set(8.8, 0, 12);
  parentScene.add(courtyard);

  return ctx;
}

function createCafeteriaBuilding(ctx: CampusBuildContext): THREE.Group {
  const group = new THREE.Group();
  const width = 6.6;
  const depth = 15.8;
  const roofH = 2.5;
  const pillarH = 4.0;

  const floorMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78, metalness: 0.05 })
  );
  const pillarMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7, metalness: 0.05 })
  );
  const counterMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.55, metalness: 0.1 })
  );
  const tableTopMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.1 })
  );
  const benchMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.6, metalness: 0.05 })
  );

  // Base floor
  const slabGeo = registerGeo(ctx, new THREE.BoxGeometry(width + 0.8, 0.32, depth + 0.8));
  const slab = new THREE.Mesh(slabGeo, floorMat);
  slab.position.y = 0.16;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  // Open-air colonnade pillars
  const pillarGeo = registerGeo(ctx, new THREE.BoxGeometry(0.42, pillarH, 0.42));
  for (let iz = -3; iz <= 3; iz++) {
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(sx * (width / 2 - 0.35), 0.32 + pillarH / 2, iz * 2.3);
      p.castShadow = true;
      group.add(p);
    }
  }

  // Lime-green hipped roof (matching Image 1!)
  const roof = createHippedRoof(ctx, width + 1.6, depth + 1.4, roofH, 0x84cc16);
  roof.position.y = 0.32 + pillarH;
  group.add(roof);

  // Food stall counters along the outer (+X) side
  const stallGeo = registerGeo(ctx, new THREE.BoxGeometry(1.2, 1.3, depth - 2.4));
  const stall = new THREE.Mesh(stallGeo, counterMat);
  stall.position.set(width / 2 - 1.1, 0.32 + 0.65, 0);
  stall.castShadow = true;
  group.add(stall);

  // Back wall behind food stalls
  const wallGeo = registerGeo(ctx, new THREE.BoxGeometry(0.28, pillarH * 0.88, depth - 1.2));
  const wall = new THREE.Mesh(wallGeo, pillarMat);
  wall.position.set(width / 2 - 0.25, 0.32 + pillarH * 0.44, 0);
  wall.castShadow = true;
  group.add(wall);

  // Cute dining tables inside
  const tTopGeo = registerGeo(ctx, new THREE.BoxGeometry(1.1, 0.1, 1.8));
  const tBenchGeo = registerGeo(ctx, new THREE.BoxGeometry(0.32, 0.35, 1.8));
  for (let row = -2; row <= 2; row++) {
    const tz = row * 2.5;
    const tx = -0.8;
    const table = new THREE.Mesh(tTopGeo, tableTopMat);
    table.position.set(tx, 0.98, tz);
    group.add(table);

    const b1 = new THREE.Mesh(tBenchGeo, benchMat);
    b1.position.set(tx - 0.72, 0.5, tz);
    group.add(b1);

    const b2 = new THREE.Mesh(tBenchGeo, benchMat);
    b2.position.set(tx + 0.72, 0.5, tz);
    group.add(b2);
  }

  // Warm pendant lights inside cafeteria (glow at night)
  const lampGeo = registerGeo(ctx, new THREE.SphereGeometry(0.24, 10, 8));
  for (const lz of [-4, 0, 4]) {
    const bulb = new THREE.Mesh(lampGeo, ctx.warmWindowMat);
    bulb.position.set(-0.5, 0.32 + pillarH - 0.45, lz);
    group.add(bulb);
  }

  const canteenLight = new THREE.PointLight(0xffcf70, 0, 18, 1.6);
  canteenLight.position.set(26.8, 3.6, -4);
  ctx.nightPointLights.push(canteenLight);
  group.add(canteenLight);
  canteenLight.position.set(-0.5, 3.6, 0);

  tagBuildingGroup(ctx, group, 'cafeteria');
  return group;
}

function createBasketballDome(
  ctx: CampusBuildContext,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();
  const courtW = 18.6;
  const courtD = 12.2;

  // 1. Concrete deck
  const deckGeo = registerGeo(ctx, new THREE.BoxGeometry(courtW + 1.4, 0.24, courtD + 1.4));
  const deckMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.05 })
  );
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.12;
  deck.receiveShadow = true;
  group.add(deck);

  // 2. Painted green basketball/futsal court surface (Y >= 0.02 above deck, polygonOffset)
  const courtTex = createCourtTexture(maxAnisotropy);
  ctx.disposables.textures.push(courtTex);
  const courtGeo = registerGeo(ctx, new THREE.PlaneGeometry(courtW, courtD));
  const courtMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      map: courtTex,
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const court = new THREE.Mesh(courtGeo, courtMat);
  court.rotation.x = -Math.PI / 2;
  court.position.y = 0.26;
  court.receiveShadow = true;
  group.add(court);

  // 3. White steel support columns & curved truss arches
  const steelMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.7 })
  );
  const postGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.18, 0.2, 4.4, 8));
  for (let i = -2; i <= 2; i++) {
    const px = i * 4.4;
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(px, 2.2, sz * (courtD / 2 + 0.35));
      post.castShadow = true;
      group.add(post);
    }
  }

  // 4. Curved barrel-vaulted dome roof (pale sky-blue metal, matching Image 1!)
  const archRadius = courtD / 2 + 0.8;
  const domeLen = courtW + 1.4;
  const archShape = new THREE.Shape();
  const segments = 16;
  const outerR = archRadius + 0.25;
  const innerR = archRadius;
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 0.72 + Math.PI * 0.14;
    const x = Math.cos(angle) * outerR;
    const y = Math.sin(angle) * outerR * 0.58;
    if (i === 0) archShape.moveTo(x, y);
    else archShape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const angle = (i / segments) * Math.PI * 0.72 + Math.PI * 0.14;
    const x = Math.cos(angle) * innerR;
    const y = Math.sin(angle) * innerR * 0.58;
    archShape.lineTo(x, y);
  }
  archShape.closePath();

  const domeGeo = registerGeo(
    ctx,
    new THREE.ExtrudeGeometry(archShape, {
      depth: domeLen,
      bevelEnabled: false,
      curveSegments: 12,
    })
  );
  domeGeo.center();
  domeGeo.rotateY(Math.PI / 2);

  const domeMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0xbfe0ff,
      roughness: 0.36,
      metalness: 0.38,
      flatShading: true,
    })
  );
  const domeRoof = new THREE.Mesh(domeGeo, domeMat);
  domeRoof.position.y = 5.45;
  domeRoof.castShadow = true;
  domeRoof.receiveShadow = true;
  group.add(domeRoof);

  // Dark blue oval "สนามบาส" fascia emblem on the front arch (matching Image 1!)
  const fasciaGeo = registerGeo(ctx, new THREE.BoxGeometry(4.8, 0.75, 0.24));
  const fasciaMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, metalness: 0.2 })
  );
  const fascia = new THREE.Mesh(fasciaGeo, fasciaMat);
  fascia.position.set(0, 5.2, courtD / 2 + 0.45);
  group.add(fascia);

  // 5. Basketball hoops at both ends
  const hoopPoleMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
  );
  const boardMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.1 })
  );
  const rimMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.5 })
  );

  for (const dir of [-1, 1]) {
    const poleGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.1, 0.12, 3.0, 8));
    const pole = new THREE.Mesh(poleGeo, hoopPoleMat);
    pole.position.set(dir * (courtW / 2 - 0.6), 1.75, 0);
    group.add(pole);

    const boardGeo = registerGeo(ctx, new THREE.BoxGeometry(0.12, 1.0, 1.5));
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(dir * (courtW / 2 - 1.05), 3.15, 0);
    group.add(board);

    const rimGeo = registerGeo(ctx, new THREE.TorusGeometry(0.28, 0.04, 6, 12));
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(dir * (courtW / 2 - 1.38), 2.9, 0);
    group.add(rim);
  }

  // 6. Overhead dome spotlights (turn on at night!)
  const fixtureGeo = registerGeo(ctx, new THREE.BoxGeometry(0.8, 0.16, 0.4));
  for (const sx of [-4.5, 4.5]) {
    const fix = new THREE.Mesh(fixtureGeo, ctx.domeSpotLightMat);
    fix.position.set(sx, 6.2, 0);
    group.add(fix);
  }
  const domeLight = new THREE.PointLight(0xfff5d6, 0, 26, 1.4);
  domeLight.position.set(0, 5.5, 0);
  ctx.nightPointLights.push(domeLight);
  group.add(domeLight);

  tagBuildingGroup(ctx, group, 'basketball_dome');
  return group;
}

function createFlagpolePlaza(
  ctx: CampusBuildContext,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68, metalness: 0.05 })
  );
  const trimMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5, metalness: 0.1 })
  );
  const poleMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 })
  );
  const goldMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.9 })
  );

  // 1. Stepped octagonal pedestal (3 tiers)
  const tier1Geo = registerGeo(ctx, new THREE.CylinderGeometry(2.6, 2.8, 0.28, 8));
  const tier1 = new THREE.Mesh(tier1Geo, stoneMat);
  tier1.position.y = 0.14;
  tier1.receiveShadow = true;
  tier1.castShadow = true;
  group.add(tier1);

  const tier2Geo = registerGeo(ctx, new THREE.CylinderGeometry(1.75, 1.9, 0.34, 8));
  const tier2 = new THREE.Mesh(tier2Geo, trimMat);
  tier2.position.y = 0.45;
  tier2.receiveShadow = true;
  tier2.castShadow = true;
  group.add(tier2);

  const tier3Geo = registerGeo(ctx, new THREE.CylinderGeometry(1.0, 1.15, 0.45, 8));
  const tier3 = new THREE.Mesh(tier3Geo, stoneMat);
  tier3.position.y = 0.84;
  tier3.castShadow = true;
  group.add(tier3);

  // 2. Tall brushed steel flagpole
  const poleGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.08, 0.13, 9.2, 10));
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 1.0 + 4.6;
  pole.castShadow = true;
  group.add(pole);

  // 3. Golden finial sphere
  const finialGeo = registerGeo(ctx, new THREE.SphereGeometry(0.24, 12, 10));
  const finial = new THREE.Mesh(finialGeo, goldMat);
  finial.position.y = 10.35;
  group.add(finial);

  // 4. Waving Thai flag mesh (high segments along X for smooth wave)
  const flagTex = createThaiFlagTexture(maxAnisotropy);
  ctx.disposables.textures.push(flagTex);
  const flagGeo = registerGeo(ctx, new THREE.PlaneGeometry(2.8, 1.75, 14, 4));
  const flagMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(1.45, 9.2, 0);
  flagMesh.castShadow = true;
  group.add(flagMesh);

  ctx.flagMesh = flagMesh;
  ctx.flagBasePositions = new Float32Array(
    (flagGeo.attributes.position as THREE.BufferAttribute).array
  );

  // Warm ceremonial uplight at night
  const uplight = new THREE.PointLight(0xffe7a8, 0, 14, 1.5);
  uplight.position.set(0, 2.2, 1.2);
  ctx.nightPointLights.push(uplight);
  group.add(uplight);

  tagBuildingGroup(ctx, group, 'flagpole');
  return group;
}

function createFrontGateAndSign(
  ctx: CampusBuildContext,
  maxAnisotropy: number
): THREE.Group {
  const group = new THREE.Group();

  const pillarMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.05 })
  );
  const maroonMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x6b211b, roughness: 0.55, metalness: 0.08 })
  );
  const goldMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 })
  );
  const hedgeMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88, metalness: 0.02, flatShading: true })
  );

  // 1. Driveway gate pillars (left & right of the open entrance)
  const bigPillarGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.55, 0.6, 3.8, 12));
  const capGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.68, 0.62, 0.28, 12));
  for (const px of [-3.6, 1.4]) {
    const p = new THREE.Mesh(bigPillarGeo, pillarMat);
    p.position.set(px, 1.9, 0);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);

    const cap = new THREE.Mesh(capGeo, pillarMat);
    cap.position.set(px, 3.9, 0);
    group.add(cap);
  }

  // 2. Iconic Stepped College Sign Wall (right of entrance gate, facing South +Z!)
  const signWallGroup = new THREE.Group();
  signWallGroup.position.set(6.2, 0, 0.3);

  // Base planter
  const planterGeo = registerGeo(ctx, new THREE.BoxGeometry(8.8, 0.45, 1.1));
  const planter = new THREE.Mesh(planterGeo, maroonMat);
  planter.position.y = 0.225;
  planter.castShadow = true;
  signWallGroup.add(planter);

  // Stepped sign wall body
  const wallGeo = registerGeo(ctx, new THREE.BoxGeometry(8.2, 2.75, 0.55));
  const wall = new THREE.Mesh(wallGeo, maroonMat);
  wall.position.y = 1.65;
  wall.castShadow = true;
  signWallGroup.add(wall);

  // Center pediment peak matching Photo 2
  const peakGeo = registerGeo(ctx, new THREE.ConeGeometry(2.4, 1.1, 4));
  peakGeo.rotateY(Math.PI / 4);
  peakGeo.scale(1.2, 1, 0.26);
  const peak = new THREE.Mesh(peakGeo, maroonMat);
  peak.position.y = 3.35;
  signWallGroup.add(peak);

  // High-resolution procedural CanvasTexture sign face
  const signTex = createCollegeSignTexture(maxAnisotropy);
  ctx.disposables.textures.push(signTex);
  const faceGeo = registerGeo(ctx, new THREE.PlaneGeometry(7.9, 2.6));
  const faceMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.4,
      metalness: 0.15,
    })
  );
  const signFace = new THREE.Mesh(faceGeo, faceMat);
  signFace.position.set(0, 1.72, 0.29);
  signWallGroup.add(signFace);

  // Ornamental hedges in planter
  const hedgeGeo = registerGeo(ctx, new THREE.DodecahedronGeometry(0.38, 0));
  for (let hx = -3.6; hx <= 3.6; hx += 0.9) {
    const h = new THREE.Mesh(hedgeGeo, hedgeMat);
    h.position.set(hx, 0.55, 0.45);
    h.scale.set(1.1, 0.75, 0.75);
    signWallGroup.add(h);
  }

  // Sign illumination lamps (turn on at night!)
  const spotMat = ctx.signSpotMat;
  const lampGeo = registerGeo(ctx, new THREE.BoxGeometry(0.4, 0.15, 0.25));
  for (const lx of [-2.4, 0, 2.4]) {
    const l = new THREE.Mesh(lampGeo, spotMat);
    l.position.set(lx, 0.5, 0.72);
    signWallGroup.add(l);
  }

  const signLight = new THREE.PointLight(0xffe4a0, 0, 14, 1.5);
  signLight.position.set(0, 2.2, 2.4);
  ctx.nightPointLights.push(signLight);
  signWallGroup.add(signLight);

  group.add(signWallGroup);

  // 3. Cute Guardhouse / Gate Booth on left of driveway
  const boothGroup = new THREE.Group();
  boothGroup.position.set(-5.8, 0, -0.4);
  const boothBodyGeo = registerGeo(ctx, new THREE.BoxGeometry(2.3, 2.3, 2.3));
  const boothBody = new THREE.Mesh(boothBodyGeo, pillarMat);
  boothBody.position.y = 1.15;
  boothBody.castShadow = true;
  boothGroup.add(boothBody);

  const boothWinGeo = registerGeo(ctx, new THREE.BoxGeometry(1.5, 0.95, 2.42));
  const boothWin = new THREE.Mesh(boothWinGeo, ctx.warmWindowMat);
  boothWin.position.y = 1.45;
  boothGroup.add(boothWin);

  const boothRoof = createHippedRoof(ctx, 3.0, 3.0, 1.25, 0xea580c);
  boothRoof.position.y = 2.3;
  boothGroup.add(boothRoof);

  // Gold college emblem plaque on booth front
  const plaqueGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12));
  plaqueGeo.rotateX(Math.PI / 2);
  const plaque = new THREE.Mesh(plaqueGeo, goldMat);
  plaque.position.set(0, 0.6, 1.18);
  boothGroup.add(plaque);

  group.add(boothGroup);

  tagBuildingGroup(ctx, group, 'gate');
  return group;
}

function createSalaPavilion(ctx: CampusBuildContext, roofColor: number): THREE.Group {
  const group = new THREE.Group();
  const baseMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78, metalness: 0.05 })
  );
  const woodMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68, metalness: 0.05 })
  );

  const slabGeo = registerGeo(ctx, new THREE.BoxGeometry(3.8, 0.25, 3.8));
  const slab = new THREE.Mesh(slabGeo, baseMat);
  slab.position.y = 0.125;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  const postGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.11, 0.12, 2.4, 8));
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-1.45, 1.45]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(sx, 1.4, sz);
      post.castShadow = true;
      group.add(post);
    }
  }

  const roof = createHippedRoof(ctx, 4.4, 4.4, 1.5, roofColor);
  roof.position.y = 2.6;
  group.add(roof);

  return group;
}

function createGreenCourtyardProps(ctx: CampusBuildContext): THREE.Group {
  const group = new THREE.Group();

  // 1. Two iconic Blue Pyramid Tents (seen in Image 1 & Photo 2!)
  const tentCanopyMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.55,
      metalness: 0.05,
      flatShading: true,
    })
  );
  const poleMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.7 })
  );

  for (const tx of [-2.4, 0.4]) {
    const tent = new THREE.Group();
    tent.position.set(tx, 0, -4.6);

    const poleGeo = registerGeo(ctx, new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6));
    for (const sx of [-1.1, 1.1]) {
      for (const sz of [-1.1, 1.1]) {
        const p = new THREE.Mesh(poleGeo, poleMat);
        p.position.set(sx, 1.05, sz);
        tent.add(p);
      }
    }
    const canopyGeo = registerGeo(ctx, new THREE.ConeGeometry(1.9, 1.35, 4));
    canopyGeo.rotateY(Math.PI / 4);
    const canopy = new THREE.Mesh(canopyGeo, tentCanopyMat);
    canopy.position.y = 2.65;
    canopy.castShadow = true;
    tent.add(canopy);
    group.add(tent);
  }

  // 2. Round terracotta fountain / pond (from Image 1!)
  const pondRimMat = registerMat(
    ctx,
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.05 })
  );
  const waterMat = registerMat(
    ctx,
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    })
  );

  const rimGeo = registerGeo(ctx, new THREE.CylinderGeometry(1.5, 1.65, 0.65, 14));
  const rim = new THREE.Mesh(rimGeo, pondRimMat);
  rim.position.set(0.4, 0.35, 1.6);
  rim.castShadow = true;
  group.add(rim);

  const waterGeo = registerGeo(ctx, new THREE.CylinderGeometry(1.25, 1.25, 0.1, 14));
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0.4, 0.66, 1.6);
  group.add(water);

  // 3. Cute orange-roofed courtyard Sala
  const sala = createSalaPavilion(ctx, 0xea580c);
  sala.position.set(3.2, 0, -4.4);
  sala.scale.setScalar(0.9);
  group.add(sala);

  return group;
}
