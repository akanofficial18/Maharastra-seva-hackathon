import { Fragment, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  History,
  Lock,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import { getValidationStatusSummary, type ValidationSignalLevel } from '../lib/papAucEngine.ts';
import { getRolePermissions } from '../lib/permissions.ts';
import type {
  AuditEvent,
  ExperimentDetail,
  QaFlag,
  QaSeverity,
  ReviewDecision,
  UserRole,
} from '../types/hvisa.ts';
import { ScientificQualityPanel } from './ScientificQualityPanel.tsx';
import { DisclosurePanel, ScientificTerm } from './ScientificTerm.tsx';
import { ExperimentStatusLabel, QaSeverityLabel } from './StatusIndicator.tsx';

interface QualityAssuranceViewProps {
  detail: ExperimentDetail | null;
  loading: boolean;
  role: UserRole;
  onDetailUpdated: (next: ExperimentDetail) => void;
  onJumpToRow: (observationId: string) => void;
}

function ChecklistLevelBadge({ level }: { level: ValidationSignalLevel }) {
  const { lang } = useI18n();
  if (level === 'RED') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-rose-800">
        <XCircle className="w-3.5 h-3.5 text-rose-700 shrink-0" />
        <span>{lang === 'hi' || lang === 'mr' ? 'गंभीर' : 'CRITICAL'}</span>
      </span>
    );
  }
  if (level === 'AMBER') {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-800">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        <span>{lang === 'hi' ? 'चेतावनी' : lang === 'mr' ? 'इशारा' : 'WARNING'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-800">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
      <span>{lang === 'hi' || lang === 'mr' ? 'उत्तीर्ण' : 'PASS'}</span>
    </span>
  );
}

export function QualityAssuranceView({
  detail,
  loading,
  role,
  onDetailUpdated,
  onJumpToRow,
}: QualityAssuranceViewProps) {
  const { lang, t, translateRoleShort } = useI18n();
  const st = getSiteText(lang);
  const permissions = getRolePermissions(role);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | QaSeverity>('ALL');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [loadingExplainId, setLoadingExplainId] = useState<string | null>(null);
  const [auditScope, setAuditScope] = useState<'run' | 'global'>('run');
  const [globalAudit, setGlobalAudit] = useState<AuditEvent[]>([]);
  const [loadingGlobalAudit, setLoadingGlobalAudit] = useState(false);
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);

  useEffect(() => {
    if (auditScope !== 'global' || !permissions.canViewAuditHistory) return;
    setLoadingGlobalAudit(true);
    api
      .getAuditHistory(role)
      .then((res) => setGlobalAudit(res.events))
      .catch(() => {})
      .finally(() => setLoadingGlobalAudit(false));
  }, [auditScope, permissions.canViewAuditHistory, role, detail?.auditHistory.length]);

  if (loading || !detail) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-600">
        {loading
          ? lang === 'hi'
            ? 'QA समीक्षा लोड हो रही है...'
            : lang === 'mr'
            ? 'QA तपासणी लोड होत आहे...'
            : 'Loading QA review...'
          : lang === 'hi'
          ? 'QA फ़्लैग और ऑडिट इतिहास देखने के लिए एक प्रयोग चुनें।'
          : lang === 'mr'
          ? 'QA ध्वज आणि ऑडिट इतिहास तपासण्यासाठी एक प्रयोग निवडा.'
          : 'Select an experiment to review QA flags and audit history.'}
      </div>
    );
  }

  const { experiment, observations, qaFlags, reviews, auditHistory, latestCalculation } = detail;
  const observationById = new Map(observations.map((o) => [o.id, o]));
  const validationSummary = getValidationStatusSummary(
    qaFlags,
    observations.length,
    experiment.status
  );
  const { blockingCount, warningCount, infoCount } = validationSummary;

  const filteredFlags =
    severityFilter === 'ALL'
      ? qaFlags
      : qaFlags.filter((f) => f.severity === severityFilter);

  const canMarkReviewed =
    permissions.canSubmitReview &&
    blockingCount === 0 &&
    latestCalculation !== null &&
    latestCalculation.isValid;

  const handleAcknowledge = async (flagId: string) => {
    setMessage(null);
    try {
      const updated = await api.acknowledgeQaFlag(role, experiment.id, flagId);
      onDetailUpdated(updated);
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'फ़्लैग स्वीकार करना विफल रहा'
            : lang === 'mr'
            ? 'ध्वज स्वीकारणे अयशस्वी'
            : 'Failed to acknowledge flag',
      });
    }
  };

  const handleExplainFlag = async (flag: QaFlag) => {
    setLoadingExplainId(flag.id);
    try {
      const res = await api.explainQaFlag(role, {
        code: flag.code,
        message: flag.message,
        resolutionHint: flag.resolutionHint,
      });
      setExplanations((prev) => ({ ...prev, [flag.id]: res.explanation }));
    } finally {
      setLoadingExplainId(null);
    }
  };

  const handleReviewSubmit = async (decision: ReviewDecision) => {
    setMessage(null);
    if (decision === 'COMMENT' && !comment.trim()) {
      setMessage({
        type: 'error',
        text:
          lang === 'hi'
            ? 'सबमिट करने से पहले समीक्षक टिप्पणी दर्ज करें।'
            : lang === 'mr'
            ? 'सबमिट करण्यापूर्वी तपासणीस टीप नोंदवा.'
            : 'Enter a reviewer comment before submitting.',
      });
      return;
    }
    setBusy(true);
    try {
      const updated = await api.submitReview(role, experiment.id, decision, comment);
      onDetailUpdated(updated);
      setComment('');
      setMessage({
        type: 'success',
        text:
          decision === 'MARKED_REVIEWED'
            ? lang === 'hi'
              ? 'रन को QA समीक्षित के रूप में चिह्नित किया गया। नोट: प्रयोगशाला समीक्षा हस्ताक्षर नैदानिक पुष्टि नहीं है।'
              : lang === 'mr'
              ? 'चाचणी QA तपासलेली म्हणून चिन्हांकित केली. टीप: प्रयोगशाळा तपासणी स्वाक्षरी ही वैद्यकीय पुष्टी नाही.'
              : 'Run marked as QA Reviewed. Note: laboratory review sign-off is not clinical confirmation.'
            : decision === 'RETURNED_FOR_CORRECTION'
            ? lang === 'hi'
              ? 'रन सुधार के लिए लौटाया गया; गणना स्थिति अमान्य कर दी गई।'
              : lang === 'mr'
              ? 'चाचणी दुरुस्तीसाठी परत पाठवली; गणना स्थिती अवैध केली आहे.'
              : 'Run returned for correction; calculation status invalidated.'
            : lang === 'hi'
            ? 'समीक्षक टिप्पणी दर्ज की गई।'
            : lang === 'mr'
            ? 'तपासणीस टीप नोंदवली गेली.'
            : 'Reviewer comment logged.',
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'समीक्षा कार्रवाई विफल रही'
            : lang === 'mr'
            ? 'तपासणी कृती अयशस्वी'
            : 'Review action failed',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222B33] tracking-tight">
            {t('qaTitle')}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>
              {t('colRunId')}: <strong className="font-mono text-slate-900">{experiment.runId}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <ExperimentStatusLabel status={experiment.status} />
            <span aria-hidden="true">·</span>
            <span>{t('qaSubDisclaimer')}</span>
          </div>
        </div>
      </div>

      <DisclosurePanel
        title={
          lang === 'hi'
            ? 'गुणवत्ता आश्वासन और स्वतंत्र समीक्षा कैसे काम करती है'
            : lang === 'mr'
            ? 'गुणवत्ता हमी (QA) आणि स्वतंत्र तपासणी कशी कार्य करते'
            : 'How Quality Assurance & Independent Review Work'
        }
        summary={
          lang === 'hi'
            ? 'गंभीर त्रुटियाँ सुधार होने तक गणना को रोकती हैं। चेतावनियों के लिए समीक्षा स्वीकृति आवश्यक है। सामान्य सूचनाएँ स्वीकृति नहीं रोकतीं।'
            : lang === 'mr'
            ? 'गंभीर त्रुटी दुरुस्त होईपर्यंत गणना थांबवतात. इशाऱ्यांसाठी तपासणीस स्वीकृती आवश्यक असते. सामान्य सूचना मंजुरी थांबवत नाहीत.'
            : 'Critical errors block calculation until corrected. Warnings require review acknowledgement. Ordinary informational notices do not block approval.'
        }
        tone="neutral"
        badge={
          lang === 'hi'
            ? '9 नियतात्मक जाँचें'
            : lang === 'mr'
            ? '9 नियतात्मक तपासण्या'
            : '9 Deterministic Checks'
        }
      >
        {lang === 'hi' ? (
          <p className="leading-relaxed">
            सूक्ष्मवेध एक ही रन में <ScientificTerm term="Mu3" /> की वैधता, कॉलोनी गिनती व डाइल्यूशन स्वच्छता,{' '}
            <ScientificTerm term="Replicate" /> संगति, प्रोटोकॉल संरेखण और नमूना मेटाडेटा पूर्णता के लिए नियतात्मक जाँच चलाता है। औपचारिक स्वीकृति में{' '}
            <ScientificTerm term="Separation of Duties" /> लागू होता है ताकि विश्लेषक स्वयं गणना किए गए रन को स्वीकृत न कर सकें।
          </p>
        ) : lang === 'mr' ? (
          <p className="leading-relaxed">
            सूक्ष्मवेध एकाच चाचणीतील <ScientificTerm term="Mu3" /> वैधता, कॉलनी मोजणी व डायल्यूशन स्वच्छता,{' '}
            <ScientificTerm term="Replicate" /> सुसंगतता, प्रोटोकॉल जुळणी आणि नमुना माहिती पूर्णतेसाठी नियतात्मक तपासण्या करते. औपचारिक स्वाक्षरीमध्ये{' '}
            <ScientificTerm term="Separation of Duties" /> पाळले जाते जेणेकरून विश्लेषक स्वतः गणना केलेल्या चाचणीला मंजुरी देऊ शकत नाहीत.
          </p>
        ) : (
          <p className="leading-relaxed">
            SukshmaVedh runs deterministic checks for same-run <ScientificTerm term="Mu3" /> validity,
            colony count and dilution hygiene, <ScientificTerm term="Replicate" /> consistency,
            protocol alignment, and sample metadata completeness. Formal sign-off enforces{' '}
            <ScientificTerm term="Separation of Duties" /> so analysts cannot approve runs they
            personally calculated.
          </p>
        )}
      </DisclosurePanel>

      {/* 3-Level Validation Status Banner (RED / AMBER / GREEN) */}
      <section
        aria-label={
          lang === 'hi'
            ? 'समग्र QA सत्यापन संकेत'
            : lang === 'mr'
            ? 'एकूण QA पडताळणी संकेत'
            : 'Overall QA validation signal'
        }
        className={`rounded-lg border px-5 py-4 flex flex-wrap items-center justify-between gap-4 ${
          validationSummary.level === 'RED'
            ? 'bg-rose-50 border-rose-200 text-rose-950'
            : validationSummary.level === 'AMBER'
            ? 'bg-[#FEF9EE] border-[#E5D5B5] text-amber-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-start gap-3">
          {validationSummary.level === 'RED' ? (
            <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          ) : validationSummary.level === 'AMBER' ? (
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-bold">
              {validationSummary.level === 'RED'
                ? lang === 'hi'
                  ? 'गंभीर: अवरोधक QA समस्याएँ मिलीं'
                  : lang === 'mr'
                  ? 'गंभीर: गणना अडवणारे QA दोष आढळले'
                  : 'CRITICAL: Blocking QA Issues Detected'
                : validationSummary.level === 'AMBER'
                ? lang === 'hi'
                  ? 'चेतावनी: हस्ताक्षर से पहले समीक्षा आवश्यक'
                  : lang === 'mr'
                  ? 'इशारा: स्वाक्षरीपूर्वी तपासणी आवश्यक'
                  : 'WARNING: Review Required Before Sign-Off'
                : lang === 'hi'
                ? 'उत्तीर्ण: सभी नियतात्मक QA जाँचें स्पष्ट हैं'
                : lang === 'mr'
                ? 'उत्तीर्ण: सर्व नियतात्मक QA तपासण्या स्पष्ट आहेत'
                : 'PASS: All Deterministic QA Checks Clear'}
            </div>
            <p className="text-xs mt-0.5 opacity-90">
              {validationSummary.level === 'RED'
                ? lang === 'hi'
                  ? `${blockingCount} गंभीर त्रुटि(याँ) मिलीं। समाधान तक PAP-AUC गणना और समीक्षा अवरुद्ध हैं।`
                  : lang === 'mr'
                  ? `${blockingCount} गंभीर त्रुटी आढळल्या. दुरुस्तीपर्यंत PAP-AUC गणना व तपासणी स्वाक्षरी अवरोधित आहेत.`
                  : `${blockingCount} critical error(s) detected. PAP-AUC calculation and review sign-off are blocked until resolved.`
                : validationSummary.level === 'AMBER'
                ? lang === 'hi'
                  ? `अंतिम QA स्वीकृति से पहले ${warningCount} चेतावनी(यों) का विश्लेषक या सूक्ष्मजीवविज्ञानी निरीक्षण आवश्यक है।`
                  : lang === 'mr'
                  ? `अंतिम QA स्वाक्षरीपूर्वी ${warningCount} इशाऱ्यांची सूक्ष्मजीवशास्त्रज्ञ किंवा विश्लेषकाद्वारे तपासणी आवश्यक आहे.`
                  : `${warningCount} warning(s) require microbiologist or analyst inspection before final QA sign-off.`
                : lang === 'hi'
                ? 'सभी 9 नियतात्मक प्रयोगशाला QA जाँचें शून्य गंभीर त्रुटि या चेतावनी के साथ उत्तीर्ण हुईं (कोई कृत्रिम विश्वास स्कोर नहीं बनाया गया)।'
                : lang === 'mr'
                ? 'सर्व 9 नियतात्मक प्रयोगशाळा QA तपासण्या शून्य गंभीर त्रुटी व इशाऱ्यांसह उत्तीर्ण झाल्या (कोणताही कृत्रिम विश्वास स्कोर तयार केलेला नाही).'
                : 'All 9 deterministic laboratory QA checks passed with zero critical errors or warnings (no synthetic confidence scores generated).'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-rose-800 font-semibold">
            {blockingCount} {lang === 'hi' || lang === 'mr' ? 'गंभीर' : 'CRITICAL'}
          </span>
          <span className="text-amber-800 font-semibold">
            {warningCount} {lang === 'hi' ? 'चेतावनी' : lang === 'mr' ? 'इशारा' : 'WARNING'}
          </span>
          <span className="text-slate-600">
            {infoCount} {lang === 'hi' || lang === 'mr' ? 'सूचना' : 'INFO'}
          </span>
        </div>
      </section>

      {/* 5-Pillar Deterministic Scientific Quality Panel */}
      <ScientificQualityPanel detail={detail} />

      {/* 8-Rule Deterministic QA Coverage Checklist */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#222B33]">
              {t('qaRulesTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('qaRulesSub')}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:grid-flow-row gap-px bg-slate-200">
          {validationSummary.checklist.map((item) => (
            <div key={item.id} className="bg-white p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#222B33]">{item.label}</span>
                <ChecklistLevelBadge level={item.level} />
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {message && (
        <div
          className={`px-4 py-3 rounded-lg border text-xs ${
            message.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* QA Summary & Filter Controls */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#222B33]">
              {t('qaFlagsTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('qaFlagsSub')}</p>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md text-xs">
            {(
              [
                { key: 'ALL', label: `${t('filterAll')} (${qaFlags.length})` },
                { key: 'BLOCKING', label: `${t('filterRed')} (${blockingCount})` },
                { key: 'WARNING', label: `${t('filterAmber')} (${warningCount})` },
                { key: 'INFO', label: `${t('filterInfo')} (${infoCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSeverityFilter(tab.key)}
                className={`px-3 py-1 font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  severityFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {filteredFlags.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {t('noFlagsInFilter')}
            </div>
          ) : (
            filteredFlags.map((flag) => {
              const affectedObs = flag.observationId
                ? observationById.get(flag.observationId) ?? null
                : null;
              return (
                <div key={flag.id} className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <QaSeverityLabel severity={flag.severity} />
                        <span className="font-mono text-[11px] text-slate-500">
                          {flag.code}
                        </span>
                        {flag.rowReference && (
                          <span className="font-mono text-[11px] text-slate-800 font-medium">
                            · {lang === 'hi' ? 'प्रभावित:' : lang === 'mr' ? 'प्रभावित:' : 'Affected:'}{' '}
                            {flag.rowReference}
                            {flag.fieldName ? ` [${flag.fieldName}]` : ''}
                          </span>
                        )}
                        {flag.acknowledged && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            {lang === 'hi'
                              ? `स्वीकृतकर्ता: ${flag.acknowledgedBy}`
                              : lang === 'mr'
                              ? `स्वीकारले: ${flag.acknowledgedBy}`
                              : `Acknowledged by ${flag.acknowledgedBy}`}
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-medium text-[#222B33]">
                        {flag.message}
                      </p>

                      {affectedObs && (
                        <div className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 inline-block">
                          {lang === 'hi'
                            ? 'अवलोकन रिकॉर्ड:'
                            : lang === 'mr'
                            ? 'निरीक्षण नोंद:'
                            : 'Observation Record:'}{' '}
                          {t('colStrainId')}={affectedObs.strainId} ({affectedObs.strainRole}) ·{' '}
                          {t('colConc')}={affectedObs.vancomycinConcentrationMgL} mg/L ·{' '}
                          {t('colRep')}={affectedObs.replicateId} · {t('colColonies')}=
                          {affectedObs.colonyCount} · {t('colDilution')}=
                          {affectedObs.dilutionFraction} · {t('colVol')}=
                          {affectedObs.platedVolumeMl} mL
                        </div>
                      )}

                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">{t('resolutionLabel')}</span>{' '}
                        {flag.resolutionHint}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {flag.observationId && (
                        <button
                          type="button"
                          onClick={() => onJumpToRow(flag.observationId!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0B5D1E] bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer whitespace-nowrap"
                        >
                          <span>{t('goToRowBtn')}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={loadingExplainId === flag.id}
                        onClick={() => handleExplainFlag(flag)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer whitespace-nowrap"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>
                          {loadingExplainId === flag.id ? '...' : t('plainGuideBtn')}
                        </span>
                      </button>

                      {permissions.canAcknowledgeQaFlags && !flag.acknowledged && (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(flag.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded cursor-pointer whitespace-nowrap"
                        >
                          {t('acknowledgeBtn')}
                        </button>
                      )}
                    </div>
                  </div>

                  {explanations[flag.id] && (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {lang === 'hi'
                          ? 'QA मार्गदर्शिका: '
                          : lang === 'mr'
                          ? 'QA मार्गदर्शक: '
                          : 'QA Guide: '}
                      </span>
                      {explanations[flag.id]}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Two-Column: Reviewer Sign-off & Review Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#222B33]">
              {t('reviewDecisionTitle')}
            </h2>
            {!permissions.canSubmitReview && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5" /> {t('reviewerRoleReq')}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {t('reviewDecisionDesc')}
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reviewerCommentLabel')}
            </label>
            <textarea
              rows={3}
              disabled={!permissions.canSubmitReview}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('reviewerCommentPlaceholder')}
              className="w-full text-xs border border-slate-300 rounded p-2.5 disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!permissions.canSubmitReview || busy}
              onClick={() => handleReviewSubmit('COMMENT')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-45 rounded cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{t('addCommentBtn')}</span>
            </button>

            <button
              type="button"
              disabled={!permissions.canSubmitReview || busy}
              onClick={() => handleReviewSubmit('RETURNED_FOR_CORRECTION')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-amber-300 bg-[#FEF9EE] text-amber-900 hover:bg-amber-100 disabled:opacity-45 rounded cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('returnCorrectionBtn')}</span>
            </button>

            <button
              type="button"
              disabled={!canMarkReviewed || busy}
              onClick={() => handleReviewSubmit('MARKED_REVIEWED')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-45 rounded cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t('markReviewedBtn')}</span>
            </button>
          </div>
        </section>

        {/* Review History */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#222B33]">
              {t('reviewLogTitle')} ({reviews.length})
            </h2>
          </div>
          {reviews.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">{t('noReviewsYet')}</div>
          ) : (
            <div className="divide-y divide-slate-200 text-xs">
              {reviews.map((rev) => (
                <div key={rev.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#222B33]">
                      {rev.decision} · <span className="font-mono">{rev.reviewerId}</span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(rev.createdAt).toLocaleString(st.localeCode)}
                    </span>
                  </div>
                  {rev.comment && <p className="text-slate-700">{rev.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Data Provenance & Reproducibility Record */}
      {detail.provenance && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#222B33]">
                {lang === 'hi'
                  ? 'डेटा स्रोत और ऐतिहासिक पुनरुत्पादकता'
                  : lang === 'mr'
                  ? 'डेटा स्रोत व ऐतिहासिक पुनरुत्पादनीयता'
                  : 'Data Provenance & Historical Reproducibility'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'hi'
                  ? 'निर्माण, डेटा अपलोड, संशोधन, प्रोटोकॉल व गणना संस्करण तथा स्वतंत्र समीक्षा का पूर्ण रिकॉर्ड।'
                  : lang === 'mr'
                  ? 'निर्मिती, डेटा अपलोड, सुधारणा, प्रोटोकॉल व गणना आवृत्ती आणि स्वतंत्र तपासणीची संपूर्ण नोंद.'
                  : 'Traceable lifecycle record of creation, data upload, modifications, protocol & calculation versions, and independent review.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-1 rounded bg-slate-100 text-slate-800">
                {lang === 'hi'
                  ? `संरक्षित स्नैपशॉट: ${detail.provenance.preservedCalculationCount}`
                  : lang === 'mr'
                  ? `जतन केलेले स्नॅपशॉट: ${detail.provenance.preservedCalculationCount}`
                  : `Snapshots preserved: ${detail.provenance.preservedCalculationCount}`}
              </span>
              <span
                className={`px-2 py-1 rounded ${
                  detail.provenance.hasOriginalObservationSnapshot
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {lang === 'hi'
                  ? 'मूल कच्चा आधार: '
                  : lang === 'mr'
                  ? 'मूळ कच्चा आधार: '
                  : 'Original raw baseline: '}
                {detail.provenance.hasOriginalObservationSnapshot
                  ? lang === 'hi'
                    ? 'संरक्षित'
                    : lang === 'mr'
                    ? 'जतन केलेले'
                    : 'Preserved'
                  : lang === 'hi'
                  ? 'अभी तक कैप्चर नहीं'
                  : lang === 'mr'
                  ? 'अद्याप नोंदवलेले नाही'
                  : 'Not yet captured'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="border border-slate-200 rounded p-3 bg-slate-50/70 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi' ? 'निर्माता' : lang === 'mr' ? 'तयार करणारे' : 'Created By'}
              </div>
              <div className="font-mono font-bold text-slate-900">
                {detail.provenance.createdBy}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {new Date(detail.provenance.createdAt).toLocaleString(st.localeCode)}
              </div>
            </div>

            <div className="border border-slate-200 rounded p-3 bg-slate-50/70 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi'
                  ? 'CSV डेटा अपलोडकर्ता'
                  : lang === 'mr'
                  ? 'CSV डेटा अपलोड करणारे'
                  : 'CSV Data Uploaded By'}
              </div>
              <div className="font-mono font-bold text-slate-900">
                {detail.provenance.lastUploadedBy ??
                  (lang === 'hi'
                    ? 'मैनुअल प्रविष्टि (कोई CSV नहीं)'
                    : lang === 'mr'
                    ? 'हाताने नोंद (CSV नाही)'
                    : 'Manual entry (no CSV upload)')}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {detail.provenance.lastUploadedAt
                  ? new Date(detail.provenance.lastUploadedAt).toLocaleString(st.localeCode)
                  : '—'}
              </div>
            </div>

            <div className="border border-slate-200 rounded p-3 bg-slate-50/70 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi'
                  ? `अंतिम संशोधन (${detail.provenance.modificationCount} संपादन)`
                  : lang === 'mr'
                  ? `शेवटचा बदल (${detail.provenance.modificationCount} बदल)`
                  : `Last Modified By (${detail.provenance.modificationCount} edit(s))`}
              </div>
              <div className="font-mono font-bold text-slate-900">
                {detail.provenance.lastModifiedBy}
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {new Date(detail.provenance.lastModifiedAt).toLocaleString(st.localeCode)}
              </div>
            </div>

            <div className="border border-slate-200 rounded p-3 bg-slate-50/70 space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi'
                  ? 'प्रोटोकॉल व गणना संस्करण'
                  : lang === 'mr'
                  ? 'प्रोटोकॉल व गणना आवृत्ती'
                  : 'Protocol & Calculation Version'}
              </div>
              <div className="font-mono font-bold text-slate-900">
                {detail.provenance.protocolName} (v{detail.provenance.protocolVersion})
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                {detail.provenance.calculationVersion
                  ? `${detail.provenance.calculationVersion} · ${lang === 'hi' ? 'द्वारा' : lang === 'mr' ? 'द्वारे' : 'by'} ${detail.provenance.calculatedBy}`
                  : lang === 'hi'
                  ? 'अभी तक गणना नहीं'
                  : lang === 'mr'
                  ? 'अद्याप गणना झालेली नाही'
                  : 'Not yet calculated'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="border border-slate-200 rounded p-3 bg-[#FAF8F3] space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi'
                  ? 'नमूना व केंद्र मेटाडेटा'
                  : lang === 'mr'
                  ? 'नमुना व केंद्र माहिती'
                  : 'Sample & Facility Metadata'}
              </div>
              <div className="text-slate-800">
                <strong>{lang === 'hi' ? 'नमूना ID:' : lang === 'mr' ? 'नमुना आयडी:' : 'Sample ID:'}</strong>{' '}
                <span className="font-mono">{experiment.sampleId || '—'}</span> ·{' '}
                <strong>{lang === 'hi' ? 'प्रकार:' : lang === 'mr' ? 'प्रकार:' : 'Type:'}</strong>{' '}
                {experiment.sampleType || '—'} ·{' '}
                <strong>{lang === 'hi' ? 'स्थान:' : lang === 'mr' ? 'ठिकाण:' : 'Location:'}</strong>{' '}
                {experiment.collectionLocation || '—'}
              </div>
              <div className="text-slate-700">
                <strong>{lang === 'hi' ? 'PHC / लैब:' : lang === 'mr' ? 'PHC / लॅब:' : 'PHC / Lab:'}</strong>{' '}
                {experiment.associatedFacility || '—'} ·{' '}
                <strong>{lang === 'hi' ? 'ज़िम्मेदार:' : lang === 'mr' ? 'जबाबदार:' : 'Responsible:'}</strong>{' '}
                {experiment.responsiblePerson || '—'}
              </div>
            </div>

            <div className="border border-slate-200 rounded p-3 bg-[#FAF8F3] space-y-1">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'hi'
                  ? 'नवीनतम स्वतंत्र समीक्षा'
                  : lang === 'mr'
                  ? 'ताजी स्वतंत्र तपासणी'
                  : 'Latest Independent Review'}
              </div>
              {detail.provenance.reviewedBy ? (
                <>
                  <div className="font-mono font-bold text-slate-900">
                    {detail.provenance.reviewDecision} · {detail.provenance.reviewedBy} (
                    {detail.provenance.reviewedRole
                      ? translateRoleShort(detail.provenance.reviewedRole)
                      : '—'}
                    )
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {detail.provenance.reviewedAt
                      ? new Date(detail.provenance.reviewedAt).toLocaleString(st.localeCode)
                      : '—'}
                  </div>
                </>
              ) : (
                <div className="text-slate-600">
                  {lang === 'hi'
                    ? 'अभी तक कोई समीक्षक निर्णय दर्ज नहीं हुआ है।'
                    : lang === 'mr'
                    ? 'अद्याप कोणताही तपासणीस निर्णय नोंदलेला नाही.'
                    : 'No reviewer decision recorded yet.'}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Audit History & Original Observations Preservation */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#0B5D1E]" />
              <h2 className="text-base font-semibold text-[#222B33]">
                {t('auditTitle')} ({auditScope === 'run' ? auditHistory.length : globalAudit.length})
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">{t('auditSub')}</p>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md text-xs">
            <button
              type="button"
              onClick={() => setAuditScope('run')}
              className={`px-3 py-1 font-medium rounded cursor-pointer whitespace-nowrap ${
                auditScope === 'run'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t('thisRunAudit')} ({auditHistory.length})
            </button>
            {permissions.canViewAuditHistory && (
              <button
                type="button"
                onClick={() => setAuditScope('global')}
                className={`px-3 py-1 font-medium rounded cursor-pointer whitespace-nowrap ${
                  auditScope === 'global'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t('workspaceAudit')}
              </button>
            )}
          </div>
        </div>

        {loadingGlobalAudit && auditScope === 'global' ? (
          <div className="p-6 text-xs text-slate-500">
            {lang === 'hi'
              ? 'कार्यक्षेत्र ऑडिट लॉग लोड हो रहा है...'
              : lang === 'mr'
              ? 'कार्यक्षेत्र ऑडिट नोंद लोड होत आहे...'
              : 'Loading workspace audit log...'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF8F3] border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                  <th className="py-2.5 px-4">{st.auditLogs.colTimestamp}</th>
                  {auditScope === 'global' && <th className="py-2.5 px-4">{st.auditLogs.colRun}</th>}
                  <th className="py-2.5 px-4">{st.auditLogs.colActor}</th>
                  <th className="py-2.5 px-4">{st.auditLogs.colRole}</th>
                  <th className="py-2.5 px-4">{st.auditLogs.colAction}</th>
                  <th className="py-2.5 px-4">{st.auditLogs.colSummary}</th>
                  <th className="py-2.5 px-4 text-right">{st.auditLogs.colSnapshotDiff}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(auditScope === 'run' ? auditHistory : globalAudit).map((ev) => {
                  const isExpanded = expandedDiffId === ev.id;
                  return (
                    <Fragment key={ev.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          {new Date(ev.createdAt).toLocaleString(st.localeCode)}
                        </td>
                        {auditScope === 'global' && (
                          <td className="py-2.5 px-4 font-mono text-[11px] text-slate-800 whitespace-nowrap">
                            {ev.runId ?? st.auditLogs.globalScope}
                          </td>
                        )}
                        <td className="py-2.5 px-4 font-mono text-slate-800 whitespace-nowrap">
                          {ev.actorId}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {translateRoleShort(ev.actorRole)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                          {ev.actionType}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{ev.summary}</td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {ev.diffJson ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedDiffId((prev) => (prev === ev.id ? null : ev.id))
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#0B5D1E] border border-slate-300 bg-white hover:bg-slate-50 rounded cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>{isExpanded ? st.auditLogs.hideDiff : st.common.inspect}</span>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                      {isExpanded && ev.diffJson && (
                        <tr key={`${ev.id}-diff`} className="bg-slate-50">
                          <td
                            colSpan={auditScope === 'global' ? 7 : 6}
                            className="px-4 py-3 border-t border-slate-200"
                          >
                            <div className="text-[11px] font-semibold text-slate-700 mb-1">
                              {st.auditLogs.snapshotHeading}
                            </div>
                            <pre className="font-mono text-[11px] text-slate-800 bg-white border border-slate-200 rounded p-3 overflow-x-auto max-h-64">
                              {(() => {
                                try {
                                  return JSON.stringify(JSON.parse(ev.diffJson), null, 2);
                                } catch {
                                  return ev.diffJson;
                                }
                              })()}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
