import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  FlaskConical,
  GitCompare,
  Lock,
  Network,
  Play,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { ALL_USER_ROLES, getRolePermissions, ROLE_DEFINITIONS } from '../lib/permissions.ts';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { formatZeroPolicyLabel, getSiteText } from '../lib/siteTranslations.ts';
import type {
  AuthUser,
  DashboardSummary,
  ProtocolProfile,
  ReferenceStrain,
  UserRole,
} from '../types/hvisa.ts';
import { LabAnalyticsCharts } from './DashboardAnalyticsCharts.tsx';
import { DisclosurePanel } from './ScientificTerm.tsx';
import type { AppScreen } from './TopHeader.tsx';
import { ExperimentStatusLabel } from './StatusIndicator.tsx';

interface DashboardViewProps {
  currentUser: AuthUser;
  summary: DashboardSummary | null;
  loading: boolean;
  role: UserRole;
  isDemoUser?: boolean;
  protocols: ProtocolProfile[];
  referenceStrains: ReferenceStrain[];
  onSelectExperiment: (id: string, targetScreen?: AppScreen) => void;
  onNavigate: (screen: AppScreen) => void;
  onOpenOutreachNetwork?: () => void;
  onCreateExperiment: (input: {
    runId: string;
    sampleId?: string;
    collectionLocation?: string;
    sampleType?: string;
    associatedFacility?: string;
    responsiblePerson?: string;
    experimentDate: string;
    protocolProfileId: string;
    referenceStrainId: string;
    analystId: string;
    notes: string;
    isSyntheticDemo: boolean;
  }) => Promise<void>;
  onLoadSampleDemo: () => Promise<void>;
  onOpenComparative: () => void;
  showNewModal: boolean;
  setShowNewModal: (open: boolean) => void;
}

export function DashboardView({
  currentUser,
  summary,
  loading,
  role,
  isDemoUser = false,
  protocols,
  referenceStrains,
  onSelectExperiment,
  onNavigate,
  onOpenOutreachNetwork,
  onCreateExperiment,
  onLoadSampleDemo,
  onOpenComparative,
  showNewModal,
  setShowNewModal,
}: DashboardViewProps) {
  const permissions = getRolePermissions(role);
  const roleInfo = ROLE_DEFINITIONS[role];
  const { lang, t, translateRoleShort } = useI18n();
  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const d = content.dashboard;
  const st = getSiteText(lang);
  const sd = st.dashboard;

  const [runId, setRunId] = useState(
    `${isDemoUser ? 'DEMO-RUN' : 'LAB-RUN'}-${Math.floor(100 + Math.random() * 900)}`
  );
  const [sampleId, setSampleId] = useState('');
  const [collectionLocation, setCollectionLocation] = useState('');
  const [sampleType, setSampleType] = useState('');
  const [associatedFacility, setAssociatedFacility] = useState('');
  const [responsiblePerson, setResponsiblePerson] = useState(
    currentUser.displayName || currentUser.username || roleInfo.shortLabel
  );
  const [experimentDate, setExperimentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [protocolProfileId, setProtocolProfileId] = useState(
    protocols[0]?.id ?? 'proto-icmr-2019'
  );
  const [referenceStrainId, setReferenceStrainId] = useState(
    referenceStrains[0]?.id ?? 'ref-mu3-atcc700698'
  );
  const [analystId, setAnalystId] = useState(currentUser.username || roleInfo.shortLabel);
  const [isSyntheticDemo, setIsSyntheticDemo] = useState(isDemoUser);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setAnalystId(currentUser.username || roleInfo.shortLabel);
  }, [currentUser.username, roleInfo.shortLabel]);

  useEffect(() => {
    if (isDemoUser) {
      setIsSyntheticDemo(true);
    }
  }, [isDemoUser]);

  useEffect(() => {
    if (protocols.length > 0 && !protocols.some((p) => p.id === protocolProfileId)) {
      setProtocolProfileId(protocols[0].id);
    }
  }, [protocols, protocolProfileId]);

  useEffect(() => {
    if (referenceStrains.length > 0 && !referenceStrains.some((r) => r.id === referenceStrainId)) {
      setReferenceStrainId(referenceStrains[0].id);
    }
  }, [referenceStrains, referenceStrainId]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!runId.trim()) {
      setFormError('Run ID is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateExperiment({
        runId: runId.trim(),
        sampleId: sampleId.trim(),
        collectionLocation: collectionLocation.trim(),
        sampleType: sampleType.trim(),
        associatedFacility: associatedFacility.trim(),
        responsiblePerson:
          responsiblePerson.trim() || currentUser.displayName || currentUser.username,
        experimentDate,
        protocolProfileId: protocolProfileId || protocols[0]?.id || 'proto-icmr-2019',
        referenceStrainId:
          referenceStrainId || referenceStrains[0]?.id || 'ref-mu3-atcc700698',
        analystId: analystId.trim() || currentUser.username || roleInfo.shortLabel,
        notes: notes.trim(),
        isSyntheticDemo: isDemoUser ? true : isSyntheticDemo,
      });
      setShowNewModal(false);
      setRunId(`${isDemoUser ? 'DEMO-RUN' : 'LAB-RUN'}-${Math.floor(100 + Math.random() * 900)}`);
      setSampleId('');
      setCollectionLocation('');
      setSampleType('');
      setAssociatedFacility('');
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create experiment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadSample = async () => {
    setLoadingSample(true);
    try {
      await onLoadSampleDemo();
    } finally {
      setLoadingSample(false);
    }
  };

  const formattedLastLogin = currentUser.lastLoginAt
    ? new Date(currentUser.lastLoginAt).toLocaleString(st.localeCode, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : d.firstLoginLabel;

  const reviewQueueRuns = useMemo(
    () => (summary?.recentExperiments ?? []).filter((e) => e.status === 'CALCULATED'),
    [summary?.recentExperiments]
  );

  const analystWorkRuns = useMemo(
    () =>
      (summary?.recentExperiments ?? []).filter(
        (e) =>
          e.status === 'DRAFT' ||
          e.status === 'VALIDATED' ||
          e.status === 'CALCULATION_INVALIDATED' ||
          e.blockingFlagCount > 0
      ),
    [summary?.recentExperiments]
  );

  const roleHeader = sd.roleSubtitleMap[role];
  const wf = summary?.workflowBreakdown;
  const adminStats = summary?.adminOverview;
  const auditStats = summary?.auditOverview;
  const outreachSnap = summary?.outreachSnapshot;

  return (
    <div className="space-y-6">
      {/* Role-Specific Welcome Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F5A4B]">
            {role === 'ADMIN' ? (
              <Users className="w-3.5 h-3.5" />
            ) : role === 'REVIEWER' ? (
              <ClipboardCheck className="w-3.5 h-3.5" />
            ) : role === 'AUDITOR' ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : role === 'LABORATORY_USER' ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <FlaskConical className="w-3.5 h-3.5" />
            )}
            <span>{roleHeader.badge}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#222B33] tracking-tight mt-0.5">
            {d.welcomePrefix} {currentUser.displayName}
          </h1>
          <p className="text-sm text-[#222B33]/75 mt-1">
            {d.roleLabel}{' '}
            <span className="font-semibold text-[#222B33]">{translateRoleShort(role)}</span>
            {' · '}
            {d.lastLoginLabel} <span className="font-mono text-xs">{formattedLastLogin}</span>
          </p>
          <p className="text-xs text-slate-600 mt-1 max-w-3xl">{roleHeader.desc}</p>
        </div>

        <div className="border border-[#FF9933] bg-[#FFF9ED] text-[#B26A00] text-xs font-bold px-3.5 py-2 rounded-lg">
          {isDemoUser ? d.demoTag : `${st.roles[role].shortLabel.toUpperCase()} ${sd.workspaceSuffix}`}
        </div>
      </div>

      {/* Role-Tailored KPI Strip */}
      {role === 'ADMIN' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : adminStats?.activeUsers ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.adminKpis[0]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B3261E]">
              {loading ? '—' : (adminStats?.lockedUsers ?? 0) + (adminStats?.inactiveUsers ?? 0)}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.adminKpis[1]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B26A00]">
              {loading ? '—' : auditStats?.protocolThresholdChangesCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.adminKpis[2]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#1F2933]">
              {loading ? '—' : auditStats?.totalAuditEvents ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.adminKpis[3]}
            </div>
          </div>
        </div>
      ) : role === 'REVIEWER' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B26A00]">
              {loading ? '—' : summary?.pendingReviewCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.reviewerKpis[0]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B3261E]">
              {loading ? '—' : wf?.unacknowledgedQaFlags ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.reviewerKpis[1]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : summary?.reviewedCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.reviewerKpis[2]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#1F2933]">
              {loading ? '—' : protocols.length}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.reviewerKpis[3]}
            </div>
          </div>
        </div>
      ) : role === 'AUDITOR' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#1F2933]">
              {loading ? '—' : auditStats?.totalAuditEvents ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.auditorKpis[0]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B26A00]">
              {loading ? '—' : auditStats?.protocolThresholdChangesCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.auditorKpis[1]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading
                ? '—'
                : `${summary?.reviewedCount ?? 0}/${summary?.totalExperiments ?? 0}`}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.auditorKpis[2]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B3261E]">
              {loading ? '—' : outreachSnap?.coldChainAlerts ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.auditorKpis[3]}
            </div>
          </div>
        </div>
      ) : role === 'LABORATORY_USER' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : summary?.totalExperiments ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.labUserKpis[0]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#1F2933]">
              {loading ? '—' : summary?.calculatedExperiments ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.labUserKpis[1]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : summary?.reviewedCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.labUserKpis[2]}
            </div>
          </div>
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B3261E]">
              {loading ? '—' : summary?.blockingQaExperimentsCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.labUserKpis[3]}
            </div>
          </div>
        </div>
      ) : (
        /* ANALYST KPI Strip */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : summary?.totalExperiments ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">{d.kpiTotal}</div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B26A00]">
              {loading
                ? '—'
                : (wf?.draftCount ?? 0) +
                  (wf?.validatedCount ?? 0) +
                  (wf?.invalidatedCount ?? 0)}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">
              {sd.analystDraftKpi}
            </div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#B3261E]">
              {loading ? '—' : summary?.blockingQaExperimentsCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">{d.kpiBlocking}</div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 gov-card">
            <div className="text-3xl font-mono tabular-nums font-bold text-[#0F5A4B]">
              {loading ? '—' : summary?.reviewedCount ?? 0}
            </div>
            <div className="mt-1.5 text-sm font-medium text-[#1F2933]/80">{d.kpiReviewed}</div>
          </div>
        </div>
      )}

      {/* Role-Specific Secondary Status Strip (Admin role distribution / Reviewer queue / Lab User read-only notice / Network snapshot) */}
      {role === 'ADMIN' && adminStats && (
        <section className="bg-white border border-[#DDE3EA] rounded-lg p-4 space-y-2.5 gov-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#222B33]">{sd.rbacDistTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
            >
              {sd.openUserAdminLink}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_USER_ROLES.map((r) => (
              <div
                key={r}
                className="px-3 py-1.5 rounded bg-[#FAF8F3] border border-[#E6E2D8] text-xs flex items-center gap-2"
              >
                <span className="font-semibold text-[#222B33]">
                  {st.roles[r].shortLabel}
                </span>
                <span className="font-mono font-bold text-[#0F5A4B]">
                  {adminStats.roleBreakdown[r] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {role === 'LABORATORY_USER' && (
        <div className="px-4 py-3 bg-[#F7F8F9] border border-[#DDE3EA] rounded-lg text-xs text-slate-700 flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            <strong>{sd.readOnlyLabPrefix}</strong> {sd.readOnlyLabBody}
          </span>
        </div>
      )}

      {outreachSnap && permissions.canViewOutreachRecords && (
        <section className="bg-white border border-[#DDE3EA] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 gov-card">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#222B33]">
              <Network className="w-4 h-4 text-[#0F5A4B]" />
              <span>{sd.networkSnapTitle}</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 font-mono">
              {sd.registeredFacilitiesChip}: {outreachSnap.registeredFacilitiesCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FFF4E5] text-[#B26A00] font-mono">
              {sd.syntheticDemoChip}: {outreachSnap.syntheticFacilitiesCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 font-mono">
              {sd.inTransitChip}: {outreachSnap.inTransit}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 font-mono">
              {sd.receivedLabChip}: {outreachSnap.receivedAtLab}
            </span>
            {outreachSnap.rejectedSamples > 0 && (
              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-900 font-mono font-bold">
                {sd.rejectedChip}: {outreachSnap.rejectedSamples}
              </span>
            )}
          </div>
          {onOpenOutreachNetwork && (
            <button
              type="button"
              onClick={onOpenOutreachNetwork}
              className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer whitespace-nowrap"
            >
              {sd.openOperationalNetworkLink}
            </button>
          )}
        </section>
      )}

      {/* Visual Analytics: Workflow, QA Status & Laboratory Activity (Real Data Only) */}
      <LabAnalyticsCharts summary={summary} loading={loading} isDemoUser={isDemoUser} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Main Column: Role-Specific Primary Table */}
        <div className="lg:col-span-8 space-y-5">
          {/* ADMIN & AUDITOR: Global Audit Trail Preview */}
          {(role === 'ADMIN' || role === 'AUDITOR') && auditStats && (
            <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
              <div className="px-5 py-3.5 border-b border-[#E6E2D8] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#222B33]">{sd.recentAuditTitle}</h2>
                  <p className="text-xs text-slate-500">{sd.recentAuditSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('audit_logs')}
                  className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {sd.fullAuditTrailLink}
                </button>
              </div>
              {auditStats.recentAuditEvents.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">{sd.noAuditEvents}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F3] border-b border-[#E6E2D8] font-bold text-[#222B33]">
                        <th className="py-2 px-3">{sd.colTimestamp}</th>
                        <th className="py-2 px-3">{sd.colActorRole}</th>
                        <th className="py-2 px-3">{sd.colAction}</th>
                        <th className="py-2 px-3">{sd.colSummary}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E2D8]">
                      {auditStats.recentAuditEvents.slice(0, 7).map((ev) => (
                        <tr key={ev.id}>
                          <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap text-slate-600">
                            {new Date(ev.createdAt).toLocaleString(st.localeCode, {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <span className="font-mono font-bold text-[#222B33]">
                              {ev.actorId}
                            </span>{' '}
                            <span className="text-[10px] text-slate-500">
                              ({translateRoleShort(ev.actorRole as UserRole)})
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono text-[11px] text-[#0F5A4B] font-semibold">
                            {ev.actionType}
                          </td>
                          <td className="py-2 px-3 text-slate-700">{ev.summary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* REVIEWER: Priority Independent Review Queue with Per-Run Separation-of-Duties Clarity */}
          {role === 'REVIEWER' && (
            <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
              <div className="px-5 py-3.5 border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {sd.reviewQueueTitle(reviewQueueRuns.length)}
                  </h2>
                  <p className="text-xs text-slate-500">{sd.reviewQueueSub}</p>
                </div>
              </div>
              {reviewQueueRuns.length === 0 ? (
                <div className="p-6 text-xs text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#067647] shrink-0" />
                  <span>{sd.noReviewQueue}</span>
                </div>
              ) : (
                <div className="divide-y divide-[#DDE3EA]">
                  {reviewQueueRuns.map((exp) => {
                    const selfCalculated = !isDemoUser && exp.analystId === currentUser.username;
                    return (
                      <div
                        key={exp.id}
                        className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-[#F6F8FA]"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-sm text-slate-900">
                              {exp.runId}
                            </span>
                            <span className="text-slate-600">
                              {exp.protocolName} v{exp.protocolVersion}
                            </span>
                            {selfCalculated ? (
                              <span className="px-2 py-0.5 rounded bg-[#FFFAEB] text-[#B54708] border border-amber-300 text-[10px] font-bold">
                                {sd.anotherReviewerBadge}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-[#ECFDF3] text-[#067647] border border-emerald-200 text-[10px] font-bold">
                                {sd.readySignOffBadge}
                              </span>
                            )}
                          </div>
                          <div className="text-slate-600">
                            {sd.analystPrefix} <span className="font-mono">{exp.analystId}</span> ·{' '}
                            {sd.datePrefix} <span className="font-mono">{exp.experimentDate}</span>{' '}
                            · {exp.testIsolateCount} {sd.isolatesUnit}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectExperiment(exp.id, 'qa')}
                            className="px-3 py-1.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
                          >
                            {selfCalculated ? sd.inspectQaBtn : sd.reviewApproveBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectExperiment(exp.id, 'analysis')}
                            className="px-2.5 py-1.5 text-xs font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 rounded-md cursor-pointer"
                          >
                            {sd.curvesBtn}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ADMIN & REVIEWER: Active Protocol Thresholds Summary */}
          {(role === 'ADMIN' || role === 'REVIEWER') && protocols.length > 0 && (
            <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
              <div className="px-5 py-3.5 border-b border-[#DDE3EA] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {sd.activeProtocolsTitle(protocols.length)}
                  </h2>
                  <p className="text-xs text-slate-500">{sd.activeProtocolsSub}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analysis')}
                  className="text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
                >
                  {sd.configureLink}
                </button>
              </div>
              <div className="divide-y divide-[#DDE3EA]">
                {protocols.map((p) => (
                  <div
                    key={p.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{p.name}</span>{' '}
                      <span className="font-mono text-[#0F5A4B]">v{p.version}</span>
                      <div className="text-[11px] text-slate-500">
                        {sd.zeroPolicyPrefix} {formatZeroPolicyLabel(p.zeroColonyPolicy, lang)} ·{' '}
                        {sd.gridPrefix} {p.concentrationGrid.join(', ')} mg/L
                      </div>
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-800">
                      hVISA {p.hvisaLowerThreshold.toFixed(2)} · VISA {p.visaUpperThreshold.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ANALYST: Bench Action Queue */}
          {role === 'ANALYST' && analystWorkRuns.length > 0 && (
            <section className="bg-white border border-amber-300 rounded-lg overflow-hidden gov-card">
              <div className="px-5 py-3 bg-[#FFFAEB] border-b border-amber-200 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {sd.benchWorkTitle(analystWorkRuns.length)}
                  </h2>
                  <p className="text-xs text-slate-600">{sd.benchWorkSub}</p>
                </div>
              </div>
              <div className="divide-y divide-[#DDE3EA]">
                {analystWorkRuns.slice(0, 4).map((exp) => (
                  <div
                    key={exp.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-900">{exp.runId}</span>{' '}
                      <span className="text-slate-500">· {exp.experimentDate}</span>
                      {exp.blockingFlagCount > 0 && (
                        <span className="ml-2 font-mono font-bold text-[#B42318]">
                          {exp.blockingFlagCount} {sd.criticalQaTag}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectExperiment(
                            exp.id,
                            exp.blockingFlagCount > 0 ? 'qa' : 'experiments'
                          )
                        }
                        className="px-3 py-1 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
                      >
                        {exp.blockingFlagCount > 0 ? sd.fixQaBtn : sd.enterCountsBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Experiments Table: collapsible for ADMIN (governance-first), primary for lab/audit roles */}
          {role === 'ADMIN' ? (
            <DisclosurePanel
              title={sd.adminRegisterTitle(summary?.recentExperiments.length ?? 0)}
              summary={sd.adminRegisterSummary}
              tone="neutral"
              badge={sd.readOnlyBadge}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F6F8FA] border-b border-[#DDE3EA] font-bold text-slate-700">
                      <th className="py-2 px-3">{d.colRunId}</th>
                      <th className="py-2 px-3">{d.colDate}</th>
                      <th className="py-2 px-3">{d.colStatus}</th>
                      <th className="py-2 px-3 text-right">{sd.colInspect}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE3EA]">
                    {(summary?.recentExperiments ?? []).map((exp) => (
                      <tr key={exp.id}>
                        <td className="py-2 px-3 font-mono font-bold text-slate-900">{exp.runId}</td>
                        <td className="py-2 px-3 font-mono text-slate-600">{exp.experimentDate}</td>
                        <td className="py-2 px-3">
                          <ExperimentStatusLabel status={exp.status} />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectExperiment(exp.id, 'reports')}
                            className="text-xs font-semibold text-[#0F5A4B] hover:underline cursor-pointer"
                          >
                            {sd.viewReportBtn}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DisclosurePanel>
          ) : (
            <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
              <div className="px-5 py-3.5 border-b border-[#DDE3EA] flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {role === 'AUDITOR'
                    ? sd.auditorRegisterTitle
                    : role === 'LABORATORY_USER'
                    ? sd.labUserRegisterTitle
                    : d.recentHeading}
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  {summary?.recentExperiments.length ?? 0} {st.common.runsUnit}
                </span>
              </div>

              {loading ? (
                <div className="p-8 text-sm text-slate-600">{st.common.loading}</div>
              ) : !summary || summary.recentExperiments.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-slate-600">{sd.noExperimentsYet}</p>
                  {permissions.canCreateExperiment && (
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="px-4 py-2 text-sm font-bold bg-[#0F5A4B] text-white rounded-md hover:bg-[#0B463A] cursor-pointer"
                    >
                      {d.btnLoadDemo}
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F6F8FA] border-b border-[#DDE3EA] text-xs font-bold text-slate-700">
                        <th className="py-2.5 px-4">{d.colRunId}</th>
                        <th className="py-2.5 px-4">{d.colDate}</th>
                        <th className="py-2.5 px-4">{d.colProtocol}</th>
                        <th className="py-2.5 px-4">{d.colStatus}</th>
                        <th className="py-2.5 px-4 text-right">{d.colAction}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDE3EA] text-sm">
                      {summary.recentExperiments.map((exp) => (
                        <tr key={exp.id} className="hover:bg-[#F6F8FA] transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-slate-900">{exp.runId}</span>
                              {exp.isSyntheticDemo && (
                                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded">
                                  {st.common.demoBadge}
                                </span>
                              )}
                            </div>
                            {exp.sampleId && (
                              <div className="font-mono text-[11px] text-slate-500">
                                {sd.samplePrefix} {exp.sampleId}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                            {exp.experimentDate}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-800">
                            <div className="font-medium">{exp.protocolName}</div>
                            <div className="font-mono text-[11px] text-slate-500">
                              v{exp.protocolVersion} · {exp.testIsolateCount} iso
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="space-y-1">
                              <ExperimentStatusLabel status={exp.status} />
                              {exp.blockingFlagCount > 0 && (
                                <div className="text-[11px] font-mono font-bold text-[#B42318]">
                                  ✖ {exp.blockingFlagCount} {t('blockingLabel')}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onSelectExperiment(exp.id, 'experiments')}
                                className="px-2.5 py-1 text-xs font-bold text-[#0F5A4B] border border-[#0F5A4B] bg-white hover:bg-[#EEF7F5] rounded-md cursor-pointer whitespace-nowrap"
                              >
                                {permissions.canEditObservations ? d.openRunBtn : st.common.inspect}
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectExperiment(exp.id, 'analysis')}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-800 border border-[#DDE3EA] bg-white hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                              >
                                {t('navAnalysis')}
                              </button>
                              <button
                                type="button"
                                onClick={() => onSelectExperiment(exp.id, 'reports')}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-800 border border-[#DDE3EA] bg-white hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                              >
                                {t('navReports')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right Role-Permitted Quick Actions Panel */}
        <aside className="lg:col-span-4 bg-white border border-[#E6E2D8] rounded-lg p-5 space-y-3 gov-card">
          <h2 className="text-lg font-bold text-[#222B33]">{d.quickActionsHeading}</h2>
          <p className="text-xs text-slate-600">
            {sd.quickActionsPermittedPrefix} <strong>{st.roles[role].label}</strong>.
          </p>

          <div className="space-y-2.5">
            {permissions.canManageUsers && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="w-full py-2.5 px-4 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>{sd.manageUsersBtn}</span>
              </button>
            )}

            {permissions.canCreateExperiment && (
              <>
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="w-full py-2.5 px-4 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4" />
                  <span>{d.btnNewExperiment}</span>
                </button>

                <button
                  type="button"
                  disabled={loadingSample}
                  onClick={handleLoadSample}
                  className="w-full py-2.5 px-4 text-sm font-bold border border-[#0F5A4B] text-[#0F5A4B] bg-white hover:bg-[#FAF8F3] disabled:opacity-50 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>{loadingSample ? '...' : d.btnLoadDemo}</span>
                </button>
              </>
            )}

            {permissions.canSubmitReview && (
              <button
                type="button"
                onClick={() => onNavigate('qa')}
                className="w-full py-2.5 px-4 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{sd.openQaApprovalBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="w-full py-2.5 px-4 text-sm font-bold border border-[#0F5A4B] text-[#0F5A4B] bg-white hover:bg-[#FAF8F3] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" />
              <span>
                {permissions.canConfigureProtocolThresholds
                  ? sd.papProtocolsBtn
                  : d.btnOpenAnalysis}
              </span>
            </button>

            {!permissions.canSubmitReview && (
              <button
                type="button"
                onClick={() => onNavigate('qa')}
                className="w-full py-2.5 px-4 text-sm font-bold border border-[#0F5A4B] text-[#0F5A4B] bg-white hover:bg-[#FAF8F3] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{d.btnViewQa}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenComparative}
              className="w-full py-2.5 px-4 text-sm font-semibold border border-[#222B33]/40 text-[#222B33] bg-white hover:bg-[#FAF8F3] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <GitCompare className="w-4 h-4" />
              <span>{d.btnCompareRuns}</span>
            </button>

            {permissions.canViewAuditHistory && (
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="w-full py-2.5 px-4 text-sm font-semibold border border-[#222B33]/40 text-[#222B33] bg-white hover:bg-[#FAF8F3] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{sd.reportsAuditBtn}</span>
              </button>
            )}

            {permissions.canViewOutreachRecords && (
              <button
                type="button"
                onClick={() =>
                  onOpenOutreachNetwork ? onOpenOutreachNetwork() : onNavigate('outreach')
                }
                className="w-full py-2.5 px-4 text-sm font-semibold border border-teal-700 text-teal-800 bg-white hover:bg-teal-50 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Network className="w-4 h-4" />
                <span>{sd.phcLabNetworkBtn}</span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Create Experiment Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-exp-title"
        >
          <div className="bg-white border border-[#1F2933] rounded-[6px] w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#1F2933] text-white border-b border-white/15 flex items-center justify-between">
              <h2 id="create-exp-title" className="text-base font-bold">
                {t('modalNewRunTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-xs text-white/80 hover:text-white cursor-pointer"
              >
                {t('modalClose')}
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-sm">
              {formError && (
                <div className="p-3 bg-[#FDF2F2] border border-[#B3261E] text-[#B3261E] text-xs rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {t('colRunId')}
                  </label>
                  <input
                    type="text"
                    required
                    value={runId}
                    onChange={(e) => setRunId(e.target.value)}
                    placeholder="e.g. DEMO-RUN-004"
                    className="w-full font-mono text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {t('colDate')}
                  </label>
                  <input
                    type="date"
                    required
                    value={experimentDate}
                    onChange={(e) => setExperimentDate(e.target.value)}
                    className="w-full font-mono text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222B33] mb-1">
                  {t('colMethod')}
                </label>
                <select
                  value={protocolProfileId}
                  onChange={(e) => setProtocolProfileId(e.target.value)}
                  className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white focus:outline-2 focus:outline-[#FF9933]"
                >
                  {protocols.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (v{p.version})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {t('reportRefStrain')}
                  </label>
                  <select
                    value={referenceStrainId}
                    onChange={(e) => setReferenceStrainId(e.target.value)}
                    className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 bg-white focus:outline-2 focus:outline-[#FF9933]"
                  >
                    {referenceStrains.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.strainCode} / {r.atccNumber}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {t('analystIdLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={analystId}
                    onChange={(e) => setAnalystId(e.target.value)}
                    placeholder="LAB-TECH-A"
                    className="w-full font-mono text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {sd.codedSampleLabel}
                  </label>
                  <input
                    type="text"
                    value={sampleId}
                    onChange={(e) => setSampleId(e.target.value)}
                    placeholder={sd.codedSamplePlaceholder}
                    className="w-full font-mono text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {sd.sampleTypeLabel}
                  </label>
                  <input
                    type="text"
                    value={sampleType}
                    onChange={(e) => setSampleType(e.target.value)}
                    placeholder={sd.sampleTypePlaceholder}
                    className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {sd.collectionLocationLabel}
                  </label>
                  <input
                    type="text"
                    value={collectionLocation}
                    onChange={(e) => setCollectionLocation(e.target.value)}
                    placeholder={sd.collectionLocationPlaceholder}
                    className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222B33] mb-1">
                    {sd.facilityLabel}
                  </label>
                  <input
                    type="text"
                    value={associatedFacility}
                    onChange={(e) => setAssociatedFacility(e.target.value)}
                    placeholder={sd.facilityPlaceholder}
                    className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222B33] mb-1">
                  {sd.responsiblePersonLabel}
                </label>
                <input
                  type="text"
                  value={responsiblePerson}
                  onChange={(e) => setResponsiblePerson(e.target.value)}
                  placeholder={sd.responsiblePersonPlaceholder}
                  className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#222B33] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDemoUser ? true : isSyntheticDemo}
                  disabled={isDemoUser}
                  onChange={(e) => setIsSyntheticDemo(e.target.checked)}
                  className="accent-[#0F5A4B]"
                />
                <span>{isDemoUser ? sd.demoIsolationNote : sd.markDemoNote}</span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#222B33] mb-1">
                  {t('notesLabel')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs border border-[#222B33]/40 rounded-lg px-3 py-2 focus:outline-2 focus:outline-[#FF9933]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#222B33] border border-[#E6E2D8] rounded-lg hover:bg-[#FAF8F3] cursor-pointer"
                >
                  {t('modalCancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0F5A4B] hover:bg-[#0B463A] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? '...' : t('modalCreateBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
