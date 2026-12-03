import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, Columns2 } from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { formatZeroPolicyLabel, getSiteText } from '../lib/siteTranslations.ts';
import type { ComparativeRunItem } from '../types/hvisa.ts';
import { PapCurveChart } from './PapCurveChart.tsx';
import {
  ExperimentStatusLabel,
  InterpretationBandIndicator,
} from './StatusIndicator.tsx';

interface SideBySideComparisonPanelProps {
  runs: ComparativeRunItem[];
  onOpenRun: (experimentId: string) => void;
}

export function SideBySideComparisonPanel({
  runs,
  onOpenRun,
}: SideBySideComparisonPanelProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const sb = st.sideBySide;

  const [leftId, setLeftId] = useState<string>(runs[0]?.experiment.id ?? '');
  const [rightId, setRightId] = useState<string>(runs[1]?.experiment.id ?? runs[0]?.experiment.id ?? '');

  useEffect(() => {
    if (runs.length === 0) return;
    if (!runs.some((r) => r.experiment.id === leftId)) {
      setLeftId(runs[0].experiment.id);
    }
    if (!runs.some((r) => r.experiment.id === rightId) || (runs.length >= 2 && rightId === leftId)) {
      const alt = runs.find((r) => r.experiment.id !== leftId) ?? runs[0];
      setRightId(alt.experiment.id);
    }
  }, [runs, leftId, rightId]);

  const leftRun = useMemo(
    () => runs.find((r) => r.experiment.id === leftId) ?? null,
    [runs, leftId]
  );
  const rightRun = useMemo(
    () => runs.find((r) => r.experiment.id === rightId) ?? null,
    [runs, rightId]
  );

  // Explicit scientific compatibility checks — NEVER silently compare incompatible runs
  const compatibilityWarnings = useMemo(() => {
    if (!leftRun || !rightRun) return [];
    const warnings: string[] = [];

    if (leftRun.experiment.id === rightRun.experiment.id) {
      warnings.push(
        lang === 'hi'
          ? 'दोनों पैनल एक ही जांच दिखा रहे हैं। तुलना के लिए दो अलग-अलग जांच चुनें।'
          : lang === 'mr'
          ? 'दोन्ही पॅनेल एकच चाचणी दाखवत आहेत. तुलनेसाठी दोन वेगळ्या चाचण्या निवडा.'
          : 'Both panels reference the same experiment. Choose two distinct runs to compare.'
      );
      return warnings;
    }

    const lp = leftRun.latestCalculation?.protocolSnapshot ?? leftRun.protocol;
    const rp = rightRun.latestCalculation?.protocolSnapshot ?? rightRun.protocol;

    if (lp.id !== rp.id || lp.version !== rp.version) {
      warnings.push(
        lang === 'hi'
          ? `प्रोटोकॉल अंतर: जांच A में ${lp.name} (v${lp.version}) है जबकि जांच B में ${rp.name} (v${rp.version}) है।`
          : lang === 'mr'
          ? `प्रोटोकॉल तफावत: चाचणी A मध्ये ${lp.name} (v${lp.version}) तर चाचणी B मध्ये ${rp.name} (v${rp.version}) आहे.`
          : `Protocol mismatch: Run A uses ${lp.name} (v${lp.version}) whereas Run B uses ${rp.name} (v${rp.version}).`
      );
    }

    if (
      lp.hvisaLowerThreshold !== rp.hvisaLowerThreshold ||
      lp.visaUpperThreshold !== rp.visaUpperThreshold
    ) {
      warnings.push(
        lang === 'hi'
          ? `सीमा अंतर: जांच A में ${lp.hvisaLowerThreshold.toFixed(2)} / ${lp.visaUpperThreshold.toFixed(2)} बनाम जांच B में ${rp.hvisaLowerThreshold.toFixed(2)} / ${rp.visaUpperThreshold.toFixed(2)}।`
          : lang === 'mr'
          ? `मर्यादा तफावत: चाचणी A मध्ये ${lp.hvisaLowerThreshold.toFixed(2)} / ${lp.visaUpperThreshold.toFixed(2)} विरुद्ध चाचणी B मध्ये ${rp.hvisaLowerThreshold.toFixed(2)} / ${rp.visaUpperThreshold.toFixed(2)}.`
          : `Threshold mismatch: Run A uses ${lp.hvisaLowerThreshold.toFixed(2)} / ${lp.visaUpperThreshold.toFixed(2)} vs. Run B ${rp.hvisaLowerThreshold.toFixed(2)} / ${rp.visaUpperThreshold.toFixed(2)}.`
      );
    }

    if (lp.zeroColonyPolicy !== rp.zeroColonyPolicy) {
      const lpLabel = formatZeroPolicyLabel(lp.zeroColonyPolicy, lang);
      const rpLabel = formatZeroPolicyLabel(rp.zeroColonyPolicy, lang);
      warnings.push(
        lang === 'hi'
          ? `शून्य-कॉलोनी नियम अंतर: ${lpLabel} बनाम ${rpLabel}।`
          : lang === 'mr'
          ? `शून्य-कॉलनी नियम तफावत: ${lpLabel} विरुद्ध ${rpLabel}.`
          : `Zero-colony policy mismatch: ${lpLabel} vs. ${rpLabel}.`
      );
    }

    if (lp.aggregationMethod !== rp.aggregationMethod) {
      warnings.push(
        lang === 'hi'
          ? `रिप्लिकेट समूहन अंतर: ${lp.aggregationMethod} बनाम ${rp.aggregationMethod}।`
          : lang === 'mr'
          ? `पुनरावृत्ती एकत्रीकरण तफावत: ${lp.aggregationMethod} विरुद्ध ${rp.aggregationMethod}.`
          : `Replicate aggregation mismatch: ${lp.aggregationMethod} vs. ${rp.aggregationMethod}.`
      );
    }

    const leftGrid = lp.concentrationGrid.join(',');
    const rightGrid = rp.concentrationGrid.join(',');
    if (leftGrid !== rightGrid) {
      warnings.push(
        lang === 'hi'
          ? `सांद्रता श्रेणी अंतर: [${leftGrid}] mg/L बनाम [${rightGrid}] mg/L — कच्चे AUC मानों की सीधी तुलना नहीं हो सकती।`
          : lang === 'mr'
          ? `सांद्रता श्रेणी तफावत: [${leftGrid}] mg/L विरुद्ध [${rightGrid}] mg/L — कच्च्या AUC मूल्यांची थेट तुलना करता येत नाही.`
          : `Concentration grid mismatch: [${leftGrid}] mg/L vs. [${rightGrid}] mg/L — raw AUC totals are not directly comparable.`
      );
    }

    if (leftRun.referenceStrain.id !== rightRun.referenceStrain.id) {
      warnings.push(
        lang === 'hi'
          ? `संदर्भ स्ट्रेन अंतर: ${leftRun.referenceStrain.strainCode} (${leftRun.referenceStrain.atccNumber}) बनाम ${rightRun.referenceStrain.strainCode} (${rightRun.referenceStrain.atccNumber})।`
          : lang === 'mr'
          ? `संदर्भ स्ट्रेन तफावत: ${leftRun.referenceStrain.strainCode} (${leftRun.referenceStrain.atccNumber}) विरुद्ध ${rightRun.referenceStrain.strainCode} (${rightRun.referenceStrain.atccNumber}).`
          : `Reference strain mismatch: ${leftRun.referenceStrain.strainCode} (${leftRun.referenceStrain.atccNumber}) vs. ${rightRun.referenceStrain.strainCode} (${rightRun.referenceStrain.atccNumber}).`
      );
    }

    if (leftRun.experiment.isSyntheticDemo !== rightRun.experiment.isSyntheticDemo) {
      warnings.push(
        lang === 'hi'
          ? 'डेटा स्रोत अंतर: कृत्रिम डेमो जांच की तुलना वास्तविक प्रयोगशाला जांच से की जा रही है।'
          : lang === 'mr'
          ? 'डेटा स्रोताची तफावत: सिंथेटिक डेमो चाचणीची तुलना प्रत्यक्ष प्रयोगशाळा चाचणीशी केली जात आहे.'
          : 'Data origin mismatch: comparing a SYNTHETIC DEMO run alongside a non-demo laboratory experiment.'
      );
    }

    const leftStale =
      !leftRun.latestCalculation ||
      !leftRun.latestCalculation.isValid ||
      leftRun.experiment.status === 'CALCULATION_INVALIDATED';
    const rightStale =
      !rightRun.latestCalculation ||
      !rightRun.latestCalculation.isValid ||
      rightRun.experiment.status === 'CALCULATION_INVALIDATED';
    if (leftStale || rightStale) {
      warnings.push(
        lang === 'hi'
          ? 'चयनित एक या दोनों जांचों में अद्यतन मान्य PAP-AUC गणना नहीं है (ड्राफ्ट या अमान्य)।'
          : lang === 'mr'
          ? 'निवडलेल्या एक किंवा दोन्ही चाचण्यांमध्ये अद्ययावत वैध PAP-AUC गणना नाही (मसुदा किंवा अमान्य).'
          : 'One or both selected runs lack an up-to-date valid PAP-AUC calculation (Draft or Invalidated).'
      );
    }

    return warnings;
  }, [leftRun, rightRun, lang]);

  if (runs.length < 2) {
    return (
      <section className="bg-white border border-[#DDE3EA] rounded-lg p-6 text-xs text-slate-600 gov-card">
        <div className="flex items-center gap-2 font-bold text-slate-900 mb-1">
          <Columns2 className="w-4 h-4 text-[#0F5A4B]" />
          <span>{sb.title}</span>
        </div>
        <p>{sb.minTwoRequired(runs.length)}</p>
      </section>
    );
  }

  const renderRunColumn = (run: ComparativeRunItem, sideLabel: string) => {
    const calc = run.latestCalculation;
    const proto = calc?.protocolSnapshot ?? run.protocol;
    const criticalFlags = run.qaFlags.filter((f) => f.severity === 'BLOCKING');
    const warningFlags = run.qaFlags.filter((f) => f.severity === 'WARNING');
    const noAtccText = lang === 'hi' ? 'ATCC नहीं' : lang === 'mr' ? 'ATCC नाही' : 'No ATCC';

    return (
      <div className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden flex flex-col gov-card">
        <div className="px-4 py-3 bg-[#F6F8FA] border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#0F5A4B]">
              {sideLabel}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono font-bold text-sm text-slate-900">
                {run.experiment.runId}
              </span>
              {run.experiment.isSyntheticDemo && (
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded">
                  {st.common.demoBadge}
                </span>
              )}
              <ExperimentStatusLabel status={run.experiment.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenRun(run.experiment.id)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0F5A4B] hover:underline cursor-pointer"
          >
            <span>{st.common.openRun}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1">
          {/* Synchronized Compact PAP-AUC Curve */}
          {calc ? (
            <div className="border border-[#DDE3EA] rounded-md p-3 bg-white">
              <PapCurveChart
                payload={calc.results}
                incubationConditions={proto.incubationConditions}
                compact
                height={250}
              />
            </div>
          ) : (
            <div className="p-5 bg-[#F6F8FA] border border-[#DDE3EA] rounded-md text-xs text-slate-500 text-center">
              {sb.noCalcYet}
            </div>
          )}

          {/* Protocol, Reference, Threshold & QA Metadata Grid */}
          <dl className="grid grid-cols-2 gap-2.5 text-xs bg-[#F6F8FA] border border-[#DDE3EA] rounded-md p-3">
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.protoVersionLabel}</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {proto.name} <span className="font-mono text-[#0F5A4B]">v{proto.version}</span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.refStrainLabel}</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {run.referenceStrain.strainCode} ({run.referenceStrain.atccNumber || noAtccText})
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.thresholdsLabel}</dt>
              <dd className="font-mono font-bold text-slate-900 mt-0.5">
                {proto.hvisaLowerThreshold.toFixed(2)} / {proto.visaUpperThreshold.toFixed(2)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.sameRunMu3Label}</dt>
              <dd className="font-mono font-bold text-slate-900 mt-0.5">
                {calc?.mu3Auc !== null && calc?.mu3Auc !== undefined
                  ? calc.mu3Auc.toFixed(3)
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.zeroPolicyLabel}</dt>
              <dd className="font-mono text-[11px] text-slate-700 mt-0.5">
                {formatZeroPolicyLabel(proto.zeroColonyPolicy, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase text-slate-500">{sb.qaWarnCritLabel}</dt>
              <dd className="font-mono text-[11px] mt-0.5">
                <span className={criticalFlags.length > 0 ? 'text-[#B42318] font-bold' : 'text-slate-700'}>
                  {criticalFlags.length}{' '}
                  {lang === 'hi' ? 'गंभीर' : lang === 'mr' ? 'गंभीर' : 'critical'}
                </span>
                {' · '}
                <span className={warningFlags.length > 0 ? 'text-[#B54708] font-bold' : 'text-slate-700'}>
                  {warningFlags.length}{' '}
                  {lang === 'hi' ? 'चेतावनी' : lang === 'mr' ? 'इशारे' : 'warning'}
                </span>
              </dd>
            </div>
          </dl>

          {/* Isolate AUC, Ratio & Final Classification Table */}
          {calc && calc.results.testProfiles.length > 0 && (
            <div className="overflow-x-auto border border-[#DDE3EA] rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F8FA] border-b border-[#DDE3EA] text-[10px] font-bold uppercase text-slate-600">
                    <th className="py-2 px-2.5">{sb.colTestIsolate}</th>
                    <th className="py-2 px-2.5">{sb.colAuc}</th>
                    <th className="py-2 px-2.5">{sb.colRatio}</th>
                    <th className="py-2 px-2.5">{sb.colClassification}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE3EA]">
                  {calc.results.testProfiles.map((tp) => (
                    <tr key={tp.strainId}>
                      <td className="py-2 px-2.5 font-mono font-bold text-slate-900">
                        {tp.strainId}
                      </td>
                      <td className="py-2 px-2.5 font-mono text-slate-700">
                        {tp.auc !== null ? tp.auc.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-2.5 font-mono font-bold text-slate-900">
                        {tp.papAucRatio !== null ? tp.papAucRatio.toFixed(3) : '—'}
                      </td>
                      <td className="py-2 px-2.5">
                        <InterpretationBandIndicator
                          band={tp.interpretationBand}
                          label={tp.interpretationLabel}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="space-y-4">
      <div className="bg-white border border-[#DDE3EA] rounded-lg p-4 flex flex-wrap items-end justify-between gap-4 gov-card">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Columns2 className="w-4 h-4 text-[#0F5A4B]" />
            <span>{sb.title}</span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">{sb.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5">
            <span className="font-bold text-slate-700">{sb.runALabel}</span>
            <select
              value={leftId}
              onChange={(e) => setLeftId(e.target.value)}
              className="font-mono text-xs border border-[#DDE3EA] rounded-md px-2.5 py-1.5 bg-white"
            >
              {runs.map((r) => (
                <option key={r.experiment.id} value={r.experiment.id}>
                  {r.experiment.runId} ({r.experiment.experimentDate})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5">
            <span className="font-bold text-slate-700">{sb.runBLabel}</span>
            <select
              value={rightId}
              onChange={(e) => setRightId(e.target.value)}
              className="font-mono text-xs border border-[#DDE3EA] rounded-md px-2.5 py-1.5 bg-white"
            >
              {runs.map((r) => (
                <option key={r.experiment.id} value={r.experiment.id}>
                  {r.experiment.runId} ({r.experiment.experimentDate})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Explicit Compatibility Audit Banner */}
      {compatibilityWarnings.length > 0 ? (
        <div
          role="alert"
          className="bg-[#FFFAEB] border border-amber-400 rounded-lg p-4 space-y-1.5 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2 font-bold text-[#B54708]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{sb.compatWarningTitle(compatibilityWarnings.length)}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 leading-relaxed">
            {compatibilityWarnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="bg-[#ECFDF3] border border-emerald-200 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-950">
          <CheckCircle2 className="w-4 h-4 text-[#067647] shrink-0" />
          <span>
            <strong>{sb.compatOkTitle}</strong> {sb.compatOkBody}
          </span>
        </div>
      )}

      {leftRun && rightRun && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {renderRunColumn(leftRun, sb.expALabel)}
          {renderRunColumn(rightRun, sb.expBLabel)}
        </div>
      )}
    </section>
  );
}
