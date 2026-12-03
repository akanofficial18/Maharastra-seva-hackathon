import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Truck,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type {
  AuthUser,
  DispatchJourneyDetail,
  FieldSampleDispatch,
  TribalOutreachOverview,
  UserRole,
} from '../types/hvisa.ts';
import { PhcAnalyticsCharts } from './DashboardAnalyticsCharts.tsx';
import { OperationalNetworkPanel } from './OperationalNetworkPanel.tsx';
import {
  ColdChainEvidenceBadge,
  formatStageLabel,
  SampleJourneyModal,
} from './SampleJourneyModal.tsx';
import type { OutreachTab } from './TribalOutreachView.tsx';

interface PhcDashboardViewProps {
  currentUser: AuthUser;
  onOpenOutreachTab: (tab: OutreachTab) => void;
}

const PENDING_DISPATCH_STAGES = new Set([
  'SAMPLE_COLLECTED',
  'REGISTERED_AT_PHC',
  'PREPARED_FOR_DISPATCH',
]);

export function PhcDashboardView({
  currentUser,
  onOpenOutreachTab,
}: PhcDashboardViewProps) {
  const { lang, translateRoleShort } = useI18n();
  const st = getSiteText(lang);
  const p = st.phcDashboard;

  const [overview, setOverview] = useState<TribalOutreachOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [activeJourney, setActiveJourney] = useState<DispatchJourneyDetail | null>(null);
  const [quickActionBusyId, setQuickActionBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTribalOverview(currentUser.role);
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load PHC operational dashboard');
    } finally {
      setLoading(false);
    }
  }, [currentUser.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenJourney = async (dispatchId: string) => {
    setError(null);
    try {
      const detail = await api.getDispatchJourney(dispatchId);
      setActiveJourney(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample journey');
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = lookupCode.trim();
    if (!clean) return;
    setLookingUp(true);
    setError(null);
    try {
      const detail = await api.lookupDispatchByCode(clean);
      setActiveJourney(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : `No authorized sample found for "${clean}".`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleQuickDispatch = async (sample: FieldSampleDispatch) => {
    setQuickActionBusyId(sample.id);
    setError(null);
    setNotice(null);
    try {
      await api.recordJourneyEvent(sample.id, {
        stage: 'DISPATCHED',
        location: sample.clusterName || sample.villageName,
        notes: 'Dispatched from PHC coordinator dashboard toward referral laboratory.',
      });
      setNotice(p.dispatchedNotice(sample.sampleCode));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dispatch sample');
    } finally {
      setQuickActionBusyId(null);
    }
  };

  const metrics = overview?.phcMetrics;
  const pendingDispatchSamples = useMemo(
    () => (overview?.dispatches ?? []).filter((d) => PENDING_DISPATCH_STAGES.has(d.currentStage)),
    [overview?.dispatches]
  );
  const coldChainAlertSamples = useMemo(
    () =>
      (overview?.dispatches ?? []).filter(
        (d) =>
          d.viabilityAlert !== 'OK' ||
          d.coldChainEvidenceType === 'MISSING_EVIDENCE' ||
          d.currentStage === 'SAMPLE_REJECTED'
      ),
    [overview?.dispatches]
  );
  const upcomingCamps = useMemo(
    () => (overview?.camps ?? []).filter((c) => c.status !== 'COMPLETED'),
    [overview?.camps]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F5A4B]">
            <MapPin className="w-3.5 h-3.5" />
            <span>{p.badge}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
            {p.welcomePrefix} {currentUser.displayName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{p.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{st.common.refresh}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenOutreachTab('dispatches')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
          >
            <Package className="w-3.5 h-3.5" />
            <span>{p.btnManageSamples}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenOutreachTab('clusters_camps')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#0F5A4B] text-[#0F5A4B] bg-white hover:bg-[#EEF7F5] rounded-md cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{p.btnClustersCamps}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs rounded-lg">
          {error}
        </div>
      )}
      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-lg">
          {notice}
        </div>
      )}

      {/* PHC Core KPI Strip (6 operational metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiRegistered}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-[#222B33]">
            {loading ? '—' : metrics?.registeredSamples ?? 0}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiPendingDispatch}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-[#B26A00]">
            {loading ? '—' : metrics?.pendingDispatches ?? 0}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiInTransit}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-sky-800">
            {loading ? '—' : metrics?.inTransit ?? 0}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiReceivedLab}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-[#0F5A4B]">
            {loading ? '—' : metrics?.receivedAtLab ?? 0}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiRejected}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-rose-700">
            {loading ? '—' : metrics?.rejectedSamples ?? 0}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {p.kpiColdAlerts}
          </div>
          <div className="mt-1.5 text-2xl font-mono tabular-nums font-bold text-amber-800">
            {loading ? '—' : metrics?.coldChainAlerts ?? 0}
          </div>
        </div>
      </div>

      {/* Visual Analytics: Sample Movement & Cold-Chain Evidence Distribution */}
      <PhcAnalyticsCharts
        metrics={metrics}
        dispatches={overview?.dispatches ?? []}
        isDemoUser={currentUser.isDemo}
      />

      {/* Quick QR / Sample ID Lookup Bar */}
      <form
        onSubmit={handleLookup}
        className="bg-white border border-[#DDE3EA] rounded-lg p-4 flex flex-wrap items-center gap-2.5"
      >
        <div className="relative flex-1 min-w-[220px]">
          <QrCode className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder={p.lookupPlaceholder}
            className="w-full font-mono text-sm border border-slate-300 rounded pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
          />
        </div>
        <button
          type="submit"
          disabled={lookingUp || !lookupCode.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{lookingUp ? p.searchingBtn : p.trackSampleBtn}</span>
        </button>
      </form>

      {/* Main Split: Pending Actions (Left) + Recent Activity (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pending Actions Column */}
        <section className="lg:col-span-7 bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
          <div className="px-5 py-3.5 border-b border-[#E6E2D8] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#222B33]">{p.pendingActionsTitle}</h2>
              <p className="text-xs text-slate-500">{p.pendingActionsSub}</p>
            </div>
            <span className="px-2 py-0.5 text-xs font-mono font-bold bg-amber-50 text-amber-900 border border-amber-200 rounded">
              {pendingDispatchSamples.length + coldChainAlertSamples.length} {st.common.itemsUnit}
            </span>
          </div>

          <div className="p-4 space-y-4">
            {/* Sub-list A: Awaiting Dispatch */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-[#0F5A4B] flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" />
                <span>{p.awaitingDispatchHeading(pendingDispatchSamples.length)}</span>
              </div>
              {pendingDispatchSamples.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{p.noPendingDispatch}</span>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded">
                  {pendingDispatchSamples.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-mono font-bold text-[#222B33]">
                          {s.sampleCode}{' '}
                          <span className="font-sans font-normal text-slate-600">
                            · {s.villageName} ({s.clusterName})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {p.stageLabel} <strong>{formatStageLabel(s.currentStage, lang)}</strong> ·{' '}
                          {p.chwLabel} <span className="font-mono">{s.chwId}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={quickActionBusyId === s.id}
                          onClick={() => handleQuickDispatch(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded cursor-pointer"
                        >
                          <Truck className="w-3 h-3" />
                          <span>
                            {quickActionBusyId === s.id ? p.updatingBtn : p.markDispatchedBtn}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenJourney(s.id)}
                          className="px-2.5 py-1.5 text-[11px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded cursor-pointer"
                        >
                          {p.qrJourneyBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sub-list B: Cold-Chain / Missing Evidence / Rejected Follow-Up */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{p.coldAlertsHeading(coldChainAlertSamples.length)}</span>
              </div>
              {coldChainAlertSamples.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600">
                  {p.noColdAlerts}
                </div>
              ) : (
                <div className="divide-y divide-rose-100 border border-rose-200 rounded bg-rose-50/30">
                  {coldChainAlertSamples.slice(0, 6).map((s) => (
                    <div
                      key={s.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-[#222B33]">{s.sampleCode}</span>
                          {s.currentStage === 'SAMPLE_REJECTED' && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-900 rounded">
                              <XCircle className="w-3 h-3" />
                              {p.rejectedTag}
                            </span>
                          )}
                          <span className="text-slate-600">· {s.villageName}</span>
                        </div>
                        <ColdChainEvidenceBadge
                          evidenceType={s.coldChainEvidenceType}
                          recordedTemperatureC={s.recordedTemperatureC}
                          sensorDeviceId={s.sensorDeviceId}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenJourney(s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold border border-rose-300 bg-white hover:bg-rose-50 text-rose-900 rounded cursor-pointer"
                      >
                        <span>{st.common.review}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sub-list C: Upcoming Mobile Camps */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-teal-800 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{p.campsHeading(upcomingCamps.length)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenOutreachTab('clusters_camps')}
                  className="text-[11px] text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {p.manageCampsBtn}
                </button>
              </div>
              {upcomingCamps.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600">
                  {p.noUpcomingCamps}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {upcomingCamps.slice(0, 4).map((camp) => (
                    <div
                      key={camp.id}
                      className="p-3 border border-slate-200 rounded bg-[#FAF8F3] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#222B33]">{camp.campCode}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200">
                          {camp.campDate}
                        </span>
                      </div>
                      <div className="text-slate-700 font-medium">
                        {camp.villageName} · {camp.clusterName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {p.leadLabel} {camp.leadChwId} · {p.estHouseholds(camp.expectedHouseholds)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Recent Activity Feed Column */}
        <aside className="lg:col-span-5 bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
          <div className="px-5 py-3.5 border-b border-[#E6E2D8]">
            <h2 className="text-base font-bold text-[#222B33]">{p.recentActivityTitle}</h2>
            <p className="text-xs text-slate-500">{p.recentActivitySub}</p>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-slate-500">{p.loadingActivity}</div>
          ) : !overview?.recentActivity || overview.recentActivity.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">{p.noActivityYet}</div>
          ) : (
            <ul className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
              {overview.recentActivity.map((ev) => (
                <li key={ev.id} className="p-3.5 hover:bg-slate-50/80 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenJourney(ev.dispatchId)}
                      className="font-mono text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer text-left"
                    >
                      {ev.sampleCode}
                    </button>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500 shrink-0">
                      <Clock className="w-3 h-3" />
                      {new Date(ev.occurredAt).toLocaleString(st.localeCode, {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-semibold text-[#222B33] text-[11px]">
                      {formatStageLabel(ev.stage, lang)}
                    </span>
                    <span className="text-slate-600 text-[11px]">
                      @ {ev.location || ev.villageName}
                    </span>
                  </div>
                  {ev.notes && (
                    <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">{ev.notes}</p>
                  )}
                  <div className="mt-1 text-[10px] font-mono text-slate-500">
                    {p.byLabel} {ev.responsibleUser} ({translateRoleShort(ev.responsibleRole as UserRole)})
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Embedded Operational Network Visualization */}
      <OperationalNetworkPanel
        nodes={overview?.networkNodes ?? []}
        dispatches={overview?.dispatches ?? []}
        onInspectSample={handleOpenJourney}
      />

      {activeJourney && (
        <SampleJourneyModal
          journey={activeJourney}
          role={currentUser.role}
          onClose={() => setActiveJourney(null)}
          onUpdated={(next) => {
            setActiveJourney(next);
            loadData();
          }}
        />
      )}
    </div>
  );
}
