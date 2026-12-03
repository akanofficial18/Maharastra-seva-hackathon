import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Box, LineChart, Pause, Play, RotateCcw } from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';

const CONCS = [0, 0.5, 1.0, 2.0, 2.5, 4.0];
const MU3_VALS = [8.2, 7.7, 6.9, 5.4, 4.3, 2.7];
const TEST_VALS = [8.2, 7.9, 7.3, 6.2, 5.2, 3.6];

// Compute exact trapezoidal AUC for the synthetic hero curve
function calcAuc(vals: number[]): number {
  let sum = 0;
  for (let i = 0; i < CONCS.length - 1; i++) {
    sum += ((vals[i] + vals[i + 1]) / 2) * (CONCS[i + 1] - CONCS[i]);
  }
  return sum;
}

const TEST_AUC = calcAuc(TEST_VALS);
const MU3_AUC = calcAuc(MU3_VALS);
const SYNTHETIC_RATIO = TEST_AUC / MU3_AUC;

interface SamplePapCurveGraphicProps {
  activeIdx: number | null;
  pinnedIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
  onTogglePinIdx: (idx: number) => void;
}

export function SamplePapCurveGraphic({
  activeIdx,
  pinnedIdx,
  onHoverIdx,
  onTogglePinIdx,
}: SamplePapCurveGraphicProps) {
  const { lang } = useI18n();
  const hCopy = getSiteText(lang).home;

  const w = 440;
  const h = 230;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const toX = (c: number) => padL + (c / 4.0) * plotW;
  const toY = (v: number) => padT + ((9 - v) / 7) * plotH;

  const mu3Path = CONCS.map(
    (c, i) => `${i === 0 ? 'M' : 'L'} ${toX(c).toFixed(1)} ${toY(MU3_VALS[i]).toFixed(1)}`
  ).join(' ');
  const testPath = CONCS.map(
    (c, i) => `${i === 0 ? 'M' : 'L'} ${toX(c).toFixed(1)} ${toY(TEST_VALS[i]).toFixed(1)}`
  ).join(' ');
  const testAreaPath = `${testPath} L ${toX(4.0).toFixed(1)} ${(padT + plotH).toFixed(
    1
  )} L ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const findNearestIndex = (e: React.MouseEvent<SVGSVGElement>): number | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const svgX = ((e.clientX - rect.left) / rect.width) * w;
    let bestIdx = 0;
    let bestDist = Infinity;
    CONCS.forEach((c, idx) => {
      const d = Math.abs(svgX - toX(c));
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestDist < 55 ? bestIdx : null;
  };

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-full bg-white select-none cursor-crosshair"
      role="img"
      aria-label={hCopy.chartAria}
      onMouseMove={(e) => onHoverIdx(findNearestIndex(e))}
      onMouseLeave={() => onHoverIdx(null)}
      onClick={(e) => {
        const idx = findNearestIndex(e);
        if (idx !== null) onTogglePinIdx(idx);
      }}
    >
      <defs>
        <linearGradient id="heroTestAucFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0F5A4B" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0F5A4B" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {[2, 4, 6, 8].map((yVal) => (
        <g key={yVal}>
          <line
            x1={padL}
            y1={toY(yVal)}
            x2={w - padR}
            y2={toY(yVal)}
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <text
            x={padL - 6}
            y={toY(yVal) + 3.5}
            textAnchor="end"
            fontSize="10"
            fill="#475569"
            fontFamily="JetBrains Mono, monospace"
          >
            {yVal}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((xVal) => (
        <text
          key={xVal}
          x={toX(xVal)}
          y={padT + plotH + 15}
          textAnchor="middle"
          fontSize="10"
          fill="#475569"
          fontFamily="JetBrains Mono, monospace"
        >
          {xVal}
        </text>
      ))}

      <path d={testAreaPath} fill="url(#heroTestAucFill)" />

      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
      <line
        x1={padL}
        y1={padT + plotH}
        x2={w - padR}
        y2={padT + plotH}
        stroke="#334155"
        strokeWidth="1.2"
      />
      {activeIdx !== null && (
        <line
          x1={toX(CONCS[activeIdx])}
          y1={padT}
          x2={toX(CONCS[activeIdx])}
          y2={padT + plotH}
          stroke={pinnedIdx !== null ? '#0F5A4B' : '#94A3B8'}
          strokeWidth={pinnedIdx !== null ? '1.5' : '1'}
          strokeDasharray={pinnedIdx !== null ? undefined : '3 3'}
        />
      )}
      <path d={mu3Path} fill="none" stroke="#D97706" strokeWidth="2.4" />
      <path d={testPath} fill="none" stroke="#0F5A4B" strokeWidth="2.4" />
      {CONCS.map((c, i) => {
        const isActive = activeIdx === i;
        return (
          <g key={c}>
            <circle
              cx={toX(c)}
              cy={toY(MU3_VALS[i])}
              r={isActive ? '5.5' : '3.5'}
              fill="#D97706"
              stroke={isActive ? '#0F172A' : '#FFFFFF'}
              strokeWidth="1.2"
            />
            <circle
              cx={toX(c)}
              cy={toY(TEST_VALS[i])}
              r={isActive ? '5.5' : '3.5'}
              fill="#0F5A4B"
              stroke={isActive ? '#0F172A' : '#FFFFFF'}
              strokeWidth="1.2"
            />
          </g>
        );
      })}
      <rect x={w - 196} y={18} width="180" height="36" fill="#F8FAFC" stroke="#DDE3EA" rx="4" />
      <line x1={w - 186} y1={30} x2={w - 168} y2={30} stroke="#0F5A4B" strokeWidth="2.4" />
      <text x={w - 162} y={33} fontSize="9.5" fill="#1E293B" fontWeight="600">
        {hCopy.chartTestIsolateLegend}
      </text>
      <line x1={w - 186} y1={44} x2={w - 168} y2={44} stroke="#D97706" strokeWidth="2.4" />
      <text x={w - 162} y={47} fontSize="9.5" fill="#1E293B" fontWeight="600">
        {hCopy.chartMu3Legend}
      </text>

      {activeIdx !== null &&
        (() => {
          const cx = toX(CONCS[activeIdx]);
          const tipW = 184;
          const tipH = 44;
          const tipX = cx + 10 + tipW > w - padR ? Math.max(padL + 4, cx - tipW - 10) : cx + 10;
          const tipY = padT + 4;
          return (
            <g className="pointer-events-none">
              <rect
                x={tipX}
                y={tipY}
                width={tipW}
                height={tipH}
                rx={4}
                fill="#0F172A"
                fillOpacity={0.94}
              />
              <text
                x={tipX + 7}
                y={tipY + 13}
                fontSize="9.5"
                fill="#FFFFFF"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                {hCopy.chartVancomycinTooltip}: {CONCS[activeIdx]} mg/L
              </text>
              <text
                x={tipX + 7}
                y={tipY + 26}
                fontSize="9.5"
                fill="#6EE7B7"
                fontFamily="JetBrains Mono, monospace"
              >
                {hCopy.chartTestTooltip}: {TEST_VALS[activeIdx].toFixed(1)} log10 CFU/mL
              </text>
              <text
                x={tipX + 7}
                y={tipY + 38}
                fontSize="9.5"
                fill="#FCD34D"
                fontFamily="JetBrains Mono, monospace"
              >
                {hCopy.chartMu3Tooltip}: {MU3_VALS[activeIdx].toFixed(1)} log10 CFU/mL
              </text>
            </g>
          );
        })()}

      <text x={padL + plotW / 2} y={h - 5} textAnchor="middle" fontSize="10" fill="#475569">
        {hCopy.chartXAxisCaption}
      </text>
    </svg>
  );
}

interface Canvas3DPapProps {
  selectedIdx: number;
  autoOrbit: boolean;
  onSelectIdx: (idx: number) => void;
}

function Canvas3DPapSurface({ selectedIdx, autoOrbit, onSelectIdx }: Canvas3DPapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef({ yaw: -0.58, pitch: 0.42 });
  const draggingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const selectedRef = useRef(selectedIdx);
  const autoOrbitRef = useRef(autoOrbit);

  useEffect(() => {
    selectedRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 460;
    let height = 260;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(280, rect.width);
      height = Math.max(230, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const project = (x: number, y: number, z: number) => {
      const { yaw, pitch } = rotationRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      // Rotate around Y
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      // Rotate around X
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const camDist = 5.4;
      const scale = Math.min(width, height) * 0.62;
      const factor = camDist / (camDist + z2);
      return {
        sx: width * 0.5 + x1 * scale * factor,
        sy: height * 0.56 - y2 * scale * factor,
        depth: z2,
      };
    };

    const draw = (time: number) => {
      if (autoOrbitRef.current && !draggingRef.current.active) {
        rotationRef.current.yaw = -0.58 + Math.sin(time * 0.00055) * 0.24;
      }

      ctx.clearRect(0, 0, width, height);

      // Subtle architectural backdrop gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#F8FAFC');
      bgGrad.addColorStop(1, '#EEF7F5');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Map concentration (0..4) -> x (-1.3..1.3), log10 (2..9) -> y (-0.65..0.95), strain -> z (-0.52 / +0.52)
      const mapX = (c: number) => -1.35 + (c / 4.0) * 2.7;
      const mapY = (v: number) => -0.62 + ((v - 2.0) / 7.0) * 1.48;
      const floorY = -0.62;
      const testZ = -0.45;
      const mu3Z = 0.45;

      // Draw calibrated 3D base grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= 4; gx++) {
        const x = mapX(gx);
        const p1 = project(x, floorY, -0.85);
        const p2 = project(x, floorY, 0.85);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      }
      [-0.8, -0.45, 0, 0.45, 0.8].forEach((z) => {
        const p1 = project(-1.45, floorY, z);
        const p2 = project(1.45, floorY, z);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      });

      // Draw translucent 3D ribbon connecting Test and Mu3 planes across concentrations
      for (let i = 0; i < CONCS.length - 1; i++) {
        const x0 = mapX(CONCS[i]);
        const x1 = mapX(CONCS[i + 1]);
        const t0 = project(x0, mapY(TEST_VALS[i]), testZ);
        const t1 = project(x1, mapY(TEST_VALS[i + 1]), testZ);
        const m0 = project(x0, mapY(MU3_VALS[i]), mu3Z);
        const m1 = project(x1, mapY(MU3_VALS[i + 1]), mu3Z);

        // Inter-strain surface bridge
        ctx.fillStyle = 'rgba(15, 90, 75, 0.08)';
        ctx.beginPath();
        ctx.moveTo(t0.sx, t0.sy);
        ctx.lineTo(t1.sx, t1.sy);
        ctx.lineTo(m1.sx, m1.sy);
        ctx.lineTo(m0.sx, m0.sy);
        ctx.closePath();
        ctx.fill();

        // Mu3 Trapezoid curtain
        const mf0 = project(x0, floorY, mu3Z);
        const mf1 = project(x1, floorY, mu3Z);
        ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.beginPath();
        ctx.moveTo(m0.sx, m0.sy);
        ctx.lineTo(m1.sx, m1.sy);
        ctx.lineTo(mf1.sx, mf1.sy);
        ctx.lineTo(mf0.sx, mf0.sy);
        ctx.closePath();
        ctx.fill();

        // Test Isolate Trapezoid curtain
        const tf0 = project(x0, floorY, testZ);
        const tf1 = project(x1, floorY, testZ);
        ctx.fillStyle = 'rgba(15, 90, 75, 0.22)';
        ctx.beginPath();
        ctx.moveTo(t0.sx, t0.sy);
        ctx.lineTo(t1.sx, t1.sy);
        ctx.lineTo(tf1.sx, tf1.sy);
        ctx.lineTo(tf0.sx, tf0.sy);
        ctx.closePath();
        ctx.fill();
      }

      // Draw Mu3 curve ridge
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      CONCS.forEach((c, i) => {
        const p = project(mapX(c), mapY(MU3_VALS[i]), mu3Z);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.stroke();

      // Draw Test Isolate curve ridge
      ctx.strokeStyle = '#0F5A4B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      CONCS.forEach((c, i) => {
        const p = project(mapX(c), mapY(TEST_VALS[i]), testZ);
        if (i === 0) ctx.moveTo(p.sx, p.sy);
        else ctx.lineTo(p.sx, p.sy);
      });
      ctx.stroke();

      // Draw concentration pillars & nodes
      const sel = selectedRef.current;
      CONCS.forEach((c, i) => {
        const x = mapX(c);
        const isSel = i === sel;
        const tTop = project(x, mapY(TEST_VALS[i]), testZ);
        const tBase = project(x, floorY, testZ);
        const mTop = project(x, mapY(MU3_VALS[i]), mu3Z);
        const mBase = project(x, floorY, mu3Z);

        // Pillars
        ctx.strokeStyle = isSel ? 'rgba(15, 90, 75, 0.75)' : 'rgba(15, 90, 75, 0.22)';
        ctx.lineWidth = isSel ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(tBase.sx, tBase.sy);
        ctx.lineTo(tTop.sx, tTop.sy);
        ctx.stroke();

        ctx.strokeStyle = isSel ? 'rgba(217, 119, 6, 0.75)' : 'rgba(217, 119, 6, 0.22)';
        ctx.beginPath();
        ctx.moveTo(mBase.sx, mBase.sy);
        ctx.lineTo(mTop.sx, mTop.sy);
        ctx.stroke();

        // Cross-bridge at selected concentration
        if (isSel) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tTop.sx, tTop.sy);
          ctx.lineTo(mTop.sx, mTop.sy);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Nodes
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(mTop.sx, mTop.sy, isSel ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#0F5A4B';
        ctx.beginPath();
        ctx.arc(tTop.sx, tTop.sy, isSel ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Axis label on floor
        const lblPos = project(x, floorY - 0.04, 0.98);
        ctx.font = `${isSel ? '700' : '500'} 10px "JetBrains Mono", monospace`;
        ctx.fillStyle = isSel ? '#0F5A4B' : '#475569';
        ctx.textAlign = 'center';
        ctx.fillText(`${c}`, lblPos.sx, lblPos.sy + 4);
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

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
      0.16,
      Math.min(0.85, rotationRef.current.pitch + dy * 0.006)
    );
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const resetAngle = () => {
    rotationRef.current = { yaw: -0.58, pitch: 0.42 };
    onSelectIdx(3);
  };

  return (
    <div className="relative w-full h-[250px] sm:h-[270px] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none block"
        aria-label="Interactive 3D PAP-AUC survival landscape"
      />
      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
        <div className="bg-white/90 backdrop-blur-sm border border-[#DDE3EA] rounded-md px-2.5 py-1 text-[11px] font-mono text-slate-700 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#0F5A4B] inline-block" />
            <span>Test</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-[#D97706] inline-block" />
            <span>Mu3</span>
          </span>
        </div>
        <button
          type="button"
          onClick={resetAngle}
          title="Reset 3D view"
          className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white/90 hover:bg-white border border-[#DDE3EA] text-slate-700 rounded-md cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}

export function Home3DStage() {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const hCopy = st.home;
  const prefersReduced = useReducedMotion();

  const [mode, setMode] = useState<'3d' | '2d'>('3d');
  const [autoOrbit, setAutoOrbit] = useState(!prefersReduced);
  const [selectedIdx, setSelectedIdx] = useState<number>(3); // 2.0 mg/L highlight
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageTilt, setStageTilt] = useState({ rx: 0, ry: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || mode === '3d' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setStageTilt({
      rx: (0.5 - py) * 4,
      ry: (px - 0.5) * 4,
      active: true,
    });
  };

  const active2dIdx = pinnedIdx ?? hoverIdx;
  const inspectedIdx = mode === '3d' ? selectedIdx : active2dIdx ?? selectedIdx;

  return (
    <div className="perspective-1200 relative">
      <figure
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setStageTilt({ rx: 0, ry: 0, active: false })}
        style={{
          transform:
            !prefersReduced && mode === '2d'
              ? `rotateX(${stageTilt.rx.toFixed(2)}deg) rotateY(${stageTilt.ry.toFixed(2)}deg)`
              : undefined,
          transition: stageTilt.active
            ? 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)'
            : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="bg-white border border-[#DDE3EA] rounded-xl overflow-hidden shadow-[0_14px_38px_-14px_rgba(15,23,42,0.14)] flex flex-col"
      >
        {/* Stage Header */}
        <div className="px-4 py-2.5 border-b border-[#DDE3EA] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-bold text-slate-900 truncate">{hCopy.figTitle}</span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#B54708] whitespace-nowrap">
              {st.common.syntheticDemoTag}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {mode === '3d' && (
              <button
                type="button"
                onClick={() => setAutoOrbit((prev) => !prev)}
                aria-label={autoOrbit ? 'Pause 3D orbit' : 'Play 3D orbit'}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-[#DDE3EA] hover:bg-slate-50 rounded-md cursor-pointer"
              >
                {autoOrbit ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
            )}
            <div
              role="tablist"
              aria-label="Chart perspective mode"
              className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === '3d'}
                onClick={() => setMode('3d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === '3d'
                    ? 'bg-white text-[#0F5A4B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Box className="w-3 h-3" />
                <span>3D Surface</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === '2d'}
                onClick={() => setMode('2d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === '2d'
                    ? 'bg-white text-[#0F5A4B] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LineChart className="w-3 h-3" />
                <span>2D Curve</span>
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Visualization Area */}
        <div className="bg-white">
          {mode === '3d' ? (
            <Canvas3DPapSurface
              selectedIdx={selectedIdx}
              autoOrbit={autoOrbit}
              onSelectIdx={setSelectedIdx}
            />
          ) : (
            <div className="p-3 h-[250px] sm:h-[270px]">
              <SamplePapCurveGraphic
                activeIdx={active2dIdx}
                pinnedIdx={pinnedIdx}
                onHoverIdx={setHoverIdx}
                onTogglePinIdx={(idx) => {
                  setSelectedIdx(idx);
                  setPinnedIdx((prev) => (prev === idx ? null : idx));
                }}
              />
            </div>
          )}
        </div>

        {/* Concentration Scrubber Bar */}
        <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Select vancomycin concentration">
            {CONCS.map((c, idx) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  if (mode === '2d') setPinnedIdx(idx);
                }}
                className={`px-2 py-1 text-[11px] font-mono font-semibold rounded transition-colors cursor-pointer ${
                  inspectedIdx === idx
                    ? 'bg-[#0F5A4B] text-white'
                    : 'bg-white border border-[#DDE3EA] text-slate-700 hover:border-[#0F5A4B]/50'
                }`}
              >
                {c} mg/L
              </button>
            ))}
          </div>

          <div className="text-[11px] font-mono tabular-nums text-slate-700 flex items-center gap-3">
            <span>
              Test: <strong className="text-[#0F5A4B]">{TEST_VALS[inspectedIdx].toFixed(1)}</strong>
            </span>
            <span>
              Mu3: <strong className="text-[#B54708]">{MU3_VALS[inspectedIdx].toFixed(1)}</strong>
            </span>
          </div>
        </div>

        <figcaption className="px-4 py-2 bg-white border-t border-[#DDE3EA] text-[11px] text-slate-600 leading-relaxed">
          {hCopy.figCaption}
        </figcaption>
      </figure>

      {/* Floating 3D-Layered Telemetry Cards anchored cleanly beneath stage */}
      <div className="grid grid-cols-2 gap-3 px-2 sm:px-4 -mt-3 relative z-10">
        <div
          className={`bg-white/95 backdrop-blur-sm border border-[#DDE3EA] rounded-lg px-3.5 py-2.5 shadow-[0_8px_22px_-8px_rgba(15,23,42,0.14)] ${
            prefersReduced ? '' : 'animate-float-slow'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500">Test / Mu3 Ratio</div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-lg font-mono font-bold tabular-nums text-[#0F5A4B]">
              {SYNTHETIC_RATIO.toFixed(2)}
            </span>
            <span className="text-[11px] font-medium text-[#B54708]">0.90–1.30 Band</span>
          </div>
        </div>

        <div
          className={`bg-white/95 backdrop-blur-sm border border-[#DDE3EA] rounded-lg px-3.5 py-2.5 shadow-[0_8px_22px_-8px_rgba(15,23,42,0.14)] ${
            prefersReduced ? '' : 'animate-float-delayed'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500">Same-Run Control</div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-lg font-mono font-bold tabular-nums text-slate-900">
              {MU3_AUC.toFixed(1)}
            </span>
            <span className="text-[11px] font-mono text-slate-600">Mu3 ATCC 700698</span>
          </div>
        </div>
      </div>
    </div>
  );
}
