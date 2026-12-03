import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  FlaskConical,
  Info,
  MapPin,
  QrCode,
  Truck,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type {
  FieldSampleDispatch,
  OperationalNetworkNode,
} from '../types/hvisa.ts';
import { ColdChainEvidenceBadge, formatStageLabel } from './SampleJourneyModal.tsx';

interface OperationalNetworkPanelProps {
  nodes: OperationalNetworkNode[];
  dispatches: FieldSampleDispatch[];
  onInspectSample?: (dispatchId: string) => void;
  compact?: boolean;
}

type FacilityFilter = 'ALL' | 'REGISTERED' | 'DEMO';

export function OperationalNetworkPanel({
  nodes,
  dispatches,
  onInspectSample,
  compact = false,
}: OperationalNetworkPanelProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const net = st.network;

  const [filter, setFilter] = useState<FacilityFilter>('ALL');
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);

  const registeredCount = useMemo(
    () => nodes.filter((n) => !n.isSyntheticDemo).length,
    [nodes]
  );
  const demoCount = useMemo(
    () => nodes.filter((n) => n.isSyntheticDemo).length,
    [nodes]
  );

  const filteredNodes = useMemo(() => {
    if (filter === 'REGISTERED') return nodes.filter((n) => !n.isSyntheticDemo);
    if (filter === 'DEMO') return nodes.filter((n) => n.isSyntheticDemo);
    return nodes;
  }, [nodes, filter]);

  // Aggregate unique referral lab targets strictly from stored cluster records (never invented)
  const labSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        labName: string;
        hasRegisteredLinks: boolean;
        hasDemoLinks: boolean;
        linkedPhcs: number;
        inTransit: number;
        received: number;
        processing: number;
        completed: number;
        rejected: number;
        alerts: number;
      }
    >();
    for (const node of filteredNodes) {
      const key = node.referralLabName.trim() || 'Unspecified Referral Laboratory';
      const existing = map.get(key) ?? {
        labName: key,
        hasRegisteredLinks: false,
        hasDemoLinks: false,
        linkedPhcs: 0,
        inTransit: 0,
        received: 0,
        processing: 0,
        completed: 0,
        rejected: 0,
        alerts: 0,
      };
      existing.linkedPhcs += 1;
      if (node.isSyntheticDemo) existing.hasDemoLinks = true;
      else existing.hasRegisteredLinks = true;
      existing.inTransit += node.inTransitCount;
      existing.received += node.receivedAtLabCount;
      existing.processing += node.processingCount;
      existing.completed += node.completedCount;
      existing.rejected += node.rejectedCount;
      existing.alerts += node.coldChainAlertCount;
      map.set(key, existing);
    }
    return Array.from(map.values());
  }, [filteredNodes]);

  const selectedNode = useMemo(
    () => filteredNodes.find((n) => n.clusterId === selectedClusterId) ?? null,
    [filteredNodes, selectedClusterId]
  );

  const selectedDispatches = useMemo(() => {
    if (!selectedNode) return [];
    return dispatches.filter((d) => d.clusterId === selectedNode.clusterId);
  }, [dispatches, selectedNode]);

  return (
    <section className="bg-white border border-[#DCE1E6] rounded-[4px] overflow-hidden gov-card">
      <div className="px-5 py-4 border-b border-[#E6E2D8] flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#222B33]">{net.title}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{net.subtitle}</p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => {
              setFilter('ALL');
              setSelectedClusterId(null);
            }}
            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
              filter === 'ALL' ? 'bg-white text-[#222B33] shadow-sm' : 'text-slate-600'
            }`}
          >
            {net.filterAll(nodes.length)}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('REGISTERED');
              setSelectedClusterId(null);
            }}
            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
              filter === 'REGISTERED' ? 'bg-[#0B5D1E] text-white' : 'text-slate-600'
            }`}
          >
            {net.filterRegistered(registeredCount)}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('DEMO');
              setSelectedClusterId(null);
            }}
            className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
              filter === 'DEMO' ? 'bg-[#B26A00] text-white' : 'text-slate-600'
            }`}
          >
            {net.filterDemo(demoCount)}
          </button>
        </div>
      </div>

      {/* Transparency banner: never claim unverified real-world hospital/LIS integrations */}
      <div className="px-5 py-2.5 bg-[#F7F8F9] border-b border-[#DCE1E6] flex flex-wrap items-center gap-2 text-[11px] text-slate-700">
        <Info className="w-3.5 h-3.5 text-[#0B5D1E] shrink-0" />
        <span>
          <strong>{net.scopeTitle}</strong> {net.scopePart1}{' '}
          <span className="font-mono font-bold text-[#B26A00]">{st.common.syntheticDemoTag}</span>{' '}
          {net.scopePart2}
        </span>
      </div>

      {filteredNodes.length === 0 ? (
        <div className="p-8 text-center space-y-2 text-xs text-slate-600">
          {filter === 'REGISTERED' ? (
            <>
              <p className="font-semibold text-slate-800">{net.emptyRegisteredTitle}</p>
              <p>{net.emptyRegisteredSub}</p>
            </>
          ) : (
            <p>{net.emptyAll}</p>
          )}
        </div>
      ) : (
        <div className="p-5 space-y-5">
          {/* PHC -> Transit -> Referral Lab Operational Flow Cards */}
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 px-2">
              <div className="col-span-12 lg:col-span-4">{net.colPhcUnit}</div>
              <div className="col-span-12 lg:col-span-4">{net.colSampleMovement}</div>
              <div className="col-span-12 lg:col-span-4">{net.colReferralLab}</div>
            </div>

            {filteredNodes.map((node) => {
              const isSelected = selectedClusterId === node.clusterId;
              return (
                <div
                  key={node.clusterId}
                  onClick={() =>
                    setSelectedClusterId((prev) =>
                      prev === node.clusterId ? null : node.clusterId
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedClusterId((prev) =>
                        prev === node.clusterId ? null : node.clusterId
                      );
                    }
                  }}
                  className={`grid grid-cols-12 gap-3 items-center p-3.5 rounded-[4px] border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#0B5D1E] bg-[#F3FBF5]'
                      : 'border-[#DCE1E6] bg-white hover:bg-[#FAF8F3]'
                  }`}
                >
                  {/* Column 1: PHC Node */}
                  <div className="col-span-12 lg:col-span-4 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0B5D1E] shrink-0" />
                      <span className="font-bold text-sm text-[#222B33]">{node.phcName}</span>
                      {node.isSyntheticDemo ? (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#FFF4E5] text-[#B26A00] border border-[#FF9933] rounded">
                          {st.common.syntheticDemoTag}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-emerald-50 text-emerald-900 border border-emerald-300 rounded">
                          {st.common.registeredFacilityTag}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600">
                      <span className="font-mono font-semibold">{node.clusterCode}</span> ·{' '}
                      {node.district}, {node.stateName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {node.activeChwCount} {st.roles.ASHA_CHW.shortLabel} ·{' '}
                      {node.connectivityProfile.replace(/_/g, ' ')}
                    </div>
                  </div>

                  {/* Column 2: Movement Flow */}
                  <div className="col-span-12 lg:col-span-4 flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-slate-50 border border-slate-200 text-xs">
                      <span className="text-slate-600">{net.pendingDispatchLabel}</span>
                      <span className="font-mono font-bold text-[#222B33]">
                        {node.pendingDispatchCount}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-50 border border-amber-200 text-xs">
                      <Truck className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                      <span className="text-amber-900">{net.inTransitLabel}</span>
                      <span className="font-mono font-bold text-amber-950">
                        {node.inTransitCount}
                      </span>
                    </div>
                    {node.coldChainAlertCount > 0 && (
                      <div className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-900">
                        <AlertTriangle className="w-3 h-3" />
                        <span>
                          {node.coldChainAlertCount} {net.coldAlertSuffix}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Column 3: Referral Lab Processing Status */}
                  <div className="col-span-12 lg:col-span-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#222B33]">
                      <Building2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                      <span className="truncate">{node.referralLabName}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900">
                        {net.atLabLabel} {node.receivedAtLabCount}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-900">
                        {net.processingLabel} {node.processingCount}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-900">
                        {net.doneLabel} {node.completedCount}
                      </span>
                      {node.rejectedCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-rose-900 font-bold">
                          {net.rejectedLabel} {node.rejectedCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Drill-down table when a PHC node is clicked */}
          {selectedNode && (
            <div className="border border-[#0B5D1E]/40 bg-[#FAFDFB] rounded-[4px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#222B33]">
                    {net.drilldownTitle(selectedNode.phcName, selectedDispatches.length)}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {net.drilldownSub(selectedNode.referralLabName)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedClusterId(null)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {net.closeDrilldown}
                </button>
              </div>

              {selectedDispatches.length === 0 ? (
                <div className="text-xs text-slate-500 py-2">{net.drilldownEmpty}</div>
              ) : (
                <div className="overflow-x-auto bg-white border border-slate-200 rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                        <th className="py-2 px-3">{net.colSampleVillage}</th>
                        <th className="py-2 px-3">{net.colCurrentStage}</th>
                        <th className="py-2 px-3">{net.colColdEvidence}</th>
                        <th className="py-2 px-3 text-right">{net.colJourney}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selectedDispatches.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 px-3">
                            <div className="font-mono font-bold text-[#222B33]">{d.sampleCode}</div>
                            <div className="text-[11px] text-slate-600">
                              {d.villageName} · {d.sampleType || 'Swab'}
                            </div>
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {formatStageLabel(d.currentStage, lang)}
                          </td>
                          <td className="py-2 px-3">
                            <ColdChainEvidenceBadge
                              evidenceType={d.coldChainEvidenceType}
                              recordedTemperatureC={d.recordedTemperatureC}
                              sensorDeviceId={d.sensorDeviceId}
                            />
                          </td>
                          <td className="py-2 px-3 text-right">
                            {onInspectSample ? (
                              <button
                                type="button"
                                onClick={() => onInspectSample(d.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-[#0B5D1E] hover:bg-[#094a17] text-white rounded cursor-pointer"
                              >
                                <QrCode className="w-3 h-3" />
                                <span>{st.common.inspect}</span>
                              </button>
                            ) : (
                              <span className="font-mono text-[11px] text-slate-500">
                                {d.qrToken}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Referral Laboratories Summary Grid (strictly derived from stored cluster records) */}
          {!compact && labSummary.length > 0 && (
            <div className="pt-3 border-t border-[#E6E2D8] space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                {net.labSummaryHeading(labSummary.length)}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {labSummary.map((lab) => (
                  <div
                    key={lab.labName}
                    className="p-3.5 rounded-[4px] border border-[#DCE1E6] bg-[#FAF8F3] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-[#222B33]">
                        <FlaskConical className="w-3.5 h-3.5 text-[#0B5D1E] shrink-0" />
                        <span>{lab.labName}</span>
                      </div>
                      {lab.hasRegisteredLinks ? (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-emerald-50 text-emerald-900 border border-emerald-300 rounded shrink-0">
                          {st.common.registeredTag}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#FFF4E5] text-[#B26A00] border border-[#FF9933] rounded shrink-0">
                          {st.common.demoOnlyTag}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {net.linkedPhcs} <strong className="font-mono">{lab.linkedPhcs}</strong> ·{' '}
                      {net.inTransitLabel} <strong className="font-mono">{lab.inTransit}</strong> ·{' '}
                      {net.atLabLabel} <strong className="font-mono">{lab.received}</strong> ·{' '}
                      {net.processingLabel} <strong className="font-mono">{lab.processing}</strong> ·{' '}
                      {net.doneLabel} <strong className="font-mono">{lab.completed}</strong>
                      {lab.rejected > 0 && (
                        <>
                          {' '}
                          · {net.rejectedLabel}{' '}
                          <strong className="font-mono text-rose-800">{lab.rejected}</strong>
                        </>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">{net.labReferenceStatus}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
