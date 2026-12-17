"use client";

import { Minus, Plus, RotateCcw, ScanSearch } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

type Point = { x: number; y: number };
type Camera = { zoom: number; panX: number; panY: number };
type PointerStart = { x: number; y: number; panX: number; panY: number; moved: boolean };
type PixelRecord = { id: number; x: number; y: number; status: "available" | "owned" | "listed"; owner_id: string | null; listing: { price_cents: number } | null; owner: { username: string } | null };
const WORLD = 1000;

export default function PixelMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<PointerStart | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [camera, setCamera] = useState<Camera>({ zoom: 1, panX: 0, panY: 0 });
  const [selected, setSelected] = useState<Point | null>(null);
  const [hovered, setHovered] = useState<Point | null>(null);
  const [pixelRecord, setPixelRecord] = useState<PixelRecord | null>(null);
  const [pixelLoading, setPixelLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const baseScale = Math.min(dimensions.width, dimensions.height) * 0.88 / WORLD;
  const scale = baseScale * camera.zoom;

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const observer = new ResizeObserver(([entry]) => {
      setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !dimensions.width || !dimensions.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(dimensions.width * dpr);
    canvas.height = Math.round(dimensions.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, dimensions.width, dimensions.height);

    const originX = dimensions.width / 2 + camera.panX;
    const originY = dimensions.height / 2 + camera.panY;
    const left = originX;
    const top = originY;
    ctx.fillStyle = "#111924";
    ctx.fillRect(left, top, WORLD * scale, WORLD * scale);

    if (scale >= 2.4) {
      const startX = Math.max(0, Math.floor(-originX / scale));
      const endX = Math.min(WORLD, Math.ceil((dimensions.width - originX) / scale));
      const startY = Math.max(0, Math.floor(-originY / scale));
      const endY = Math.min(WORLD, Math.ceil((dimensions.height - originY) / scale));
      ctx.fillStyle = "#17212f";
      ctx.beginPath();
      for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
          ctx.rect(originX + x * scale + 0.35, originY + y * scale + 0.35, Math.max(0.5, scale - 0.7), Math.max(0.5, scale - 0.7));
        }
      }
      ctx.fill();
    } else {
      const visibleLeft = Math.max(0, Math.floor(-originX / scale / 100) * 100);
      const visibleRight = Math.min(WORLD, Math.ceil((dimensions.width - originX) / scale / 100) * 100);
      const visibleTop = Math.max(0, Math.floor(-originY / scale / 100) * 100);
      const visibleBottom = Math.min(WORLD, Math.ceil((dimensions.height - originY) / scale / 100) * 100);
      ctx.strokeStyle = "rgba(157,184,220,.13)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = visibleLeft; x <= visibleRight; x += 100) {
        const px = Math.round(originX + x * scale) + 0.5;
        ctx.moveTo(px, Math.max(0, top)); ctx.lineTo(px, Math.min(dimensions.height, top + WORLD * scale));
      }
      for (let y = visibleTop; y <= visibleBottom; y += 100) {
        const py = Math.round(originY + y * scale) + 0.5;
        ctx.moveTo(Math.max(0, left), py); ctx.lineTo(Math.min(dimensions.width, left + WORLD * scale), py);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(170,200,242,.48)";
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(left) + 0.5, Math.round(top) + 0.5, Math.round(WORLD * scale), Math.round(WORLD * scale));

    const highlighted = selected ?? hovered;
    if (highlighted) {
      const x = originX + highlighted.x * scale;
      const y = originY + highlighted.y * scale;
      ctx.fillStyle = "#bbd7ff";
      ctx.fillRect(x, y, Math.max(2, scale), Math.max(2, scale));
      ctx.strokeStyle = "#e6f0ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 2, y - 2, Math.max(6, scale + 4), Math.max(6, scale + 4));
    }
  }, [camera, dimensions, scale, selected, hovered]);

  const zoomAt = useCallback((factor: number, anchor?: { x: number; y: number }) => {
    setCamera((current) => {
      const nextZoom = Math.min(42, Math.max(1, current.zoom * factor));
      if (!dimensions.width || !dimensions.height || nextZoom === current.zoom) return current;
      const point = anchor ?? { x: dimensions.width / 2, y: dimensions.height / 2 };
      const currentScale = baseScale * current.zoom;
      const nextScale = baseScale * nextZoom;
      const originX = dimensions.width / 2 + current.panX;
      const originY = dimensions.height / 2 + current.panY;
      const worldX = (point.x - originX) / currentScale;
      const worldY = (point.y - originY) / currentScale;
      return { zoom: nextZoom, panX: point.x - dimensions.width / 2 - worldX * nextScale, panY: point.y - dimensions.height / 2 - worldY * nextScale };
    });
  }, [baseScale, dimensions]);

  function localPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    const p = localPoint(event);
    pointerRef.current = { ...p, panX: camera.panX, panY: camera.panY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = pointerRef.current;
    const p = localPoint(event);
    if (!start) {
      if (event.pointerType === "mouse") {
        const x = Math.floor((p.x - dimensions.width / 2 - camera.panX) / scale);
        const y = Math.floor((p.y - dimensions.height / 2 - camera.panY) / scale);
        setHovered(x >= 0 && x < WORLD && y >= 0 && y < WORLD ? { x, y } : null);
      }
      return;
    }
    if (Math.hypot(p.x - start.x, p.y - start.y) > 4) start.moved = true;
    if (start.moved) setCamera((current) => ({ ...current, panX: start.panX + p.x - start.x, panY: start.panY + p.y - start.y }));
  }

  function onPointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = pointerRef.current;
    if (start && !start.moved) {
      const p = localPoint(event);
      const x = Math.floor((p.x - dimensions.width / 2 - camera.panX) / scale);
      const y = Math.floor((p.y - dimensions.height / 2 - camera.panY) / scale);
      if (x >= 0 && x < WORLD && y >= 0 && y < WORLD) setSelected({ x, y });
    }
    pointerRef.current = null;
    setIsDragging(false);
  }

  function onPointerLeave() {
    if (!pointerRef.current) setHovered(null);
  }

  function onWheel(event: React.WheelEvent<HTMLCanvasElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    zoomAt(event.deltaY < 0 ? 1.18 : 1 / 1.18, { x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  const detailPoint = selected ?? hovered;
  const pixelId = detailPoint ? detailPoint.y * WORLD + detailPoint.x + 1 : null;

  useEffect(() => {
    if (!selected) { setPixelRecord(null); setPixelLoading(false); return; }
    if (!isSupabaseConfigured()) { setPixelRecord(null); setPixelLoading(false); return; }
    const id = selected.y * WORLD + selected.x + 1;
    const controller = new AbortController();
    setPixelRecord(null);
    setPixelLoading(true);
    const supabase = createClient();
    async function loadPixel() {
      const { data: pixel, error } = await supabase.from("pixels").select("id, x, y, status, owner_id").eq("id", id).maybeSingle();
      if (error || !pixel) throw new Error("Pixel data is unavailable");
      const [listingResult, ownerResult] = await Promise.all([
        pixel.status === "listed" ? supabase.from("listings").select("price_cents").eq("pixel_id", pixel.id).eq("status", "active").maybeSingle() : Promise.resolve({ data: null, error: null }),
        pixel.owner_id ? supabase.from("profiles").select("username").eq("id", pixel.owner_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
      ]);
      if (listingResult.error || ownerResult.error) throw new Error("Pixel detail data is unavailable");
      return { ...pixel, listing: listingResult.data, owner: ownerResult.data } as PixelRecord;
    }
    void loadPixel()
      .then((record) => { if (!controller.signal.aborted) setPixelRecord(record); })
      .catch(() => { if (!controller.signal.aborted) setPixelRecord(null); })
      .finally(() => { if (!controller.signal.aborted) setPixelLoading(false); });
    return () => controller.abort();
  }, [selected]);

  return (
    <div className="explore-shell">
      <header className="explore-header"><div><h1>Explore the universe</h1><p>Inspect pixel ownership, availability and current listings across the map.</p></div><div className="universe-count"><strong className="financial-data">1,000,000</strong><span>unique coordinates</span></div></header>
      <section className="explore-layout" aria-label="Interactive pixel map">
        <div className="map-frame"><div className="canvas-label"><ScanSearch size={14} /> PIXEL UNIVERSE <span>1000 × 1000</span></div>
          <div className="canvas-wrap"><canvas ref={canvasRef} aria-label="Interactive map of one million pixels. Drag to pan, scroll or use controls to zoom, click a coordinate to select." className={isDragging ? "dragging" : ""} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={onPointerLeave} onWheel={onWheel} /></div>
          <div className="map-controls"><span className="map-hint">Drag to move · Scroll to zoom · Select a pixel</span><div className="zoom-controls"><button aria-label="Zoom out" onClick={() => zoomAt(1 / 1.5)}><Minus size={15} /></button><span>{Math.round(camera.zoom * 100)}%</span><button aria-label="Zoom in" onClick={() => zoomAt(1.5)}><Plus size={15} /></button><button aria-label="Reset map view" onClick={() => setCamera({ zoom: 1, panX: 0, panY: 0 })}><RotateCcw size={14} /></button></div></div>
        </div>
        <aside className="pixel-panel" aria-live="polite"><div className="panel-top"><span>PIXEL DETAILS</span>{selected && pixelRecord && <><span className="available-dot" />{pixelRecord.status.toUpperCase()}</>}</div>
          {detailPoint && pixelId ? <><div className="selected-id"><small>PIXEL ID {selected ? "· SELECTED" : "· HOVER"}</small><strong className="financial-data">#{String(pixelId).padStart(6, "0")}</strong></div><div className="detail-list"><div><span>Coordinates</span><strong className="financial-data">{detailPoint.x}, {detailPoint.y}</strong></div><div><span>Availability</span><strong>{!selected ? "Select to load status" : pixelLoading ? "Loading…" : isSupabaseConfigured() && !pixelRecord ? "Data unavailable" : pixelRecord?.status === "owned" ? "Owned" : pixelRecord?.status === "listed" ? "Listed" : "Open for purchase"}</strong></div><div><span>Asking price</span><strong className="financial-data">{selected && pixelRecord?.listing ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(pixelRecord.listing.price_cents / 100) : "Not set"}</strong></div><div><span>Ownership</span><strong>{selected && pixelRecord?.owner?.username ? `@${pixelRecord.owner.username}` : selected && isSupabaseConfigured() && !pixelRecord ? "Data unavailable" : selected ? "Unowned" : "Select to load owner"}</strong></div></div>{selected && pixelRecord?.status === "owned" ? <button className="purchase-button" disabled>Owned pixel <span>Only its owner may list it</span></button> : <Link className="purchase-button" href={`/marketplace?pixel=${pixelId}`}>Continue to marketplace <span>Demo credits only</span></Link>}</> : <div className="select-prompt"><span className="select-target">＋</span><h2>Select a pixel</h2><p>Choose any point on the map to see its permanent ID and coordinates.</p></div>}
          <div className="panel-foot">One million unique coordinates. Buy open pixels with demo credits or browse current owner listings.</div>
        </aside>
      </section>
      <div className="map-disclaimer">Map overview is simplified at low zoom. Zoom in to select individual pixels. Pixel IDs are permanent and based on grid coordinates.</div>
    </div>
  );
}
