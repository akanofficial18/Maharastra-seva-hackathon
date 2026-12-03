import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Lock,
  Plus,
  Save,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { formatZeroPolicyLabel, getSiteText } from '../lib/siteTranslations.ts';
import {
  computeObservationMetrics,
  CSV_REQUIRED_FIELDS,
  inspectCsvForImport,
  roundTo,
  validateCsvWithMapping,
  type CsvCanonicalField,
  type CsvColumnMapping,
} from '../lib/papAucEngine.ts';
import { getRolePermissions } from '../lib/permissions.ts';
import type {
  ExperimentDetail,
  LabNavigateTarget,
  ProtocolProfile,
  ReferenceStrain,
  StrainRole,
  UserRole,
} from '../types/hvisa.ts';
import { ExperimentStatusLabel, QaSeverityLabel } from './StatusIndicator.tsx';

interface EditableRow {
  localKey: string;
  id?: string;
  strainId: string;
  strainRole: StrainRole;
  vancomycinConcentrationMgL: string;
  replicateId: string;
  dilutionFraction: string;
  platedVolumeMl: string;
  colonyCount: string;
  dataOrigin: string;
}

interface ExperimentWorkspaceViewProps {
  detail: ExperimentDetail | null;
  loading: boolean;
  role: UserRole;
  protocols: ProtocolProfile[];
  referenceStrains: ReferenceStrain[];
  highlightObservationId: string | null;
  onDetailUpdated: (next: ExperimentDetail) => void;
  onNavigate: (screen: LabNavigateTarget) => void;
  onOpenProtocolSettings: () => void;
}

export function ExperimentWorkspaceView({
  detail,
  loading,
  role,
  protocols,
  referenceStrains,
  highlightObservationId,
  onDetailUpdated,
  onNavigate,
  onOpenProtocolSettings,
}: ExperimentWorkspaceViewProps) {
  const { lang, t, translateRoleShort } = useI18n();
  const st = getSiteText(lang);
  const permissions = getRolePermissions(role);

  const [rows, setRows] = useState<EditableRow[]>([]);
  const [dirtyRows, setDirtyRows] = useState(false);

  const [metaRunId, setMetaRunId] = useState('');
  const [metaSampleId, setMetaSampleId] = useState('');
  const [metaLocation, setMetaLocation] = useState('');
  const [metaSampleType, setMetaSampleType] = useState('');
  const [metaFacility, setMetaFacility] = useState('');
  const [metaResponsible, setMetaResponsible] = useState('');
  const [metaDate, setMetaDate] = useState('');
  const [metaProtocolId, setMetaProtocolId] = useState('');
  const [metaRefId, setMetaRefId] = useState('');
  const [metaAnalystId, setMetaAnalystId] = useState('');
  const [metaNotes, setMetaNotes] = useState('');
  const [metaOpen, setMetaOpen] = useState(false);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'error' | 'success' | 'warning'; text: string } | null>(
    null
  );

  // CSV Import Modal State (preview, column mapping, validation, confirmation)
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMapping>({});
  const [csvImportMode, setCsvImportMode] = useState<'replace' | 'append'>('replace');
  const [csvConfirmed, setCsvConfirmed] = useState(false);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  // Quick Strain Series Builder State
  const [seriesBuilderOpen, setSeriesBuilderOpen] = useState(false);
  const [seriesStrainId, setSeriesStrainId] = useState('DEMO-ISO-03');
  const [seriesRole, setSeriesRole] = useState<StrainRole>('TEST');
  const [seriesReplicates, setSeriesReplicates] = useState('1');
  const [seriesDilution, setSeriesDilution] = useState('0.001');
  const [seriesVolume, setSeriesVolume] = useState('0.1');

  useEffect(() => {
    if (!detail) return;
    setRows(
      detail.observations.map((o, idx) => ({
        localKey: o.id || `row-${idx}`,
        id: o.id,
        strainId: o.strainId,
        strainRole: o.strainRole,
        vancomycinConcentrationMgL: String(o.vancomycinConcentrationMgL),
        replicateId: o.replicateId,
        dilutionFraction: String(o.dilutionFraction),
        platedVolumeMl: String(o.platedVolumeMl),
        colonyCount: String(o.colonyCount),
        dataOrigin: o.dataOrigin,
      }))
    );
    setDirtyRows(false);
    setMetaRunId(detail.experiment.runId);
    setMetaSampleId(detail.experiment.sampleId || '');
    setMetaLocation(detail.experiment.collectionLocation || '');
    setMetaSampleType(detail.experiment.sampleType || '');
    setMetaFacility(detail.experiment.associatedFacility || '');
    setMetaResponsible(detail.experiment.responsiblePerson || '');
    setMetaDate(detail.experiment.experimentDate);
    setMetaProtocolId(detail.experiment.protocolProfileId);
    setMetaRefId(detail.experiment.referenceStrainId);
    setMetaAnalystId(detail.experiment.analystId);
    setMetaNotes(detail.experiment.notes);
    setSeriesReplicates(String(detail.protocol.expectedReplicates || 1));
    setSeriesDilution(String(detail.protocol.defaultDilutionFraction || 0.001));
    setSeriesVolume(String(detail.protocol.defaultPlatedVolumeMl || 0.1));
  }, [detail]);

  // Scroll to highlighted row when navigating from QA Review
  useEffect(() => {
    if (!highlightObservationId) return;
    const el = document.getElementById(`obs-row-${highlightObservationId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightObservationId, rows]);

  const testIsolateCount = useMemo(() => {
    const set = new Set(
      rows
        .filter((r) => r.strainRole === 'TEST' && r.strainId.trim() !== '')
        .map((r) => r.strainId.trim())
    );
    return set.size;
  }, [rows]);

  if (loading || !detail) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-600">
        {loading
          ? lang === 'hi'
            ? 'प्रयोग कार्यक्षेत्र लोड हो रहा है...'
            : lang === 'mr'
            ? 'प्रयोग कार्यक्षेत्र लोड होत आहे...'
            : 'Loading experiment workspace...'
          : lang === 'hi'
          ? 'डैशबोर्ड या शीर्ष पट्टी से एक प्रयोग चुनें।'
          : lang === 'mr'
          ? 'डॅशबोर्ड किंवा वरच्या पट्टीमधून एक प्रयोग निवडा.'
          : 'Select an experiment from the Dashboard or top bar.'}
      </div>
    );
  }

  const { experiment, protocol, referenceStrain, qaFlags } = detail;
  const blockingFlags = qaFlags.filter((f) => f.severity === 'BLOCKING');
  const warningFlags = qaFlags.filter((f) => f.severity === 'WARNING');

  const updateRowField = (
    localKey: string,
    field: keyof EditableRow,
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.localKey === localKey ? { ...r, [field]: value } : r))
    );
    setDirtyRows(true);
    setBanner(null);
  };

  const handleAddRow = () => {
    const newKey = `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setRows((prev) => [
      ...prev,
      {
        localKey: newKey,
        strainId: 'DEMO-ISO-NEW',
        strainRole: 'TEST',
        vancomycinConcentrationMgL: String(protocol.concentrationGrid[0] ?? 0.5),
        replicateId: 'R1',
        dilutionFraction: String(protocol.defaultDilutionFraction || 0.001),
        platedVolumeMl: String(protocol.defaultPlatedVolumeMl || 0.1),
        colonyCount: '0',
        dataOrigin: 'SYNTHETIC_DEMO_MANUAL_ENTRY',
      },
    ]);
    setDirtyRows(true);
  };

  const handleGenerateStrainSeries = () => {
    const cleanStrain = seriesStrainId.trim();
    if (!cleanStrain) return;
    const repCount = Math.max(1, Math.min(6, Number(seriesReplicates) || 1));
    const grid =
      protocol.concentrationGrid.length > 0
        ? protocol.concentrationGrid
        : [0.5, 1.0, 2.0, 2.5, 4.0];

    const generated: EditableRow[] = [];
    for (let repIdx = 1; repIdx <= repCount; repIdx++) {
      for (const conc of grid) {
        generated.push({
          localKey: `series-${Date.now()}-${repIdx}-${conc}-${Math.random().toString(36).slice(2, 5)}`,
          strainId: cleanStrain,
          strainRole: seriesRole,
          vancomycinConcentrationMgL: String(conc),
          replicateId: `R${repIdx}`,
          dilutionFraction: seriesDilution,
          platedVolumeMl: seriesVolume,
          colonyCount: '0',
          dataOrigin: 'SYNTHETIC_DEMO_MANUAL_ENTRY',
        });
      }
    }

    setRows((prev) => [...prev, ...generated]);
    setDirtyRows(true);
    setSeriesBuilderOpen(false);
    setBanner({
      type: 'warning',
      text:
        lang === 'hi'
          ? `[${grid.join(', ')}] mg/L में ${cleanStrain} के लिए ${generated.length} टेम्पलेट पंक्ति(याँ) जोड़ी गईं। कॉलोनी गिनती दर्ज करें और "${t('saveObsBtn')}" पर क्लिक करें।`
          : lang === 'mr'
          ? `[${grid.join(', ')}] mg/L साठी ${cleanStrain} च्या ${generated.length} साचा ओळी जोडल्या. कॉलनी संख्या नोंदवा आणि "${t('saveObsBtn')}" क्लिक करा.`
          : `Added ${generated.length} template row(s) for ${cleanStrain} across [${grid.join(', ')}] mg/L. Enter colony counts and click "Save Observations".`,
    });
  };

  const handleDeleteRow = (localKey: string) => {
    setRows((prev) => prev.filter((r) => r.localKey !== localKey));
    setDirtyRows(true);
  };

  const serializeDraftRows = () =>
    rows.map((r) => ({
      id: r.id,
      strainId: r.strainId.trim(),
      strainRole: r.strainRole,
      vancomycinConcentrationMgL: Number(r.vancomycinConcentrationMgL),
      replicateId: r.replicateId.trim() || 'R1',
      dilutionFraction: Number(r.dilutionFraction),
      platedVolumeMl: Number(r.platedVolumeMl),
      colonyCount: Number(r.colonyCount),
      dataOrigin: r.dataOrigin || 'SYNTHETIC_DEMO_MANUAL_ENTRY',
    }));

  const handleSaveObservations = async (): Promise<ExperimentDetail | null> => {
    setBusyAction('save');
    setBanner(null);
    try {
      const updated = await api.saveObservations(
        role,
        experiment.id,
        serializeDraftRows()
      );
      onDetailUpdated(updated);
      setDirtyRows(false);
      setBanner({
        type: updated.experiment.status === 'CALCULATION_INVALIDATED' ? 'warning' : 'success',
        text:
          updated.experiment.status === 'CALCULATION_INVALIDATED'
            ? lang === 'hi'
              ? `कच्चे अवलोकन सहेजे गए। पिछली PAP-AUC गणना अमान्य हो गई; अपडेट करने के लिए "${t('calcPapAucBtn')}" चलाएँ।`
              : lang === 'mr'
              ? `मूळ निरीक्षणे जतन झाली. पूर्वीची PAP-AUC गणना अवैध झाली; अद्यतनित करण्यासाठी "${t('calcPapAucBtn')}" वर क्लिक करा.`
              : 'Raw observations saved. Prior PAP-AUC calculation was invalidated; run "Calculate PAP-AUC" to update.'
            : lang === 'hi'
            ? 'कच्चे अवलोकन सहेजे गए और QA नियमों का मूल्यांकन किया गया।'
            : lang === 'mr'
            ? 'मूळ निरीक्षणे जतन झाली आणि QA नियमांचे मूल्यांकन केले गेले.'
            : 'Raw observations saved and QA rules evaluated.',
      });
      return updated;
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'अवलोकन सहेजना विफल रहा'
            : lang === 'mr'
            ? 'निरीक्षणे जतन करणे अयशस्वी'
            : 'Failed to save observations',
      });
      return null;
    } finally {
      setBusyAction(null);
    }
  };

  const handleValidateInputs = async () => {
    setBusyAction('validate');
    setBanner(null);
    try {
      if (dirtyRows && permissions.canEditObservations) {
        await api.saveObservations(role, experiment.id, serializeDraftRows());
        setDirtyRows(false);
      }
      const updated = await api.validateExperiment(role, experiment.id);
      onDetailUpdated(updated);
      const bCount = updated.qaFlags.filter((f) => f.severity === 'BLOCKING').length;
      const wCount = updated.qaFlags.filter((f) => f.severity === 'WARNING').length;
      setBanner({
        type: bCount > 0 ? 'error' : wCount > 0 ? 'warning' : 'success',
        text:
          bCount > 0
            ? lang === 'hi'
              ? `सत्यापन में ${bCount} अवरोधक त्रुटि(याँ) और ${wCount} चेतावनी(याँ) मिलीं। गणना से पहले अवरोधक आइटम हल करें।`
              : lang === 'mr'
              ? `पडताळणीत ${bCount} अडवणारी त्रुटी आणि ${wCount} इशारे आढळले. गणना करण्यापूर्वी अडवणाऱ्या त्रुटी दुरुस्त करा.`
              : `Validation found ${bCount} blocking error(s) and ${wCount} warning(s). Resolve blocking items before calculating.`
            : lang === 'hi'
            ? `सत्यापन पूर्ण: 0 अवरोधक त्रुटियाँ, ${wCount} चेतावनी(याँ)। PAP-AUC गणना के लिए तैयार।`
            : lang === 'mr'
            ? `पडताळणी पूर्ण: 0 अडवणाऱ्या त्रुटी, ${wCount} इशारे. PAP-AUC गणनेसाठी सज्ज.`
            : `Validation complete: 0 blocking errors, ${wCount} warning(s). Ready for PAP-AUC calculation.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'सत्यापन विफल रहा'
            : lang === 'mr'
            ? 'पडताळणी अयशस्वी'
            : 'Validation failed',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCalculate = async () => {
    setBusyAction('calculate');
    setBanner(null);
    try {
      if (dirtyRows && permissions.canEditObservations) {
        await api.saveObservations(role, experiment.id, serializeDraftRows());
        setDirtyRows(false);
      }
      const result = await api.calculateExperiment(role, experiment.id);
      onDetailUpdated(result.detail);
      setBanner({
        type: 'success',
        text:
          lang === 'hi'
            ? 'ट्रैपेज़ॉइडल PAP-AUC गणना पूर्ण और संस्करणबद्ध हुई। विश्लेषण खुल रहा है।'
            : lang === 'mr'
            ? 'ट्रॅपेझॉइडल PAP-AUC गणना पूर्ण आणि आवृत्तीबद्ध झाली. विश्लेषण उघडत आहे.'
            : 'Trapezoidal PAP-AUC calculation completed and versioned. Opening analysis or inspect below.',
      });
      onNavigate('analysis');
    } catch (err) {
      const e = err as Error & { data?: { detail?: ExperimentDetail } };
      if (e.data?.detail) {
        onDetailUpdated(e.data.detail);
      }
      setBanner({
        type: 'error',
        text:
          e.message ||
          (lang === 'hi'
            ? 'QA त्रुटियों के कारण PAP-AUC गणना अवरुद्ध कर दी गई।'
            : lang === 'mr'
            ? 'QA त्रुटींमुळे PAP-AUC गणना अवरोधित केली गेली.'
            : 'PAP-AUC calculation was blocked due to QA errors.'),
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('meta');
    setBanner(null);
    try {
      const updated = await api.updateExperimentMetadata(role, experiment.id, {
        runId: metaRunId,
        sampleId: metaSampleId,
        collectionLocation: metaLocation,
        sampleType: metaSampleType,
        associatedFacility: metaFacility,
        responsiblePerson: metaResponsible,
        experimentDate: metaDate,
        protocolProfileId: metaProtocolId,
        referenceStrainId: metaRefId,
        analystId: metaAnalystId,
        notes: metaNotes,
      });
      onDetailUpdated(updated);
      setMetaOpen(false);
      setBanner({
        type: updated.experiment.status === 'CALCULATION_INVALIDATED' ? 'warning' : 'success',
        text:
          updated.experiment.status === 'CALCULATION_INVALIDATED'
            ? lang === 'hi'
              ? `मेटाडेटा/प्रोटोकॉल अपडेट किया गया। पिछली गणना अमान्य हो गई; पुनः गणना के लिए "${t('calcPapAucBtn')}" दबाएँ।`
              : lang === 'mr'
              ? `माहिती/प्रोटोकॉल अद्यतनित केले. पूर्वीची गणना अवैध झाली; पुन्हा मोजण्यासाठी "${t('calcPapAucBtn')}" दाबा.`
              : 'Metadata/protocol updated. Prior calculation invalidated; click "Calculate PAP-AUC" to recompute.'
            : lang === 'hi'
            ? 'प्रयोग मेटाडेटा सहेजा गया।'
            : lang === 'mr'
            ? 'प्रयोगाची माहिती जतन केली.'
            : 'Experiment metadata saved.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'मेटाडेटा अपडेट करना विफल रहा'
            : lang === 'mr'
            ? 'माहिती अद्यतनित करणे अयशस्वी'
            : 'Failed to update metadata',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLoadCsvText = (rawText: string, fileName?: string | null) => {
    setCsvText(rawText);
    if (fileName !== undefined) setCsvFileName(fileName);
    const inspected = inspectCsvForImport(rawText);
    setCsvMapping(inspected.suggestedMapping);
    setCsvConfirmed(false);
    setCsvErrors([]);
  };

  const handleFillSampleCsv = async () => {
    try {
      const res = await api.getSampleCsv(role);
      // Align synthetic template placeholder run_id with active experiment Run ID
      const aligned = res.csv.replace(/^DEMO-RUN-001,/gm, `${experiment.runId},`);
      handleLoadCsvText(aligned, 'sample_data.csv');
    } catch {
      setCsvErrors([
        lang === 'hi'
          ? 'सर्वर से sample_data.csv प्राप्त नहीं हो सका।'
          : lang === 'mr'
          ? 'सर्व्हरवरून sample_data.csv मिळवता आले नाही.'
          : 'Could not retrieve sample_data.csv from server.',
      ]);
    }
  };

  const handleDownloadSampleCsv = async () => {
    try {
      const res = await api.getSampleCsv(role);
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sample_data.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setCsvErrors([
        lang === 'hi'
          ? 'सर्वर से sample_data.csv डाउनलोड नहीं हो सका।'
          : lang === 'mr'
          ? 'सर्व्हरवरून sample_data.csv डाउनलोड करता आले नाही.'
          : 'Could not download sample_data.csv from server.',
      ]);
    }
  };

  const existingObservationKeys = new Set(
    rows.map(
      (r) =>
        `${r.strainId.trim().toUpperCase()}::${r.strainRole}::${roundTo(Number(r.vancomycinConcentrationMgL) || 0, 4)}::${r.replicateId.trim().toUpperCase()}`
    )
  );

  const csvPreview =
    csvModalOpen && csvText.trim().length > 0
      ? validateCsvWithMapping(csvText, csvMapping, {
          expectedRunId: experiment.runId,
          existingKeys: csvImportMode === 'append' ? existingObservationKeys : undefined,
        })
      : null;

  const handleImportCsvApply = async () => {
    if (!csvPreview || !csvPreview.canImport) {
      const blockingMessages = csvPreview
        ? [
            ...csvPreview.headerErrors,
            ...csvPreview.rowResults
              .filter((r) => r.status === 'ERROR')
              .slice(0, 8)
              .map((r) => `${lang === 'hi' ? 'पंक्ति' : lang === 'mr' ? 'ओळ' : 'Line'} ${r.lineNumber}: ${r.errors.join(' ')}`),
          ]
        : [
            lang === 'hi'
              ? 'आयात करने से पहले एक मान्य CSV फ़ाइल पेस्ट या अपलोड करें।'
              : lang === 'mr'
              ? 'आयात करण्यापूर्वी वैध CSV फाइल पेस्ट किंवा अपलोड करा.'
              : 'Paste or upload a valid CSV file before importing.',
          ];
      setCsvErrors(
        blockingMessages.length > 0
          ? blockingMessages
          : [
              lang === 'hi'
                ? 'आयात नहीं हो सकता: पहले सभी अमान्य रिकॉर्ड ठीक करें (अमान्य पंक्तियाँ कभी चुपचाप नहीं हटाई जातीं)।'
                : lang === 'mr'
                ? 'आयात करता येत नाही: आधी सर्व अवैध नोंदी दुरुस्त करा (अवैध ओळी कधीही न सांगता वगळल्या जात नाहीत).'
                : 'Cannot import: fix all invalid records first (invalid rows are never silently discarded).',
            ]
      );
      return;
    }

    if (!csvConfirmed) {
      setCsvErrors([
        lang === 'hi'
          ? 'प्रीव्यू और कॉलम मैपिंग की समीक्षा करने के बाद कृपया पुष्टि चेकबॉक्स चुनें।'
          : lang === 'mr'
          ? 'पूर्वावलोकन आणि स्तंभ जुळणी तपासल्यानंतर कृपया पुष्टी बॉक्स निवडा.'
          : 'Please check the confirmation box after reviewing the preview and column mapping.',
      ]);
      return;
    }

    const mappedRows: EditableRow[] = csvPreview.validRows.map((r, idx) => ({
      localKey: `csv-${Date.now()}-${idx}`,
      strainId: r.strainId,
      strainRole: r.strainRole,
      vancomycinConcentrationMgL: String(r.vancomycinConcentrationMgL),
      replicateId: r.replicateId,
      dilutionFraction: String(r.dilutionFraction),
      platedVolumeMl: String(r.platedVolumeMl),
      colonyCount: String(r.colonyCount),
      dataOrigin: r.dataOrigin,
    }));

    const combinedEditable =
      csvImportMode === 'append' ? [...rows, ...mappedRows] : mappedRows;
    const combinedPayload = combinedEditable.map((r) => ({
      id: r.id,
      strainId: r.strainId.trim(),
      strainRole: r.strainRole,
      vancomycinConcentrationMgL: Number(r.vancomycinConcentrationMgL),
      replicateId: r.replicateId.trim() || 'R1',
      dilutionFraction: Number(r.dilutionFraction),
      platedVolumeMl: Number(r.platedVolumeMl),
      colonyCount: Number(r.colonyCount),
      dataOrigin: r.dataOrigin || 'IMPORTED_CSV',
    }));

    setRows(combinedEditable);
    setCsvModalOpen(false);
    setCsvConfirmed(false);
    setCsvErrors([]);

    // Persist immediately to SQLite with CSV_UPLOAD provenance tracking
    setBusyAction('save');
    try {
      const updated = await api.saveObservations(
        role,
        experiment.id,
        combinedPayload,
        'CSV_UPLOAD'
      );
      onDetailUpdated(updated);
      setDirtyRows(false);
      setBanner({
        type: 'success',
        text:
          lang === 'hi'
            ? `${csvPreview.validRows.length} सत्यापित CSV पंक्तियाँ ${csvImportMode === 'append' ? 'जोड़ी' : 'आयात की'} गईं और अपलोड स्रोत लॉग किया गया।`
            : lang === 'mr'
            ? `${csvPreview.validRows.length} पडताळलेल्या CSV ओळी ${csvImportMode === 'append' ? 'जोडल्या' : 'आयात केल्या'} आणि अपलोड स्रोत नोंदवला गेला.`
            : `${csvImportMode === 'append' ? 'Appended' : 'Imported'} ${csvPreview.validRows.length} validated CSV rows and logged upload provenance.`,
      });
    } catch (err) {
      setDirtyRows(true);
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : lang === 'hi'
            ? 'CSV आयात सहेजना विफल रहा'
            : lang === 'mr'
            ? 'CSV आयात जतन करणे अयशस्वी'
            : 'CSV import save failed',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header matching wireframe Left Screen */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#222B33] tracking-tight">
            {t('expWorkspaceTitle')}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>
              {t('colRunId')}: <strong className="font-mono text-slate-900">{experiment.runId}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t('reportProtocol')}: <strong className="text-slate-900">{protocol.name}</strong> (v{protocol.version})
            </span>
            <span aria-hidden="true">·</span>
            <span>{t('colDate')}: <span className="font-mono">{experiment.experimentDate}</span></span>
            {experiment.isSyntheticDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-800">{t('demoBadge')}</span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMetaOpen((v) => !v)}
          className="px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded cursor-pointer"
        >
          {metaOpen ? t('hideMetaBtn') : t('editMetaBtn')}
        </button>
      </div>

      {/* 3 Compact Summary Cards matching wireframe */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t('cardTestIsolates')}
          </div>
          <div className="mt-2 text-xl font-mono tabular-nums font-bold text-[#222B33]">
            {testIsolateCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {rows.length} {t('cardObsRows')}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t('cardRefControl')}
          </div>
          <div className="mt-2 text-base font-semibold text-[#222B33]">
            {referenceStrain.strainCode} / {referenceStrain.atccNumber}
          </div>
          <div className="mt-1 text-xs text-slate-500">{t('cardRefSub')}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t('cardRunStatus')}
          </div>
          <div className="mt-2">
            <ExperimentStatusLabel status={experiment.status} />
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {blockingFlags.length > 0
              ? `${blockingFlags.length} ${t('blockingLabel')}`
              : warningFlags.length > 0
              ? `${warningFlags.length} ${t('warnLabel')}`
              : t('cardNoQaFlags')}
          </div>
        </div>
      </div>

      {/* Sample Metadata & Provenance Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi'
              ? 'कोडित नमूना ID'
              : lang === 'mr'
              ? 'सांकेतिक नमुना आयडी'
              : 'Coded Sample ID'}
          </div>
          <div className="font-mono font-semibold text-slate-900 mt-0.5">
            {experiment.sampleId || (
              <span className="text-amber-700 font-sans font-normal">
                {lang === 'hi'
                  ? 'निर्धारित नहीं'
                  : lang === 'mr'
                  ? 'नेमलेले नाही'
                  : 'Not assigned'}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi'
              ? 'संग्रह स्थान'
              : lang === 'mr'
              ? 'संकलन ठिकाण'
              : 'Collection Location'}
          </div>
          <div className="text-slate-900 mt-0.5">
            {experiment.collectionLocation || (
              <span className="text-amber-700">
                {lang === 'hi' ? 'अनुपलब्ध' : lang === 'mr' ? 'गहाळ' : 'Missing'}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi'
              ? 'नमूना प्रकार'
              : lang === 'mr'
              ? 'नमुना प्रकार'
              : 'Sample Type'}
          </div>
          <div className="text-slate-900 mt-0.5">
            {experiment.sampleType || (
              <span className="text-amber-700">
                {lang === 'hi' ? 'अनुपलब्ध' : lang === 'mr' ? 'गहाळ' : 'Missing'}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi'
              ? 'संबद्ध PHC / लैब'
              : lang === 'mr'
              ? 'संबद्ध PHC / लॅब'
              : 'Associated PHC / Lab'}
          </div>
          <div className="text-slate-900 mt-0.5">
            {experiment.associatedFacility || (
              <span className="text-amber-700">
                {lang === 'hi' ? 'अनुपलब्ध' : lang === 'mr' ? 'गहाळ' : 'Missing'}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi'
              ? 'ज़िम्मेदार व्यक्ति'
              : lang === 'mr'
              ? 'जबाबदार व्यक्ती'
              : 'Responsible Person'}
          </div>
          <div className="text-slate-900 mt-0.5">
            {experiment.responsiblePerson || (
              <span className="text-amber-700">
                {lang === 'hi' ? 'अनुपलब्ध' : lang === 'mr' ? 'गहाळ' : 'Missing'}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {lang === 'hi' ? 'स्रोत विवरण' : lang === 'mr' ? 'स्रोत नोंद' : 'Provenance'}
          </div>
          <div className="text-[11px] font-mono text-slate-700 mt-0.5">
            {lang === 'hi' ? 'निर्माता:' : lang === 'mr' ? 'तयार:' : 'Created:'}{' '}
            {experiment.createdBy || experiment.analystId}
            {experiment.lastUploadedBy ? ` · CSV: ${experiment.lastUploadedBy}` : ''}
          </div>
        </div>
      </div>

      {/* Collapsible Metadata & Protocol Selector */}
      {metaOpen && (
        <form
          onSubmit={handleSaveMetadata}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#222B33]">
              {lang === 'hi'
                ? 'प्रयोग व नमूना मेटाडेटा, प्रोटोकॉल और संदर्भ निर्धारण'
                : lang === 'mr'
                ? 'प्रयोग व नमुना माहिती, प्रोटोकॉल आणि संदर्भ नेमणूक'
                : 'Experiment & Sample Metadata, Protocol & Reference Assignment'}
            </h2>
            {!permissions.canEditExperimentMetadata && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5" />{' '}
                {lang === 'hi'
                  ? `${translateRoleShort(role)} के लिए केवल-पठन`
                  : lang === 'mr'
                  ? `${translateRoleShort(role)} साठी केवळ पाहणी`
                  : `Read-only for ${translateRoleShort(role)}`}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colRunId')}</label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaRunId}
                onChange={(e) => setMetaRunId(e.target.value)}
                className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {st.dashboard.codedSampleLabel}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaSampleId}
                onChange={(e) => setMetaSampleId(e.target.value)}
                placeholder={st.dashboard.codedSamplePlaceholder}
                className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colDate')}</label>
              <input
                type="date"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaDate}
                onChange={(e) => setMetaDate(e.target.value)}
                className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {st.dashboard.collectionLocationLabel}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaLocation}
                onChange={(e) => setMetaLocation(e.target.value)}
                placeholder={st.dashboard.collectionLocationPlaceholder}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {st.dashboard.sampleTypeLabel}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaSampleType}
                onChange={(e) => setMetaSampleType(e.target.value)}
                placeholder={st.dashboard.sampleTypePlaceholder}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {st.dashboard.facilityLabel}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaFacility}
                onChange={(e) => setMetaFacility(e.target.value)}
                placeholder={st.dashboard.facilityPlaceholder}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {st.dashboard.responsiblePersonLabel}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaResponsible}
                onChange={(e) => setMetaResponsible(e.target.value)}
                placeholder={st.dashboard.responsiblePersonPlaceholder}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {t('analystIdLabel')}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaAnalystId}
                onChange={(e) => setMetaAnalystId(e.target.value)}
                className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {t('reportProtocol')}
              </label>
              <select
                disabled={!permissions.canEditExperimentMetadata}
                value={metaProtocolId}
                onChange={(e) => setMetaProtocolId(e.target.value)}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white disabled:bg-slate-100"
              >
                {protocols.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (v{p.version}) · {t('reportZeroRule')}:{' '}
                    {formatZeroPolicyLabel(p.zeroColonyPolicy, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {t('reportRefStrain')}
              </label>
              <select
                disabled={!permissions.canEditExperimentMetadata}
                value={metaRefId}
                onChange={(e) => setMetaRefId(e.target.value)}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white disabled:bg-slate-100"
              >
                {referenceStrains.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.strainCode} / {r.atccNumber}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                {t('notesLabel')}
              </label>
              <input
                type="text"
                disabled={!permissions.canEditExperimentMetadata}
                value={metaNotes}
                onChange={(e) => setMetaNotes(e.target.value)}
                className="w-full border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100"
              />
            </div>
          </div>

          {permissions.canEditExperimentMetadata && (
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={busyAction === 'meta'}
                className="px-4 py-1.5 text-xs font-semibold bg-[#222B33] text-white rounded hover:bg-slate-800 cursor-pointer"
              >
                {busyAction === 'meta'
                  ? t('savingLabel')
                  : lang === 'hi'
                  ? 'मेटाडेटा सहेजें'
                  : lang === 'mr'
                  ? 'माहिती जतन करा'
                  : 'Save Metadata'}
              </button>
            </div>
          )}
        </form>
      )}

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`px-4 py-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${
            banner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : banner.type === 'warning'
              ? 'bg-[#FEF9EE] border-[#E5D5B5] text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
            ) : banner.type === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          {banner.type === 'error' && (
            <button
              type="button"
              onClick={() => onNavigate('qa')}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              {lang === 'hi'
                ? 'QA फ़्लैग देखें'
                : lang === 'mr'
                ? 'QA ध्वज तपासा'
                : 'Inspect QA Flags'}
            </button>
          )}
        </div>
      )}

      {/* Active Protocol Parameters Bar */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="text-slate-900">{t('reportConcSeries')}:</strong>{' '}
            <span className="font-mono">[{protocol.concentrationGrid.join(', ')}] mg/L</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="text-slate-900">{t('colRep')}:</strong>{' '}
            <span className="font-mono">{protocol.expectedReplicates}</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="text-slate-600">{protocol.incubationConditions}</span>
        </div>
        <button
          type="button"
          onClick={onOpenProtocolSettings}
          className="text-xs font-semibold text-[#0B5D1E] hover:underline cursor-pointer whitespace-nowrap"
        >
          {t('protocolSettingsBtn')}
        </button>
      </div>

      {/* Observation Data Grid */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#222B33]">
              {t('obsDataTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('obsDataSub')} ({t('reportZeroRule')}:{' '}
              <span className="font-mono text-slate-700">
                {formatZeroPolicyLabel(protocol.zeroColonyPolicy, lang)}
              </span>)
            </p>
          </div>
          {!permissions.canEditObservations && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              {t('lockedObsNote')}
            </span>
          )}
        </div>

        {/* Quick Add Strain Series Builder */}
        {seriesBuilderOpen && permissions.canEditObservations && (
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colStrainId')}</label>
              <input
                type="text"
                value={seriesStrainId}
                onChange={(e) => setSeriesStrainId(e.target.value)}
                placeholder="e.g. DEMO-ISO-03"
                className="w-36 font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colRole')}</label>
              <select
                value={seriesRole}
                onChange={(e) => setSeriesRole(e.target.value as StrainRole)}
                className="border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              >
                <option value="TEST">{t('roleTestIsolate')}</option>
                <option value="REFERENCE_MU3">{t('roleRefControl')}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colRep')}</label>
              <input
                type="number"
                min="1"
                max="6"
                value={seriesReplicates}
                onChange={(e) => setSeriesReplicates(e.target.value)}
                className="w-20 font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colDilution')}</label>
              <input
                type="number"
                step="any"
                value={seriesDilution}
                onChange={(e) => setSeriesDilution(e.target.value)}
                className="w-24 font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">{t('colVol')}</label>
              <input
                type="number"
                step="any"
                value={seriesVolume}
                onChange={(e) => setSeriesVolume(e.target.value)}
                className="w-20 font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleGenerateStrainSeries}
              className="px-3.5 py-1.5 font-semibold bg-[#222B33] text-white rounded hover:bg-slate-800 cursor-pointer"
            >
              {lang === 'hi'
                ? `[${protocol.concentrationGrid.join(', ')}] mg/L पंक्तियाँ बनाएँ`
                : lang === 'mr'
                ? `[${protocol.concentrationGrid.join(', ')}] mg/L ओळी तयार करा`
                : `Generate [${protocol.concentrationGrid.join(', ')}] mg/L Rows`}
            </button>
            <button
              type="button"
              onClick={() => setSeriesBuilderOpen(false)}
              className="px-3 py-1.5 font-medium text-slate-700 border border-slate-300 bg-white rounded hover:bg-slate-100 cursor-pointer"
            >
              {t('modalCancel')}
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F3] border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                <th className="py-2.5 px-3 text-center w-10">#</th>
                <th className="py-2.5 px-3">{t('colStrainId')}</th>
                <th className="py-2.5 px-3">{t('colRole')}</th>
                <th className="py-2.5 px-3 text-right">{t('colConc')}</th>
                <th className="py-2.5 px-3">{t('colRep')}</th>
                <th className="py-2.5 px-3 text-right">{t('colDilution')}</th>
                <th className="py-2.5 px-3 text-right">{t('colVol')}</th>
                <th className="py-2.5 px-3 text-right">{t('colColonies')}</th>
                <th className="py-2.5 px-3 text-right">CFU/mL</th>
                <th className="py-2.5 px-3 text-right">log10(CFU/mL)</th>
                {permissions.canEditObservations && (
                  <th className="py-2.5 px-3 text-center w-10">{t('colDelete')}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={permissions.canEditObservations ? 11 : 10}
                    className="py-8 text-center text-slate-500"
                  >
                    {lang === 'hi'
                      ? 'अभी तक कोई अवलोकन नहीं। मैनुअल रूप से पंक्तियाँ जोड़ें या CSV (sample_data.csv) आयात करें।'
                      : lang === 'mr'
                      ? 'अद्याप कोणतीही निरीक्षणे नाहीत. स्वतः ओळी जोडा किंवा CSV (sample_data.csv) आयात करा.'
                      : 'No observations yet. Add rows manually or import CSV (sample_data.csv).'}
                  </td>
                </tr>
              ) : (
                rows.map((r, index) => {
                  const preview = computeObservationMetrics(
                    {
                      id: r.id || r.localKey,
                      strainId: r.strainId,
                      strainRole: r.strainRole,
                      vancomycinConcentrationMgL: Number(r.vancomycinConcentrationMgL),
                      replicateId: r.replicateId,
                      dilutionFraction: Number(r.dilutionFraction),
                      platedVolumeMl: Number(r.platedVolumeMl),
                      colonyCount: Number(r.colonyCount),
                    },
                    protocol.zeroColonyPolicy
                  );
                  const isHighlighted =
                    highlightObservationId !== null && r.id === highlightObservationId;
                  const rowFlag = qaFlags.find((f) => f.observationId === r.id);

                  return (
                    <tr
                      key={r.localKey}
                      id={r.id ? `obs-row-${r.id}` : undefined}
                      className={`transition-colors ${
                        isHighlighted
                          ? 'bg-amber-100/70'
                          : rowFlag?.severity === 'BLOCKING'
                          ? 'bg-rose-50/60'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-2 px-3 text-center font-mono text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          disabled={!permissions.canEditObservations}
                          value={r.strainId}
                          onChange={(e) => updateRowField(r.localKey, 'strainId', e.target.value)}
                          className="w-28 font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <select
                          disabled={!permissions.canEditObservations}
                          value={r.strainRole}
                          onChange={(e) =>
                            updateRowField(r.localKey, 'strainRole', e.target.value)
                          }
                          className="text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        >
                          <option value="REFERENCE_MU3">{t('roleRefControl')}</option>
                          <option value="TEST">{t('roleTestIsolate')}</option>
                        </select>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="any"
                          disabled={!permissions.canEditObservations}
                          value={r.vancomycinConcentrationMgL}
                          onChange={(e) =>
                            updateRowField(
                              r.localKey,
                              'vancomycinConcentrationMgL',
                              e.target.value
                            )
                          }
                          className="w-20 text-right font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          disabled={!permissions.canEditObservations}
                          value={r.replicateId}
                          onChange={(e) =>
                            updateRowField(r.localKey, 'replicateId', e.target.value)
                          }
                          className="w-14 font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="any"
                          disabled={!permissions.canEditObservations}
                          value={r.dilutionFraction}
                          onChange={(e) =>
                            updateRowField(r.localKey, 'dilutionFraction', e.target.value)
                          }
                          className="w-20 text-right font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="any"
                          disabled={!permissions.canEditObservations}
                          value={r.platedVolumeMl}
                          onChange={(e) =>
                            updateRowField(r.localKey, 'platedVolumeMl', e.target.value)
                          }
                          className="w-16 text-right font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3 text-right">
                        <input
                          type="number"
                          step="any"
                          disabled={!permissions.canEditObservations}
                          value={r.colonyCount}
                          onChange={(e) =>
                            updateRowField(r.localKey, 'colonyCount', e.target.value)
                          }
                          className="w-20 text-right font-mono text-xs border border-slate-200 rounded px-2 py-1 bg-white disabled:bg-transparent disabled:border-transparent"
                        />
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-700">
                        {preview.cfuPerMl === null
                          ? lang === 'hi'
                            ? 'अमान्य'
                            : lang === 'mr'
                            ? 'अवैध'
                            : 'Invalid'
                          : preview.cfuPerMl.toLocaleString(st.localeCode, {
                              maximumFractionDigits: 0,
                            })}
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        {!preview.isValidInput ? (
                          <span className="text-rose-700 font-semibold">
                            {lang === 'hi' ? 'अमान्य' : lang === 'mr' ? 'अवैध' : 'Invalid'}
                          </span>
                        ) : preview.isZeroCensored ? (
                          <span
                            className="text-amber-800"
                            title={preview.handlingNote}
                          >
                            {preview.effectiveLog10ForCurve !== null
                              ? `0 (${lang === 'hi' ? 'सीमा' : lang === 'mr' ? 'मर्यादा' : 'limit'}: ${preview.effectiveLog10ForCurve.toFixed(2)})`
                              : lang === 'hi'
                              ? '0 (सेंसर)'
                              : lang === 'mr'
                              ? '0 (मर्यादित)'
                              : '0 (censored)'}
                          </span>
                        ) : (
                          <span className="text-slate-900 font-medium">
                            {preview.log10CfuPerMl?.toFixed(3)}
                          </span>
                        )}
                      </td>
                      {permissions.canEditObservations && (
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(r.localKey)}
                            aria-label={`${t('colDelete')} ${index + 1}`}
                            className="text-slate-400 hover:text-rose-700 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Action Toolbar matching wireframe bottom actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {permissions.canEditObservations && (
              <>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('addRowBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSeriesBuilderOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('addSeriesBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCsvErrors([]);
                    setCsvModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B5D1E] bg-white border border-slate-300 hover:bg-slate-100 rounded cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t('importCsvBtn')}</span>
                </button>
                <button
                  type="button"
                  disabled={!dirtyRows || busyAction !== null}
                  onClick={handleSaveObservations}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-700 hover:bg-slate-800 disabled:opacity-45 rounded cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{busyAction === 'save' ? t('savingLabel') : t('saveObsBtn')}</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {permissions.canRunValidationAndCalculation && (
              <>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleValidateInputs}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B5D1E] bg-white border border-[#138808] hover:bg-[#F1F9F1] rounded cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{busyAction === 'validate' ? '...' : t('validateInputsBtn')}</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleCalculate}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#0B5D1E] hover:bg-[#094a17] rounded cursor-pointer"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>
                    {busyAction === 'calculate' ? '...' : t('calcPapAucBtn')}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <p className="text-xs text-slate-600">{t('rawPreservedNote')}</p>

      {/* Inline QA Summary Preview */}
      {qaFlags.length > 0 && (
        <section className="bg-[#FEF9EE] border border-[#E5D5B5] rounded-lg p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-900">
              {t('activeQaTitle')} ({qaFlags.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('qa')}
              className="text-xs font-semibold text-[#0B5D1E] hover:underline cursor-pointer"
            >
              {t('openFullQaBtn')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-800">
            {qaFlags.slice(0, 5).map((flag) => (
              <li key={flag.id} className="flex flex-wrap items-center gap-2">
                <QaSeverityLabel severity={flag.severity} />
                <span>{flag.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CSV Import Modal with Preview, Column Mapping, Row-Level Validation & Confirmation */}
      {csvModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="csv-import-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-[#222B33] text-white flex items-center justify-between shrink-0">
              <div>
                <h2 id="csv-import-title" className="text-base font-semibold">
                  {t('csvModalTitle')} —{' '}
                  {lang === 'hi'
                    ? 'प्रीव्यू, कॉलम मैपिंग व सत्यापन'
                    : lang === 'mr'
                    ? 'पूर्वावलोकन, स्तंभ जुळणी व पडताळणी'
                    : 'Preview, Column Mapping & Validation'}
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {lang === 'hi'
                    ? 'लक्ष्य प्रयोग:'
                    : lang === 'mr'
                    ? 'लक्ष्य प्रयोग:'
                    : 'Target Experiment:'}{' '}
                  <span className="font-mono">{experiment.runId}</span> ·{' '}
                  {lang === 'hi'
                    ? 'अमान्य रिकॉर्ड कभी चुपचाप नहीं हटाए जाते।'
                    : lang === 'mr'
                    ? 'अवैध नोंदी कधीही न सांगता वगळल्या जात नाहीत.'
                    : 'Invalid records are never silently discarded.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                {t('modalClose')}
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="csvImportMode"
                      checked={csvImportMode === 'replace'}
                      onChange={() => {
                        setCsvImportMode('replace');
                        setCsvConfirmed(false);
                      }}
                    />
                    <span>{t('csvImportReplace')}</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="csvImportMode"
                      checked={csvImportMode === 'append'}
                      onChange={() => {
                        setCsvImportMode('append');
                        setCsvConfirmed(false);
                      }}
                    />
                    <span>{t('csvImportAppend')}</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="px-2.5 py-1.5 font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                  >
                    {t('csvDownloadSample')}
                  </button>
                  <button
                    type="button"
                    onClick={handleFillSampleCsv}
                    className="px-3 py-1.5 font-semibold text-[#0B5D1E] bg-[#F1F9F1] border border-[#138808] hover:bg-[#E6F4E6] rounded cursor-pointer"
                  >
                    {t('csvFillSample')}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      file.text().then((txt) => handleLoadCsvText(txt, file.name));
                    }}
                    className="text-xs text-slate-600"
                  />
                  {csvFileName && (
                    <span className="font-mono text-[11px] text-slate-600">
                      {lang === 'hi'
                        ? 'लोड की गई फ़ाइल:'
                        : lang === 'mr'
                        ? 'लोड केलेली फाइल:'
                        : 'Loaded file:'}{' '}
                      <strong>{csvFileName}</strong>
                    </span>
                  )}
                </div>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => handleLoadCsvText(e.target.value, null)}
                  placeholder="strain_id,strain_role,vancomycin_concentration_mg_L,replicate_id,dilution_fraction,plated_volume_ml,colony_count"
                  className="w-full font-mono text-[11px] border border-slate-300 rounded p-3 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                />
              </div>

              {/* Step 2: Interactive Column Mapping */}
              {csvPreview && csvPreview.headers.length > 0 && (
                <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-3">
                  <div className="font-semibold text-slate-800">
                    {lang === 'hi'
                      ? 'कॉलम मैपिंग (अपने CSV शीर्षक PAP-AUC फ़ील्ड्स से जोड़ें)'
                      : lang === 'mr'
                      ? 'स्तंभ जुळणी (तुमचे CSV शीर्षक PAP-AUC रकान्यांशी जोडा)'
                      : 'Column Mapping (Map your CSV headers to PAP-AUC fields)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          field: 'strain_id',
                          label:
                            lang === 'hi'
                              ? 'स्ट्रेन ID *'
                              : lang === 'mr'
                              ? 'स्ट्रेन आयडी *'
                              : 'Strain ID *',
                        },
                        {
                          field: 'strain_role',
                          label:
                            lang === 'hi'
                              ? 'स्ट्रेन भूमिका (REFERENCE_MU3 / TEST) *'
                              : lang === 'mr'
                              ? 'स्ट्रेन भूमिका (REFERENCE_MU3 / TEST) *'
                              : 'Strain Role (REFERENCE_MU3 / TEST) *',
                        },
                        {
                          field: 'vancomycin_concentration_mg_l',
                          label:
                            lang === 'hi'
                              ? 'सांद्रता (mg/L) *'
                              : lang === 'mr'
                              ? 'सांद्रता (mg/L) *'
                              : 'Concentration (mg/L) *',
                        },
                        {
                          field: 'replicate_id',
                          label:
                            lang === 'hi'
                              ? 'प्रतिकृति ID *'
                              : lang === 'mr'
                              ? 'प्रतिकृती आयडी *'
                              : 'Replicate ID *',
                        },
                        {
                          field: 'dilution_fraction',
                          label:
                            lang === 'hi'
                              ? 'डाइल्यूशन अंश (0..1] *'
                              : lang === 'mr'
                              ? 'डायल्यूशन अंश (0..1] *'
                              : 'Dilution Fraction (0..1] *',
                        },
                        {
                          field: 'plated_volume_ml',
                          label:
                            lang === 'hi'
                              ? 'प्लेटेड आयतन (mL) *'
                              : lang === 'mr'
                              ? 'प्लेटेड आकारमान (mL) *'
                              : 'Plated Volume (mL) *',
                        },
                        {
                          field: 'colony_count',
                          label:
                            lang === 'hi'
                              ? 'कॉलोनी गिनती (पूर्णांक) *'
                              : lang === 'mr'
                              ? 'कॉलनी संख्या (पूर्णांक) *'
                              : 'Colony Count (integer) *',
                        },
                        {
                          field: 'run_id',
                          label:
                            lang === 'hi'
                              ? 'रन ID (ऐच्छिक)'
                              : lang === 'mr'
                              ? 'चाचणी आयडी (ऐच्छिक)'
                              : 'Run ID (optional)',
                        },
                        {
                          field: 'data_origin',
                          label:
                            lang === 'hi'
                              ? 'डेटा स्रोत (ऐच्छिक)'
                              : lang === 'mr'
                              ? 'डेटा स्रोत (ऐच्छिक)'
                              : 'Data Origin (optional)',
                        },
                      ] as Array<{ field: CsvCanonicalField; label: string }>
                    ).map((item) => {
                      const isReq = CSV_REQUIRED_FIELDS.includes(item.field);
                      const mapped = csvMapping[item.field] ?? '';
                      return (
                        <div key={item.field}>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            {item.label}
                          </label>
                          <select
                            value={mapped}
                            onChange={(e) => {
                              setCsvMapping((prev) => ({
                                ...prev,
                                [item.field]: e.target.value || undefined,
                              }));
                              setCsvConfirmed(false);
                              setCsvErrors([]);
                            }}
                            className={`w-full font-mono text-[11px] border rounded px-2 py-1.5 bg-white ${
                              isReq && !mapped ? 'border-rose-400 bg-rose-50' : 'border-slate-300'
                            }`}
                          >
                            <option value="">
                              {lang === 'hi'
                                ? '— मैप नहीं किया —'
                                : lang === 'mr'
                                ? '— जुळवलेले नाही —'
                                : '— Not mapped —'}
                            </option>
                            {csvPreview.headers.map((h, idx) => (
                              <option key={`${h}-${idx}`} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3: Validation Summary & Header Errors */}
              {csvPreview && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div className="border border-slate-200 rounded p-2 bg-white">
                      <div className="text-[10px] uppercase text-slate-500">
                        {lang === 'hi'
                          ? 'कुल पंक्तियाँ'
                          : lang === 'mr'
                          ? 'एकूण ओळी'
                          : 'Total Rows'}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {csvPreview.totalDataRows}
                      </div>
                    </div>
                    <div className="border border-emerald-200 rounded p-2 bg-emerald-50/70">
                      <div className="text-[10px] uppercase text-emerald-800">
                        {lang === 'hi' ? 'मान्य' : lang === 'mr' ? 'वैध' : 'Valid'}
                      </div>
                      <div className="font-mono font-bold text-emerald-900 text-sm">
                        {csvPreview.validRowCount}
                      </div>
                    </div>
                    <div className="border border-amber-200 rounded p-2 bg-[#FEF9EE]">
                      <div className="text-[10px] uppercase text-amber-800">
                        {lang === 'hi' ? 'चेतावनियाँ' : lang === 'mr' ? 'इशारे' : 'Warnings'}
                      </div>
                      <div className="font-mono font-bold text-amber-900 text-sm">
                        {csvPreview.warningRowCount}
                      </div>
                    </div>
                    <div className="border border-rose-200 rounded p-2 bg-rose-50">
                      <div className="text-[10px] uppercase text-rose-800">
                        {lang === 'hi'
                          ? 'अमान्य (अवरोधक)'
                          : lang === 'mr'
                          ? 'अवैध (अडवणारे)'
                          : 'Invalid (Blocking)'}
                      </div>
                      <div className="font-mono font-bold text-rose-900 text-sm">
                        {csvPreview.invalidRowCount}
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded p-2 bg-slate-50">
                      <div className="text-[10px] uppercase text-slate-600">
                        {lang === 'hi' ? 'डुप्लिकेट' : lang === 'mr' ? 'दुहेरी' : 'Duplicates'}
                      </div>
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        {csvPreview.duplicateRowCount}
                      </div>
                    </div>
                  </div>

                  {csvPreview.headerErrors.length > 0 && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-900 space-y-1">
                      <div className="font-bold">
                        {lang === 'hi'
                          ? 'गंभीर प्रारूप / मैपिंग त्रुटियाँ:'
                          : lang === 'mr'
                          ? 'गंभीर स्वरूप / जुळणी त्रुटी:'
                          : 'Critical Format / Mapping Errors:'}
                      </div>
                      {csvPreview.headerErrors.map((err, i) => (
                        <div key={i}>• {err}</div>
                      ))}
                    </div>
                  )}

                  {/* Row-Level File Preview & Error Table */}
                  {csvPreview.rowResults.length > 0 && (
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                        <span>
                          {lang === 'hi'
                            ? `पंक्ति-स्तरीय सत्यापन प्रीव्यू (${csvPreview.rowResults.length} पंक्तियाँ)`
                            : lang === 'mr'
                            ? `ओळ-स्तरीय पडताळणी पूर्वावलोकन (${csvPreview.rowResults.length} ओळी)`
                            : `Row-Level Validation Preview (${csvPreview.rowResults.length} rows)`}
                        </span>
                        {csvPreview.invalidRowCount > 0 && (
                          <span className="text-rose-800">
                            {lang === 'hi'
                              ? `सभी ${csvPreview.invalidRowCount} अमान्य पंक्तियाँ ठीक होने तक आयात अवरुद्ध`
                              : lang === 'mr'
                              ? `सर्व ${csvPreview.invalidRowCount} अवैध ओळी दुरुस्त होईपर्यंत आयात अवरोधित`
                              : `Import blocked until all ${csvPreview.invalidRowCount} invalid row(s) are fixed`}
                          </span>
                        )}
                      </div>
                      <div className="max-h-56 overflow-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead className="bg-[#FAF8F3] border-b border-slate-200 sticky top-0">
                            <tr>
                              <th className="py-1.5 px-2">
                                {lang === 'hi' ? 'पंक्ति' : lang === 'mr' ? 'ओळ' : 'Line'}
                              </th>
                              <th className="py-1.5 px-2">{t('colStatus')}</th>
                              <th className="py-1.5 px-2">
                                {t('colStrainId')} / {t('colRole')}
                              </th>
                              <th className="py-1.5 px-2 text-right">{t('colConc')}</th>
                              <th className="py-1.5 px-2">{t('colRep')}</th>
                              <th className="py-1.5 px-2 text-right">
                                {t('colDilution')} / {t('colVol')}
                              </th>
                              <th className="py-1.5 px-2 text-right">{t('colColonies')}</th>
                              <th className="py-1.5 px-2">
                                {lang === 'hi'
                                  ? 'पंक्ति जाँच'
                                  : lang === 'mr'
                                  ? 'ओळ तपासणी'
                                  : 'Row Diagnostics'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {csvPreview.rowResults.map((rowRes) => (
                              <tr
                                key={rowRes.lineNumber}
                                className={
                                  rowRes.status === 'ERROR'
                                    ? 'bg-rose-50/80'
                                    : rowRes.status === 'WARNING'
                                    ? 'bg-[#FEF9EE]'
                                    : 'bg-white'
                                }
                              >
                                <td className="py-1.5 px-2 font-mono">{rowRes.lineNumber}</td>
                                <td className="py-1.5 px-2 font-bold whitespace-nowrap">
                                  {rowRes.status === 'ERROR' ? (
                                    <span className="text-rose-800">
                                      {lang === 'hi' || lang === 'mr' ? 'गंभीर' : 'CRITICAL'}
                                    </span>
                                  ) : rowRes.status === 'WARNING' ? (
                                    <span className="text-amber-800">
                                      {lang === 'hi'
                                        ? 'चेतावनी'
                                        : lang === 'mr'
                                        ? 'इशारा'
                                        : 'WARNING'}
                                    </span>
                                  ) : (
                                    <span className="text-emerald-800">
                                      {lang === 'hi'
                                        ? 'मान्य'
                                        : lang === 'mr'
                                        ? 'वैध'
                                        : 'VALID'}
                                    </span>
                                  )}
                                </td>
                                <td className="py-1.5 px-2 font-mono">
                                  {rowRes.parsedRow
                                    ? `${rowRes.parsedRow.strainId} (${rowRes.parsedRow.strainRole})`
                                    : rowRes.rawCells.slice(0, 2).join(' / ')}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono">
                                  {rowRes.parsedRow?.vancomycinConcentrationMgL ?? '—'}
                                </td>
                                <td className="py-1.5 px-2 font-mono">
                                  {rowRes.parsedRow?.replicateId ?? '—'}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono">
                                  {rowRes.parsedRow
                                    ? `${rowRes.parsedRow.dilutionFraction} / ${rowRes.parsedRow.platedVolumeMl}`
                                    : '—'}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono">
                                  {rowRes.parsedRow?.colonyCount ?? '—'}
                                </td>
                                <td className="py-1.5 px-2">
                                  {rowRes.errors.length > 0 && (
                                    <div className="text-rose-800 font-medium">
                                      {rowRes.errors.join(' ')}
                                    </div>
                                  )}
                                  {rowRes.warnings.length > 0 && (
                                    <div className="text-amber-900">
                                      {rowRes.warnings.join(' ')}
                                    </div>
                                  )}
                                  {rowRes.errors.length === 0 && rowRes.warnings.length === 0 && (
                                    <span className="text-slate-500">
                                      {lang === 'hi' ? 'ठीक' : lang === 'mr' ? 'ठीक' : 'OK'}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Explicit Confirmation Before Importing */}
                  {csvPreview.canImport && (
                    <label className="flex items-start gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-950 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={csvConfirmed}
                        onChange={(e) => setCsvConfirmed(e.target.checked)}
                        className="mt-0.5 accent-[#0B5D1E]"
                      />
                      <span>
                        {lang === 'hi' ? (
                          <>
                            मैंने ऊपर दी गई कॉलम मैपिंग, पंक्ति प्रीव्यू और चेतावनियों की पुष्टि कर ली है और{' '}
                            <strong className="font-mono">{experiment.runId}</strong> में{' '}
                            <strong>{csvPreview.validRowCount} सत्यापित पंक्ति(याँ)</strong>{' '}
                            {csvImportMode === 'append' ? 'जोड़ने' : 'आयात करने'} की पुष्टि करता/करती हूँ।
                          </>
                        ) : lang === 'mr' ? (
                          <>
                            मी वरील स्तंभ जुळणी, ओळ पूर्वावलोकन आणि इशारे तपासले आहेत आणि{' '}
                            <strong className="font-mono">{experiment.runId}</strong> मध्ये{' '}
                            <strong>{csvPreview.validRowCount} पडताळलेल्या ओळी</strong>{' '}
                            {csvImportMode === 'append' ? 'जोडण्यास' : 'आयात करण्यास'} पुष्टी देतो.
                          </>
                        ) : (
                          <>
                            I have verified the column mapping, row-level preview, and any warnings
                            above, and confirm{' '}
                            <strong>
                              {csvImportMode === 'append' ? 'appending' : 'importing'}{' '}
                              {csvPreview.validRowCount} validated row(s)
                            </strong>{' '}
                            into <strong className="font-mono">{experiment.runId}</strong>.
                          </>
                        )}
                      </span>
                    </label>
                  )}
                </div>
              )}

              {csvErrors.length > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-800 space-y-1">
                  {csvErrors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCsvModalOpen(false)}
                  className="px-4 py-2 font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
                >
                  {t('modalCancel')}
                </button>
                <button
                  type="button"
                  disabled={!csvPreview?.canImport || !csvConfirmed}
                  onClick={handleImportCsvApply}
                  className="px-4 py-2 font-semibold text-white bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-45 rounded cursor-pointer"
                >
                  {lang === 'hi'
                    ? 'पुष्टि करें और आयात करें'
                    : lang === 'mr'
                    ? 'पुष्टी करा व आयात करा'
                    : 'Confirm & Import'}{' '}
                  {csvPreview?.canImport
                    ? `(${csvPreview.validRowCount} ${lang === 'hi' ? 'पंक्तियाँ' : lang === 'mr' ? 'ओळी' : 'rows'})`
                    : ''}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
