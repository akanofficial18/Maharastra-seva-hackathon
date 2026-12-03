import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Printer,
  QrCode,
  Thermometer,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { getRolePermissions } from '../lib/permissions.ts';
import { generateQrSvgMarkup } from '../lib/qrCodeSvg.ts';
import {
  formatColdMethodLabel,
  formatLocalizedStageLabel,
  getSiteText,
} from '../lib/siteTranslations.ts';
import type {
  ColdChainEvidenceType,
  DispatchJourneyDetail,
  SampleJourneyStage,
  TribalLanguageCode,
  UserRole,
} from '../types/hvisa.ts';

export const JOURNEY_STAGE_META: Array<{
  stage: SampleJourneyStage;
  label: string;
  shortLabel: string;
  phase: 'FIELD' | 'LAB';
}> = [
  { stage: 'SAMPLE_COLLECTED', label: '1. Sample Collected', shortLabel: 'Collected', phase: 'FIELD' },
  { stage: 'REGISTERED_AT_PHC', label: '2. Registered at PHC', shortLabel: 'PHC Reg', phase: 'FIELD' },
  { stage: 'PREPARED_FOR_DISPATCH', label: '3. Prepared for Dispatch', shortLabel: 'Prepared', phase: 'FIELD' },
  { stage: 'DISPATCHED', label: '4. Sample Dispatched', shortLabel: 'Dispatched', phase: 'FIELD' },
  { stage: 'IN_TRANSIT', label: '5. Sample in Transit', shortLabel: 'In Transit', phase: 'FIELD' },
  { stage: 'RECEIVED_AT_LAB', label: '6. Received by Laboratory', shortLabel: 'At Lab', phase: 'LAB' },
  { stage: 'SAMPLE_ACCEPTED', label: '7a. Sample Accepted', shortLabel: 'Accepted', phase: 'LAB' },
  { stage: 'SAMPLE_REJECTED', label: '7b. Sample Rejected', shortLabel: 'Rejected', phase: 'LAB' },
  { stage: 'PROCESSING_STARTED', label: '8. Processing Started', shortLabel: 'Processing', phase: 'LAB' },
  { stage: 'ANALYSIS_COMPLETED', label: '9. Analysis Completed', shortLabel: 'Completed', phase: 'LAB' },
];

export function formatStageLabel(
  stage: SampleJourneyStage,
  lang: TribalLanguageCode = 'en'
): string {
  return formatLocalizedStageLabel(stage, lang);
}

export function ColdChainEvidenceBadge({
  evidenceType,
  recordedTemperatureC,
  sensorDeviceId,
}: {
  evidenceType: ColdChainEvidenceType;
  recordedTemperatureC: number | null;
  sensorDeviceId: string;
}) {
  const { lang } = useI18n();
  const eb = getSiteText(lang).sampleJourney.evidenceBadges;

  if (evidenceType === 'TEMPERATURE_EXCURSION') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 border border-rose-300 text-rose-900 text-[11px] font-semibold">
        <XCircle className="w-3 h-3 shrink-0" />
        <span>
          {eb.excursion}
          {recordedTemperatureC !== null ? ` (${recordedTemperatureC}°C)` : ''}
        </span>
      </span>
    );
  }
  if (evidenceType === 'SENSOR_RECORDED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 text-[11px] font-semibold">
        <Thermometer className="w-3 h-3 shrink-0" />
        <span>
          {eb.sensor} ({recordedTemperatureC ?? '—'}°C · {sensorDeviceId || eb.loggerFallback})
        </span>
      </span>
    );
  }
  if (evidenceType === 'MISSING_EVIDENCE') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-semibold">
        <AlertTriangle className="w-3 h-3 shrink-0" />
        <span>{eb.missing}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-semibold">
      <CheckCircle2 className="w-3 h-3 text-slate-600 shrink-0" />
      <span>
        {eb.manual}
        {recordedTemperatureC !== null ? ` (${recordedTemperatureC}°C ${eb.typedSuffix})` : ` ${eb.noSensor}`}
      </span>
    </span>
  );
}

interface SampleJourneyModalProps {
  journey: DispatchJourneyDetail;
  role: UserRole;
  onClose: () => void;
  onUpdated: (next: DispatchJourneyDetail) => void;
}

export function SampleJourneyModal({
  journey,
  role,
  onClose,
  onUpdated,
}: SampleJourneyModalProps) {
  const { lang, translateRoleShort } = useI18n();
  const st = getSiteText(lang);
  const sj = st.sampleJourney;

  const permissions = getRolePermissions(role);
  const { dispatch, events } = journey;

  const allowedStages = useMemo(() => {
    return JOURNEY_STAGE_META.filter((m) => {
      if (m.phase === 'FIELD') {
        return permissions.canLogFieldDispatches || permissions.canUpdateDispatchStatus;
      }
      if (m.stage === 'ANALYSIS_COMPLETED') {
        return (
          permissions.canUpdateDispatchStatus &&
          (permissions.canReturnCommunityReport || permissions.canRunValidationAndCalculation)
        );
      }
      return permissions.canUpdateDispatchStatus;
    });
  }, [permissions]);

  const suggestedNextStage = useMemo<SampleJourneyStage>(() => {
    const idx = JOURNEY_STAGE_META.findIndex((m) => m.stage === dispatch.currentStage);
    for (let i = Math.max(0, idx + 1); i < JOURNEY_STAGE_META.length; i++) {
      const candidate = JOURNEY_STAGE_META[i];
      if (candidate.stage === 'SAMPLE_REJECTED') continue;
      if (allowedStages.some((a) => a.stage === candidate.stage)) {
        return candidate.stage;
      }
    }
    return allowedStages[0]?.stage ?? dispatch.currentStage;
  }, [dispatch.currentStage, allowedStages]);

  const [nextStage, setNextStage] = useState<SampleJourneyStage>(suggestedNextStage);
  const [location, setLocation] = useState(dispatch.clusterName || dispatch.villageName);
  const [notes, setNotes] = useState('');
  const [tempInput, setTempInput] = useState(
    dispatch.recordedTemperatureC !== null ? String(dispatch.recordedTemperatureC) : ''
  );
  const [sensorIdInput, setSensorIdInput] = useState(dispatch.sensorDeviceId || '');
  const [evidenceChoice, setEvidenceChoice] = useState<ColdChainEvidenceType>(
    dispatch.coldChainEvidenceType
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedQr, setCopiedQr] = useState(false);

  const qrSvgDataUri = useMemo(() => {
    try {
      const svg = generateQrSvgMarkup(dispatch.qrToken);
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch {
      return null;
    }
  }, [dispatch.qrToken]);

  const completedStages = useMemo(() => new Set(events.map((e) => e.stage)), [events]);

  const handleRecordEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const tempNum = tempInput.trim() === '' ? null : Number(tempInput.trim());
      if (tempNum !== null && !Number.isFinite(tempNum)) {
        setError('Temperature must be a valid number in °C.');
        setSaving(false);
        return;
      }
      const updated = await api.recordJourneyEvent(dispatch.id, {
        stage: nextStage,
        location: location.trim() || dispatch.villageName,
        notes: notes.trim(),
        recordedTemperatureC: tempNum,
        sensorDeviceId: sensorIdInput.trim(),
        coldChainEvidenceType: evidenceChoice,
        coldChainIntact: evidenceChoice !== 'TEMPERATURE_EXCURSION',
      });
      onUpdated(updated);
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record journey event.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyQr = async () => {
    try {
      await navigator.clipboard.writeText(dispatch.qrToken);
      setCopiedQr(true);
      setTimeout(() => setCopiedQr(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const handlePrintQrLabel = () => {
    const win = window.open('', '_blank', 'width=420,height=520');
    if (!win || !qrSvgDataUri) return;
    win.document.write(`<!doctype html><html><head><title>QR Label ${dispatch.sampleCode}</title>
      <style>body{font-family:sans-serif;padding:20px;text-align:center}img{width:200px;height:200px}.code{font-family:monospace;font-size:18px;font-weight:bold;margin-top:8px}.meta{font-size:12px;color:#334155;margin-top:6px}</style>
      </head><body>
      <img src="${qrSvgDataUri}" alt="Sample QR" />
      <div class="code">${dispatch.sampleCode}</div>
      <div class="meta">${dispatch.qrToken}</div>
      <div class="meta">${dispatch.sampleType || 'Anonymized Swab'} · ${dispatch.villageName}</div>
      <div class="meta">No patient PII encoded. Authorized SukshmaVedh lookup only.</div>
      <script>window.onload=function(){window.print();}</script>
      </body></html>`);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sample-journey-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-[#1F2933] text-white flex items-center justify-between shrink-0">
          <div>
            <h2 id="sample-journey-title" className="text-base font-bold flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#FF9933]" />
              <span>
                {sj.modalTitle} · <span className="font-mono">{dispatch.sampleCode}</span>
              </span>
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {dispatch.sampleType || 'Swab'} · {dispatch.villageName} ({dispatch.clusterName}) ·{' '}
              {sj.currentStageLabel}{' '}
              <strong>{formatStageLabel(dispatch.currentStage, lang)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={sj.closeAria}
            className="p-1.5 text-slate-300 hover:text-white rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto text-xs">
          {/* Top Row: Non-PII QR Code Card + Cold-Chain Evidence Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            <div className="md:col-span-5 border border-slate-200 rounded-lg p-4 bg-[#FAF8F3] flex items-center gap-4">
              {qrSvgDataUri ? (
                <img
                  src={qrSvgDataUri}
                  alt={`QR Code for ${dispatch.qrToken}`}
                  className="w-28 h-28 border border-slate-300 bg-white rounded shrink-0"
                />
              ) : (
                <div className="w-28 h-28 border border-slate-300 bg-white rounded flex items-center justify-center text-slate-400">
                  QR
                </div>
              )}
              <div className="space-y-1.5 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {sj.nonPiiQrTitle}
                </div>
                <div className="font-mono font-bold text-slate-900 text-xs break-all">
                  {dispatch.qrToken}
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{sj.nonPiiQrDesc}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyQr}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                  >
                    {copiedQr ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedQr ? sj.copiedBtn : sj.copyCodeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintQrLabel}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>{sj.printLabelBtn}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 border border-slate-200 rounded-lg p-4 bg-white space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  {sj.coldChainStatusTitle}
                </span>
                <ColdChainEvidenceBadge
                  evidenceType={dispatch.coldChainEvidenceType}
                  recordedTemperatureC={dispatch.recordedTemperatureC}
                  sensorDeviceId={dispatch.sensorDeviceId}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="bg-slate-50 border border-slate-200 rounded p-2">
                  <div className="text-slate-500">{sj.carrierMethodLabel}</div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {formatColdMethodLabel(dispatch.coldChainMethod, lang)}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-2">
                  <div className="text-slate-500">{sj.transitDurationLabel}</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {dispatch.transitHours} h
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-2">
                  <div className="text-slate-500">{sj.linkedRunLabel}</div>
                  <div className="font-mono font-semibold text-slate-900 mt-0.5">
                    {dispatch.runId ?? sj.notLinkedYet}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">
                <strong>{sj.monitoringTransparencyTitle}</strong> {sj.monitoringTransparencyBody}
              </p>
            </div>
          </div>

          {/* 9-Stage Visual Journey Progress Bar */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2.5">
            <div className="text-xs font-bold text-[#222B33]">{sj.progressTitle}</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {JOURNEY_STAGE_META.filter(
                (m) => m.stage !== 'SAMPLE_REJECTED' || completedStages.has('SAMPLE_REJECTED')
              ).map((step) => {
                const isCurrent = dispatch.currentStage === step.stage;
                const isDone = completedStages.has(step.stage);
                const isReject = step.stage === 'SAMPLE_REJECTED';
                const localizedShort = sj.stages[step.stage]?.shortLabel ?? step.shortLabel;
                return (
                  <div
                    key={step.stage}
                    className={`px-2.5 py-2 rounded border text-[11px] font-semibold flex items-center gap-1.5 ${
                      isReject
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : isCurrent
                        ? 'bg-[#0B5D1E] border-[#0B5D1E] text-white'
                        : isDone
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    {isReject ? (
                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                    ) : isDone || isCurrent ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{localizedShort}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Record Next Journey Stage Form (Role-Gated, Large Tap-Friendly Controls) */}
          {allowedStages.length > 0 && (
            <form
              onSubmit={handleRecordEvent}
              className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3"
            >
              <div className="text-xs font-bold text-[#222B33]">{sj.recordNextTitle}</div>
              {error && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-900 rounded">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.stageFieldLabel}
                  </label>
                  <select
                    value={nextStage}
                    onChange={(e) => setNextStage(e.target.value as SampleJourneyStage)}
                    className="w-full text-xs font-semibold border border-slate-300 rounded px-3 py-2.5 bg-white"
                  >
                    {allowedStages.map((s) => (
                      <option key={s.stage} value={s.stage}>
                        {sj.stages[s.stage]?.label ?? s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.locationFieldLabel}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={sj.locationPlaceholder}
                    className="w-full text-xs border border-slate-300 rounded px-3 py-2.5 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.coldEvidenceFieldLabel}
                  </label>
                  <select
                    value={evidenceChoice}
                    onChange={(e) => setEvidenceChoice(e.target.value as ColdChainEvidenceType)}
                    className="w-full text-xs font-semibold border border-slate-300 rounded px-3 py-2.5 bg-white"
                  >
                    <option value="MANUAL_CONFIRMATION">
                      {sj.coldEvidenceOptions.MANUAL_CONFIRMATION}
                    </option>
                    <option value="SENSOR_RECORDED">{sj.coldEvidenceOptions.SENSOR_RECORDED}</option>
                    <option value="MISSING_EVIDENCE">
                      {sj.coldEvidenceOptions.MISSING_EVIDENCE}
                    </option>
                    <option value="TEMPERATURE_EXCURSION">
                      {sj.coldEvidenceOptions.TEMPERATURE_EXCURSION}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.tempFieldLabel}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={tempInput}
                    onChange={(e) => setTempInput(e.target.value)}
                    placeholder="e.g. 4.5"
                    className="w-full font-mono text-xs border border-slate-300 rounded px-3 py-2.5 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.sensorIdFieldLabel}
                  </label>
                  <input
                    type="text"
                    value={sensorIdInput}
                    onChange={(e) => setSensorIdInput(e.target.value)}
                    placeholder={sj.sensorIdPlaceholder}
                    className="w-full font-mono text-xs border border-slate-300 rounded px-3 py-2.5 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {sj.notesFieldLabel}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={sj.notesPlaceholder}
                    className="w-full text-xs border border-slate-300 rounded px-3 py-2.5 bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-xs font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded cursor-pointer"
                >
                  {saving ? sj.recordingBtn : sj.recordEventBtn}
                </button>
              </div>
            </form>
          )}

          {/* Chronological Sample Journey Timeline */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 font-bold text-slate-800">
              {sj.timelineHeading(events.length)}
            </div>
            <div className="divide-y divide-slate-200">
              {events.map((ev) => (
                <div key={ev.id} className="p-3.5 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#1F2933]">
                        {formatStageLabel(ev.stage, lang)}
                      </span>
                      {ev.coldChainEvidenceType && (
                        <ColdChainEvidenceBadge
                          evidenceType={ev.coldChainEvidenceType}
                          recordedTemperatureC={ev.recordedTemperatureC}
                          sensorDeviceId={ev.sensorDeviceId}
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2">
                      <span className="font-mono">
                        {sj.byPrefix} <strong>{ev.responsibleUser}</strong> (
                        {translateRoleShort(ev.responsibleRole as UserRole)})
                      </span>
                      {ev.location && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {ev.location}
                        </span>
                      )}
                    </div>
                    {ev.notes && <p className="text-xs text-slate-700">{ev.notes}</p>}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(ev.occurredAt).toLocaleString(st.localeCode)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
