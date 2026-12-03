import { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { formatZeroPolicyLabel, getSiteText } from '../lib/siteTranslations.ts';
import type { ExperimentDetail } from '../types/hvisa.ts';

interface ScientificQualityPanelProps {
  detail: ExperimentDetail;
}

type PillarStatus = 'PASS' | 'ATTENTION' | 'FAIL';

interface QualityPillar {
  key: string;
  title: string;
  status: PillarStatus;
  metric: string;
  detail: string;
  icon: typeof CheckCircle2;
}

export function ScientificQualityPanel({ detail }: ScientificQualityPanelProps) {
  const { lang } = useI18n();
  const sq = getSiteText(lang).scientificQuality;
  const { experiment, protocol, referenceStrain, observations, latestCalculation, qaFlags, provenance } =
    detail;

  const pillars = useMemo<QualityPillar[]>(() => {
    // 1. Data Completeness (metadata + grid coverage + observation counts)
    const metaFields = [
      experiment.sampleId,
      experiment.collectionLocation,
      experiment.sampleType,
      experiment.associatedFacility,
      experiment.responsiblePerson,
    ];
    const filledMeta = metaFields.filter((v) => String(v ?? '').trim().length > 0).length;
    const gridPoints = protocol.concentrationGrid.length;
    const observedConcs = new Set(observations.map((o) => o.vancomycinConcentrationMgL)).size;
    const hasObservations = observations.length > 0;
    const dataStatus: PillarStatus =
      !hasObservations || observedConcs < 2
        ? 'FAIL'
        : filledMeta === metaFields.length && observedConcs >= gridPoints
        ? 'PASS'
        : 'ATTENTION';

    // 2. QA Validation (critical blocking vs warnings)
    const criticalCount = qaFlags.filter((f) => f.severity === 'BLOCKING').length;
    const warningCount = qaFlags.filter((f) => f.severity === 'WARNING').length;
    const unackWarnings = qaFlags.filter(
      (f) => f.severity === 'WARNING' && !f.acknowledged
    ).length;
    const qaStatus: PillarStatus =
      criticalCount > 0 ? 'FAIL' : unackWarnings > 0 ? 'ATTENTION' : 'PASS';

    // 3. Reference Validity (Mu3 ATCC 700698 identity + positive same-run AUC)
    const refObsCount = observations.filter((o) => o.strainRole === 'REFERENCE_MU3').length;
    const refVerified = Boolean(
      latestCalculation?.results.referenceIdentityVerified ??
        referenceStrain.atccNumber.toUpperCase().includes('700698')
    );
    const mu3Auc = latestCalculation?.mu3Auc ?? null;
    const refStatus: PillarStatus =
      refObsCount === 0 || !refVerified
        ? 'FAIL'
        : mu3Auc !== null && mu3Auc > 0
        ? 'PASS'
        : 'ATTENTION';

    // 4. Protocol Validity (thresholds ordered, explicit zero-colony policy, >=2 grid points)
    const zeroSpecified = protocol.zeroColonyPolicy !== 'UNSPECIFIED';
    const thresholdsValid = protocol.hvisaLowerThreshold < protocol.visaUpperThreshold;
    const protoStatus: PillarStatus =
      !thresholdsValid || gridPoints < 2
        ? 'FAIL'
        : zeroSpecified
        ? 'PASS'
        : 'ATTENTION';

    // 5. Reproducibility (fresh valid calculation, snapshot locked, provenance, independent review)
    const hasValidCalc = Boolean(
      latestCalculation &&
        latestCalculation.isValid &&
        experiment.status !== 'CALCULATION_INVALIDATED'
    );
    const isReviewed = experiment.status === 'REVIEWED';
    const hasProvenance = Boolean(provenance?.createdBy && provenance?.hasOriginalObservationSnapshot);
    const reproStatus: PillarStatus = !hasValidCalc
      ? 'FAIL'
      : isReviewed && hasProvenance
      ? 'PASS'
      : 'ATTENTION';

    const aggLabel =
      lang === 'hi'
        ? protocol.aggregationMethod === 'MEDIAN_LOG10'
          ? 'log10(CFU/mL) का माध्यिका (Median)'
          : 'log10(CFU/mL) का अंकगणितीय औसत'
        : lang === 'mr'
        ? protocol.aggregationMethod === 'MEDIAN_LOG10'
          ? 'log10(CFU/mL) चा मध्यक (Median)'
          : 'log10(CFU/mL) ची अंकगणितीय सरासरी'
        : protocol.aggregationMethod.replace(/_/g, ' ');

    return [
      {
        key: 'completeness',
        title: sq.pillars.completeness,
        status: dataStatus,
        metric:
          lang === 'hi'
            ? `${observations.length} प्रविष्टि · ${filledMeta}/${metaFields.length} मेटाडेटा`
            : lang === 'mr'
            ? `${observations.length} नोंदी · ${filledMeta}/${metaFields.length} मेटाडेटा`
            : `${observations.length} obs · ${filledMeta}/${metaFields.length} metadata`,
        detail: !hasObservations
          ? sq.noObsYet
          : lang === 'hi'
          ? `${gridPoints} में से ${observedConcs} प्रोटोकॉल सांद्रता और ${metaFields.length} में से ${filledMeta} सैंपल विवरण दर्ज हैं।`
          : lang === 'mr'
          ? `${gridPoints} पैकी ${observedConcs} प्रोटोकॉल सांद्रता आणि ${metaFields.length} पैकी ${filledMeta} नमुना तपशील नोंदवले आहेत.`
          : `${observedConcs}/${gridPoints} protocol concentrations observed; ${filledMeta}/${metaFields.length} sample metadata fields recorded.`,
        icon: Database,
      },
      {
        key: 'qa',
        title: sq.pillars.qa,
        status: qaStatus,
        metric:
          lang === 'hi'
            ? `${criticalCount} गंभीर · ${warningCount} चेतावनी`
            : lang === 'mr'
            ? `${criticalCount} गंभीर · ${warningCount} इशारे`
            : `${criticalCount} critical · ${warningCount} warning`,
        detail:
          criticalCount > 0
            ? lang === 'hi'
              ? `गणना या स्वीकृति से पहले ${criticalCount} गंभीर अवरोधक त्रुटि(याँ) ठीक करना आवश्यक है।`
              : lang === 'mr'
              ? `गणना किंवा मंजुरीपूर्वी ${criticalCount} गंभीर अडथळा त्रुटी सुधारणे आवश्यक आहे.`
              : `${criticalCount} critical blocking error(s) must be corrected before calculation/sign-off.`
            : unackWarnings > 0
            ? lang === 'hi'
              ? `${unackWarnings} चेतावनी(याँ) समीक्षक की स्वीकृति के लिए लंबित हैं।`
              : lang === 'mr'
              ? `${unackWarnings} इशारे समीक्षकाच्या मान्यतेसाठी प्रलंबित आहेत.`
              : `${unackWarnings} warning(s) awaiting reviewer acknowledgement.`
            : sq.qaClearMsg,
        icon: ShieldCheck,
      },
      {
        key: 'reference',
        title: sq.pillars.reference,
        status: refStatus,
        metric:
          mu3Auc !== null
            ? `${referenceStrain.atccNumber || 'Mu3'} · AUC ${mu3Auc.toFixed(2)}`
            : lang === 'hi'
            ? `${refObsCount} Mu3 प्रविष्टि`
            : lang === 'mr'
            ? `${refObsCount} Mu3 नोंदी`
            : `${refObsCount} Mu3 obs`,
        detail: refVerified
          ? lang === 'hi'
            ? `इसी जांच में मानक नियंत्रण ${referenceStrain.strainCode} (${referenceStrain.atccNumber}) सत्यापित है।`
            : lang === 'mr'
            ? `याच चाचणीत मानक संदर्भ ${referenceStrain.strainCode} (${referenceStrain.atccNumber}) सत्यापित आहे.`
            : `Canonical reference ${referenceStrain.strainCode} (${referenceStrain.atccNumber}) verified in same run.`
          : lang === 'hi'
          ? 'चयनित संदर्भ स्ट्रेन में सत्यापित Mu3 (ATCC 700698) पहचान या प्रविष्टियाँ नहीं हैं।'
          : lang === 'mr'
          ? 'निवडलेल्या संदर्भ स्ट्रेनमध्ये सत्यापित Mu3 (ATCC 700698) ओळख किंवा नोंदी नाहीत.'
          : 'Selected reference strain lacks verified Mu3 (ATCC 700698) identity or observations.',
        icon: FlaskConical,
      },
      {
        key: 'protocol',
        title: sq.pillars.protocol,
        status: protoStatus,
        metric: `v${protocol.version} · ${protocol.hvisaLowerThreshold.toFixed(2)}/${protocol.visaUpperThreshold.toFixed(2)}`,
        detail: zeroSpecified
          ? lang === 'hi'
            ? `शून्य नियम: ${formatZeroPolicyLabel(protocol.zeroColonyPolicy, lang)}; समूहन: ${aggLabel}।`
            : lang === 'mr'
            ? `शून्य नियम: ${formatZeroPolicyLabel(protocol.zeroColonyPolicy, lang)}; एकत्रीकरण: ${aggLabel}.`
            : `Zero policy: ${formatZeroPolicyLabel(protocol.zeroColonyPolicy, lang)}; aggregation: ${aggLabel}.`
          : sq.zeroUnspecifiedMsg,
        icon: ClipboardCheck,
      },
      {
        key: 'reproducibility',
        title: sq.pillars.reproducibility,
        status: reproStatus,
        metric: isReviewed
          ? sq.reviewedLocked
          : hasValidCalc
          ? latestCalculation!.calculationVersion
          : sq.notCalculated,
        detail: !hasValidCalc
          ? sq.reproMissingMsg
          : isReviewed
          ? lang === 'hi'
            ? `प्रोटोकॉल स्नैपशॉट v${latestCalculation!.protocolVersion} पूर्ण ऑडिट और समीक्षा स्वीकृति के साथ सुरक्षित है।`
            : lang === 'mr'
            ? `प्रोटोकॉल स्नॅपशॉट v${latestCalculation!.protocolVersion} संपूर्ण ऑडिट आणि समीक्षा मंजुरीसह सुरक्षित आहे.`
            : `Protocol snapshot v${latestCalculation!.protocolVersion} preserved with full audit & review sign-off.`
          : lang === 'hi'
          ? `गणना (${latestCalculation!.calculationVersion}) स्रोत रिकॉर्ड के साथ पूर्ण; स्वतंत्र समीक्षा बाकी है।`
          : lang === 'mr'
          ? `गणना (${latestCalculation!.calculationVersion}) उगम नोंदीसह पूर्ण; स्वतंत्र समीक्षा बाकी आहे.`
          : `Calculated (${latestCalculation!.calculationVersion}) with provenance tracked; awaiting independent review.`,
        icon: RefreshCw,
      },
    ];
  }, [experiment, protocol, referenceStrain, observations, latestCalculation, qaFlags, provenance, sq, lang]);

  const passCount = pillars.filter((p) => p.status === 'PASS').length;
  const failCount = pillars.filter((p) => p.status === 'FAIL').length;

  return (
    <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
      <div className="px-5 py-3.5 border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{sq.title}</h3>
          <p className="text-xs text-slate-600 mt-0.5">{sq.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span
            className={`px-2.5 py-1 rounded font-bold border ${
              failCount > 0
                ? 'bg-[#FEF3F2] text-[#B42318] border-rose-200'
                : passCount === 5
                ? 'bg-[#ECFDF3] text-[#067647] border-emerald-200'
                : 'bg-[#FFFAEB] text-[#B54708] border-amber-300'
            }`}
          >
            {sq.pillarsPassing(passCount, failCount)}
          </span>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          const styles =
            pillar.status === 'PASS'
              ? {
                  card: 'border-emerald-200 bg-[#ECFDF3]/40',
                  badge: 'bg-emerald-100 text-emerald-900',
                  statusIcon: <CheckCircle2 className="w-3.5 h-3.5 text-[#067647]" />,
                  label: sq.statusLabels.PASS,
                }
              : pillar.status === 'FAIL'
              ? {
                  card: 'border-rose-200 bg-[#FEF3F2]/60',
                  badge: 'bg-rose-100 text-rose-900',
                  statusIcon: <XCircle className="w-3.5 h-3.5 text-[#B42318]" />,
                  label: sq.statusLabels.FAIL,
                }
              : {
                  card: 'border-amber-200 bg-[#FFFAEB]/60',
                  badge: 'bg-amber-100 text-amber-900',
                  statusIcon: <AlertTriangle className="w-3.5 h-3.5 text-[#B54708]" />,
                  label: sq.statusLabels.ATTENTION,
                };

          return (
            <div
              key={pillar.key}
              className={`rounded-md border p-3.5 flex flex-col justify-between gap-2 ${styles.card}`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Icon className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0" />
                    <span>{pillar.title}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${styles.badge}`}
                  >
                    {styles.statusIcon}
                    <span>{styles.label}</span>
                  </span>
                </div>
                <div className="font-mono text-[11px] font-semibold text-slate-800">
                  {pillar.metric}
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{pillar.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-5 py-2 bg-[#F6F8FA] border-t border-[#DDE3EA] text-[11px] text-slate-500">
        {sq.footerNote}
      </div>
    </section>
  );
}
