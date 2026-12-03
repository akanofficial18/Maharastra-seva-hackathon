import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import type { StrainProfileResult } from '../types/hvisa.ts';

export interface Pap3DProfileItem {
  key: string;
  profile: StrainProfileResult;
  color: string;
  isRef: boolean;
}

interface PapCurve3DCanvasProps {
  profiles: Pap3DProfileItem[];
  xTicks: number[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  shadedStrainId: string | null;
  showReplicates?: boolean;
  activeConc: number | null;
  onSelectConc: (conc: number | null) => void;
  compact?: boolean;
  height?: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(15, 90, 75, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function PapCurve3DCanvas({
  profiles,
  xTicks,
  minX,
  maxX,
  minY,
  maxY,
  shadedStrainId,
  showReplicates = true,
  activeConc,
  onSelectConc,
  compact = false,
  height = 340,
}: PapCurve3DCanvasProps) {
  const { lang } = useI18n();
  const prefersReduced = useReducedMotion();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef({ yaw: -0.54, pitch: 0.4, zoom: 1.0 });
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [autoOrbit, setAutoOrbit] = useState(!prefersReduced);
  const [zoomUi, setZoomUi] = useState(1.0);

  const selectedConc = useMemo(() => {
    if (activeConc !== null) return activeConc;
    if (xTicks.length === 0) return null;
    // Highlight mid-high concentration (e.g. 2.0 mg/L) by default when none selected
    const twoMg = xTicks.find((x) => Math.abs(x - 2.0) < 1e-6);
    return twoMg ?? xTicks[Math.floor(xTicks.length / 2)];
  }, [activeConc, xTicks]);

  const dataRef = useRef({
    profiles,
    xTicks,
    minX,
    maxX,
    minY,
    maxY,
    shadedStrainId,
    showReplicates,
    selectedConc,
    autoOrbit,
  });

  useEffect(() => {
    dataRef.current = {
      profiles,
      xTicks,
      minX,
      maxX,
      minY,
      maxY,
      shadedStrainId,
      showReplicates,
      selectedConc,
      autoOrbit,
    };
  }, [
    profiles,
    xTicks,
    minX,
    maxX,
    minY,
    maxY,
    shadedStrainId,
    showReplicates,
    selectedConc,
    autoOrbit,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 640;
    let canvasH = Math.max(250, height);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(300, rect.width);
      canvasH = Math.max(compact ? 245 : 300, height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(canvasH * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${canvasH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const project = (x: number, y: number, z: number) => {
      const { yaw, pitch, zoom } = rotationRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const camDist = 5.4;
      const scale = Math.min(width, canvasH) * 0.56 * zoom;
      const factor = camDist / (camDist + z2);
      return {
        sx: width * 0.5 + x1 * scale * factor,
        sy: canvasH * 0.56 - y2 * scale * factor,
        depth: z2,
      };
    };

    const draw = (time: number) => {
      const state = dataRef.current;
      if (state.autoOrbit && !draggingRef.current.active) {
        rotationRef.current.yaw = -0.54 + Math.sin(time * 0.00048) * 0.22;
      }

      ctx.clearRect(0, 0, width, canvasH);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
      bgGrad.addColorStop(0, '#F8FAFC');
      bgGrad.addColorStop(1, '#EEF7F5');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, canvasH);

      const spanX = Math.max(0.001, state.maxX - state.minX);
      const spanY = Math.max(0.001, state.maxY - state.minY);
      const mapX = (c: number) => -1.35 + ((c - state.minX) / spanX) * 2.7;
      const mapY = (v: number) => -0.62 + ((v - state.minY) / spanY) * 1.48;
      const floorY = -0.62;

      const laneCount = state.profiles.length;
      const getLaneZ = (idx: number) => {
        if (laneCount <= 1) return 0;
        const spread = Math.min(1.3, Math.max(0.85, (laneCount - 1) * 0.36));
        return -spread / 2 + (idx / (laneCount - 1)) * spread;
      };

      const zEdge = laneCount <= 1 ? 0.65 : Math.min(0.85, Math.abs(getLaneZ(0)) + 0.22);

      // Base grid lines along X ticks
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
      ctx.lineWidth = 1;
      state.xTicks.forEach((xv) => {
        const x = mapX(xv);
        const isSelX =
          state.selectedConc !== null && Math.abs(state.selectedConc - xv) < 1e-6;
        const p1 = project(x, floorY, -zEdge);
        const p2 = project(x, floorY, zEdge);
        ctx.strokeStyle = isSelX ? 'rgba(15, 90, 75, 0.5)' : 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = isSelX ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      });

      // Base grid lines along strain lanes
      const zGuides =
        laneCount <= 1
          ? [-0.5, 0, 0.5]
          : state.profiles.map((_, i) => getLaneZ(i));
      zGuides.forEach((z) => {
        const p1 = project(-1.42, floorY, z);
        const p2 = project(1.42, floorY, z);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      });

      // Vertical Y-axis scale spine at back-left corner
      const yAxisX = mapX(state.minX) - 0.08;
      const yAxisZ = -zEdge;
      const yBottom = project(yAxisX, floorY, yAxisZ);
      const yTop = project(yAxisX, mapY(state.maxY), yAxisZ);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(yBottom.sx, yBottom.sy);
      ctx.lineTo(yTop.sx, yTop.sy);
      ctx.stroke();

      const yStep = state.maxY - state.minY > 6 ? 2 : 1;
      for (let yv = Math.ceil(state.minY); yv <= state.maxY; yv += yStep) {
        const yp = project(yAxisX, mapY(yv), yAxisZ);
        ctx.strokeStyle = '#94A3B8';
        ctx.beginPath();
        ctx.moveTo(yp.sx - 4, yp.sy);
        ctx.lineTo(yp.sx, yp.sy);
        ctx.stroke();
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#475569';
        ctx.textAlign = 'right';
        ctx.fillText(yv.toFixed(0), yp.sx - 7, yp.sy + 3);
      }

      // Draw translucent bridge between Mu3 and primary/shaded test isolate when >=2 profiles
      const refEntryIndex = state.profiles.findIndex((p) => p.isRef);
      const targetTestIndex = state.profiles.findIndex(
        (p) => !p.isRef && (!state.shadedStrainId || p.profile.strainId === state.shadedStrainId)
      );
      const bridgeTestIdx =
        targetTestIndex !== -1 ? targetTestIndex : state.profiles.findIndex((p) => !p.isRef);

      if (refEntryIndex !== -1 && bridgeTestIdx !== -1) {
        const refProf = state.profiles[refEntryIndex].profile;
        const testProf = state.profiles[bridgeTestIdx].profile;
        const zRef = getLaneZ(refEntryIndex);
        const zTest = getLaneZ(bridgeTestIdx);
        const bridgeColor = state.profiles[bridgeTestIdx].color;

        const sharedXs = state.xTicks.filter(
          (xv) =>
            refProf.points.some(
              (pt) =>
                Math.abs(pt.concentrationMgL - xv) < 1e-6 &&
                pt.aggregatedLog10CfuPerMl !== null
            ) &&
            testProf.points.some(
              (pt) =>
                Math.abs(pt.concentrationMgL - xv) < 1e-6 &&
                pt.aggregatedLog10CfuPerMl !== null
            )
        );

        for (let i = 0; i < sharedXs.length - 1; i++) {
          const x0 = sharedXs[i];
          const x1 = sharedXs[i + 1];
          const r0 = refProf.points.find((p) => Math.abs(p.concentrationMgL - x0) < 1e-6)!
            .aggregatedLog10CfuPerMl!;
          const r1 = refProf.points.find((p) => Math.abs(p.concentrationMgL - x1) < 1e-6)!
            .aggregatedLog10CfuPerMl!;
          const t0 = testProf.points.find((p) => Math.abs(p.concentrationMgL - x0) < 1e-6)!
            .aggregatedLog10CfuPerMl!;
          const t1 = testProf.points.find((p) => Math.abs(p.concentrationMgL - x1) < 1e-6)!
            .aggregatedLog10CfuPerMl!;

          const pR0 = project(mapX(x0), mapY(r0), zRef);
          const pR1 = project(mapX(x1), mapY(r1), zRef);
          const pT0 = project(mapX(x0), mapY(t0), zTest);
          const pT1 = project(mapX(x1), mapY(t1), zTest);

          ctx.fillStyle = hexToRgba(bridgeColor, 0.08);
          ctx.beginPath();
          ctx.moveTo(pT0.sx, pT0.sy);
          ctx.lineTo(pT1.sx, pT1.sy);
          ctx.lineTo(pR1.sx, pR1.sy);
          ctx.lineTo(pR0.sx, pR0.sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Depth-sort strain lanes back-to-front so rotating 360 degrees stays clean
      const sortedLanes = state.profiles
        .map((item, idx) => {
          const z = getLaneZ(idx);
          const centerProj = project(0, floorY, z);
          return { item, idx, z, depth: centerProj.depth };
        })
        .sort((a, b) => b.depth - a.depth);

      sortedLanes.forEach(({ item, z }) => {
        const { profile, color, isRef } = item;
        const pts = [...profile.validCurvePoints].sort((a, b) => a.x - b.x);
        if (pts.length === 0) return;

        const isShaded = state.shadedStrainId === profile.strainId;
        const curtainAlpha = isShaded ? 0.28 : isRef ? 0.14 : 0.17;

        // Trapezoidal AUC curtains down to base floor
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const top0 = project(mapX(a.x), mapY(a.y), z);
          const top1 = project(mapX(b.x), mapY(b.y), z);
          const bot0 = project(mapX(a.x), floorY, z);
          const bot1 = project(mapX(b.x), floorY, z);

          ctx.fillStyle = hexToRgba(color, curtainAlpha);
          ctx.beginPath();
          ctx.moveTo(top0.sx, top0.sy);
          ctx.lineTo(top1.sx, top1.sy);
          ctx.lineTo(bot1.sx, bot1.sy);
          ctx.lineTo(bot0.sx, bot0.sy);
          ctx.closePath();
          ctx.fill();
        }

        // Ridge line
        if (pts.length >= 2) {
          ctx.strokeStyle = color;
          ctx.lineWidth = isShaded ? 3.2 : isRef ? 2.6 : 2.3;
          ctx.beginPath();
          pts.forEach((pt, i) => {
            const p = project(mapX(pt.x), mapY(pt.y), z);
            if (i === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.stroke();
        }

        // Pillars, replicate micro-dots, and primary nodes
        profile.points.forEach((pt) => {
          if (pt.aggregatedLog10CfuPerMl === null) return;
          const x = mapX(pt.concentrationMgL);
          const isSelConc =
            state.selectedConc !== null &&
            Math.abs(state.selectedConc - pt.concentrationMgL) < 1e-6;
          const pTop = project(x, mapY(pt.aggregatedLog10CfuPerMl), z);
          const pBase = project(x, floorY, z);

          ctx.strokeStyle = hexToRgba(color, isSelConc ? 0.78 : 0.22);
          ctx.lineWidth = isSelConc ? 1.8 : 1;
          ctx.beginPath();
          ctx.moveTo(pBase.sx, pBase.sy);
          ctx.lineTo(pTop.sx, pTop.sy);
          ctx.stroke();

          if (state.showReplicates) {
            pt.replicates
              .filter((r) => r.effectiveLog10 !== null)
              .forEach((rep, rIdx) => {
                const offsetZ = z + ((rIdx % 2 === 0 ? 1 : -1) * 0.025);
                const rp = project(x, mapY(rep.effectiveLog10!), offsetZ);
                ctx.fillStyle = hexToRgba(color, 0.42);
                ctx.beginPath();
                ctx.arc(rp.sx, rp.sy, 2.2, 0, Math.PI * 2);
                ctx.fill();
              });
          }

          const isCensored =
            pt.censoredCount > 0 && pt.censoredCount === pt.replicates.length;
          const radius = isSelConc ? 5.8 : isCensored ? 4.8 : 4.0;

          ctx.fillStyle = isCensored ? '#FFFFFF' : color;
          ctx.beginPath();
          ctx.arc(pTop.sx, pTop.sy, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isCensored ? color : isSelConc ? '#0F172A' : '#FFFFFF';
          ctx.lineWidth = isCensored ? 2.0 : 1.4;
          ctx.stroke();
        });

        // Strain label at right edge of lane
        const lblPt = project(1.48, floorY, z);
        ctx.font = `${isShaded || isRef ? '700' : '600'} 9.5px "JetBrains Mono", monospace`;
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.fillText(profile.strainId, lblPt.sx + 4, lblPt.sy + 3);
      });

      // Selected concentration cross-bridge line across strain lanes
      if (state.selectedConc !== null && state.profiles.length > 1) {
        const cx = mapX(state.selectedConc);
        const bridgePts = state.profiles
          .map((item, idx) => {
            const pt = item.profile.points.find(
              (p) => Math.abs(p.concentrationMgL - state.selectedConc!) < 1e-6
            );
            if (!pt || pt.aggregatedLog10CfuPerMl === null) return null;
            return project(cx, mapY(pt.aggregatedLog10CfuPerMl), getLaneZ(idx));
          })
          .filter((p): p is NonNullable<typeof p> => p !== null);

        if (bridgePts.length >= 2) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          bridgePts.forEach((bp, i) => {
            if (i === 0) ctx.moveTo(bp.sx, bp.sy);
            else ctx.lineTo(bp.sx, bp.sy);
          });
          ctx.stroke();
          ctx.restore();
        }
      }

      // Concentration floor labels
      state.xTicks.forEach((xv) => {
        const isSel =
          state.selectedConc !== null && Math.abs(state.selectedConc - xv) < 1e-6;
        const lp = project(mapX(xv), floorY - 0.04, zEdge + 0.14);
        ctx.font = `${isSel ? '700' : '500'} 10px "JetBrains Mono", monospace`;
        ctx.fillStyle = isSel ? '#0F5A4B' : '#475569';
        ctx.textAlign = 'center';
        ctx.fillText(`${xv}`, lp.sx, lp.sy + 4);
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [compact, height]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    const dy = e.clientY - draggingRef.current.lastY;
    draggingRef.current.lastX = e.clientX;
    draggingRef.current.lastY = e.clientY;
    rotationRef.current.yaw += dx * 0.008;
    rotationRef.current.pitch = Math.max(
      0.14,
      Math.min(0.95, rotationRef.current.pitch + dy * 0.006)
    );
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const applyZoom = (delta: number) => {
    const next = Math.max(0.75, Math.min(1.45, Number((rotationRef.current.zoom + delta).toFixed(2))));
    rotationRef.current.zoom = next;
    setZoomUi(next);
  };

  const resetView = () => {
    rotationRef.current = { yaw: -0.54, pitch: 0.4, zoom: 1.0 };
    setZoomUi(1.0);
    onSelectConc(null);
  };

  const selectedEntries = useMemo(() => {
    if (selectedConc === null) return [];
    return profiles
      .map(({ profile, color, isRef }) => {
        const pt = profile.points.find(
          (p) => Math.abs(p.concentrationMgL - selectedConc) < 1e-6
        );
        if (!pt || pt.aggregatedLog10CfuPerMl === null) return null;
        return {
          strainId: profile.strainId,
          isRef,
          color,
          val: pt.aggregatedLog10CfuPerMl,
          censored: pt.censoredCount > 0 && pt.censoredCount === pt.replicates.length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [profiles, selectedConc]);

  const hintText =
    lang === 'mr'
      ? 'फिरवण्यासाठी ड्रॅग करा · व्हँकोमायसिन सांद्रता निवडा'
      : lang === 'hi'
      ? 'घुमाने के लिए ड्रैग करें · वैंकोमाइसिन सांद्रता चुनें'
      : 'Drag to rotate 3D surface · Select concentration to compare';

  return (
    <div className="border border-[#DDE3EA] rounded-lg overflow-hidden bg-[#F8FAFC]">
      <div className="relative w-full select-none" style={{ height: `${Math.max(compact ? 245 : 300, height)}px` }}>
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none block"
          aria-label="Interactive 3D PAP-AUC survival landscape"
        />

        {/* Subtle HUD Controls Overlay */}
        <div className="absolute top-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="bg-white/90 backdrop-blur-sm border border-[#DDE3EA] rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-700">
            {hintText}
          </div>

          <div className="pointer-events-auto inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              title={autoOrbit ? 'Pause 3D orbit' : 'Play 3D orbit'}
              aria-label={autoOrbit ? 'Pause 3D orbit' : 'Play 3D orbit'}
              className="inline-flex items-center justify-center w-7 h-7 bg-white/95 hover:bg-white border border-[#DDE3EA] text-slate-700 rounded-md cursor-pointer"
            >
              {autoOrbit ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => applyZoom(0.12)}
              disabled={zoomUi >= 1.45}
              title="Zoom in"
              aria-label="Zoom in 3D chart"
              className="inline-flex items-center justify-center w-7 h-7 bg-white/95 hover:bg-white border border-[#DDE3EA] text-slate-700 rounded-md cursor-pointer disabled:opacity-45"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyZoom(-0.12)}
              disabled={zoomUi <= 0.75}
              title="Zoom out"
              aria-label="Zoom out 3D chart"
              className="inline-flex items-center justify-center w-7 h-7 bg-white/95 hover:bg-white border border-[#DDE3EA] text-slate-700 rounded-md cursor-pointer disabled:opacity-45"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              title="Reset 3D camera"
              className="inline-flex items-center gap-1 px-2 h-7 text-[11px] font-semibold bg-white/95 hover:bg-white border border-[#DDE3EA] text-slate-700 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{lang === 'hi' ? 'रीसेट' : lang === 'mr' ? 'रीसेट' : 'Reset'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Concentration Scrubber & Live Cross-Lane Telemetry Bar */}
      <div className="px-3.5 py-2.5 bg-white border-t border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2.5">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Inspect vancomycin concentration in 3D"
        >
          {xTicks.map((xv) => {
            const isSel = selectedConc !== null && Math.abs(selectedConc - xv) < 1e-6;
            return (
              <button
                key={xv}
                type="button"
                onClick={() => onSelectConc(xv)}
                className={`px-2 py-1 text-[11px] font-mono font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  isSel
                    ? 'bg-[#0F5A4B] text-white'
                    : 'bg-[#F8FAFC] border border-[#DDE3EA] text-slate-700 hover:border-[#0F5A4B]/50'
                }`}
              >
                {xv} mg/L
              </button>
            );
          })}
        </div>

        {selectedEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-slate-700">
            {selectedEntries.map((entry) => (
              <span key={entry.strainId} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.strainId}:</span>
                <strong className="text-slate-900">
                  {entry.val.toFixed(2)}
                  {entry.censored ? ' (0)' : ''}
                </strong>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
