import { useMemo, useState } from 'react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type {
  DashboardSummary,
  FieldSampleDispatch,
  PhcDashboardMetrics,
} from '../types/hvisa.ts';

interface LabAnalyticsChartsProps {
  summary: DashboardSummary | null;
  loading?: boolean;
  isDemoUser?: boolean;
}

/**
 * Data-driven laboratory visual analytics derived strictly from live DashboardSummary.
 * Never fabricates metrics; displays honest empty states when insufficient records exist.
 */
export function LabAnalyticsCharts({
  summary,
  loading = false,
  isDemoUser = false,
}: LabAnalyticsChartsProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const c = st.charts;
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  const workflowSegments = useMemo(() => {
    const wf = summary?.workflowBreakdown;
    if (!wf) return [];
    return [
      { key: 'reviewed', label: c.workflowLabels.reviewed, count: wf.reviewedCount, color: '#067647' },
      { key: 'calculated', label: c.workflowLabels.calculated, count: wf.calculatedCount, color: '#0F5A4B' },
      { key: 'validated', label: c.workflowLabels.validated, count: wf.validatedCount, color: '#175CD3' },
      { key: 'draft', label: c.workflowLabels.draft, count: wf.draftCount, color: '#64748B' },
      { key: 'invalidated', label: c.workflowLabels.invalidated, count: wf.invalidatedCount, color: '#B54708' },
    ];
  }, [summary?.workflowBreakdown, c.workflowLabels]);

  const qaDistribution = useMemo(() => {
    const runs = summary?.recentExperiments ?? [];
    const critical = runs.filter((r) => r.blockingFlagCount > 0).length;
    const warningOnly = runs.filter(
      (r) => r.blockingFlagCount === 0 && r.warningFlagCount > 0
    ).length;
    const clear = runs.filter(
      (r) => r.blockingFlagCount === 0 && r.warningFlagCount === 0
    ).length;
    return [
      { label: c.qaLabels.clear, count: clear, color: '#067647' },
      { label: c.qaLabels.warningOnly, count: warningOnly, color: '#B54708' },
      { label: c.qaLabels.critical, count: critical, color: '#B42318' },
    ];
  }, [summary?.recentExperiments, c.qaLabels]);

  // Group real experiments by experimentDate for honest processing trend
  const dateTrend = useMemo(() => {
    const runs = summary?.recentExperiments ?? [];
    const byDate = new Map<string, { date: string; total: number; reviewed: number }>();
    for (const run of runs) {
      const d = run.experimentDate || 'Unknown';
      const entry = byDate.get(d) ?? { date: d, total: 0, reviewed: 0 };
      entry.total += 1;
      if (run.status === 'REVIEWED') entry.reviewed += 1;
      byDate.set(d, entry);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8);
  }, [summary?.recentExperiments]);

  if (loading) {
    return (
      <div className="bg-white border border-[#DDE3EA] rounded-lg p-6 text-xs text-slate-500 gov-card">
        {c.loadingAnalytics}
      </div>
    );
  }

  const totalRuns = summary?.totalExperiments ?? 0;
  const maxTrendVal = Math.max(1, ...dateTrend.map((d) => d.total));
  const allDemo =
    isDemoUser ||
    (totalRuns > 0 && (summary?.recentExperiments ?? []).every((e) => e.isSyntheticDemo));

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Workflow Status + QA Distribution */}
      <div className="lg:col-span-6 bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-4 gov-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{c.labWorkflowTitle}</h2>
            <p className="text-xs text-slate-500">{c.labWorkflowSub(totalRuns)}</p>
          </div>
          {allDemo && totalRuns > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded">
              {st.common.syntheticDemoTag}
            </span>
          )}
        </div>

        {totalRuns === 0 ? (
          <div className="p-5 bg-[#F6F8FA] border border-[#DDE3EA] rounded text-xs text-slate-600">
            {c.labEmptyState}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Stacked horizontal bar for workflow stages */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-700">{c.processingPipeline}</div>
              <div className="h-4 w-full rounded-md overflow-hidden bg-slate-100 flex">
                {workflowSegments.map((seg) =>
                  seg.count > 0 ? (
                    <div
                      key={seg.key}
                      style={{
                        width: `${(seg.count / totalRuns) * 100}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.label}: ${seg.count} (${Math.round((seg.count / totalRuns) * 100)}%)`}
                    />
                  ) : null
                )}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px]">
                {workflowSegments.map((seg) => (
                  <span key={seg.key} className="inline-flex items-center gap-1.5 text-slate-700">
                    <span
                      className="w-2.5 h-2.5 rounded-sm inline-block"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span>{seg.label}:</span>
                    <strong className="font-mono">{seg.count}</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* QA Status Horizontal Bars */}
            <div className="space-y-2 pt-3 border-t border-[#DDE3EA]">
              <div className="text-[11px] font-semibold text-slate-700">
                {c.qaValidationStatus}
              </div>
              {qaDistribution.map((item) => {
                const pct = totalRuns > 0 ? Math.round((item.count / totalRuns) * 100) : 0;
                return (
                  <div key={item.label} className="space-y-0.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="font-mono text-[11px] text-slate-800">
                        <strong>{item.count}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded transition-all"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right: Laboratory Activity by Date + PHC Sample Movement Snapshot */}
      <div className="lg:col-span-6 bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-4 gov-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{c.labActivityTitle}</h2>
            <p className="text-xs text-slate-500">{c.labActivitySub}</p>
          </div>
          {hoveredDate && (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-800">
              {hoveredDate}
            </span>
          )}
        </div>

        {dateTrend.length === 0 ? (
          <div className="p-5 bg-[#F6F8FA] border border-[#DDE3EA] rounded text-xs text-slate-600">
            {c.labActivityEmpty}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 460 155"
              className="w-full min-w-[300px] h-auto select-none"
              role="img"
              aria-label={c.labActivityTitle}
            >
              {Array.from(new Set([0, Math.ceil(maxTrendVal / 2), maxTrendVal])).map((tick, idx) => {
                const y = 115 - (tick / maxTrendVal) * 90;
                return (
                  <g key={`${tick}-${idx}`}>
                    <line
                      x1={32}
                      y1={y}
                      x2={446}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="0.9"
                    />
                    <text
                      x={26}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9.5"
                      fill="#64748B"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}
              <line x1={32} y1={115} x2={446} y2={115} stroke="#475569" strokeWidth="1" />

              {dateTrend.map((d, idx) => {
                const slotW = (446 - 40) / Math.max(dateTrend.length, 1);
                const cx = 40 + idx * slotW + slotW / 2;
                const barW = Math.min(28, slotW * 0.55);
                const totalH = (d.total / maxTrendVal) * 90;
                const revH = (d.reviewed / maxTrendVal) * 90;
                return (
                  <g
                    key={d.date}
                    onMouseEnter={() =>
                      setHoveredDate(
                        `${d.date}: ${d.total} ${c.legendTotalRuns}, ${d.reviewed} ${c.legendReviewed}`
                      )
                    }
                    onMouseLeave={() => setHoveredDate(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cx - barW / 2}
                      y={115 - totalH}
                      width={barW}
                      height={totalH}
                      rx={3}
                      fill="#94A3B8"
                      fillOpacity={0.45}
                    />
                    {d.reviewed > 0 && (
                      <rect
                        x={cx - barW / 2}
                        y={115 - revH}
                        width={barW}
                        height={revH}
                        rx={3}
                        fill="#0F5A4B"
                      />
                    )}
                    <text
                      x={cx}
                      y={115 - totalH - 4}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="#1E293B"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {d.total}
                    </text>
                    <text
                      x={cx}
                      y={132}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="#475569"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {d.date.slice(5)}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/60 inline-block" />
                  {c.legendTotalRuns}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#0F5A4B] inline-block" />
                  {c.legendReviewed}
                </span>
              </div>
              {dateTrend.length === 1 && (
                <span className="text-[10px] text-slate-500">
                  {c.singleDateNote(dateTrend[0].date)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

interface PhcAnalyticsChartsProps {
  metrics: PhcDashboardMetrics | undefined;
  dispatches: FieldSampleDispatch[];
  isDemoUser?: boolean;
}

/**
 * Data-driven PHC sample movement & cold-chain evidence visual analytics.
 */
export function PhcAnalyticsCharts({
  metrics,
  dispatches,
  isDemoUser = false,
}: PhcAnalyticsChartsProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const c = st.charts;

  const total = metrics?.registeredSamples ?? dispatches.length;
  const stageBars = useMemo(() => {
    if (!metrics) return [];
    return [
      { label: c.phcStages.pending, count: metrics.pendingDispatches, color: '#B54708' },
      { label: c.phcStages.inTransit, count: metrics.inTransit, color: '#175CD3' },
      {
        label: c.phcStages.received,
        count: Math.max(0, metrics.receivedAtLab - metrics.processingCount - metrics.completedCount),
        color: '#0F5A4B',
      },
      { label: c.phcStages.processing, count: metrics.processingCount, color: '#4338CA' },
      { label: c.phcStages.completed, count: metrics.completedCount, color: '#067647' },
      { label: c.phcStages.rejected, count: metrics.rejectedSamples, color: '#B42318' },
    ];
  }, [metrics, c.phcStages]);

  const evidenceBreakdown = useMemo(() => {
    return [
      {
        label: c.coldEvidence.manual,
        count: dispatches.filter((d) => d.coldChainEvidenceType === 'MANUAL_CONFIRMATION').length,
        color: '#475569',
      },
      {
        label: c.coldEvidence.sensor,
        count: dispatches.filter((d) => d.coldChainEvidenceType === 'SENSOR_RECORDED').length,
        color: '#067647',
      },
      {
        label: c.coldEvidence.missing,
        count: dispatches.filter((d) => d.coldChainEvidenceType === 'MISSING_EVIDENCE').length,
        color: '#B54708',
      },
      {
        label: c.coldEvidence.excursion,
        count: dispatches.filter((d) => d.coldChainEvidenceType === 'TEMPERATURE_EXCURSION')
          .length,
        color: '#B42318',
      },
    ];
  }, [dispatches, c.coldEvidence]);

  const allDemo =
    isDemoUser || (dispatches.length > 0 && dispatches.every((d) => d.isSyntheticDemo));

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-3 gov-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{c.phcDistTitle}</h2>
            <p className="text-xs text-slate-500">{c.phcDistSub(total)}</p>
          </div>
          {allDemo && total > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded">
              {st.common.syntheticDemoTag}
            </span>
          )}
        </div>

        {total === 0 ? (
          <div className="p-4 bg-[#F6F8FA] border border-[#DDE3EA] rounded text-xs text-slate-600">
            {c.phcNoSamples}
          </div>
        ) : (
          <div className="space-y-2.5">
            {stageBars.map((bar) => {
              const pct = total > 0 ? Math.round((bar.count / total) * 100) : 0;
              return (
                <div key={bar.label} className="space-y-0.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700 font-medium">{bar.label}</span>
                    <span className="font-mono text-[11px] text-slate-800">
                      <strong>{bar.count}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded"
                      style={{ width: `${pct}%`, backgroundColor: bar.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-3 gov-card">
        <div>
          <h2 className="text-sm font-bold text-slate-900">{c.phcColdTitle}</h2>
          <p className="text-xs text-slate-500">{c.phcColdSub}</p>
        </div>

        {total === 0 ? (
          <div className="p-4 bg-[#F6F8FA] border border-[#DDE3EA] rounded text-xs text-slate-600">
            {c.phcNoCold}
          </div>
        ) : (
          <div className="space-y-2.5">
            {evidenceBreakdown.map((item) => {
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              return (
                <div key={item.label} className="space-y-0.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-700">{item.label}</span>
                    <span className="font-mono text-[11px] text-slate-800">
                      <strong>{item.count}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
