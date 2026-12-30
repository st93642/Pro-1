"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, Compass, Layers, RotateCcw } from "lucide-react";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";
import { ArchitectureModule } from "@/lib/presentation/types";

interface ArchitectureMap3DProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
  onFallbackTo2D: () => void;
}

type CameraPresetId = "iso" | "top" | "side" | "core";

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { labelRu: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { labelRu: "Изометрия", pos: [8.4, 6.2, 9.6], target: [0, 1.35, 0] },
  side: { labelRu: "Срез слоёв", pos: [0.2, 2.2, 11.4], target: [0, 1.45, 0] },
  top: { labelRu: "Вид сверху", pos: [0.0, 12.2, 3.2], target: [0, 1.0, 0] },
  core: { labelRu: "Фокус: Ядро", pos: [-4.8, 3.4, 6.4], target: [-0.8, 0.85, 0.1] },
};

function createModuleLabelTexture(
  mod: ArchitectureModule,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle blueprint frame
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Top accent strip
    ctx.fillStyle = accentHex;
    ctx.fillRect(10, 10, canvas.width - 20, 18);

    // Module filename
    ctx.fillStyle = "#F8FAFC";
    ctx.font = '600 44px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mod.shortName, canvas.width / 2, 112);

    // Metrics line
    ctx.fillStyle = "#94A3B8";
    ctx.font = '500 28px "Manrope", sans-serif';
    const metaText = `${mod.linesOfCode} строк · ${mod.functionCount} ф-й`;
    ctx.fillText(metaText, canvas.width / 2, 182);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export default function ArchitectureMap3D({
  selectedModuleId,
  onSelectModule,
  onFallbackTo2D,
}: ArchitectureMap3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [explode, setExplode] = useState(0.35);
  const [activePreset, setActivePreset] = useState<CameraPresetId>("iso");
  const [dockOpen, setDockOpen] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const explodeRef = useRef(explode);
  const selectedRef = useRef(selectedModuleId);
  const onSelectRef = useRef(onSelectModule);
  const presetTriggerRef = useRef<((preset: CameraPresetId) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    explodeRef.current = explode;
    requestRenderRef.current?.();
  }, [explode]);

  useEffect(() => {
    selectedRef.current = selectedModuleId;
    requestRenderRef.current?.();
  }, [selectedModuleId]);

  useEffect(() => {
    onSelectRef.current = onSelectModule;
  }, [onSelectModule]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software GL before creating the full renderer
    let isSoftwareGl = false;
    let renderer: THREE.WebGLRenderer;
    try {
      const probeCanvas = document.createElement("canvas");
      const probeGl =
        probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
      if (!probeGl) {
        setWebglError("WebGL недоступен в этом браузере.");
        return;
      }
      const debugInfo = probeGl.getExtension("WEBGL_debug_renderer_info");
      const glRendererStr = debugInfo
        ? String(probeGl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
        : String(probeGl.getParameter(probeGl.RENDERER));
      isSoftwareGl = /SwiftShader|llvmpipe|Software|WARP|Mesa OffScreen/i.test(
        glRendererStr
      );

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: isSoftwareGl ? "low-power" : "high-performance",
      });
    } catch {
      setWebglError("Не удалось инициализировать WebGL-контекст.");
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0B1120");
    scene.fog = new THREE.FogExp2("#0B1120", 0.032);

    // Studio IBL environment on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.485;

    // Three-point architectural lighting
    const hemiLight = new THREE.HemisphereLight("#BAE6FD", "#0F172A", 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#FFF7ED", 1.55);
    keyLight.position.set(7.5, 11.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 30;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -8;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#38BDF8", 0.8);
    rimLight.position.set(-8, 5, -7);
    scene.add(rimLight);

    // Blueprint grounding floor + technical grid
    const disposables: Array<{ dispose: () => void }> = [envTarget];
    const floorGeo = new THREE.PlaneGeometry(34, 34);
    const floorMat = new THREE.MeshStandardMaterial({
      color: "#0D1528",
      roughness: 0.92,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.15;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    const gridHelper = new THREE.GridHelper(24, 24, 0x1e3a5f, 0x13223b);
    gridHelper.position.y = -1.14;
    scene.add(gridHelper);

    // Architectural tier trays (4 subtle glass-slate decks showing strict layer boundaries)
    const tierHeights = [-0.55, 0.65, 1.72, 2.8];
    const tierColors = ["#1E293B", "#0F2928", "#1E1B4B", "#0C2D48"];
    const tierDecks: THREE.Mesh[] = [];
    for (let t = 0; t < 4; t++) {
      const trayGeo = new THREE.BoxGeometry(9.2, 0.04, 4.4);
      const trayMat = new THREE.MeshStandardMaterial({
        color: tierColors[t],
        roughness: 0.75,
        metalness: 0.25,
        transparent: true,
        opacity: 0.34,
      });
      const tray = new THREE.Mesh(trayGeo, trayMat);
      tray.position.set(0, tierHeights[t], 0);
      scene.add(tray);
      tierDecks.push(tray);
      disposables.push(trayGeo, trayMat);
    }

    // Build composite 3D module assemblies
    interface ModuleRuntime {
      mod: ArchitectureModule;
      group: THREE.Group;
      baseY: number;
      tierIndex: number;
      coreMat: THREE.MeshStandardMaterial;
      railMat: THREE.MeshStandardMaterial;
      hitMesh: THREE.Mesh;
      height: number;
    }

    const moduleMap = new Map<string, ModuleRuntime>();
    const pickables: THREE.Object3D[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    for (const mod of ARCHITECTURE_MODULES) {
      const meta = LAYER_META[mod.layer];
      const group = new THREE.Group();
      const [px, py, pz] = mod.pos3D;
      group.position.set(px, py, pz);

      const blockHeight = 0.26 + Math.min(0.82, (mod.linesOfCode / 750) * 0.78);
      const blockWidth = mod.id === "guiApp.h" ? 2.4 : 1.85;
      const blockDepth = 1.18;

      // 1. Chamfered plinth base
      const plinthGeo = new THREE.BoxGeometry(blockWidth + 0.14, 0.07, blockDepth + 0.14);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: "#1E293B",
        roughness: 0.5,
        metalness: 0.55,
      });
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.035;
      plinth.castShadow = !isSoftwareGl;
      plinth.receiveShadow = !isSoftwareGl;
      group.add(plinth);
      disposables.push(plinthGeo, plinthMat);

      // 2. Main structural body (height proportional to LOC)
      const bodyGeo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
      const coreMat = new THREE.MeshStandardMaterial({
        color: "#132038",
        emissive: new THREE.Color(meta.colorHex),
        emissiveIntensity: 0.1,
        roughness: 0.42,
        metalness: 0.45,
      });
      const body = new THREE.Mesh(bodyGeo, coreMat);
      body.position.y = 0.07 + blockHeight / 2;
      body.castShadow = !isSoftwareGl;
      body.receiveShadow = !isSoftwareGl;
      body.userData = { moduleId: mod.id };
      body.layers.enable(1);
      group.add(body);
      pickables.push(body);
      disposables.push(bodyGeo, coreMat);

      // 3. Emissive layer rail collar around upper rim
      const railGeo = new THREE.BoxGeometry(blockWidth + 0.05, 0.045, blockDepth + 0.05);
      const railMat = new THREE.MeshStandardMaterial({
        color: meta.colorHex,
        emissive: new THREE.Color(meta.colorHex),
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.6,
      });
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.y = 0.07 + blockHeight - 0.04;
      group.add(rail);
      disposables.push(railGeo, railMat);

      // 4. Crisp CanvasTexture top nameplate
      const labelTex = createModuleLabelTexture(mod, meta.colorHex, maxAniso);
      const plateGeo = new THREE.PlaneGeometry(blockWidth - 0.08, blockDepth - 0.08);
      const plateMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.48,
        metalness: 0.15,
      });
      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.075 + blockHeight;
      plate.userData = { moduleId: mod.id };
      plate.layers.enable(1);
      group.add(plate);
      pickables.push(plate);
      disposables.push(labelTex, plateGeo, plateMat);

      // 5. Corner architectural fasteners (4 metallic pins)
      const pinGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10);
      const pinMat = new THREE.MeshStandardMaterial({
        color: "#64748B",
        roughness: 0.3,
        metalness: 0.85,
      });
      disposables.push(pinGeo, pinMat);
      const dx = blockWidth / 2 - 0.08;
      const dz = blockDepth / 2 - 0.08;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pin = new THREE.Mesh(pinGeo, pinMat);
          pin.position.set(sx * dx, 0.06, sz * dz);
          group.add(pin);
        }
      }

      scene.add(group);
      moduleMap.set(mod.id, {
        mod,
        group,
        baseY: py,
        tierIndex: meta.tierIndex,
        coreMat,
        railMat,
        hitMesh: body,
        height: blockHeight + 0.08,
      });
    }

    // Build dependency conduits (rebuilt only when explode settles, or scaled/positioned dynamically)
    interface ConduitRuntime {
      fromId: string;
      toId: string;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
    }
    const conduits: ConduitRuntime[] = [];
    const conduitGroup = new THREE.Group();
    scene.add(conduitGroup);

    const buildConduits = (currentExplode: number) => {
      for (const c of conduits) {
        c.mesh.geometry.dispose();
        c.mat.dispose();
        conduitGroup.remove(c.mesh);
      }
      conduits.length = 0;

      for (const mod of ARCHITECTURE_MODULES) {
        const fromRt = moduleMap.get(mod.id);
        if (!fromRt) continue;
        for (const depId of mod.dependencies) {
          const toRt = moduleMap.get(depId);
          if (!toRt) continue;
          const yFrom = fromRt.baseY + (fromRt.tierIndex - 1.5) * currentExplode * 1.15;
          const yTo =
            toRt.baseY + (toRt.tierIndex - 1.5) * currentExplode * 1.15 + toRt.height;
          const p0 = new THREE.Vector3(fromRt.mod.pos3D[0], yFrom + 0.04, fromRt.mod.pos3D[2]);
          const p3 = new THREE.Vector3(toRt.mod.pos3D[0], yTo, toRt.mod.pos3D[2]);
          const midY = (p0.y + p3.y) * 0.5;
          const p1 = new THREE.Vector3(p0.x, midY, p0.z);
          const p2 = new THREE.Vector3(p3.x, midY, p3.z);

          const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
          const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.022, 6, false);
          const mat = new THREE.MeshStandardMaterial({
            color: "#334155",
            emissive: new THREE.Color("#38BDF8"),
            emissiveIntensity: 0.12,
            roughness: 0.35,
            metalness: 0.5,
            transparent: true,
            opacity: 0.45,
          });
          const mesh = new THREE.Mesh(tubeGeo, mat);
          conduitGroup.add(mesh);
          conduits.push({ fromId: mod.id, toId: depId, mesh, mat });
        }
      }
    };

    let currentExplodeVal = explodeRef.current;
    let lastConduitExplode = currentExplodeVal;
    buildConduits(currentExplodeVal);

    // Smooth camera preset transition state
    let camTransitionActive = false;
    const camGoalPos = new THREE.Vector3(...CAMERA_PRESETS.iso.pos);
    const camGoalTarget = new THREE.Vector3(...CAMERA_PRESETS.iso.target);

    presetTriggerRef.current = (preset: CameraPresetId) => {
      const cfg = CAMERA_PRESETS[preset];
      camGoalPos.set(...cfg.pos);
      camGoalTarget.set(...cfg.target);
      camTransitionActive = true;
      requestRender();
    };

    // Coalesced on-demand rendering loop
    let rafId = 0;
    let needsRender = true;
    let lastTime = performance.now();
    let localHovered: string | null = null;
    let disposed = false;

    const requestRender = () => {
      if (disposed) return;
      needsRender = true;
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    requestRenderRef.current = requestRender;

    const updateVisualHighlights = () => {
      const selId = selectedRef.current;
      const selMod = ARCHITECTURE_MODULES.find((m) => m.id === selId);
      const depSet = new Set(selMod?.dependencies ?? []);
      const callerSet = new Set(
        ARCHITECTURE_MODULES.filter((m) => m.dependencies.includes(selId)).map((m) => m.id)
      );

      for (const [id, rt] of moduleMap.entries()) {
        const isSel = id === selId;
        const isHover = id === localHovered;
        const isRelated = depSet.has(id) || callerSet.has(id);
        rt.coreMat.emissiveIntensity = isSel ? 0.42 : isHover ? 0.3 : isRelated ? 0.18 : 0.06;
        rt.railMat.emissiveIntensity = isSel ? 1.15 : isHover ? 0.85 : isRelated ? 0.65 : 0.32;
      }

      for (const c of conduits) {
        const activeOut = c.fromId === selId;
        const activeIn = c.toId === selId;
        if (activeOut) {
          c.mat.color.set("#38BDF8");
          c.mat.emissive.set("#38BDF8");
          c.mat.emissiveIntensity = 0.9;
          c.mat.opacity = 0.95;
        } else if (activeIn) {
          c.mat.color.set("#10B981");
          c.mat.emissive.set("#10B981");
          c.mat.emissiveIntensity = 0.85;
          c.mat.opacity = 0.9;
        } else {
          c.mat.color.set("#334155");
          c.mat.emissive.set("#1E293B");
          c.mat.emissiveIntensity = 0.05;
          c.mat.opacity = 0.24;
        }
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      let keepGoing = false;

      // Damp exploded layers smoothly
      const targetExplode = explodeRef.current;
      if (Math.abs(currentExplodeVal - targetExplode) > 0.002) {
        currentExplodeVal = THREE.MathUtils.damp(currentExplodeVal, targetExplode, 7, dt);
        keepGoing = true;
      } else {
        currentExplodeVal = targetExplode;
      }

      for (const rt of moduleMap.values()) {
        rt.group.position.y = rt.baseY + (rt.tierIndex - 1.5) * currentExplodeVal * 1.15;
      }
      for (let t = 0; t < tierDecks.length; t++) {
        tierDecks[t].position.y = tierHeights[t] + (t - 1.5) * currentExplodeVal * 1.15;
      }

      if (Math.abs(currentExplodeVal - lastConduitExplode) > 0.015) {
        buildConduits(currentExplodeVal);
        lastConduitExplode = currentExplodeVal;
      }

      // Smooth camera preset damp
      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, 6, dt);

        if (
          camera.position.distanceTo(camGoalPos) < 0.03 &&
          controls.target.distanceTo(camGoalTarget) < 0.03
        ) {
          camera.position.copy(camGoalPos);
          controls.target.copy(camGoalTarget);
          camTransitionActive = false;
        } else {
          keepGoing = true;
        }
      }

      const dampingMoved = controls.update();
      if (dampingMoved && controls.enableDamping) {
        keepGoing = true;
      }

      updateVisualHighlights();
      renderer.render(scene, camera);
      needsRender = false;

      if (keepGoing || needsRender) {
        if (isSoftwareGl) {
          window.setTimeout(requestRender, 32);
        } else {
          requestRender();
        }
      }
    };

    const onControlsStart = () => {
      camTransitionActive = false;
      requestRender();
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener("start", onControlsStart);
    controls.addEventListener("change", onControlsChange);

    // Throttled pointer raycasting on layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const pickModule = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        return (hits[0].object.userData?.moduleId as string) || null;
      }
      return null;
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      const hitId = pickModule(ev.clientX, ev.clientY);
      if (hitId !== localHovered) {
        localHovered = hitId;
        renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
        setHoveredId(hitId);
        requestRender();
      }
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const hitId = pickModule(ev.clientX, ev.clientY);
      if (hitId) {
        onSelectRef.current(hitId);
      }
    };

    renderer.domElement.addEventListener("pointermove", handlePointerMove);
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    renderer.domElement.addEventListener("pointerup", handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 300);
        const h = Math.max(Math.floor(entry.contentRect.height), 300);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    // Initial draw
    requestRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlsStart);
      controls.removeEventListener("change", onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      for (const c of conduits) {
        c.mesh.geometry.dispose();
        c.mat.dispose();
      }
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePreset = (preset: CameraPresetId) => {
    setActivePreset(preset);
    presetTriggerRef.current?.(preset);
  };

  if (webglError) {
    return (
      <div className="h-[520px] rounded-xl border border-slate-700/70 bg-[#0F172A] flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-sm text-slate-300">{webglError}</p>
        <button
          type="button"
          onClick={onFallbackTo2D}
          className="px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-sm font-semibold hover:bg-sky-400 transition-colors cursor-pointer"
        >
          Открыть 2D чертёж архитектуры
        </button>
      </div>
    );
  }

  const hoveredMod = hoveredId
    ? ARCHITECTURE_MODULES.find((m) => m.id === hoveredId)
    : null;

  return (
    <div className="relative h-[520px] w-full rounded-xl border border-slate-700/70 bg-[#0B1120] overflow-hidden select-none">
      {/* WebGL Canvas Host */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left hint (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-md bg-[#0F172A] border border-slate-700/80 text-xs text-slate-300">
        {hoveredMod ? (
          <span>
            <span className="font-mono text-sky-300">{hoveredMod.shortName}</span>
            {" · "}
            <span className="tabular-nums">{hoveredMod.linesOfCode} строк</span>
            {" · клик для выбора"}
          </span>
        ) : (
          <span>Вращение: ЛКМ · Зум: колесо · Клик по блоку: инспектор модуля</span>
        )}
      </div>

      {/* Collapsible bottom dock (solid opaque surface, NO backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
        <div className="pointer-events-auto w-full max-w-2xl rounded-lg border border-slate-700/80 bg-[#0F172A] shadow-xl">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <Compass className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>Управление 3D-картой</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">Высота блока = LOC</span>
            </div>
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            >
              <span>{dockOpen ? "Свернуть" : "Развернуть"}</span>
              {dockOpen ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {dockOpen && (
            <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-3">
              {/* Camera presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => {
                  const active = activePreset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => handlePreset(presetKey)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-sky-500 text-slate-950"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                      }`}
                    >
                      {CAMERA_PRESETS[presetKey].labelRu}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setExplode(0.35);
                    handlePreset("iso");
                  }}
                  title="Сбросить вид"
                  className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Exploded View slider */}
              <label className="flex items-center gap-2.5 text-xs text-slate-300">
                <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Разнесение слоёв</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  className="w-24 accent-sky-400 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-sky-300 w-9 text-right">
                  {Math.round(explode * 100)}%
                </span>
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
