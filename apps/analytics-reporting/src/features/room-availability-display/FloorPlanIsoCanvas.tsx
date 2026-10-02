import { useEffect, useMemo, useRef, useState } from "react";
import { Lock, LockOpen, Maximize2, Move, RotateCcw } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { cn } from "@repo/ui";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import {
  clusterBlocksByUnit,
  isStructuralBlock,
} from "../room-availability-floor-plan/lib/group-units";
import type { FloorPlanRoom } from "./floor-plan-rooms";

type Props = {
  layout: LayoutJSON;
  rooms: FloorPlanRoom[];
  selectedKey: string | null;
  onSelect: (room: FloorPlanRoom) => void;
  className?: string;
};

const DRAG_THRESHOLD = 6;

type MeshUserData = {
  roomKey: string | null;
  kind?: "block" | "edge" | "label";
};

export function FloorPlanIsoCanvas({ layout, rooms, selectedKey, onSelect, className }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const selectedRef = useRef(selectedKey);
  selectedRef.current = selectedKey;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const resetRef = useRef<(() => void) | null>(null);
  const [hover, setHover] = useState<{ room: FloorPlanRoom; x: number; y: number } | null>(null);
  const [isZoomLocked, setIsZoomLocked] = useState(true);

  const roomByKey = useMemo(() => new Map(rooms.map((r) => [r.key, r])), [rooms]);
  const roomByKeyRef = useRef(roomByKey);
  roomByKeyRef.current = roomByKey;

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.enableZoom = !isZoomLocked;
    }
  }, [isZoomLocked]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xffffff, 1);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.enableZoom = !isZoomLocked;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    scene.add(new THREE.AmbientLight(0xffffff, 1.25));
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.55);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.35);
    keyLight.position.set(10, 16, 8);
    scene.add(keyLight);
    const fill = new THREE.DirectionalLight(0xffffff, 0.18);
    fill.position.set(-8, 10, -5);
    scene.add(fill);

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const pickable: THREE.Object3D[] = [];

    let minX = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxZ = -Infinity;

    const clusters = [...clusterBlocksByUnit(layout).entries()];
    for (const [key, blocks] of clusters) {
      const primary = blocks[0];
      const structural = primary ? isStructuralBlock(primary) : true;
      const room = roomByKeyRef.current.get(key);
      const isFacility = Boolean(room?.isFacility || (room && !room.bookable && !room.rentable));
      const status = isFacility ? "DISABLED" : (room?.status ?? "AVAILABLE");
      const sc = AVAILABILITY_PLAN_STYLES[status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
      const height = structural ? 0.14 : isFacility ? 0.25 : 0.85;
      const pickableUnit = Boolean(room && !isFacility && (room.bookable || room.rentable));

      for (const b of blocks) {
        const w = Math.max(0.05, b.width_m);
        const d = Math.max(0.05, b.length_m);
        const cx = b.pos_x + w / 2;
        const cz = b.pos_y + d / 2;
        minX = Math.min(minX, b.pos_x);
        minZ = Math.min(minZ, b.pos_y);
        maxX = Math.max(maxX, b.pos_x + w);
        maxZ = Math.max(maxZ, b.pos_y + d);

        const geo = new THREE.BoxGeometry(w, height, d);
        geometries.push(geo);
        const faceMats = makeFaceMaterials(structural, sc);
        materials.push(...faceMats);
        const mesh = new THREE.Mesh(geo, faceMats);
        mesh.position.set(cx, height / 2, cz);
        if (b.rotation) mesh.rotation.y = THREE.MathUtils.degToRad(-b.rotation);
        mesh.userData = { roomKey: pickableUnit ? (room?.key ?? null) : null, kind: "block" } satisfies MeshUserData;
        roomGroup.add(mesh);
        if (pickableUnit) pickable.push(mesh);

        const edgeGeo = new THREE.EdgesGeometry(geo);
        geometries.push(edgeGeo);
        const edgeMat = new THREE.LineBasicMaterial({
          color: structural ? 0xd5dae4 : hexToInt(sc.stroke),
        });
        materials.push(edgeMat);
        const edges = new THREE.LineSegments(edgeGeo, edgeMat);
        edges.position.copy(mesh.position);
        edges.rotation.copy(mesh.rotation);
        edges.userData = { roomKey: pickableUnit ? (room?.key ?? null) : null, kind: "edge" } satisfies MeshUserData;
        roomGroup.add(edges);
      }

      if (room && !structural) {
        const main = blocks[0]!;
        const label = makeLabelSprite(room.code || room.name, sc.fill, sc.text);
        textures.push(label.texture);
        materials.push(label.sprite.material);
        label.sprite.position.set(
          main.pos_x + main.width_m / 2,
          height + 0.04,
          main.pos_y + main.length_m / 2,
        );
        const span = Math.max(main.width_m, main.length_m);
        const s = Math.min(3.2, Math.max(1.4, span * 0.55));
        label.sprite.scale.set(s, s * 0.28, 1);
        label.sprite.userData = { roomKey: pickableUnit ? room.key : null, kind: "label" } satisfies MeshUserData;
        roomGroup.add(label.sprite);
        if (pickableUnit) pickable.push(label.sprite);
      }
    }

    if (!Number.isFinite(minX)) {
      minX = 0;
      minZ = 0;
      maxX = layout.canvas.width_m;
      maxZ = layout.canvas.height_m;
    }

    const pad = 1.2;
    const gw = maxX - minX + pad * 2;
    const gd = maxZ - minZ + pad * 2;
    const floorGeo = new THREE.BoxGeometry(gw, 0.06, gd);
    geometries.push(floorGeo);
    const floorMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    materials.push(floorMat);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set((minX + maxX) / 2, -0.03, (minZ + maxZ) / 2);
    scene.add(floor);

    const center = new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
    const span = Math.max(gw, gd, 4);

    const fitCamera = () => {
      camera.position.set(center.x + span * 0.85, span * 0.72, center.z + span * 0.85);
      controls.target.copy(center);
      controls.update();
    };
    fitCamera();
    resetRef.current = fitCamera;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const drag = { x: 0, y: 0, moved: false, active: false };

    const sizeToHost = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    sizeToHost();
    const ro = new ResizeObserver(sizeToHost);
    ro.observe(host);

    const setPointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const hitRoom = (event: PointerEvent): FloorPlanRoom | null => {
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickable, false);
      const key = hits[0]?.object.userData?.roomKey as string | undefined;
      if (!key) return null;
      const room = roomByKeyRef.current.get(key) ?? null;
      if (room && (room.isFacility || (!room.bookable && !room.rentable))) return null;
      return room;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag.active = true;
      drag.moved = false;
      drag.x = event.clientX;
      drag.y = event.clientY;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (drag.active && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > DRAG_THRESHOLD) {
        drag.moved = true;
        setHover(null);
        return;
      }
      if (drag.active && drag.moved) return;
      const room = hitRoom(event);
      if (!room) {
        setHover(null);
        return;
      }
      const rect = host.getBoundingClientRect();
      setHover({
        room,
        x: event.clientX - rect.left + 12,
        y: event.clientY - rect.top + 12,
      });
    };
    const onPointerUp = (event: PointerEvent) => {
      const wasDrag = drag.moved;
      drag.active = false;
      drag.moved = false;
      if (wasDrag || event.button !== 0) return;
      const room = hitRoom(event);
      if (room && !room.isFacility && (room.bookable || room.rentable)) {
        onSelectRef.current(room);
      }
    };
    const onPointerLeave = () => {
      drag.active = false;
      setHover(null);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      roomGroup.traverse((obj) => {
        const data = obj.userData as MeshUserData;
        const key = data.roomKey;
        if (!key) return;
        const selected = selectedRef.current === key;
        const room = roomByKeyRef.current.get(key);
        const sc = room
          ? (AVAILABILITY_PLAN_STYLES[room.status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE)
          : AVAILABILITY_PLAN_STYLES.AVAILABLE;
        if (obj instanceof THREE.LineSegments) {
          const mat = obj.material as THREE.LineBasicMaterial;
          mat.color.set(selected ? 0x4f8ef7 : hexToInt(sc.stroke));
          return;
        }
        if (!(obj instanceof THREE.Mesh) || !Array.isArray(obj.material)) return;
        for (const m of obj.material) {
          if (!(m instanceof THREE.MeshStandardMaterial) || m.userData.face !== "top") continue;
          if (selected) {
            m.emissive.set(0x4f8ef7);
            m.emissiveIntensity = 0.16;
          } else {
            m.emissive.set(hexToInt(sc.fill));
            m.emissiveIntensity = 0.12;
          }
        }
      });
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      resetRef.current = null;
      controlsRef.current = null;
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [layout]);

  return (
    <div className={cn("relative h-full min-h-0 w-full", className)}>
      <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-lg border border-border bg-background/95 px-0.5 py-0.5 shadow-sm">
          {/* Lock Zoom Button (Only Lock Icon) */}
          <button
            type="button"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              isZoomLocked
                ? "bg-primary/15 text-primary font-bold hover:bg-primary/20 shadow-2xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
            onClick={() => setIsZoomLocked((prev) => !prev)}
            aria-label={isZoomLocked ? "Unlock zoom" : "Lock zoom"}
            title={isZoomLocked ? "Zoom is locked (Click to unlock)" : "Lock zoom"}
            aria-pressed={isZoomLocked}
          >
            {isZoomLocked ? (
              <Lock className="size-3.5" aria-hidden />
            ) : (
              <LockOpen className="size-3.5" aria-hidden />
            )}
          </button>
          <div className="h-3.5 w-px bg-border/70 mx-0.5" />
          <button
            type="button"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => resetRef.current?.()}
            aria-label="Reset camera"
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => resetRef.current?.()}
            aria-label="Fit floor plan to view"
          >
            <Maximize2 className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="pointer-events-none hidden items-center gap-1 rounded-md bg-background/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground md:inline-flex">
          <Move className="size-3" aria-hidden /> Drag to rotate {isZoomLocked ? "· Zoom locked" : "· Scroll to zoom"}
        </div>
      </div>
      <div
        ref={hostRef}
        className="h-full min-h-0 w-full overflow-hidden rounded-xl border border-border bg-background"
      />
      {hover ? <IsoHoverCard room={hover.room} x={hover.x} y={hover.y} /> : null}
    </div>
  );
}

function hexToInt(hex: string) {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return 0x888888;
  return Number.parseInt(raw, 16);
}

function makeFaceMaterials(
  structural: boolean,
  sc: { fill: string; stroke: string },
): THREE.MeshStandardMaterial[] {
  const top = new THREE.MeshStandardMaterial({
    color: structural ? 0xffffff : hexToInt(sc.fill),
    emissive: structural ? 0xffffff : hexToInt(sc.fill),
    emissiveIntensity: 0.12,
    roughness: 0.78,
    metalness: 0,
  });
  top.userData.face = "top";
  const side = new THREE.MeshStandardMaterial({
    color: structural ? 0xe8eaf0 : hexToInt(sc.stroke),
    roughness: 0.62,
    metalness: 0,
  });
  const bottom = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
  });
  return [side, side, top, bottom, side, side];
}

function makeLabelSprite(text: string, fill: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pad = 16;
        ctx.fillStyle = "#ffffff";
    roundRect(ctx, pad, 28, canvas.width - pad * 2, 72, 16);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "700 48px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, 64, canvas.width - 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  return { sprite, texture };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function IsoHoverCard({ room, x, y }: { room: FloorPlanRoom; x: number; y: number }) {
  const sc = AVAILABILITY_PLAN_STYLES[room.status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
  return (
    <div
      className="pointer-events-none absolute z-20 w-[220px] rounded-xl border border-border bg-background p-3 text-foreground shadow-xl"
      style={{ left: x, top: y }}
    >
      <p className="text-sm font-semibold">{room.code || room.name}</p>
      <dl className="mt-2 space-y-1 text-[11px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Capacity</dt>
          <dd>{room.capacity != null ? `${room.capacity} person` : "—"}</dd>
        </div>
        {room.unitTypeName ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Type</dt>
            <dd className="truncate">{room.unitTypeName}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full" style={{ background: sc.dot }} />
            {sc.label}
          </dd>
        </div>
      </dl>
    </div>
  );
}
