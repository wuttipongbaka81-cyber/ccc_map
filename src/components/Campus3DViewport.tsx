import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BuildingInfo, CAMPUS_BUILDINGS, OVERVIEW_CAMERA } from '../data/campusData';
import { buildAllCampusBuildings } from '../scene/buildBuildings';
import { buildCampusEnvironment } from '../scene/buildEnvironment';

export interface CameraFlyTarget {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

interface Campus3DViewportProps {
  timeOfDay: number; // 0..24 hours
  selectedBuildingId: string | null;
  flyTarget: CameraFlyTarget;
  showLabels: boolean;
  onSelectBuilding: (building: BuildingInfo | null) => void;
}

// Pre-allocated math helpers outside render loop (zero GC churn)
const _projVec = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _skyDay = new THREE.Color(0x93d5ff);
const _skyMorning = new THREE.Color(0xfcd39a);
const _skySunset = new THREE.Color(0xf97316);
const _skyDusk = new THREE.Color(0x312e81);
const _skyNight = new THREE.Color(0x0b132b);
const _currSky = new THREE.Color();
const _sunColorDay = new THREE.Color(0xfff5df);
const _sunColorWarm = new THREE.Color(0xff9e5e);
const _sunColorMoon = new THREE.Color(0x93c5fd);
const _hemiSkyDay = new THREE.Color(0xc7e9ff);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x8ba870);
const _hemiGroundNight = new THREE.Color(0x0f172a);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const Campus3DViewport: React.FC<Campus3DViewportProps> = ({
  timeOfDay,
  selectedBuildingId,
  flyTarget,
  showLabels,
  onSelectBuilding,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelNodesRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const [contextLost, setContextLost] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  // Mutable refs for live props inside the single WebGL lifecycle
  const timeRef = useRef(timeOfDay);
  const showLabelsRef = useRef(showLabels);
  const onSelectRef = useRef(onSelectBuilding);
  const flyStateRef = useRef<{
    active: boolean;
    position: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    position: OVERVIEW_CAMERA.position,
    target: OVERVIEW_CAMERA.target,
  });

  useEffect(() => {
    timeRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    onSelectRef.current = onSelectBuilding;
  }, [onSelectBuilding]);

  useEffect(() => {
    if (flyTarget.nonce > 0) {
      flyStateRef.current = {
        active: true,
        position: flyTarget.position,
        target: flyTarget.target,
      };
    }
  }, [flyTarget]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnsupported(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x93d5ff);
    const fog = new THREE.FogExp2(0x93d5ff, 0.0052);
    scene.fog = fog;

    // Mandatory studio environment map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.55;
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(
      44,
      mount.clientWidth / Math.max(1, mount.clientHeight),
      0.5,
      400
    );
    camera.position.set(...OVERVIEW_CAMERA.position);

    // OrbitControls (360-degree rotation, smooth zoom & pan)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 12;
    controls.maxDistance = 105;
    controls.panSpeed = 0.9;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.05;
    controls.update();

    // Stop camera fly-to if user takes manual control
    const handleControlStart = () => {
      flyStateRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    // Three-Point Outdoor Lighting Rig (<= 3 shadow casters: only Sun casts shadow)
    const hemiLight = new THREE.HemisphereLight(0xc7e9ff, 0x8ba870, 0.85);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5df, 2.2);
    sunLight.position.set(34, 48, 32);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 160;
    const d = 44;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbbe0ff, 0.55);
    rimLight.position.set(-38, 22, -32);
    scene.add(rimLight);

    // Build Campus Environment & Buildings
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const envRes = buildCampusEnvironment(scene, maxAnisotropy);
    const bldgCtx = buildAllCampusBuildings(scene, maxAnisotropy);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for direct 3D building clicks (distinguish click vs drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(bldgCtx.clickableRoots, true);
      if (hits.length > 0) {
        const bId = hits[0].object.userData.buildingId as string | undefined;
        if (bId) {
          const found = CAMPUS_BUILDINGS.find((b) => b.id === bId);
          if (found) onSelectRef.current(found);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(bldgCtx.clickableRoots, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // Resize handling
    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Lighting & atmosphere evaluation from 0..24 hour value
    const updateDayNightCycle = (hour: number) => {
      // Normalize sun arc: 6:00 sunrise -> 12:00 zenith -> 18:00 sunset
      const sunAngle = ((hour - 6) / 12) * Math.PI;
      const sunHeight = Math.sin(sunAngle); // >0 daytime, <=0 night
      const dayStrength = THREE.MathUtils.clamp(sunHeight * 1.4, 0, 1);
      const nightFactor = THREE.MathUtils.smoothstep(-sunHeight, -0.1, 0.35);

      // Position sun (or moonlight arc at night)
      if (sunHeight >= -0.05) {
        const arcX = Math.cos(sunAngle) * 58;
        const arcY = Math.max(6, sunHeight * 56);
        sunLight.position.set(arcX, arcY, 28);
      } else {
        sunLight.position.set(-28, 42, -24);
      }

      // Sky gradient interpolation
      if (hour >= 5 && hour < 8) {
        const t = (hour - 5) / 3;
        _currSky.copy(_skyDusk).lerp(_skyMorning, Math.min(1, t * 1.3));
        if (t > 0.6) _currSky.lerp(_skyDay, (t - 0.6) / 0.4);
      } else if (hour >= 8 && hour < 16.5) {
        _currSky.copy(_skyDay);
      } else if (hour >= 16.5 && hour < 19) {
        const t = (hour - 16.5) / 2.5;
        if (t < 0.5) {
          _currSky.copy(_skyDay).lerp(_skySunset, t * 2);
        } else {
          _currSky.copy(_skySunset).lerp(_skyDusk, (t - 0.5) * 2);
        }
      } else if (hour >= 19 && hour < 20.5) {
        const t = (hour - 19) / 1.5;
        _currSky.copy(_skyDusk).lerp(_skyNight, t);
      } else if (hour >= 4 && hour < 5) {
        const t = hour - 4;
        _currSky.copy(_skyNight).lerp(_skyDusk, t);
      } else {
        _currSky.copy(_skyNight);
      }

      (scene.background as THREE.Color).copy(_currSky);
      fog.color.copy(_currSky);

      // Sun & Hemisphere intensities
      const warmMix = THREE.MathUtils.clamp(1 - Math.abs(sunHeight) * 2.2, 0, 1);
      if (nightFactor < 0.65) {
        sunLight.color.copy(_sunColorDay).lerp(_sunColorWarm, warmMix * 0.75);
        sunLight.intensity = THREE.MathUtils.lerp(0.65, 2.35, dayStrength);
      } else {
        sunLight.color.copy(_sunColorMoon);
        sunLight.intensity = 0.55;
      }

      hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
      hemiLight.groundColor.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.34, nightFactor);
      rimLight.intensity = THREE.MathUtils.lerp(0.55, 0.25, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.58, 0.22, nightFactor);

      // Building windows, sign spotlights, dome spotlights & street lights glow at night!
      const lampOn = THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.75);

      bldgCtx.warmWindowMat.emissiveIntensity = 0.04 + lampOn * 1.45;
      bldgCtx.coolWindowMat.emissiveIntensity = 0.05 + lampOn * 1.35;
      bldgCtx.domeSpotLightMat.emissiveIntensity = 0.08 + lampOn * 1.9;
      bldgCtx.signSpotMat.emissiveIntensity = 0.08 + lampOn * 1.8;

      envRes.streetLampBulbMat.emissiveIntensity = 0.05 + lampOn * 2.4;
      envRes.carHeadlightMat.emissiveIntensity = 0.1 + lampOn * 2.1;

      for (const pl of envRes.streetLights) {
        pl.intensity = lampOn * 4.8;
      }
      for (const pl of bldgCtx.nightPointLights) {
        pl.intensity = lampOn * 5.2;
      }

      // Clouds & Stars
      envRes.starMaterial.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.9);
      envRes.cloudGroup.visible = nightFactor < 0.92;
    };

    // Update floating 2D screen coordinates for Thai building labels
    const updateFloatingLabels = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      const visible = showLabelsRef.current;

      for (const b of CAMPUS_BUILDINGS) {
        const el = labelNodesRef.current[b.id];
        if (!el) continue;

        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(b.labelPosition[0], b.labelPosition[1], b.labelPosition[2]);
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;

        if (sx < -80 || sx > w + 80 || sy < -50 || sy > h + 50) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    // Animation loop (GPU rAF vs Software WebGL afterDraw)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // 1. Update Day/Night Atmosphere & Illumination
      updateDayNightCycle(timeRef.current);

      // 2. Gentle Flag Wave Animation (zero allocation)
      if (bldgCtx.flagMesh && bldgCtx.flagBasePositions) {
        const posAttr = bldgCtx.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
        const base = bldgCtx.flagBasePositions;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          // Pin left edge (bx = -1.4) to flagpole, wave grows toward right edge
          const pinFactor = (bx + 1.4) / 2.8;
          const wave =
            Math.sin(bx * 2.4 - elapsed * 4.5) * 0.16 * pinFactor +
            Math.cos(by * 2.0 - elapsed * 3.0) * 0.04 * pinFactor;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;
      }

      // 3. Gentle Red Songthaew Cruise along Kochasan Road
      const roadX = ((elapsed * 2.6 + 35) % 90) - 45;
      envRes.songthaewGroup.position.x = roadX;

      // 4. Lazy Cloud Drift
      envRes.cloudGroup.children.forEach((c, idx) => {
        c.position.x += delta * (0.35 + idx * 0.08);
        if (c.position.x > 65) c.position.x = -65;
      });

      // 5. Smooth Camera Fly-To (exponential damping)
      if (flyStateRef.current.active) {
        _desiredCamPos.set(...flyStateRef.current.position);
        _desiredTarget.set(...flyStateRef.current.target);

        const lambda = 5.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, lambda, delta);

        if (
          camera.position.distanceTo(_desiredCamPos) < 0.15 &&
          controls.target.distanceTo(_desiredTarget) < 0.12
        ) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          flyStateRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      updateFloatingLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      envTexture.dispose();
      bldgCtx.disposables.geometries.forEach((g) => g.dispose());
      bldgCtx.disposables.materials.forEach((m) => m.dispose());
      bldgCtx.disposables.textures.forEach((t) => t.dispose());
      envRes.disposables.geometries.forEach((g) => g.dispose());
      envRes.disposables.materials.forEach((m) => m.dispose());
      envRes.disposables.textures.forEach((t) => t.dispose());

      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnsupported) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-sky-50 text-slate-800 p-6">
        <div className="max-w-md rounded-2xl bg-white p-6 shadow-lg border border-slate-200 text-center">
          <h2 className="text-lg font-bold text-slate-900">ไม่รองรับ WebGL บนเบราว์เซอร์นี้</h2>
          <p className="mt-2 text-sm text-slate-600">
            กรุณาเปิดใช้งาน Hardware Acceleration หรือใช้งานผ่าน Chrome / Edge / Safari เวอร์ชันล่าสุดเพื่อดูแผนที่ 3 มิติ
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Dedicated empty Three.js WebGL container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Floating 3D-to-2D Thai Building Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {CAMPUS_BUILDINGS.map((b) => {
          const isSelected = selectedBuildingId === b.id;
          return (
            <button
              key={b.id}
              ref={(el) => {
                labelNodesRef.current[b.id] = el;
              }}
              type="button"
              onClick={() => onSelectBuilding(b)}
              style={{
                opacity: 0,
                willChange: 'transform, opacity',
              }}
              className={`group absolute top-0 left-0 flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold shadow-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-slate-900 text-white border border-amber-400 shadow-lg scale-105'
                  : 'bg-white/95 text-slate-800 border border-slate-200 hover:bg-slate-900 hover:text-white hover:border-slate-900'
              }`}
              title={`คลิกเพื่อซูมดู ${b.name}`}
            >
              <span
                className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: b.accentColor }}
                aria-hidden="true"
              />
              <span>{b.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* WebGL context lost notice */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 text-white">
          <div className="rounded-xl bg-slate-900 px-6 py-4 border border-slate-700 text-sm">
            กำลังกู้คืนการแสดงผล 3 มิติ...
          </div>
        </div>
      )}
    </div>
  );
};
