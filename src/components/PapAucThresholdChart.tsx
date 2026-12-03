import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type { CalculationResultPayload, StrainProfileResult } from '../types/hvisa.ts';
import { InterpretationBandIndicator } from './StatusIndicator.tsx';

interface PapAucThresholdChartProps {
  payload: CalculationResultPayload;
  selectedStrainId?: string | null;
  onSelectStrain?: (strainId: string | null) => void;
}

export function PapAucThresholdChart({
  payload,
  selectedStrainId = null,
  onSelectStrain,
}: PapAucThresholdChartProps) {
  const { lang } = useI18n();
  const tc = getSiteText(lang).thresholdChart;
  const [hoveredStrainId, setHoveredStrainId] = useState<string | null>(null);

  const lower = payload.hvisaLowerThreshold;
  const upper = payload.visaUpperThreshold;
  const isolates = payload.testProfiles;

  const maxAxisRatio = useMemo(() => {
    const ratios = isolates
      .map((tp) => tp.papAucRatio)
      .filter((r): r is number => r !== null && Number.isFinite(r));
    const maxVal = Math.max(upper + 0.35, 1.6, ...(ratios.length > 0 ? ratios : [1.0]));
    return Math.ceil(maxVal * 5) / 5;
  }, [isolates, upper]);

  const xTicks = useMemo(() => {
    const ticks: number[] = [];
    const step = maxAxisRatio > 2.2 ? 0.5 : 0.25;
    for (let v = 0; v <= maxAxisRatio + 1e-6; v += step) {
      ticks.push(Number(v.toFixed(2)));
    }
    return ticks;
  }, [maxAxisRatio]);

  if (isolates.length === 0) {
    return (
      <div className="bg-white border border-[#DDE3EA] rounded-lg p-6 text-xs text-slate-600 gov-card">
        {tc.noIsolates}
      </div>
    );
  }

  const width = 760;
  const rowH = 44;
  const padLeft = 148;
  const padRight = 148;
  const padTop = 36;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = Math.max(88, isolates.length * rowH);
  const height = padTop + plotH + padBottom;

  const toX = (ratio: number) =>
    padLeft + (Math.max(0, Math.min(maxAxisRatio, ratio)) / maxAxisRatio) * plotW;

  const bandColor = (band: StrainProfileResult['interpretationBand']) => {
    switch (band) {
      case 'EXPERT_REVIEW_VISA_RANGE':
        return '#B42318';
      case 'COMPATIBLE_HVISA':
        return '#B54708';
      case 'BELOW_THRESHOLD':
        return '#0F5A4B';
      default:
        return '#64748B';
    }
  };

  const activeIso = isolates.find(
    (tp) => tp.strainId === (hoveredStrainId ?? selectedStrainId)
  );

  return (
    <section className="bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-3 gov-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{tc.title}</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {tc.subtitle(
              payload.mu3StrainId ?? 'Mu3',
              payload.referenceAtccNumber || 'ATCC 700698',
              payload.protocolVersion
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-[#ECFDF3] text-[#067647] border border-emerald-200">
            {tc.belowPrefix} {lower.toFixed(2)}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#FFFAEB] text-[#B54708] border border-amber-300">
            {tc.hvisaPrefix} {lower.toFixed(2)}–{upper.toFixed(2)} {tc.inclSuffix}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#FEF3F2] text-[#B42318] border border-rose-200">
            {tc.visaPrefix} {upper.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[540px] h-auto select-none"
          role="img"
          aria-label={tc.title}
        >
          {/* Shaded Classification Zones */}
          <rect
            x={padLeft}
            y={padTop}
            width={Math.max(0, toX(lower) - padLeft)}
            height={plotH}
            fill="#ECFDF3"
            fillOpacity={0.55}
          />
          <rect
            x={toX(lower)}
            y={padTop}
            width={Math.max(0, toX(upper) - toX(lower))}
            height={plotH}
            fill="#FFFAEB"
            fillOpacity={0.75}
          />
          <rect
            x={toX(upper)}
            y={padTop}
            width={Math.max(0, padLeft + plotW - toX(upper))}
            height={plotH}
            fill="#FEF3F2"
            fillOpacity={0.65}
          />

          {/* Vertical Grid Lines & X Ticks */}
          {xTicks.map((tick, idx) => (
            <g key={`${tick}-${idx}`}>
              <line
                x1={toX(tick)}
                y1={padTop}
                x2={toX(tick)}
                y2={padTop + plotH}
                stroke="#CBD5E1"
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />
              <text
                x={toX(tick)}
                y={padTop + plotH + 16}
                textAnchor="middle"
                fontSize="10"
                fill="#475569"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick.toFixed(2)}
              </text>
            </g>
          ))}

          {/* Reference Threshold Vertical Lines */}
          <line
            x1={toX(lower)}
            y1={padTop - 8}
            x2={toX(lower)}
            y2={padTop + plotH}
            stroke="#B54708"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <text
            x={toX(lower)}
            y={padTop - 13}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="#B54708"
            fontFamily="JetBrains Mono, monospace"
          >
            hVISA ({lower.toFixed(2)})
          </text>

          <line
            x1={toX(1.0)}
            y1={padTop}
            x2={toX(1.0)}
            y2={padTop + plotH}
            stroke="#334155"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          <text
            x={toX(1.0)}
            y={padTop - 2}
            textAnchor="middle"
            fontSize="8.5"
            fill="#334155"
            fontFamily="JetBrains Mono, monospace"
          >
            Mu3 = 1.00
          </text>

          <line
            x1={toX(upper)}
            y1={padTop - 8}
            x2={toX(upper)}
            y2={padTop + plotH}
            stroke="#B42318"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <text
            x={toX(upper)}
            y={padTop - 13}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="#B42318"
            fontFamily="JetBrains Mono, monospace"
          >
            VISA ({upper.toFixed(2)})
          </text>

          {/* Axes */}
          <line
            x1={padLeft}
            y1={padTop}
            x2={padLeft}
            y2={padTop + plotH}
            stroke="#334155"
            strokeWidth="1.2"
          />
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={padLeft + plotW}
            y2={padTop + plotH}
            stroke="#334155"
            strokeWidth="1.2"
          />

          {/* Isolate Rows */}
          {isolates.map((tp, idx) => {
            const cy = padTop + idx * rowH + rowH / 2;
            const ratio = tp.papAucRatio;
            const color = bandColor(tp.interpretationBand);
            const isSelected = selectedStrainId === tp.strainId;
            const isHovered = hoveredStrainId === tp.strainId;

            return (
              <g
                key={tp.strainId}
                onMouseEnter={() => setHoveredStrainId(tp.strainId)}
                onMouseLeave={() => setHoveredStrainId(null)}
                onClick={() =>
                  onSelectStrain &&
                  onSelectStrain(isSelected ? null : tp.strainId)
                }
                className="cursor-pointer"
              >
                {(isSelected || isHovered) && (
                  <rect
                    x={padLeft + 1}
                    y={padTop + idx * rowH + 2}
                    width={plotW - 2}
                    height={rowH - 4}
                    fill="#0F5A4B"
                    fillOpacity={isSelected ? 0.08 : 0.04}
                    rx={4}
                  />
                )}

                {/* Isolate Name Label */}
                <text
                  x={padLeft - 10}
                  y={cy - 2}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight={isSelected ? '700' : '600'}
                  fill="#0F172A"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tp.strainId}
                </text>
                <text
                  x={padLeft - 10}
                  y={cy + 11}
                  textAnchor="end"
                  fontSize="9"
                  fill="#64748B"
                  fontFamily="JetBrains Mono, monospace"
                >
                  AUC {tp.auc !== null ? tp.auc.toFixed(2) : '—'}
                </text>

                {ratio !== null ? (
                  <>
                    <line
                      x1={padLeft}
                      y1={cy}
                      x2={toX(ratio)}
                      y2={cy}
                      stroke={color}
                      strokeWidth={isSelected || isHovered ? 5 : 3.5}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={toX(ratio)}
                      cy={cy}
                      r={isSelected || isHovered ? 7 : 5.5}
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={padLeft + plotW + 10}
                      y={cy + 3.5}
                      fontSize="11"
                      fontWeight="700"
                      fill={color}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {ratio.toFixed(3)}× Mu3
                    </text>
                  </>
                ) : (
                  <text
                    x={padLeft + 12}
                    y={cy + 3.5}
                    fontSize="10"
                    fill="#64748B"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tc.incompleteLabel}
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={padLeft + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#334155"
          >
            {tc.xAxisLabel}
          </text>
        </svg>
      </div>

      {/* Live Inspected Isolate Detail Footer */}
      {activeIso && (
        <div className="px-3.5 py-2.5 bg-[#F6F8FA] border border-[#DDE3EA] rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <strong className="text-slate-900">{activeIso.strainId}</strong>
            <span>{tc.testAucPrefix} {activeIso.auc !== null ? activeIso.auc.toFixed(3) : '—'}</span>
            <span>
              {tc.mu3AucPrefix} {payload.mu3Auc !== null ? payload.mu3Auc.toFixed(3) : '—'}
            </span>
            <span>
              {tc.ratioPrefix}{' '}
              <strong>
                {activeIso.papAucRatio !== null ? activeIso.papAucRatio.toFixed(4) : '—'}
              </strong>
            </span>
          </div>
          <InterpretationBandIndicator
            band={activeIso.interpretationBand}
            label={activeIso.interpretationLabel}
          />
        </div>
      )}
    </section>
  );
}
