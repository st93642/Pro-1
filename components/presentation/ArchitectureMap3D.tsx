"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";
import { ArchitectureModule } from "@/lib/presentation/types";
import type { CallFlowTraceOverlay } from "./ArchitectureMap2D";
import ArchitectureMapBar, { CAMERA_PRESETS, type CameraPresetId } from "./ArchitectureMapBar";

interface ArchitectureMap3DProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
  onFallbackTo2D: () => void;
  trace?: CallFlowTraceOverlay;
  heightClass?: string;
  defaultDockOpen?: boolean;
  dockOpen?: boolean;
  onDockOpenChange?: (open: boolean) => void;
}

const TIER_BASE_Y = [-0.45, 0.8, 2.05, 3.25];
const TIER_LABELS_RU = [
  "ЯРУС 4 · УТИЛИТЫ & ТИПЫ",
  "ЯРУС 3 · ЯДРО & ХРАНИЛИЩЕ",
  "ЯРУС 2 · МОСТ GUI",
  "ЯРУС 1 · ИНТЕРФЕЙС (ImGui)",
];
const TIER_LABELS_SHORT_RU = [
  "4 · Утилиты",
  "3 · Ядро",
  "2 · Мост GUI",
  "1 · Интерфейс",
];
const TIER_COLORS = ["#2DD4BF", "#10B981", "#818CF8", "#38BDF8"];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Crisp always-facing billboard badge floating neatly above each 3D module */
function createBillboardLabelTexture(
  mod: ArchitectureModule,
  accentHex: string,
  selected: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Opaque high-contrast dark blueprint placard
    drawRoundedRect(ctx, 10, 10, 492, 128, 18);
    ctx.fillStyle = selected ? "#0C2342" : "#0B1324";
    ctx.fill();

    ctx.lineWidth = selected ? 6 : 3.5;
    ctx.strokeStyle = selected ? "#F8FAFC" : accentHex;
    ctx.stroke();

    // Left vertical color bar inside placard
    drawRoundedRect(ctx, 22, 24, 12, 100, 6);
    ctx.fillStyle = accentHex;
    ctx.fill();

    // Filename in bold monospace
    ctx.fillStyle = "#F8FAFC";
    ctx.font = '700 44px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(mod.shortName, 52, 58);

    // Metrics subtitle (headers show "заголовок (.h)" instead of "0 ф-й")
    ctx.fillStyle = "#CBD5E1";
    ctx.font = '500 28px "Manrope", system-ui, sans-serif';
    const metaText =
      mod.functionCount > 0
        ? `${mod.linesOfCode} строк · ${mod.functionCount} ф-й`
        : `${mod.linesOfCode} строк · заголовок`;
    ctx.fillText(metaText, 52, 106);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCompactBillboardTexture(
  mod: ArchitectureModule,
  accentHex: string,
  selected: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 60;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const font = '700 36px "Manrope", system-ui, sans-serif';
    const name = mod.shortName.split("/").pop() ?? mod.shortName;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(name).width) + 30;
    drawRoundedRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 10);
    ctx.fillStyle = selected ? "#0C2342" : "#0B1324";
    ctx.fill();
    ctx.lineWidth = selected ? 4 : 3;
    ctx.strokeStyle = selected ? "#F8FAFC" : accentHex;
    ctx.stroke();
    ctx.fillStyle = "#F8FAFC";
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, canvas.width / 2, 31);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface LabelRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Clean architectural circuit-grid top cap (no duplicate text under billboard in Top-Down view) */
function createTopCapTexture(
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle blueprint technical grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 32; x < canvas.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, canvas.height - 12);
      ctx.stroke();
    }
    for (let y = 32; y < canvas.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(canvas.width - 12, y);
      ctx.stroke();
    }

    // Perimeter accent bezel + front indicator strip
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = accentHex;
    ctx.fillRect(8, 8, canvas.width - 16, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp tier label sprite positioned on the left edge of each architectural shelf */
function createTierSpriteTexture(
  text: string,
  accentHex: string,
  compact = false
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const font = compact
      ? '700 52px "Manrope", system-ui, sans-serif'
      : '700 30px "Manrope", system-ui, sans-serif';
    if (compact) {
      ctx.font = font;
      canvas.width = Math.ceil(ctx.measureText(text).width) + 48;
    }
    const inset = compact ? 4 : 8;
    const top = compact ? 4 : 12;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawRoundedRect(ctx, inset, top, canvas.width - inset * 2, 96 - top * 2, 12);
    ctx.fillStyle = "rgba(11, 17, 32, 0.92)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, 49);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function ArchitectureMap3D({
  selectedModuleId,
  onSelectModule,
  onFallbackTo2D,
  trace,
  heightClass = "h-[clamp(340px,56svh,500px)] sm:h-[clamp(480px,70vh,820px)]",
  defaultDockOpen = true,
  dockOpen: controlledDockOpen,
  onDockOpenChange,
}: ArchitectureMap3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [explode, setExplode] = useState(0.25);
  const [activePreset, setActivePreset] = useState<CameraPresetId>("iso");
  const [localDockOpen, setLocalDockOpen] = useState(defaultDockOpen);
  const dockOpen = controlledDockOpen ?? localDockOpen;
  const toggleDock = () => {
    if (onDockOpenChange) onDockOpenChange(!dockOpen);
    else setLocalDockOpen(!dockOpen);
  };
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const explodeRef = useRef(explode);
  const selectedRef = useRef(selectedModuleId);
  const traceRef = useRef<CallFlowTraceOverlay | undefined>(trace);
  const onSelectRef = useRef(onSelectModule);
  const presetTriggerRef = useRef<((preset: CameraPresetId) => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const rebuildTraceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    explodeRef.current = explode;
    requestRenderRef.current?.();
  }, [explode]);

  useEffect(() => {
    selectedRef.current = selectedModuleId;
    requestRenderRef.current?.();
  }, [selectedModuleId]);

  useEffect(() => {
    traceRef.current = trace;
    rebuildTraceRef.current?.();
    requestRenderRef.current?.();
  }, [trace]);

  useEffect(() => {
    onSelectRef.current = onSelectModule;
  }, [onSelectModule]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglError("Контекст WebGL был потерян. Переключитесь на 2D-чертёж или перезагрузите страницу.");
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost, false);
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "auto";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0B1120");
    scene.fog = new THREE.FogExp2("#0B1120", 0.024);

    // Studio IBL environment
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
    controls.minDistance = 5.0;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.485;

    // Three-point architectural lighting
    const hemiLight = new THREE.HemisphereLight("#BAE6FD", "#0F172A", 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#FFF7ED", 1.5);
    keyLight.position.set(8, 12, 7.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 32;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#38BDF8", 0.85);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [envTarget];

    // Blueprint grounding floor + technical grid
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({
      color: "#0D1528",
      roughness: 0.92,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.25;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);
    disposables.push(floorGeo, floorMat);

    const gridHelper = new THREE.GridHelper(28, 28, 0x1e3a5f, 0x13223b);
    gridHelper.position.y = -1.24;
    scene.add(gridHelper);
    disposables.push(gridHelper.geometry);
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((m) => disposables.push(m));
    } else {
      disposables.push(gridHelper.material);
    }

    // 4 Architectural glass-slate decks flush directly beneath each tier's plinths + left-edge tier labels
    const tierDeckColors = ["#112B2D", "#0F2928", "#1E1B4B", "#0C2D48"];
    const tierDecks: { mesh: THREE.Mesh; label: THREE.Sprite; tex: THREE.CanvasTexture; shortTex: THREE.CanvasTexture; baseY: number; tierIndex: number }[] = [];

    for (let t = 0; t < 4; t++) {
      const trayGeo = new THREE.BoxGeometry(9.6, 0.045, 4.4);
      const trayMat = new THREE.MeshStandardMaterial({
        color: tierDeckColors[t],
        roughness: 0.72,
        metalness: 0.28,
        transparent: true,
        opacity: 0.42,
      });
      const tray = new THREE.Mesh(trayGeo, trayMat);
      const trayBaseY = TIER_BASE_Y[t] - 0.025;
      tray.position.set(0, trayBaseY, 0);
      scene.add(tray);

      // Subtle wireframe edge around each tier deck for blueprint clarity
      const edgesGeo = new THREE.EdgesGeometry(trayGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: TIER_COLORS[t],
        transparent: true,
        opacity: 0.35,
      });
      const deckWire = new THREE.LineSegments(edgesGeo, edgesMat);
      tray.add(deckWire);

      // Left-side architectural tier tag sprite
      const tierTex = createTierSpriteTexture(TIER_LABELS_RU[t], TIER_COLORS[t]);
      const shortTierTex = createTierSpriteTexture(TIER_LABELS_SHORT_RU[t], TIER_COLORS[t], true);
      const tierSpriteMat = new THREE.SpriteMaterial({
        map: tierTex,
        transparent: true,
        depthTest: false,
      });
      const tierSprite = new THREE.Sprite(tierSpriteMat);
      tierSprite.scale.set(2.35, 0.35, 1);
      tierSprite.position.set(-6.25, trayBaseY + 0.24, 0.0);
      tierSprite.renderOrder = 2;
      tierSprite.userData.tierIndex = t;
      scene.add(tierSprite);

      tierDecks.push({ mesh: tray, label: tierSprite, tex: tierTex, shortTex: shortTierTex, baseY: trayBaseY, tierIndex: t });
      disposables.push(trayGeo, trayMat, edgesGeo, edgesMat, tierTex, shortTierTex, tierSpriteMat);
    }

    // Build composite 3D module assemblies
    interface ModuleRuntime {
      mod: ArchitectureModule;
      group: THREE.Group;
      baseY: number;
      tierIndex: number;
      coreMat: THREE.MeshStandardMaterial;
      railMat: THREE.MeshStandardMaterial;
      billboardMat: THREE.SpriteMaterial;
      normalTex: THREE.CanvasTexture;
      selectedTex: THREE.CanvasTexture;
      billboard: THREE.Sprite;
      compactTex: [THREE.CanvasTexture, THREE.CanvasTexture] | null;
      height: number;
    }

    const moduleMap = new Map<string, ModuleRuntime>();
    const pickables: THREE.Object3D[] = [];
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    for (const mod of ARCHITECTURE_MODULES) {
      const meta = LAYER_META[mod.layer];
      const tierBaseY = TIER_BASE_Y[meta.tierIndex];
      const group = new THREE.Group();
      group.position.set(mod.pos3D[0], tierBaseY, mod.pos3D[2]);

      const blockHeight = 0.28 + Math.min(0.76, (mod.linesOfCode / 750) * 0.72);
      const blockWidth = mod.id === "guiApp.h" ? 2.45 : 1.9;
      const blockDepth = 1.22;

      // 1. Chamfered plinth base grounded flush on deck
      const plinthGeo = new THREE.BoxGeometry(blockWidth + 0.14, 0.065, blockDepth + 0.14);
      const plinthMat = new THREE.MeshStandardMaterial({
        color: "#1E293B",
        roughness: 0.48,
        metalness: 0.55,
      });
      const plinth = new THREE.Mesh(plinthGeo, plinthMat);
      plinth.position.y = 0.0325;
      plinth.castShadow = !isSoftwareGl;
      plinth.receiveShadow = !isSoftwareGl;
      group.add(plinth);
      disposables.push(plinthGeo, plinthMat);

      // 2. Main structural body (height proportional to LOC)
      const bodyGeo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
      const coreMat = new THREE.MeshStandardMaterial({
        color: "#132038",
        emissive: new THREE.Color(meta.colorHex),
        emissiveIntensity: 0.12,
        roughness: 0.42,
        metalness: 0.42,
      });
      const body = new THREE.Mesh(bodyGeo, coreMat);
      body.position.y = 0.065 + blockHeight / 2;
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
        emissiveIntensity: 0.6,
        roughness: 0.25,
        metalness: 0.6,
      });
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.y = 0.065 + blockHeight - 0.03;
      group.add(rail);
      disposables.push(railGeo, railMat);

      // 4. Clean architectural top cap (no duplicate text colliding with floating billboard)
      const topTex = createTopCapTexture(meta.colorHex, maxAniso);
      const plateGeo = new THREE.PlaneGeometry(blockWidth - 0.08, blockDepth - 0.08);
      const plateMat = new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.48,
        metalness: 0.15,
      });
      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.07 + blockHeight;
      plate.userData = { moduleId: mod.id };
      plate.layers.enable(1);
      group.add(plate);
      pickables.push(plate);
      disposables.push(topTex, plateGeo, plateMat);

      // 5. Corner architectural fasteners
      const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.085, 8);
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
          pin.position.set(sx * dx, 0.055, sz * dz);
          group.add(pin);
        }
      }

      // 6. Always-readable floating billboard label right above each module!
      const normalTex = createBillboardLabelTexture(mod, meta.colorHex, false);
      const selectedTex = createBillboardLabelTexture(mod, meta.colorHex, true);
      const billboardMat = new THREE.SpriteMaterial({
        map: normalTex,
        transparent: true,
        depthTest: false,
      });
      const billboard = new THREE.Sprite(billboardMat);
      billboard.scale.set(1.68, 0.47, 1);
      billboard.position.set(0, 0.07 + blockHeight + 0.34, 0);
      billboard.renderOrder = 3;
      billboard.userData = { moduleId: mod.id };
      billboard.layers.enable(1);
      group.add(billboard);
      pickables.push(billboard);
      disposables.push(normalTex, selectedTex, billboardMat);

      // Tiny vertical stem anchoring the floating label to the module roof
      const stemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6);
      const stemMat = new THREE.MeshBasicMaterial({
        color: meta.colorHex,
        transparent: true,
        opacity: 0.75,
      });
      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.set(0, 0.07 + blockHeight + 0.07, 0);
      group.add(stem);
      disposables.push(stemGeo, stemMat);

      scene.add(group);
      moduleMap.set(mod.id, {
        mod,
        group,
        baseY: tierBaseY,
        tierIndex: meta.tierIndex,
        coreMat,
        railMat,
        billboardMat,
        normalTex,
        selectedTex,
        billboard,
        compactTex: null,
        height: blockHeight + 0.07,
      });
    }

    // Build dependency conduits cleanly between plinth underside (caller) and deck top (callee)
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
          const yFrom = fromRt.baseY + (fromRt.tierIndex - 1.5) * currentExplode * 1.1;
          const yTo =
            toRt.baseY + (toRt.tierIndex - 1.5) * currentExplode * 1.1 + toRt.height;
          const sameTier = fromRt.tierIndex === toRt.tierIndex;

          const p0 = new THREE.Vector3(
            fromRt.mod.pos3D[0],
            sameTier ? yFrom + 0.16 : yFrom - 0.03,
            fromRt.mod.pos3D[2]
          );
          const p3 = new THREE.Vector3(
            toRt.mod.pos3D[0],
            sameTier ? yFrom + 0.16 : yTo - 0.02,
            toRt.mod.pos3D[2]
          );

          const curve = sameTier
            ? new THREE.QuadraticBezierCurve3(
                p0,
                new THREE.Vector3((p0.x + p3.x) * 0.5, yFrom - 0.22, (p0.z + p3.z) * 0.5),
                p3
              )
            : new THREE.CubicBezierCurve3(
                p0,
                new THREE.Vector3(p0.x, (p0.y + p3.y) * 0.5, p0.z),
                new THREE.Vector3(p3.x, (p0.y + p3.y) * 0.5, p3.z),
                p3
              );

          const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.02, 6, false);
          const mat = new THREE.MeshStandardMaterial({
            color: "#334155",
            emissive: new THREE.Color("#38BDF8"),
            emissiveIntensity: 0.12,
            roughness: 0.35,
            metalness: 0.5,
            transparent: true,
            opacity: 0.4,
          });
          const mesh = new THREE.Mesh(tubeGeo, mat);
          conduitGroup.add(mesh);
          conduits.push({ fromId: mod.id, toId: depId, mesh, mat });
        }
      }
    };

    const traceGroup = new THREE.Group();
    scene.add(traceGroup);
    const traceMeshes: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }[] = [];

    const buildTraceTubes = (currentExplode: number) => {
      for (const item of traceMeshes) {
        item.mesh.geometry.dispose();
        item.mat.dispose();
        traceGroup.remove(item.mesh);
      }
      traceMeshes.length = 0;

      const curTrace = traceRef.current;
      if (!curTrace) return;

      const makeTraceTube = (fromId: string, toId: string, active: boolean) => {
        if (fromId === toId) return;
        const fromRt = moduleMap.get(fromId);
        const toRt = moduleMap.get(toId);
        if (!fromRt || !toRt) return;

        const yFrom =
          fromRt.baseY + (fromRt.tierIndex - 1.5) * currentExplode * 1.1 + fromRt.height * 0.5;
        const yTo =
          toRt.baseY + (toRt.tierIndex - 1.5) * currentExplode * 1.1 + toRt.height * 0.5;
        const p0 = new THREE.Vector3(fromRt.mod.pos3D[0], yFrom, fromRt.mod.pos3D[2]);
        const p3 = new THREE.Vector3(toRt.mod.pos3D[0], yTo, toRt.mod.pos3D[2]);
        const mid = new THREE.Vector3(
          (p0.x + p3.x) * 0.5,
          Math.max(p0.y, p3.y) + (active ? 0.55 : 0.35),
          (p0.z + p3.z) * 0.5 + (active ? 0.55 : -0.35)
        );
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p3);
        const geo = new THREE.TubeGeometry(curve, 20, active ? 0.045 : 0.03, 8, false);
        const col = active ? "#38BDF8" : "#10B981";
        const mat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: new THREE.Color(col),
          emissiveIntensity: active ? 1.15 : 0.75,
          roughness: 0.25,
          metalness: 0.3,
          transparent: true,
          opacity: active ? 1.0 : 0.82,
        });
        const mesh = new THREE.Mesh(geo, mat);
        traceGroup.add(mesh);
        traceMeshes.push({ mesh, mat });
      };

      const seen = new Set<string>();
      for (const e of curTrace.visitedEdges) {
        const key = `${e.from}->${e.to}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const isActiveEdge =
          curTrace.activeEdge &&
          curTrace.activeEdge.from === e.from &&
          curTrace.activeEdge.to === e.to;
        if (!isActiveEdge) {
          makeTraceTube(e.from, e.to, false);
        }
      }
      if (curTrace.activeEdge) {
        makeTraceTube(curTrace.activeEdge.from, curTrace.activeEdge.to, true);
      }
    };

    let currentExplodeVal = explodeRef.current;
    let lastConduitExplode = currentExplodeVal;
    buildConduits(currentExplodeVal);
    buildTraceTubes(currentExplodeVal);

    rebuildTraceRef.current = () => {
      buildTraceTubes(currentExplodeVal);
    };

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

    let rafId = 0;
    let softwareTimerId = 0;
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
      const curTrace = traceRef.current;
      const selId = curTrace ? curTrace.activeModuleId : selectedRef.current;
      const visitedSet = new Set(curTrace?.visitedModuleIds ?? []);
      const selMod = ARCHITECTURE_MODULES.find((m) => m.id === selId);
      const depSet = new Set(selMod?.dependencies ?? []);
      const callerSet = new Set(
        ARCHITECTURE_MODULES.filter((m) => m.dependencies.includes(selId)).map((m) => m.id)
      );

      for (const [id, rt] of moduleMap.entries()) {
        const isSel = id === selId;
        const isHover = id === localHovered;
        const isVisited = Boolean(curTrace && visitedSet.has(id) && !isSel);
        const isRelated = !curTrace && (depSet.has(id) || callerSet.has(id));
        rt.coreMat.emissiveIntensity = isSel
          ? 0.55
          : isVisited
            ? 0.34
            : isHover
              ? 0.3
              : isRelated
                ? 0.2
                : curTrace
                  ? 0.04
                  : 0.08;
        rt.railMat.emissiveIntensity = isSel
          ? 1.35
          : isVisited
            ? 0.95
            : isHover
              ? 0.9
              : isRelated
                ? 0.7
                : curTrace
                  ? 0.22
                  : 0.38;
        const compact = (narrowLabels ?? container.clientWidth < 640);
        if (compact && !rt.compactTex) {
          const accent = LAYER_META[rt.mod.layer].colorHex;
          rt.compactTex = [
            createCompactBillboardTexture(rt.mod, accent, false),
            createCompactBillboardTexture(rt.mod, accent, true),
          ];
          disposables.push(...rt.compactTex);
        }
        const wantedTex = compact && rt.compactTex
          ? rt.compactTex[isSel ? 1 : 0]
          : isSel ? rt.selectedTex : rt.normalTex;
        if (rt.billboardMat.map !== wantedTex) {
          rt.billboardMat.map = wantedTex;
          rt.billboardMat.needsUpdate = true;
        }
        rt.billboardMat.opacity =
          isSel || isVisited || isHover || isRelated ? 1.0 : curTrace ? (compact ? 0.82 : 0.55) : 0.86;
      }

      for (const c of conduits) {
        if (curTrace) {
          c.mat.color.set("#334155");
          c.mat.emissive.set("#1E293B");
          c.mat.emissiveIntensity = 0.03;
          c.mat.opacity = 0.14;
          continue;
        }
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
          c.mat.opacity = 0.22;
        }
      }
    };

    const labelSprites: THREE.Sprite[] = [
      ...tierDecks.map((deck) => deck.label),
      ...pickables.filter((obj): obj is THREE.Sprite => obj instanceof THREE.Sprite),
    ];
    const labelWorld = new THREE.Vector3();
    const labelView = new THREE.Vector3();
    const labelScreen = new THREE.Vector3();
    const labelSize = new THREE.Vector2();
    let narrowLabels: boolean | null = null;

    const updateNarrowLabels = () => {
      renderer.getSize(labelSize);
      const w = labelSize.x;
      const h = labelSize.y;
      const narrow = w < 640;
      if (narrow !== narrowLabels) {
        narrowLabels = narrow;
        for (const deck of tierDecks) {
          const mat = deck.label.material;
          mat.map = narrow ? deck.shortTex : deck.tex;
          mat.needsUpdate = true;
          deck.label.scale.set(2.35, 0.35, 1);
        }
        for (const sprite of labelSprites) {
          sprite.center.set(0.5, 0.5);
          sprite.frustumCulled = !narrow;
        }
        if (!narrow) {
          for (const rt of moduleMap.values()) rt.billboard.scale.set(1.68, 0.47, 1);
        }
        updateVisualHighlights();
      }
      if (!narrow) return;

      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      const e = camera.projectionMatrix.elements;

      for (const deck of tierDecks) {
        deck.label.getWorldPosition(labelWorld);
        const depth = -labelView.copy(labelWorld).applyMatrix4(camera.matrixWorldInverse).z;
        const pixelsPerUnit = (e[5] * h) / (2 * Math.max(depth, camera.near));
        const height = Math.max(0.42, 18 / pixelsPerUnit);
        const img = deck.shortTex.image as HTMLCanvasElement;
        deck.label.scale.set((height * img.width) / img.height, height, 1);
      }

      const placed: LabelRect[] = [];
      const rectAt = (cx: number, cy: number, pw: number, ph: number): LabelRect => ({
        left: cx - pw / 2,
        top: cy - ph / 2,
        right: cx + pw / 2,
        bottom: cy + ph / 2,
      });
      const hint = container.nextElementSibling as HTMLElement | null;
      if (hint) {
        const hr = hint.getBoundingClientRect();
        if (hr.width > 0 && hr.height > 0) {
          placed.push({ left: 0, top: 0, right: w, bottom: hint.offsetTop + hint.offsetHeight });
        }
      }

      const selectedId = traceRef.current ? traceRef.current.activeModuleId : selectedRef.current;
      const modules = [...moduleMap.values()].sort(
        (a, b) => Number(b.mod.id === selectedId) - Number(a.mod.id === selectedId)
      );
      const ordered = [...tierDecks.map((deck) => deck.label), ...modules.map((rt) => rt.billboard)];

      for (const sprite of ordered) {
        sprite.center.set(0.5, 0.5);
        sprite.getWorldPosition(labelWorld);
        const depth = -labelView.copy(labelWorld).applyMatrix4(camera.matrixWorldInverse).z;
        if (depth <= camera.near) continue;
        labelScreen.copy(labelWorld).project(camera);
        const x = ((labelScreen.x + 1) * w) / 2;
        const y = ((1 - labelScreen.y) * h) / 2;

        if (typeof sprite.userData.moduleId === "string") {
          const img = sprite.material.map?.image as HTMLCanvasElement | undefined;
          if (img) {
            const aspect = img.width / img.height;
            const ph = Math.min(w < 340 ? 19 : 21, (w - 8) / aspect);
            const pixelsPerUnit = (e[5] * h) / (2 * depth);
            const height = ph / pixelsPerUnit;
            sprite.scale.set(height * aspect, height, 1);
          }
        }

        const pw = (sprite.scale.x * e[0] * w) / (2 * depth);
        const ph = (sprite.scale.y * e[5] * h) / (2 * depth);
        if (pw <= 0 || ph <= 0) continue;

        // On narrow maps, place tier labels in the free area below the modules.
        if (typeof sprite.userData.tierIndex === "number") {
          const order = 3 - sprite.userData.tierIndex;
          const cols = w >= 440 ? 4 : 2;
          const rows = 4 / cols;
          const col = order % cols;
          const row = Math.floor(order / cols);
          const cell = (w - 16) / cols;
          const cx = 8 + col * cell + cell / 2;
          const cy = h - 8 - ph / 2 - (rows - 1 - row) * (ph + 4);
          const boundedX = THREE.MathUtils.clamp(cx, 4 + pw / 2, Math.max(4 + pw / 2, w - 4 - pw / 2));
          sprite.center.set(0.5 - (boundedX - x) / pw, 0.5 + (cy - y) / ph);
          placed.push(rectAt(boundedX, cy, pw, ph));
          continue;
        }

        // Keep nearby labels fully visible without pulling distant offscreen labels into view.
        if (x < -pw || x > w + pw || y < -ph || y > h + ph) continue;
        const margin = 4;
        const minX = Math.min(margin + pw / 2, w / 2);
        const maxX = Math.max(w - margin - pw / 2, w / 2);
        const minY = Math.min(margin + ph / 2, h / 2);
        const maxY = Math.max(h - margin - ph / 2, h / 2);
        const startX = THREE.MathUtils.clamp(x, minX, maxX);
        const startY = THREE.MathUtils.clamp(y, minY, maxY);
        const gap = 3;
        const xs = [startX, minX, maxX];
        const ys = [startY, minY, maxY];
        for (const rect of placed) {
          xs.push(rect.left - gap - pw / 2, rect.right + gap + pw / 2);
          ys.push(rect.top - gap - ph / 2, rect.bottom + gap + ph / 2);
        }

        let cx = startX;
        let cy = startY;
        let best = Infinity;
        for (const testX of xs) {
          if (testX < minX || testX > maxX) continue;
          for (const testY of ys) {
            if (testY < minY || testY > maxY) continue;
            const distance = (testX - startX) ** 2 + (testY - startY) ** 2;
            if (distance >= best) continue;
            const rect = rectAt(testX, testY, pw, ph);
            const overlaps = placed.some((other) =>
              rect.left < other.right + gap - 0.01 &&
              rect.right + gap - 0.01 > other.left &&
              rect.top < other.bottom + gap - 0.01 &&
              rect.bottom + gap - 0.01 > other.top
            );
            if (!overlaps) {
              best = distance;
              cx = testX;
              cy = testY;
            }
          }
        }
        placed.push(rectAt(cx, cy, pw, ph));
        sprite.center.set(0.5 - (cx - x) / pw, 0.5 + (cy - y) / ph);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      let keepGoing = false;

      const targetExplode = explodeRef.current;
      if (Math.abs(currentExplodeVal - targetExplode) > 0.002) {
        currentExplodeVal = THREE.MathUtils.damp(currentExplodeVal, targetExplode, 7, dt);
        keepGoing = true;
      } else {
        currentExplodeVal = targetExplode;
      }

      for (const rt of moduleMap.values()) {
        rt.group.position.y = rt.baseY + (rt.tierIndex - 1.5) * currentExplodeVal * 1.1;
      }
      for (const deck of tierDecks) {
        const y = deck.baseY + (deck.tierIndex - 1.5) * currentExplodeVal * 1.1;
        deck.mesh.position.y = y;
        deck.label.position.y = y + 0.24;
      }

      if (Math.abs(currentExplodeVal - lastConduitExplode) > 0.015) {
        buildConduits(currentExplodeVal);
        buildTraceTubes(currentExplodeVal);
        lastConduitExplode = currentExplodeVal;
      }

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
      updateNarrowLabels();
      renderer.render(scene, camera);
      needsRender = false;

      if (keepGoing || needsRender) {
        if (isSoftwareGl) {
          if (softwareTimerId) window.clearTimeout(softwareTimerId);
          softwareTimerId = window.setTimeout(() => {
            softwareTimerId = 0;
            requestRender();
          }, 32);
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
        const w = Math.max(Math.floor(entry.contentRect.width), 1);
        const h = Math.max(Math.floor(entry.contentRect.height), 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (softwareTimerId) window.clearTimeout(softwareTimerId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlsStart);
      controls.removeEventListener("change", onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.domElement.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost, false);
      for (const c of conduits) {
        c.mesh.geometry.dispose();
        c.mat.dispose();
      }
      for (const t of traceMeshes) {
        t.mesh.geometry.dispose();
        t.mat.dispose();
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
      <div
        className={`${heightClass} rounded-xl border border-slate-700/70 bg-[#0F172A] flex flex-col items-center justify-center p-6 text-center gap-4`}
      >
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
    <div data-map="3d" className="w-full space-y-3">
      <div
        className={`relative architecture-map-print ${heightClass} w-full rounded-xl border border-slate-700/70 bg-[#0B1120] overflow-hidden select-none`}
      >
        {/* WebGL Canvas Host */}
        <div ref={mountRef} className="architecture-map-print-host w-full h-full" />

        {/* Clean non-clipping top-left hint (no backdrop-blur over WebGL) */}
        <div data-print-step={trace?.stepLabelRu && !hoveredMod ? "true" : undefined} className="architecture-map-hint pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] px-3 py-1.5 rounded-md bg-[#0F172A] border border-slate-700/80 text-xs text-slate-300 truncate">
          {hoveredMod ? (
            <span>
              <span className="font-mono text-sky-300">{hoveredMod.shortName}</span>
              {" · "}
              <span className="tabular-nums">{hoveredMod.linesOfCode} строк</span>
              {" · клик для выбора"}
            </span>
          ) : trace?.stepLabelRu ? (
            <span className="text-sky-200 font-medium">{trace.stepLabelRu}</span>
          ) : (
            <span>ЛКМ: вращение · Колесо: зум · Клик: выбор модуля</span>
          )}
        </div>

      </div>

      {/* Control bar below the map */}
      <ArchitectureMapBar
        dockOpen={dockOpen}
        onToggle={toggleDock}
        activePreset={activePreset}
        onPreset={handlePreset}
        explode={explode}
        onExplode={setExplode}
        onReset={() => {
          setExplode(0.25);
          handlePreset("iso");
        }}
      />
    </div>
  );
}
