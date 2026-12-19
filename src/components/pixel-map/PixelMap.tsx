"use client";

import Link from "next/link";
import { MarketChart } from "@/components/charts/TgpChart";
import { Crosshair, LocateFixed, Minus, Plus, RotateCcw, ScanSearch, Search, SquareDashedMousePointer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { viewportTiles, type Tile } from "@/lib/map/tiles";
import {colorContrast,pixelOutline} from "@/lib/map/color";
import { invalidateMapTiles, loadMapTiles } from "./mapTiles";

type Point = { x: number; y: number };
type Camera = { zoom: number; panX: number; panY: number };
type PointerStart = { x: number; y: number; panX: number; panY: number; world: Point; moved: boolean };
type PixelRecord = { pixel_id: number; x: number; y: number; status: "available" | "owned" | "listed"; color: string; owner_username: string | null; is_mine: boolean; asking_price_cents: number | null; primary_price_cents: number | null; ownership_changes: number };
type MapPixel = { id: number; x: number; y: number; status: "available" | "owned" | "listed"; color: string; asking_price_cents: number | null };
type MapFilter = "all" | "mine" | "listed" | "recently-sold" | "recently-updated" | "unowned";
const WORLD = 1000;
const DEFAULT_COLOR = "#7186A2";
const displayColor = (pixel?: {color:string;status:string}|null) =>
  !pixel || (pixel.status === "available" && pixel.color.toUpperCase() === "#D4DBE5") ? DEFAULT_COLOR : pixel.color || DEFAULT_COLOR;
const FILTERS: { value: MapFilter; label: string }[] = [
  { value: "all", label: "All pixels" }, { value: "mine", label: "My pixels" }, { value: "listed", label: "Pixels for sale" },
  { value: "recently-sold", label: "Recently sold" }, { value: "recently-updated", label: "Recently updated" }, { value: "unowned", label: "Unowned pixels" },
];
const COLOR_PRESETS = [DEFAULT_COLOR, "#8EB7FF", "#68D7B5", "#F4C95D", "#F28B82", "#D6A5F5", "#F1A7CE", "#344054"];

export default function PixelMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rasterRef = useRef<HTMLCanvasElement | null>(null);
  const rasterPixels = useRef(new Map<number, MapPixel>());
  const imageRef = useRef<ImageData | null>(null);
  const layerRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<PointerStart | null>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const pinchDistanceRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const openedQueryRef = useRef(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera>({ zoom: 1, panX: 0, panY: 0 });
  const [selected, setSelected] = useState<Point | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [hovered, setHovered] = useState<Point | null>(null);
  const [hoverScreen, setHoverScreen] = useState<Point | null>(null);
  const [hoverRecord, setHoverRecord] = useState<PixelRecord | null>(null);
  const [pixelRecord, setPixelRecord] = useState<PixelRecord | null>(null);
  const [pixelLoading, setPixelLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectionRect, setSelectionRect] = useState<{ start: Point; end: Point } | null>(null);
  const [visiblePixels, setVisiblePixels] = useState<Map<number, MapPixel>>(new Map());
  const [mapLoading, setMapLoading] = useState(false);
  const [mapLoadError, setMapLoadError] = useState("");
  const [mapRetry, setMapRetry] = useState(0);
  const lastFilter = useRef<MapFilter>("all");
  const [mapFilter, setMapFilter] = useState<MapFilter>("all");
  const [searchValue, setSearchValue] = useState("");
  const [mapError, setMapError] = useState("");
  const [colorBusy, setColorBusy] = useState(false);
  const [themeRevision, setThemeRevision] = useState(0);
  const [purchaseRevision, setPurchaseRevision] = useState(0);
  const [purchaseNotice, setPurchaseNotice] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectionPrices, setSelectionPrices] = useState<PixelRecord[] | null>(null);
  const [selectionError, setSelectionError] = useState("");
  const priceCache = useRef(new Map<number, PixelRecord>());
  const hoverCache = useRef(new Map<number, {record: PixelRecord; expires: number}>());

  useEffect(() => { priceCache.current.clear(); hoverCache.current.clear(); }, [purchaseRevision]);

  const baseScale = Math.min(dimensions.width, dimensions.height) * 0.88 / WORLD;
  const scale = baseScale * camera.zoom;
  const origin = useMemo(() => ({
    x: (dimensions.width - WORLD * baseScale * camera.zoom) / 2 + camera.panX,
    y: (dimensions.height - WORLD * baseScale * camera.zoom) / 2 + camera.panY,
  }), [baseScale, camera.panX, camera.panY, camera.zoom, dimensions]);
  const pixelId = selected ? selected.y * WORLD + selected.x + 1 : hovered ? hovered.y * WORLD + hovered.x + 1 : null;
  const selectionCount = selectedIds.length;
  const tilesKey = JSON.stringify(scale > 0 ? viewportTiles(-origin.x/scale,-origin.y/scale,(dimensions.width-origin.x)/scale,(dimensions.height-origin.y)/scale) : []);

  useEffect(() => {
    let active = true;
    setSelectionPrices(null);
    setSelectionError("");
    if (!selectedIds.length || !isSupabaseConfigured()) return;
    async function loadPrices() {
      const db = createClient();
      const rows: PixelRecord[] = [];
      const missing = selectedIds.filter(id => !priceCache.current.has(id));
      for (let i = 0; i < missing.length; i += 10) {
        const batch = missing.slice(i, i + 10);
        const results = await Promise.all(batch.map(id => db.rpc("get_pixel_detail", { p_pixel_id: id })));
        if (!active) return;
        for (let j = 0; j < results.length; j++) {
          const result = results[j];
          if (result.error || !result.data?.[0]) { setSelectionError("Could not load selection prices. Select again to retry."); return; }
          priceCache.current.set(batch[j], result.data[0] as PixelRecord);
        }
      }
      for (const id of selectedIds) {
        const row = priceCache.current.get(id);
        if (!row) return;
        rows.push(row);
      }
      if (active) setSelectionPrices(rows);
    }
    void loadPrices();
    return () => { active = false; };
  }, [selectedIds, purchaseRevision]);

  const selectionTotal = selectionPrices && selectionPrices.length === selectedIds.length
    ? selectionPrices.reduce((sum, p) => sum + (p.status === "available" ? p.primary_price_cents ?? 0 : p.status === "listed" ? p.asking_price_cents ?? 0 : 0), 0)
    : null;
  const selectionBuyable = Boolean(selectionPrices?.length === selectedIds.length && selectionPrices?.every(p =>
    (p.status === "available" && p.primary_price_cents != null) || (p.status === "listed" && !p.is_mine && p.asking_price_cents != null)));

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const observer = new ResizeObserver(([entry]) => setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(parent); return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (openedQueryRef.current || !dimensions.width || !dimensions.height) return;
    const rawId = new URLSearchParams(window.location.search).get("pixel");
    const id = Number(rawId);
    if (!rawId || !Number.isInteger(id) || id < 1 || id > WORLD * WORLD) { openedQueryRef.current = true; return; }
    openedQueryRef.current = true;
    const point = { x: (id - 1) % WORLD, y: Math.floor((id - 1) / WORLD) };
    setSearchValue(String(id)); setSelected(point); setSelectedIds([id]);
    const targetZoom = 18;
    const targetScale = baseScale * targetZoom;
    setCamera({ zoom: targetZoom, panX: (WORLD / 2 - point.x - 0.5) * targetScale, panY: (WORLD / 2 - point.y - 0.5) * targetScale });
  }, [baseScale, dimensions]);

  useEffect(() => {
    const observer = new MutationObserver(() => setThemeRevision((value) => value + 1));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!rasterRef.current) {
      rasterRef.current = document.createElement("canvas");
      rasterRef.current.width = WORLD; rasterRef.current.height = WORLD;
    }
    const ctx = rasterRef.current.getContext("2d");
    if (!ctx) return;
    if (!imageRef.current) imageRef.current = ctx.createImageData(WORLD, WORLD);
    const image = imageRef.current, bytes = image.data, previous = rasterPixels.current;
    let changed = false;
    for (const [id, pixel] of previous) {
      if (!visiblePixels.has(id)) { bytes[(pixel.y * WORLD + pixel.x) * 4 + 3] = 0; changed = true; }
    }
    for (const [id, pixel] of visiblePixels) {
      if (previous.has(id) && displayColor(previous.get(id)) === displayColor(pixel)) continue;
      const rgb = Number.parseInt(displayColor(pixel).replace("#", ""), 16);
      const i = (pixel.y * WORLD + pixel.x) * 4;
      bytes[i] = (rgb >> 16) & 255; bytes[i+1] = (rgb >> 8) & 255; bytes[i+2] = rgb & 255; bytes[i+3] = 255;
      changed = true;
    }
    if (changed) ctx.putImageData(image, 0, 0);
    rasterPixels.current = visiblePixels;
  }, [visiblePixels]);

  useEffect(() => {
    if (!dimensions.width || !dimensions.height || !scale || !rasterRef.current) return;
    if (!layerRef.current) layerRef.current = document.createElement("canvas");
    const layer = layerRef.current, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(dimensions.width*dpr), height = Math.round(dimensions.height*dpr);
    if (layer.width !== width || layer.height !== height) { layer.width = width; layer.height = height; }
    const ctx = layer.getContext("2d"); if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,dimensions.width,dimensions.height);
    const left = Math.max(0,Math.floor(-origin.x/scale)), top = Math.max(0,Math.floor(-origin.y/scale));
    const right = Math.min(WORLD-1,Math.ceil((dimensions.width-origin.x)/scale));
    const bottom = Math.min(WORLD-1,Math.ceil((dimensions.height-origin.y)/scale));
    const boardColor=document.documentElement.dataset.theme==="light"?"#F6F8FB":"#111924";
    if (scale < 4 && visiblePixels.size < 20000) {
      for (const pixel of visiblePixels.values()) {
        if (pixel.x < left || pixel.x > right || pixel.y < top || pixel.y > bottom) continue;
        const color=displayColor(pixel),x=Math.floor(origin.x+pixel.x*scale),y=Math.floor(origin.y+pixel.y*scale),size=Math.max(1,scale);
        if(colorContrast(color,boardColor)<2.5){
          ctx.fillStyle=pixelOutline(color);ctx.fillRect(x-1,y-1,size+2,size+2);
        }
        ctx.fillStyle=color;ctx.fillRect(x,y,size,size);
      }
    } else {
      ctx.imageSmoothingEnabled = scale < 1;
      ctx.drawImage(rasterRef.current,origin.x,origin.y,WORLD*scale,WORLD*scale);
    }
    if (scale >= 4) {
      ctx.strokeStyle = document.documentElement.dataset.theme === "light" ? "rgba(35,51,74,.23)" : "rgba(4,8,14,.32)";
      ctx.lineWidth = Math.min(.7,scale*.08);
      for (let y=top;y<=bottom;y++) for (let x=left;x<=right;x++) {
        const pixel = visiblePixels.get(y*WORLD+x+1); if (!pixel) continue;
        const sx=origin.x+x*scale, sy=origin.y+y*scale;
        ctx.strokeRect(sx,sy,scale,scale);
        if(colorContrast(displayColor(pixel),boardColor)<2.5){
          ctx.save();ctx.strokeStyle=pixelOutline(displayColor(pixel));ctx.lineWidth=1.5;
          ctx.strokeRect(sx+0.75,sy+0.75,Math.max(1,scale-1.5),Math.max(1,scale-1.5));ctx.restore();
        }
        if (pixel.status === "listed" && scale >= 6) {
          ctx.save();ctx.strokeStyle="rgba(232,184,208,.88)";ctx.lineWidth=1.2;
          ctx.strokeRect(sx+1,sy+1,scale-2,scale-2);ctx.restore();
        }
      }
    }
  }, [dimensions, origin, scale, visiblePixels, themeRevision]);

  useEffect(() => {
    const canvas = canvasRef.current; const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !dimensions.width || !dimensions.height || !scale) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(dimensions.width * dpr), height = Math.round(dimensions.height * dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, dimensions.width, dimensions.height);
    ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "#e8edf4" : "#0a0d12";
    ctx.fillRect(0, 0, dimensions.width, dimensions.height);
    const { x: originX, y: originY } = origin;
    ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "#f6f8fb" : "#111924";
    ctx.fillRect(originX, originY, WORLD * scale, WORLD * scale);

    if (layerRef.current) { ctx.globalAlpha = .92; ctx.drawImage(layerRef.current,0,0,dimensions.width,dimensions.height); ctx.globalAlpha = 1; }

    const gridStep = scale >= 0.3 ? 10 : 100;
    const gridAlpha = scale >= 0.3 ? Math.min(0.2, 0.055 + scale * 0.012) : 0.12;
    ctx.strokeStyle = document.documentElement.dataset.theme === "light" ? `rgba(44,63,89,${gridAlpha})` : `rgba(208,222,244,${gridAlpha})`;
    ctx.lineWidth = 1; ctx.beginPath();
    const startX = Math.max(0, Math.floor(-originX / scale / gridStep) * gridStep);
    const endX = Math.min(WORLD, Math.ceil((dimensions.width - originX) / scale / gridStep) * gridStep);
    const startY = Math.max(0, Math.floor(-originY / scale / gridStep) * gridStep);
    const endY = Math.min(WORLD, Math.ceil((dimensions.height - originY) / scale / gridStep) * gridStep);
    for (let x = startX; x <= endX; x += gridStep) { const screenX = Math.round(originX + x * scale) + 0.5; ctx.moveTo(screenX, Math.max(0, originY)); ctx.lineTo(screenX, Math.min(dimensions.height, originY + WORLD * scale)); }
    for (let y = startY; y <= endY; y += gridStep) { const screenY = Math.round(originY + y * scale) + 0.5; ctx.moveTo(Math.max(0, originX), screenY); ctx.lineTo(Math.min(dimensions.width, originX + WORLD * scale), screenY); }
    ctx.stroke();
    ctx.strokeStyle = document.documentElement.dataset.theme === "light" ? "rgba(62,94,137,.5)" : "rgba(170,200,242,.5)"; ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(originX) + 0.5, Math.round(originY) + 0.5, Math.round(WORLD * scale), Math.round(WORLD * scale));

    for (const id of selectedIds) {
      const x = (id - 1) % WORLD; const y = Math.floor((id - 1) / WORLD);
      const screenX = originX + x * scale; const screenY = originY + y * scale;
      ctx.fillStyle = "rgba(169,201,245,.35)"; ctx.fillRect(screenX, screenY, Math.max(scale, 2), Math.max(scale, 2));
      ctx.strokeStyle = "#A9C9F5"; ctx.lineWidth = Math.max(1.5, Math.min(2.5, scale * 0.2));
      ctx.strokeRect(screenX - 1, screenY - 1, Math.max(scale + 2, 4), Math.max(scale + 2, 4));
    }
    if (hovered && !selected) {
      const hx = originX + hovered.x * scale; const hy = originY + hovered.y * scale;
      ctx.strokeStyle = "#E8B8D0"; ctx.lineWidth = 1.5; ctx.strokeRect(hx - 1, hy - 1, Math.max(scale + 2, 4), Math.max(scale + 2, 4));
    }
    if (selectionRect) {
      const x = originX + Math.min(selectionRect.start.x, selectionRect.end.x) * scale;
      const y = originY + Math.min(selectionRect.start.y, selectionRect.end.y) * scale;
      const w = Math.max(scale, (Math.abs(selectionRect.end.x - selectionRect.start.x) + 1) * scale);
      const h = Math.max(scale, (Math.abs(selectionRect.end.y - selectionRect.start.y) + 1) * scale);
      ctx.fillStyle = "rgba(169,201,245,.08)"; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "#A9C9F5"; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
    }
  }, [camera, dimensions, origin, scale, selected, selectedIds, hovered, selectionRect, visiblePixels, themeRevision]);

  const zoomAt = useCallback((factor: number, anchor?: Point) => {
    setCamera((current) => {
      const nextZoom = Math.min(42, Math.max(1, current.zoom * factor));
      if (!dimensions.width || !dimensions.height || nextZoom === current.zoom) return current;
      const point = anchor ?? { x: dimensions.width / 2, y: dimensions.height / 2 };
      const currentScale = baseScale * current.zoom; const nextScale = baseScale * nextZoom;
      const originX = (dimensions.width - WORLD * currentScale) / 2 + current.panX; const originY = (dimensions.height - WORLD * currentScale) / 2 + current.panY;
      const worldX = (point.x - originX) / currentScale; const worldY = (point.y - originY) / currentScale;
      return { zoom: nextZoom, panX: point.x - (dimensions.width - WORLD * nextScale) / 2 - worldX * nextScale, panY: point.y - (dimensions.height - WORLD * nextScale) / 2 - worldY * nextScale };
    });
  }, [baseScale, dimensions]);

  function animateZoom(factor: number) {
    const zoom = Math.min(42, Math.max(1, camera.zoom * factor));
    if (zoom === camera.zoom) return;
    const target = { zoom, panX: camera.panX * zoom / camera.zoom, panY: camera.panY * zoom / camera.zoom };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCamera(target); return; }
    if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    const from = camera, start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now-start)/190), ease = 1-Math.pow(1-t, 3);
      setCamera({ zoom: from.zoom+(target.zoom-from.zoom)*ease, panX: from.panX+(target.panX-from.panX)*ease, panY: from.panY+(target.panY-from.panY)*ease });
      if (t<1) frameRef.current=requestAnimationFrame(tick); else frameRef.current=null;
    };
    frameRef.current=requestAnimationFrame(tick);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.cancelable) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.001), { x: event.clientX - rect.left, y: event.clientY - rect.top });
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [zoomAt]);

  useEffect(() => {
    const tiles = JSON.parse(tilesKey) as Tile[];
    const changedFilter = lastFilter.current !== mapFilter;
    lastFilter.current = mapFilter;
    setMapLoadError("");
    if (changedFilter) setVisiblePixels(new Map());
    if (!tiles.length || !isSupabaseConfigured() || mapFilter === "unowned") {
      setVisiblePixels(new Map()); setMapLoading(false); return;
    }
    const controller = new AbortController(), loaded = new Map<number, MapPixel>();
    let pending = new Map<number, MapPixel>();
    let flushTimer: number | undefined;
    setMapLoading(true);
    const flush = () => {
      flushTimer = undefined;
      if (controller.signal.aborted) return;
      const batch = pending;
      pending = new Map();
      setVisiblePixels(previous => {
        const next = new Map(previous);
        for (const [id, pixel] of batch) next.set(id, pixel);
        return next;
      });
    };
    // Let zooming and panning settle before starting another network request.
    const startTimer = window.setTimeout(() => {
      void loadMapTiles(tiles, mapFilter, controller.signal, rows => {
        for (const pixel of rows) { loaded.set(pixel.id, pixel); pending.set(pixel.id, pixel); }
        if (flushTimer === undefined) flushTimer = window.setTimeout(flush, 200);
      }).then(failures => {
      if (!controller.signal.aborted) {
        if (flushTimer !== undefined) window.clearTimeout(flushTimer);
        if (failures.length) {
          setVisiblePixels(previous => new Map([...previous, ...loaded]));
          setMapLoadError(failures[0]);
        } else setVisiblePixels(loaded);
        setMapLoading(false);
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setMapLoadError(error instanceof Error ? error.message : "Map data could not be loaded.");
        setMapLoading(false);
      }
    });
    }, 180);
    return () => { window.clearTimeout(startTimer); controller.abort(); if (flushTimer !== undefined) window.clearTimeout(flushTimer); };
  }, [tilesKey, mapFilter, purchaseRevision, mapRetry]);

  const pointFromScreen = useCallback((p: Point) => ({ x: Math.floor((p.x - origin.x) / scale), y: Math.floor((p.y - origin.y) / scale) }), [origin, scale]);
  const localPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => { const rect = event.currentTarget.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top }; };
  const validPoint = (point: Point) => point.x >= 0 && point.x < WORLD && point.y >= 0 && point.y < WORLD;

  function onPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const p = localPoint(event); pointersRef.current.set(event.pointerId, p); event.currentTarget.setPointerCapture(event.pointerId);
    if (pointersRef.current.size >= 2) { pointerRef.current = null; pinchDistanceRef.current = 0; setIsDragging(true); return; }
    const world = pointFromScreen(p);
    pointerRef.current = { ...p, panX: camera.panX, panY: camera.panY, world, moved: false };
    setIsDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const p = localPoint(event); if (pointersRef.current.has(event.pointerId)) pointersRef.current.set(event.pointerId, p);
    if (pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()]; const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const anchor = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (pinchDistanceRef.current > 0) zoomAt(distance / pinchDistanceRef.current, anchor);
      pinchDistanceRef.current = distance; return;
    }
    const start = pointerRef.current;
    if (!start) {
      if (event.pointerType === "mouse") {
        const world = pointFromScreen(p); setHovered(previous => validPoint(world) ? previous?.x === world.x && previous.y === world.y ? previous : world : null); setHoverScreen(p);
      }
      return;
    }
    if (Math.hypot(p.x - start.x, p.y - start.y) > 4) start.moved = true;
    if (selectionMode && start.moved) { const end = pointFromScreen(p); setSelectionRect({ start: start.world, end: end }); }
    else if (!selectionMode && start.moved) setCamera((current) => ({ ...current, panX: start.panX + p.x - start.x, panY: start.panY + p.y - start.y }));
    if (event.pointerType === "mouse") { const point = pointFromScreen(p); setHovered(previous => validPoint(point) ? previous?.x === point.x && previous.y === point.y ? previous : point : null); setHoverScreen(p); }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(event.pointerId); if (pointersRef.current.size < 2) pinchDistanceRef.current = 0;
    const start = pointerRef.current;
    if (start && !start.moved) {
      const point = pointFromScreen(localPoint(event));
      if (validPoint(point)) {
        const id = point.y * WORLD + point.x + 1;
        const nextIds = selectedIds.includes(id) ? selectedIds.filter(entry => entry !== id) : selectedIds.length < 100 ? [...selectedIds, id] : selectedIds;
        const last = nextIds.at(-1);
        setSelectedIds(nextIds);
        setSelected(last == null ? null : { x: (last - 1) % WORLD, y: Math.floor((last - 1) / WORLD) });
        setPixelRecord(null); setMapError(""); setPurchaseNotice("");
        setSelectionRect(null);
      }
    } else if (start?.moved && selectionMode && selectionRect) {
      const left = Math.max(0, Math.min(selectionRect.start.x, selectionRect.end.x)); const right = Math.min(WORLD - 1, Math.max(selectionRect.start.x, selectionRect.end.x));
      const top = Math.max(0, Math.min(selectionRect.start.y, selectionRect.end.y)); const bottom = Math.min(WORLD - 1, Math.max(selectionRect.start.y, selectionRect.end.y));
      const ids: number[] = [];
      for (let y = top; y <= bottom && ids.length < 100; y++) for (let x = left; x <= right && ids.length < 100; x++) ids.push(y * WORLD + x + 1);
      if (ids.length) { setSelectedIds(ids); setSelected({ x: (ids[0] - 1) % WORLD, y: Math.floor((ids[0] - 1) / WORLD) }); setPixelRecord(null); }
      setSelectionRect(null);
    }
    pointerRef.current = null; if (!pointersRef.current.size) setIsDragging(false);
  }

  useEffect(() => {
    if (!selected) { setPixelRecord(null); setPixelLoading(false); return; }
    if (!isSupabaseConfigured()) { setPixelRecord(null); setPixelLoading(false); return; }
    const id = selected.y * WORLD + selected.x + 1; const controller = new AbortController();
    setPixelLoading(true);
    async function loadPixel() {
      const { data, error } = await createClient().rpc("get_pixel_detail", { p_pixel_id: id }).abortSignal(controller.signal);
      if (error || !data?.[0]) throw new Error("Pixel data is unavailable. Apply the latest Supabase migrations.");
      return data[0] as PixelRecord;
    }
    void loadPixel().then((record) => { if (!controller.signal.aborted) setPixelRecord(record); })
      .catch((error: unknown) => { if (!controller.signal.aborted) { setPixelRecord(null); setMapError(error instanceof Error ? error.message : "Pixel detail data is unavailable."); } })
      .finally(() => { if (!controller.signal.aborted) setPixelLoading(false); });
    return () => controller.abort();
  // Keep the selected coordinate as the fetch key; color state is refreshed from the database.
  }, [selected, purchaseRevision]);

  useEffect(() => {
    if (!hovered || !isSupabaseConfigured()) { setHoverRecord(null); return; }
    const id = hovered.y * WORLD + hovered.x + 1;
    const cached = hoverCache.current.get(id);
    if (cached && cached.expires > Date.now()) { setHoverRecord(cached.record); return; }
    setHoverRecord(null);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const { data } = await createClient().rpc("get_pixel_detail", { p_pixel_id: id }).abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      const record = (data?.[0] as PixelRecord | undefined) ?? null;
      if (record) {
        if (hoverCache.current.size >= 500) hoverCache.current.delete(hoverCache.current.keys().next().value!);
        hoverCache.current.set(id, {record, expires: Date.now()+30000});
      }
      setHoverRecord(record);
    }, 250);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [hovered]);

  function centerOn(point: Point, nextZoom = Math.max(camera.zoom, 18)) {
    if (!validPoint(point)) return;
    const targetScale = baseScale * Math.min(42, nextZoom);
    const target = { zoom: Math.min(42, nextZoom), panX: (WORLD / 2 - point.x - 0.5) * targetScale, panY: (WORLD / 2 - point.y - 0.5) * targetScale };
    const from = camera; const startAt = performance.now();
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    const animate = (now: number) => {
      const t = Math.min(1, (now - startAt) / 350); const eased = 1 - Math.pow(1 - t, 3);
      setCamera({ zoom: from.zoom + (target.zoom - from.zoom) * eased, panX: from.panX + (target.panX - from.panX) * eased, panY: from.panY + (target.panY - from.panY) * eased });
      if (t < 1) frameRef.current = requestAnimationFrame(animate); else frameRef.current = null;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frameRef.current = null; setCamera(target);
    } else frameRef.current = requestAnimationFrame(animate);
    const id = point.y * WORLD + point.x + 1; setSelected(point); setSelectedIds([id]); setPixelRecord(null);
  }

  function searchPixel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const value = searchValue.trim();
    const coordinates = value.match(/^(\d{1,3})\s*,\s*(\d{1,3})$/);
    if (coordinates) { centerOn({ x: Number(coordinates[1]), y: Number(coordinates[2]) }); return; }
    const id = Number(value.replace(/^#/, ""));
    if (!Number.isInteger(id) || id < 1 || id > WORLD * WORLD) { setMapError("Enter a pixel ID from 1 to 1,000,000 or coordinates such as 120, 45."); return; }
    centerOn({ x: (id - 1) % WORLD, y: Math.floor((id - 1) / WORLD) });
  }

  async function saveColor(color: string) {
    if (!selectedIds.length || !pixelRecord?.is_mine || !isSupabaseConfigured()) return;
    setColorBusy(true); setMapError("");
    const { data, error } = await createClient().rpc("set_pixel_colors", { p_pixel_ids: selectedIds, p_color: color });
    setColorBusy(false);
    if (error) { setMapError(error.message); return; }
    if (data !== selectedIds.length) { setMapError("The selected pixels could not all be updated."); return; }
    invalidateMapTiles();
    setPurchaseRevision(revision => revision + 1);
    setPixelRecord((record) => record ? { ...record, color: color.toUpperCase() } : record);
    for (const id of selectedIds) {
      const cached = priceCache.current.get(id);
      if (cached) priceCache.current.set(id, { ...cached, color: color.toUpperCase() });
    }
    setPurchaseNotice("Pixel color saved.");
    setVisiblePixels((current) => { const updated = new Map(current); for (const id of selectedIds) { const item = updated.get(id); if (item) updated.set(id, { ...item, color: color.toUpperCase() }); } return updated; });
  }

  async function buySelection() {
    if (!selectedIds.length || !selectionBuyable || !isSupabaseConfigured()) return;
    setBulkBusy(true); setPurchaseNotice(""); setMapError("");
    const db = createClient();
    const completed: number[] = [];
    try {
      for (const id of selectedIds) {
        const { error } = await db.rpc("purchase_pixel", { p_pixel_id: id, p_idempotency_key: crypto.randomUUID() });
        if (error) throw new Error(error.message);
        completed.push(id);
      }
      setPurchaseNotice(`${completed.length} pixels purchased with demo credits.`);
    } catch (error) {
      setMapError(`Purchased ${completed.length} of ${selectedIds.length}. ${error instanceof Error ? error.message : "Purchase failed."}`);
    } finally {
      invalidateMapTiles();
      const remaining = selectedIds.filter(id => !completed.includes(id));
      setSelectedIds(remaining);
      setSelected(remaining.length ? { x: (remaining[0]-1) % WORLD, y: Math.floor((remaining[0]-1) / WORLD) } : null);
      setBulkBusy(false);
      setPurchaseRevision(revision => revision + 1);
    }
  }

  const tooltipPixel = hovered ? visiblePixels.get(hovered.y * WORLD + hovered.x + 1) : null;
  const canEditColor = Boolean(selectedIds.length > 0 && pixelRecord?.is_mine);
  const statusLabel = selected && pixelLoading ? "Loading…" : selected && !pixelRecord ? isSupabaseConfigured() ? "Unavailable" : "Connect Supabase" : pixelRecord?.status === "owned" ? "Owned" : pixelRecord?.status === "listed" ? "Listed" : "Open";

  return <div className="explore-shell">
    <header className="explore-header"><div><h1>Explore the universe</h1><p>Inspect pixel ownership, availability and current listings across the map.</p></div><div className="universe-count"><strong className="financial-data">1,000,000</strong><span>unique coordinates</span></div></header>
    <form className="map-search" onSubmit={searchPixel}><Search size={15} /><input value={searchValue} onChange={(event) => setSearchValue(event.target.value)} aria-label="Find pixel by ID or coordinates" placeholder="Pixel ID or X, Y coordinates" /><button type="submit">Find</button></form>
    {mapError && <p className="market-notice error map-error" role="status">{mapError}</p>}
    {mapLoadError && <div className="market-notice error map-error" role="status">
      <span>Some map data could not be loaded. Previously loaded pixels remain visible.</span>{" "}
      <button type="button" className="map-retry" onClick={()=>setMapRetry(v=>v+1)}>Retry</button>
      <details><summary>Details</summary>{mapLoadError}</details>
    </div>}
    <section className="explore-layout" aria-label="Interactive pixel map">
      <div className="map-frame"><div className="canvas-label"><ScanSearch size={15} /> PIXEL UNIVERSE <span>1000 × 1000</span><select aria-label="Map visualization filter" value={mapFilter} onChange={(event) => setMapFilter(event.target.value as MapFilter)}>{FILTERS.map((filter) => <option value={filter.value} key={filter.value}>{filter.label}</option>)}</select></div>
        <div className="canvas-wrap"><canvas ref={canvasRef} aria-label="Interactive map. Drag to pan, pinch or scroll to zoom, and select coordinates. Tap pixels to select several for purchase, or enable area selection." className={isDragging ? "dragging" : ""} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={() => { if (!pointerRef.current) { setHovered(null); setHoverScreen(null); } }} />
          {scale >= 3 && selectedIds.map(id => {
            const left = origin.x + ((id - 1) % WORLD) * scale;
            const top = origin.y + Math.floor((id - 1) / WORLD) * scale;
            if (left + scale < 0 || top + scale < 0 || left > dimensions.width || top > dimensions.height) return null;
            return <span key={id} className="map-selection-outline" aria-hidden="true" style={{ left, top, width: scale, height: scale }}/>;
          })}
          {hovered && hoverScreen && <div className="map-tooltip" style={{ left: Math.min(hoverScreen.x + 14, dimensions.width - 235), top: Math.max(hoverScreen.y - 112, 8) }}><strong>Pixel #{String(hovered.y * WORLD + hovered.x + 1).padStart(6, "0")}</strong><span>Coordinates {hovered.x}, {hovered.y}</span><span>Status · {hoverRecord?.status ?? tooltipPixel?.status ?? (isSupabaseConfigured() ? "Loading…" : "Available")}</span><span className="tooltip-color"><i style={{ backgroundColor: displayColor(hoverRecord ?? tooltipPixel) }} />Color · {displayColor(hoverRecord ?? tooltipPixel)}</span><span>Owner · {hoverRecord ? hoverRecord.is_mine ? `You (@${hoverRecord.owner_username})` : hoverRecord.owner_username ? `@${hoverRecord.owner_username}` : "Unowned" : isSupabaseConfigured() ? "Loading…" : "Unavailable"}</span>{(hoverRecord?.asking_price_cents ?? tooltipPixel?.asking_price_cents) != null && <span>Asking · {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((hoverRecord?.asking_price_cents ?? tooltipPixel?.asking_price_cents ?? 0) / 100)}</span>}</div>}
          <div className="map-floating-toolbar" aria-label="Map tools"><button aria-label="Zoom in" onClick={() => animateZoom(1.4)}><Plus size={16} /></button><span>{Math.round(camera.zoom * 100)}%</span><button aria-label="Zoom out" onClick={() => animateZoom(1 / 1.4)}><Minus size={16} /></button><button aria-label="Center map" onClick={() => centerOn(selected ?? { x: 499, y: 499 }, Math.max(camera.zoom, 12))}><LocateFixed size={15} /></button><button aria-label="Reset map view" onClick={() => { setCamera({ zoom: 1, panX: 0, panY: 0 }); setSelectionRect(null); }}><RotateCcw size={14} /></button><button className={selectionMode ? "active" : ""} aria-label={selectionMode ? "Disable area selection" : "Enable area selection"} onClick={() => setSelectionMode((enabled) => !enabled)}><SquareDashedMousePointer size={15} /></button></div>
          <div className="map-map-label"><Crosshair size={12} />{selected ? `${selected.x}, ${selected.y}` : "1000 × 1000"} <span>· {selectionCount} selected</span></div>
        </div>
        <div className="map-controls"><span className="map-hint">{selectionMode ? "Drag a rectangle to select · up to 100 pixels" : "Drag to move · Tap pixels to add to your selection · Pinch to zoom"}</span><span className="map-hint" role="status">{mapLoading ? "Loading pixels…" : "Grid guides every " + (scale >= 0.3 ? "10" : "100") + " pixels"}</span></div>
      </div>
      <aside className={`pixel-panel ${detailsOpen ? "details-open" : ""}`} aria-live="polite"><div className="panel-top"><span>PIXEL DETAILS</span>{selected && <><span className={`available-dot ${pixelRecord?.status === "owned" ? "owned" : ""}`} />{statusLabel.toUpperCase()}</>}<button className="details-toggle" onClick={() => setDetailsOpen(v => !v)} aria-expanded={detailsOpen}>{detailsOpen ? "Collapse" : "Expand"}</button></div>
          {pixelId ? <><div className="selected-id"><small>PIXEL ID {selected ? "· SELECTED" : "· HOVER"}</small><strong className="financial-data">#{String(pixelId).padStart(6, "0")}</strong></div><div className="detail-list"><div><span>Coordinates</span><strong className="financial-data">{(selected ?? hovered)?.x}, {(selected ?? hovered)?.y}</strong></div><div><span>Availability</span><strong>{selected ? statusLabel : "Tap for details"}</strong></div><div><span>{pixelRecord?.status === "listed" ? "Asking price" : "Purchase price"}</span><strong className="financial-data">{pixelRecord?.asking_price_cents != null ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(pixelRecord.asking_price_cents / 100) : pixelRecord?.primary_price_cents != null ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(pixelRecord.primary_price_cents / 100) : "Not listed"}</strong></div><div><span>Owner</span><strong>{pixelRecord?.owner_username ? pixelRecord.is_mine ? `You (@${pixelRecord.owner_username})` : `@${pixelRecord.owner_username}` : selected && pixelRecord?.status === "available" ? "Unowned" : selected && !pixelRecord && isSupabaseConfigured() ? "Unavailable" : "—"}</strong></div><div><span>Color</span><strong className="color-readout"><i style={{ backgroundColor: displayColor(pixelRecord ?? tooltipPixel) }} />{displayColor(pixelRecord ?? tooltipPixel)}</strong></div><div><span>Recorded ownership changes</span><strong>{pixelRecord?.ownership_changes ?? "—"}</strong></div></div>
          {selectionCount > 0 && <div className="selection-count-card"><strong>{selectionCount} selected · {selectionError || (selectionTotal == null ? "Loading price…" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(selectionTotal / 100))}</strong><button onClick={() => { setSelectedIds([]); setSelected(null); }}>Clear</button></div>}
          {purchaseNotice && <p className="market-notice success">{purchaseNotice}</p>}
          {selectionCount > 0 && <button className="purchase-button" onClick={buySelection} disabled={bulkBusy || !selectionBuyable}>{bulkBusy ? "Purchasing selection…" : `Buy ${selectionCount} selected pixel${selectionCount === 1 ? "" : "s"}`}<span>Demo credits</span></button>}
          {pixelRecord && canEditColor && <PixelColorEditor key={`${selectedIds[0]}-${selectionCount}-${pixelRecord.color}`} color={pixelRecord.color} count={selectionCount} busy={colorBusy} onApply={saveColor} />}
          {selected && pixelRecord?.status === "owned" && !pixelRecord.is_mine ? <button className="purchase-button" disabled>Owned pixel <span>Not currently listed</span></button> : <Link className="purchase-button" href={`/marketplace?pixel=${pixelId}`}>{pixelRecord?.status === "listed" ? "Open listing" : pixelRecord?.is_mine ? "Manage your pixel" : "Open marketplace"}<span>Demo credits only</span></Link>}
          {pixelRecord?.status === "owned" && pixelRecord.is_mine && <Link className="map-action-link" href={`/marketplace?pixel=${pixelId}`}>List this pixel for sale →</Link>}
        </> : <div className="select-prompt"><span className="select-target">＋</span><h2>Select a pixel</h2><p>Choose a coordinate to inspect its status, owner, color, and marketplace activity.</p></div>}
        <div className="panel-foot">Only public profile information appears here. Pixel ownership and color are shared database records.</div>
      </aside>
    </section>
    {selected && pixelId && <PixelHistory key={pixelId} pixel={pixelId}/>}
    <div className="map-disclaimer">Each pixel ID is permanent and follows its 1000 × 1000 coordinate. Purchase and listing actions use demo credits only.</div>
  </div>;
}

function PixelColorEditor({ color, count, busy, onApply }: { color: string; count: number; busy: boolean; onApply: (color: string) => void }) {
  const [draft, setDraft] = useState(color.toUpperCase());
  const [hexInput, setHexInput] = useState(color.toUpperCase());
  useEffect(() => setHexInput(draft), [draft]);
  const rgb = [1, 3, 5].map((index) => Number.parseInt(draft.slice(index, index + 2), 16));
  function updateRgb(channel: number, value: string) {
    const next = [...rgb]; next[channel] = Math.max(0, Math.min(255, Number(value) || 0));
    setDraft(`#${next.map((part) => part.toString(16).padStart(2, "0")).join("")}`.toUpperCase());
  }
  return <section className="pixel-color-editor" aria-label="Pixel color editor">
    <div className="color-editor-heading"><strong>Edit Color</strong><span>{count > 1 ? `${count} selected · one color for all` : "Changes are public"}</span></div>
    <div className="color-preview" style={{ backgroundColor: draft }}><span>PREVIEW</span><strong>{draft}</strong></div>
    <label className="color-picker-row">Color picker<input type="color" aria-label="Choose a pixel color" value={draft} onChange={(event) => setDraft(event.target.value.toUpperCase())} /></label>
    <label className="color-hex-field">HEX<input aria-label="HEX color" value={hexInput} maxLength={7} onChange={(event) => { const value = event.target.value.toUpperCase(); if (/^#?[0-9A-F]{0,6}$/.test(value)) { setHexInput(value.startsWith("#") ? value : `#${value}`); if (/^#?[0-9A-F]{6}$/.test(value)) setDraft(value.startsWith("#") ? value : `#${value}`); } }} /></label>
    <fieldset className="rgb-inputs"><legend>RGB</legend>{rgb.map((value, index) => <label key={index}><span>{["R", "G", "B"][index]}</span><input aria-label={`${["Red", "Green", "Blue"][index]} value`} type="number" inputMode="numeric" min="0" max="255" value={value} onChange={(event) => updateRgb(index, event.target.value)} /></label>)}</fieldset>
    <div className="color-palette" aria-label="Color presets">{COLOR_PRESETS.map((preset) => <button type="button" key={preset} aria-label={`Choose ${preset}`} aria-pressed={draft === preset} style={{ backgroundColor: preset }} onClick={() => setDraft(preset)} />)}</div>
    <div className="color-editor-actions"><button className="button" type="button" aria-busy={busy} disabled={busy || !/^#[0-9A-F]{6}$/.test(draft)} onClick={() => onApply(draft)}>{busy ? "Saving…" : count > 1 ? `Apply Color to ${count} pixels` : "Apply Color"}</button><button type="button" className="color-cancel" disabled={busy} onClick={() => setDraft(color.toUpperCase())}>Cancel</button></div>
  </section>;
}

function PixelHistory({pixel}:{pixel:number}) {
  const [open,setOpen]=useState(false);
  return <details onToggle={e=>setOpen(e.currentTarget.open)}><summary className="map-action-link">Pixel #{String(pixel).padStart(6,"0")} · Sale history</summary>
    {open && <MarketChart pixel={pixel} title={"Pixel #"+String(pixel).padStart(6,"0")} subtitle="Completed sales for this coordinate."/>}
  </details>;
}
