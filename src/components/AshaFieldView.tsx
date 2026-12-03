import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  Handshake,
  PlusCircle,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText, type SiteTranslationBundle } from '../lib/siteTranslations.ts';
import {
  loadOfflineDispatchQueue,
  saveOfflineDispatchQueue,
  type OfflineDispatchDraft,
} from '../lib/offlineQueueDb.ts';
import { playLocalizedAudio, stopLocalizedAudio } from '../lib/speechAudio.ts';
import type {
  AuthUser,
  ColdChainEvidenceType,
  ColdChainMethod,
  DispatchJourneyDetail,
  FieldSampleDispatch,
  SampleJourneyStage,
  TribalOutreachOverview,
} from '../types/hvisa.ts';
import { ColdChainEvidenceBadge, SampleJourneyModal } from './SampleJourneyModal.tsx';

interface AshaFieldViewProps {
  currentUser: AuthUser;
  onOpenHealthCards: () => void;
}

type FieldTask = 'register' | 'handover' | 'track' | 'offline';

function plainStatusSummary(
  stage: SampleJourneyStage,
  plainStatus: SiteTranslationBundle['ashaField']['plainStatus']
): {
  stepIndex: number;
  label: string;
  tone: 'neutral' | 'amber' | 'green' | 'red';
} {
  switch (stage) {
    case 'SAMPLE_COLLECTED':
      return { stepIndex: 1, label: plainStatus.collected, tone: 'amber' };
    case 'REGISTERED_AT_PHC':
    case 'PREPARED_FOR_DISPATCH':
      return { stepIndex: 2, label: plainStatus.atPhc, tone: 'amber' };
    case 'DISPATCHED':
    case 'IN_TRANSIT':
      return { stepIndex: 3, label: plainStatus.inTransit, tone: 'neutral' };
    case 'RECEIVED_AT_LAB':
    case 'SAMPLE_ACCEPTED':
    case 'PROCESSING_STARTED':
      return { stepIndex: 4, label: plainStatus.receivedLab, tone: 'green' };
    case 'ANALYSIS_COMPLETED':
      return { stepIndex: 5, label: plainStatus.completed, tone: 'green' };
    case 'SAMPLE_REJECTED':
      return { stepIndex: 4, label: plainStatus.rejected, tone: 'red' };
  }
}

function generateSuggestedSampleCode(clusterCode?: string): string {
  const prefix = (clusterCode || 'FLD').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase() || 'FLD';
  const suffix = String(Math.floor(100 + Math.random() * 900));
  return `SMP-${prefix}-${suffix}`;
}

const ASHA_VOICE_INSTRUCTIONS = {
  register: {
    en: 'Register a collected village sample. Enter the anonymous sample code, select your Primary Health Centre and village name, tap the sample type, check the ice box, and tap Save to show the QR label. Never write patient names.',
    hi: 'एकत्रित गांव के सैंपल को दर्ज करें। गुप्त सैंपल कोड लिखें, अपना पीएचसी और गांव चुनें, सैंपल का प्रकार चुनें, आइस बॉक्स जांचें और क्यूआर कोड देखने के लिए सेव दबाएं। रोगी का नाम कभी न लिखें।',
    mr: 'गोळा केलेला नमुना नोंदवा. सांकेतिक नमुना कोड टाका, प्राथमिक आरोग्य केंद्र व गावाचे नाव निवडा, नमुन्याचा प्रकार निवडा, आइस-बॉक्स तपासा आणि क्यूआर कोड पाहण्यासाठी सेव्ह करा. रुग्णाचे नाव कधीही लिहू नका.',
  },
  handover: {
    en: 'When you drop off a collected sample at the Primary Health Centre or hand it to the courier, tap Handed Over at PHC or Sent to Lab Courier to update its timeline.',
    hi: 'जब आप सैंपल प्राथमिक स्वास्थ्य केंद्र में सौंपें या कूरियर को दें, तो स्थिति अपडेट करने के लिए पीएचसी में सौंपा या लैब कूरियर को भेजा बटन दबाएं।',
    mr: 'नमुना प्राथमिक आरोग्य केंद्रात किंवा कुरिअरकडे देताना, स्थिती नोंदवण्यासाठी पीएचसीला सुपूर्द किंवा प्रयोगशाळेकडे रवाना बटण दाबा.',
  },
};

export function AshaFieldView({ currentUser, onOpenHealthCards }: AshaFieldViewProps) {
  const { lang, t } = useI18n();
  const st = getSiteText(lang);
  const af = st.ashaField;
  const [task, setTask] = useState<FieldTask>('register');
  const [speakingGuide, setSpeakingGuide] = useState(false);
  const [audioSourceLabel, setAudioSourceLabel] = useState<string | null>(null);
  const [audioWarning, setAudioWarning] = useState<string | null>(null);
  const [overview, setOverview] = useState<TribalOutreachOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Offline & IndexedDB Queue state
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOffline] = useState(false);
  const isOnline = browserOnline && !simulateOffline;
  const [offlineQueue, setOfflineQueue] = useState<OfflineDispatchDraft[]>([]);
  const [queueBackend, setQueueBackend] = useState<'indexeddb' | 'localstorage'>('indexeddb');
  const [syncing, setSyncing] = useState(false);

  // Simple Registration Form state
  const [sampleCode, setSampleCode] = useState(() => generateSuggestedSampleCode('FLD'));
  const [clusterId, setClusterId] = useState('');
  const [villageName, setVillageName] = useState('');
  const [sampleType, setSampleType] = useState('Wound swab');
  const [coldChainMethod, setColdChainMethod] = useState<ColdChainMethod>('ICE_BOX_2_8C');
  const [coldChainEvidence, setColdChainEvidence] =
    useState<ColdChainEvidenceType>('MANUAL_CONFIRMATION');
  const [recordedTempC, setRecordedTempC] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Handover & Track state
  const [handoverBusyId, setHandoverBusyId] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [activeJourney, setActiveJourney] = useState<DispatchJourneyDetail | null>(null);

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadOfflineDispatchQueue().then(({ items, storageBackend }) => {
      if (!active) return;
      setOfflineQueue(items);
      setQueueBackend(storageBackend === 'indexeddb' ? 'indexeddb' : 'localstorage');
    });
    return () => {
      active = false;
    };
  }, []);

  const persistQueue = useCallback(async (items: OfflineDispatchDraft[]) => {
    setOfflineQueue(items);
    await saveOfflineDispatchQueue(items);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTribalOverview(currentUser.role);
      setOverview(data);
      if (data.clusters.length > 0 && !clusterId) {
        setClusterId(data.clusters[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load field records');
    } finally {
      setLoading(false);
    }
  }, [currentUser.role, clusterId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSyncQueue = useCallback(async () => {
    if (!isOnline || offlineQueue.length === 0 || syncing) return;
    const syncable = offlineQueue.filter((q) => q.syncStatus !== 'CONFLICT');
    if (syncable.length === 0) return;

    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const result = await api.bulkSyncFieldDispatches(
        currentUser.role,
        syncable.map((q) => ({
          sampleCode: q.sampleCode,
          sampleType: q.sampleType,
          clusterId: q.clusterId,
          villageName: q.villageName,
          chwId: q.chwId,
          collectedAt: q.collectedAt,
          coldChainMethod: q.coldChainMethod,
          transitHours: q.transitHours,
          coldChainIntact: q.coldChainIntact,
          coldChainEvidenceType: q.coldChainEvidenceType,
          recordedTemperatureC: q.recordedTemperatureC,
          sensorDeviceId: q.sensorDeviceId,
          initialStage: q.initialStage,
          notes: q.notes,
        }))
      );

      const conflictByCode = new Map(
        result.conflicts.map((c) => [c.sampleCode.toUpperCase(), c])
      );
      const failedByCode = new Map(
        result.failedItems.map((f) => [f.sampleCode.toUpperCase(), f])
      );

      const remaining: OfflineDispatchDraft[] = [];
      for (const item of offlineQueue) {
        const key = item.sampleCode.trim().toUpperCase();
        if (item.syncStatus === 'CONFLICT') {
          remaining.push(item);
          continue;
        }
        const conflict = conflictByCode.get(key);
        if (conflict) {
          remaining.push({
            ...item,
            syncStatus: 'CONFLICT',
            errorMessage: conflict.reason,
            conflictServerRecord: conflict.serverRecord,
            retryCount: item.retryCount + 1,
          });
          continue;
        }
        const failed = failedByCode.get(key);
        if (failed) {
          remaining.push({
            ...item,
            syncStatus: 'FAILED',
            errorMessage: failed.error,
            retryCount: item.retryCount + 1,
          });
        }
      }

      await persistQueue(remaining);
      const parts: string[] = [];
      if (result.syncedCount > 0) {
        parts.push(
          lang === 'hi'
            ? `${result.syncedCount} सर्वर पर सहेजे गए`
            : lang === 'mr'
            ? `${result.syncedCount} सर्व्हरवर जतन झाले`
            : `${result.syncedCount} saved to server`
        );
      }
      if (result.skippedCodes.length > 0) {
        parts.push(
          lang === 'hi'
            ? `${result.skippedCodes.length} पहले से सिंक हैं`
            : lang === 'mr'
            ? `${result.skippedCodes.length} आधीच सिंक आहेत`
            : `${result.skippedCodes.length} already synced`
        );
      }
      if (result.conflicts.length > 0) {
        parts.push(
          lang === 'hi'
            ? `${result.conflicts.length} जांच आवश्यक`
            : lang === 'mr'
            ? `${result.conflicts.length} तपासणी आवश्यक`
            : `${result.conflicts.length} need review`
        );
      }
      if (parts.length > 0) {
        const prefix =
          lang === 'hi' ? 'ऑफ़लाइन सिंक:' : lang === 'mr' ? 'ऑफलाइन सिंक:' : 'Offline sync:';
        setNotice(`${prefix} ${parts.join(' · ')}.`);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : af.offlineEmpty);
    } finally {
      setSyncing(false);
    }
  }, [isOnline, offlineQueue, syncing, currentUser.role, persistQueue, loadData, lang, af.offlineEmpty]);

  // Auto-sync pending items when connectivity returns
  useEffect(() => {
    if (isOnline && offlineQueue.some((q) => q.syncStatus === 'PENDING') && !syncing) {
      handleSyncQueue();
    }
  }, [isOnline, offlineQueue, syncing, handleSyncQueue]);

  const handleRegisterSample = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanCode = sampleCode.trim().toUpperCase();
    const cleanVillage = villageName.trim();
    const chosenCluster = clusterId || overview?.clusters[0]?.id || '';
    if (!cleanCode || !cleanVillage || !chosenCluster) {
      setError(af.missingRequiredError);
      return;
    }

    const parsedTemp =
      recordedTempC.trim() !== '' && Number.isFinite(Number(recordedTempC))
        ? Number(recordedTempC)
        : null;
    const isIntact = coldChainEvidence !== 'TEMPERATURE_EXCURSION';

    if (!isOnline) {
      const draft: OfflineDispatchDraft = {
        localId: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sampleCode: cleanCode,
        sampleType,
        clusterId: chosenCluster,
        experimentId: null,
        villageName: cleanVillage,
        chwId: currentUser.username,
        collectedAt: new Date().toISOString(),
        coldChainMethod,
        transitHours: 2,
        coldChainIntact: isIntact,
        coldChainEvidenceType: coldChainEvidence,
        recordedTemperatureC: parsedTemp,
        sensorDeviceId: '',
        initialStage: 'SAMPLE_COLLECTED',
        notes: notes.trim(),
        queuedAt: new Date().toISOString(),
        syncStatus: 'PENDING',
        retryCount: 0,
      };
      await persistQueue([draft, ...offlineQueue]);
      setNotice(af.savedOfflineNotice(cleanCode));
      setSampleCode(generateSuggestedSampleCode('FLD'));
      setVillageName('');
      setRecordedTempC('');
      setNotes('');
      setTask('offline');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createFieldDispatch(currentUser.role, {
        sampleCode: cleanCode,
        sampleType,
        clusterId: chosenCluster,
        villageName: cleanVillage,
        chwId: currentUser.username,
        coldChainMethod,
        transitHours: 2,
        coldChainIntact: isIntact,
        coldChainEvidenceType: coldChainEvidence,
        recordedTemperatureC: parsedTemp,
        sensorDeviceId: '',
        initialStage: 'SAMPLE_COLLECTED',
        notes: notes.trim(),
      });
      setNotice(af.registeredOnlineNotice(created.sampleCode, created.qrToken));
      setSampleCode(generateSuggestedSampleCode('FLD'));
      setVillageName('');
      setRecordedTempC('');
      setNotes('');
      await loadData();
      const journey = await api.getDispatchJourney(created.id);
      setActiveJourney(journey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save sample');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhcHandover = async (
    sample: FieldSampleDispatch,
    nextStage: 'REGISTERED_AT_PHC' | 'DISPATCHED'
  ) => {
    setHandoverBusyId(sample.id);
    setError(null);
    setNotice(null);
    try {
      await api.recordJourneyEvent(sample.id, {
        stage: nextStage,
        location: sample.clusterName || sample.villageName,
        notes:
          nextStage === 'REGISTERED_AT_PHC'
            ? 'Handed over by ASHA/CHW worker at Primary Health Centre.'
            : 'Handed over to transport courier for referral laboratory.',
      });
      setNotice(
        nextStage === 'REGISTERED_AT_PHC'
          ? af.markedPhcNotice(sample.sampleCode)
          : af.markedDispatchedNotice(sample.sampleCode)
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update handover step');
    } finally {
      setHandoverBusyId(null);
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
      setError(err instanceof Error ? err.message : `Sample "${clean}" not found.`);
    } finally {
      setLookingUp(false);
    }
  };

  const handleOpenJourney = async (dispatchId: string) => {
    setError(null);
    try {
      const detail = await api.getDispatchJourney(dispatchId);
      setActiveJourney(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open sample journey');
    }
  };

  const handoverSamples = useMemo(
    () =>
      (overview?.dispatches ?? []).filter(
        (d) =>
          d.currentStage === 'SAMPLE_COLLECTED' ||
          d.currentStage === 'REGISTERED_AT_PHC' ||
          d.currentStage === 'PREPARED_FOR_DISPATCH'
      ),
    [overview?.dispatches]
  );

  const selectedClusterCode = useMemo(
    () => overview?.clusters.find((c) => c.id === clusterId)?.clusterCode,
    [overview?.clusters, clusterId]
  );

  useEffect(() => {
    stopLocalizedAudio();
    setSpeakingGuide(false);
    setAudioSourceLabel(null);
    setAudioWarning(null);
    return () => {
      stopLocalizedAudio();
    };
  }, [lang, task]);

  const handleListenFieldGuide = async () => {
    setAudioWarning(null);
    setAudioSourceLabel(null);
    if (speakingGuide) {
      stopLocalizedAudio();
      setSpeakingGuide(false);
      return;
    }
    const mode = task === 'handover' ? 'handover' : 'register';
    const script = ASHA_VOICE_INSTRUCTIONS[mode][lang] ?? ASHA_VOICE_INSTRUCTIONS[mode].en;
    const recordedKey =
      mode === 'handover' ? 'asha_phc_handover' : 'asha_sample_registration';

    const result = await playLocalizedAudio({
      text: script,
      lang,
      recordedKey,
      rate: 0.9,
      onStart: (source, detail) => {
        setSpeakingGuide(true);
        setAudioSourceLabel(
          source === 'RECORDED_AUDIO'
            ? `${af.recordedAudioSource} (${detail})`
            : source === 'CLOUD_TTS'
            ? detail
            : `${af.nativeVoiceSource} (${detail})`
        );
      },
      onEnd: () => {
        setSpeakingGuide(false);
        setAudioSourceLabel(null);
      },
      onError: (msg) => {
        setSpeakingGuide(false);
        setAudioSourceLabel(null);
        setAudioWarning(msg);
      },
    });
    if (!result.ok) {
      setSpeakingGuide(false);
      setAudioSourceLabel(null);
      setAudioWarning(result.message);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Simple, Reassuring Field Header */}
      <div className="bg-white border border-[#DDE3EA] rounded-[6px] p-5 space-y-3 gov-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#0F5A4B]">
              {lang === 'mr'
                ? 'आशा / समुदाय आरोग्य सेवक कार्यस्थळ'
                : lang === 'hi'
                ? 'आशा / सामुदायिक स्वास्थ्य कार्यकर्ता कार्यस्थल'
                : 'ASHA / Community Health Worker Field Desk'}
            </div>
            <h1 className="text-2xl font-bold text-[#222B33] mt-0.5">
              {lang === 'mr' ? 'नमस्कार,' : lang === 'hi' ? 'नमस्ते,' : 'Namaste,'}{' '}
              {currentUser.displayName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {lang === 'mr'
                ? 'गावातील नमुने नोंदवा, पीएचसीला सुपूर्द करा, नमुन्याची स्थिती पहा किंवा नेटवर्क नसताना ऑफलाइन जतन करा.'
                : lang === 'hi'
                ? 'गांव के सैंपल दर्ज करें, पीएचसी को सौंपें, सैंपल की स्थिति जांचें या नेटवर्क न होने पर ऑफलाइन सहेजें।'
                : 'Register village samples, hand them over at the PHC, check sample progress, or save entries offline when mobile network is weak.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={speakingGuide}
              aria-label={speakingGuide ? t('stopAudioBtn') : t('listenAudioBtn')}
              onClick={handleListenFieldGuide}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold border border-[#0F5A4B] bg-[#EEF7F5] hover:bg-[#ddf0ec] text-[#0F5A4B] rounded-[6px] cursor-pointer"
            >
              {speakingGuide ? (
                <VolumeX className="w-4 h-4 text-rose-700" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              <span>
                {speakingGuide
                  ? t('stopAudioBtn')
                  : lang === 'mr'
                  ? 'सूचना ऐका (मराठी)'
                  : lang === 'hi'
                  ? 'निर्देश सुनें (हिन्दी)'
                  : 'Listen to Instructions'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSimulateOffline((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold rounded-[6px] border cursor-pointer ${
                isOnline
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-amber-50 border-amber-400 text-amber-950'
              }`}
            >
              {isOnline ? <Wifi className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
              <span>{isOnline ? af.onlineBtn : af.offlineBtn}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHealthCards}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold border border-slate-300 text-slate-800 bg-white hover:bg-slate-50 rounded-[6px] cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#0F5A4B]" />
              <span>{t('tabCardsAudio')}</span>
            </button>
          </div>
        </div>

        {audioSourceLabel && (
          <div
            role="status"
            aria-live="polite"
            className="px-3.5 py-2 bg-[#ECFDF3] border border-emerald-200 text-emerald-950 text-xs rounded-md font-medium"
          >
            {af.activeAudioSource} <span className="font-mono">{audioSourceLabel}</span>
          </div>
        )}

        {audioWarning && (
          <div
            role="alert"
            aria-live="polite"
            className="px-3.5 py-2.5 bg-[#FEF3F2] border border-rose-300 text-[#B42318] text-xs rounded-md leading-relaxed"
          >
            {audioWarning}
          </div>
        )}
      </div>

      {/* 4 Big Tap-Friendly Task Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="tablist" aria-label={af.taskListAria}>
        <button
          type="button"
          role="tab"
          aria-selected={task === 'register'}
          onClick={() => setTask('register')}
          className={`p-4 rounded-[6px] border text-left transition-colors cursor-pointer space-y-1.5 ${
            task === 'register'
              ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
              : 'bg-white border-[#DDE3EA] text-[#222B33] hover:bg-[#FAF8F3]'
          }`}
        >
          <PlusCircle className="w-6 h-6" />
          <div className="text-sm font-bold">{af.tabRegisterTitle}</div>
          <div className={`text-[11px] ${task === 'register' ? 'text-white/85' : 'text-slate-600'}`}>
            {af.tabRegisterSub}
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={task === 'handover'}
          onClick={() => setTask('handover')}
          className={`p-4 rounded-[6px] border text-left transition-colors cursor-pointer space-y-1.5 ${
            task === 'handover'
              ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
              : 'bg-white border-[#DDE3EA] text-[#222B33] hover:bg-[#FAF8F3]'
          }`}
        >
          <Handshake className="w-6 h-6" />
          <div className="text-sm font-bold">{af.tabHandoverTitle(handoverSamples.length)}</div>
          <div className={`text-[11px] ${task === 'handover' ? 'text-white/85' : 'text-slate-600'}`}>
            {af.tabHandoverSub}
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={task === 'track'}
          onClick={() => setTask('track')}
          className={`p-4 rounded-[6px] border text-left transition-colors cursor-pointer space-y-1.5 ${
            task === 'track'
              ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
              : 'bg-white border-[#DDE3EA] text-[#222B33] hover:bg-[#FAF8F3]'
          }`}
        >
          <QrCode className="w-6 h-6" />
          <div className="text-sm font-bold">{af.tabTrackTitle(overview?.dispatches.length ?? 0)}</div>
          <div className={`text-[11px] ${task === 'track' ? 'text-white/85' : 'text-slate-600'}`}>
            {af.tabTrackSub}
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={task === 'offline'}
          onClick={() => setTask('offline')}
          className={`p-4 rounded-[6px] border text-left transition-colors cursor-pointer space-y-1.5 ${
            task === 'offline'
              ? 'bg-[#B26A00] border-[#B26A00] text-white'
              : 'bg-white border-[#DDE3EA] text-[#222B33] hover:bg-[#FAF8F3]'
          }`}
        >
          <CloudOff className="w-6 h-6" />
          <div className="text-sm font-bold">{af.tabOfflineTitle(offlineQueue.length)}</div>
          <div className={`text-[11px] ${task === 'offline' ? 'text-white/85' : 'text-slate-600'}`}>
            {af.tabOfflineSub(
              queueBackend === 'indexeddb'
                ? 'IndexedDB'
                : lang === 'hi'
                ? 'लोकल'
                : lang === 'mr'
                ? 'स्थानिक'
                : 'Local'
            )}
          </div>
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 bg-rose-50 border border-rose-300 text-rose-900 text-sm rounded-[6px]">
          {error}
        </div>
      )}
      {notice && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm rounded-[6px]">
          {notice}
        </div>
      )}

      {/* TASK 1: Simple Field Sample Registration */}
      {task === 'register' && (
        <form
          onSubmit={handleRegisterSample}
          className="bg-white border border-[#DDE3EA] rounded-[6px] p-6 space-y-5 gov-card"
        >
          <div>
            <h2 className="text-lg font-bold text-[#222B33]">{af.formTitle}</h2>
            <p className="text-xs text-slate-600 mt-0.5">{af.formSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#222B33] mb-1.5">
                {af.sampleIdLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={sampleCode}
                  onChange={(e) => setSampleCode(e.target.value)}
                  className="flex-1 font-mono text-base border border-slate-300 rounded-[6px] px-3 py-3 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                />
                <button
                  type="button"
                  onClick={() => setSampleCode(generateSuggestedSampleCode(selectedClusterCode))}
                  title={af.newIdTitle}
                  className="px-3 py-2 text-xs font-bold border border-slate-300 bg-slate-50 hover:bg-slate-100 rounded-[6px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#0F5A4B]" />
                  <span>{af.newIdBtn}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#222B33] mb-1.5">
                {af.phcLabel}
              </label>
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-[6px] px-3 py-3 bg-white"
              >
                {(overview?.clusters ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.district})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#222B33] mb-1.5">
              {af.villageLabel}
            </label>
            <input
              type="text"
              required
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              placeholder={af.villagePlaceholder}
              className="w-full text-base border border-slate-300 rounded-[6px] px-3.5 py-3 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#222B33] mb-2">
              {af.sampleTypeLabel}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {af.sampleTypes.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSampleType(opt.value)}
                  className={`py-3.5 px-3 text-sm font-bold rounded-[6px] border cursor-pointer transition-colors ${
                    sampleType === opt.value
                      ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
                      : 'bg-white border-slate-300 text-[#222B33] hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-[6px] bg-[#FAF8F3] border border-[#E6E2D8] space-y-3">
            <div className="text-sm font-bold text-[#222B33]">{af.coldBoxTitle}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'MANUAL_CONFIRMATION', label: af.coldBoxOptions.MANUAL_CONFIRMATION },
                  { id: 'MISSING_EVIDENCE', label: af.coldBoxOptions.MISSING_EVIDENCE },
                  { id: 'TEMPERATURE_EXCURSION', label: af.coldBoxOptions.TEMPERATURE_EXCURSION },
                ] as Array<{ id: ColdChainEvidenceType; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColdChainEvidence(opt.id)}
                  className={`py-3 px-3 text-xs font-bold rounded-[6px] border text-left cursor-pointer ${
                    coldChainEvidence === opt.id
                      ? opt.id === 'TEMPERATURE_EXCURSION'
                        ? 'bg-rose-700 border-rose-700 text-white'
                        : opt.id === 'MISSING_EVIDENCE'
                        ? 'bg-amber-700 border-amber-700 text-white'
                        : 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
                      : 'bg-white border-slate-300 text-[#222B33]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {af.carrierBoxLabel}
                </label>
                <select
                  value={coldChainMethod}
                  onChange={(e) => setColdChainMethod(e.target.value as ColdChainMethod)}
                  className="w-full text-sm border border-slate-300 rounded-[6px] px-3 py-2.5 bg-white"
                >
                  <option value="ICE_BOX_2_8C">{af.carrierOptions.ICE_BOX_2_8C}</option>
                  <option value="PORTABLE_INCUBATOR">{af.carrierOptions.PORTABLE_INCUBATOR}</option>
                  <option value="AMBIENT_CARRIER">{af.carrierOptions.AMBIENT_CARRIER}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {af.tempInputLabel}
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={recordedTempC}
                  onChange={(e) => setRecordedTempC(e.target.value)}
                  placeholder={af.tempPlaceholder}
                  className="w-full font-mono text-sm border border-slate-300 rounded-[6px] px-3 py-2.5 bg-white"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#222B33] mb-1">
              {af.noteLabel}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={af.notePlaceholder}
              className="w-full text-sm border border-slate-300 rounded-[6px] px-3.5 py-3"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-4 px-5 text-base font-bold text-white rounded-[6px] disabled:opacity-50 cursor-pointer ${
              isOnline ? 'bg-[#0F5A4B] hover:bg-[#0B463A]' : 'bg-[#B26A00] hover:bg-[#935700]'
            }`}
          >
            {!isOnline
              ? af.submitOfflineBtn
              : submitting
              ? af.submitSavingBtn
              : af.submitOnlineBtn}
          </button>
        </form>
      )}

      {/* TASK 2: Simple One-Tap PHC Handover */}
      {task === 'handover' && (
        <section className="bg-white border border-[#DDE3EA] rounded-[6px] p-6 space-y-4 gov-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#222B33]">{af.handoverTitle}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{af.handoverSub}</p>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 rounded cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{st.common.refresh}</span>
            </button>
          </div>

          {handoverSamples.length === 0 ? (
            <div className="p-6 text-center bg-emerald-50/60 border border-emerald-200 rounded-[6px] space-y-1">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 mx-auto" />
              <div className="text-sm font-bold text-emerald-950">{af.handoverEmptyTitle}</div>
              <p className="text-xs text-emerald-900">{af.handoverEmptySub}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {handoverSamples.map((s) => (
                <div
                  key={s.id}
                  className="p-4 border border-[#DDE3EA] rounded-[6px] flex flex-wrap items-center justify-between gap-3 bg-[#FAF8F3]"
                >
                  <div className="space-y-1">
                    <div className="font-mono text-base font-bold text-[#222B33]">
                      {s.sampleCode}
                    </div>
                    <div className="text-xs text-slate-700">
                      {s.villageName} · {s.sampleType || '—'} · PHC: {s.clusterName}
                    </div>
                    <ColdChainEvidenceBadge
                      evidenceType={s.coldChainEvidenceType}
                      recordedTemperatureC={s.recordedTemperatureC}
                      sensorDeviceId={s.sensorDeviceId}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {s.currentStage === 'SAMPLE_COLLECTED' && (
                      <button
                        type="button"
                        disabled={!isOnline || handoverBusyId === s.id}
                        onClick={() => handlePhcHandover(s, 'REGISTERED_AT_PHC')}
                        className="px-4 py-2.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded-[6px] cursor-pointer"
                      >
                        {af.handedOverPhcBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!isOnline || handoverBusyId === s.id}
                      onClick={() => handlePhcHandover(s, 'DISPATCHED')}
                      className="px-4 py-2.5 text-xs font-bold bg-[#1F2933] hover:bg-slate-800 disabled:opacity-50 text-white rounded-[6px] cursor-pointer"
                    >
                      {af.sentToCourierBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenJourney(s.id)}
                      className="px-3 py-2.5 text-xs font-bold border border-slate-300 bg-white rounded-[6px] cursor-pointer"
                    >
                      {af.showQrBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TASK 3: Plain-Language Sample Status Tracking */}
      {task === 'track' && (
        <section className="bg-white border border-[#DDE3EA] rounded-[6px] p-6 space-y-5 gov-card">
          <form onSubmit={handleLookup} className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <QrCode className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder={af.trackPlaceholder}
                className="w-full font-mono text-sm border border-slate-300 rounded-[6px] pl-9 pr-3 py-3"
              />
            </div>
            <button
              type="submit"
              disabled={!isOnline || lookingUp || !lookupCode.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded-[6px] cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{lookingUp ? af.findingBtn : af.findSampleBtn}</span>
            </button>
          </form>

          <div className="space-y-3">
            {(overview?.dispatches ?? []).map((s) => {
              const status = plainStatusSummary(s.currentStage, af.plainStatus);
              return (
                <div
                  key={s.id}
                  className="p-4 border border-[#DDE3EA] rounded-[6px] space-y-2.5 hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-base font-bold text-[#222B33]">
                        {s.sampleCode}
                      </div>
                      <div className="text-xs text-slate-600">
                        {s.villageName} · {s.sampleType || '—'} · {s.clusterName}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded text-xs font-bold ${
                          status.tone === 'green'
                            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                            : status.tone === 'red'
                            ? 'bg-rose-100 text-rose-900 border border-rose-300'
                            : status.tone === 'amber'
                            ? 'bg-amber-50 text-amber-950 border border-amber-200'
                            : 'bg-sky-50 text-sky-900 border border-sky-200'
                        }`}
                      >
                        {status.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenJourney(s.id)}
                        className="px-3 py-1.5 text-xs font-bold bg-[#0F5A4B] text-white rounded cursor-pointer"
                      >
                        {af.qrStepsBtn}
                      </button>
                    </div>
                  </div>

                  {/* Plain-language 5-step progress bar */}
                  <div className="grid grid-cols-5 gap-1.5 text-[10px] font-semibold text-center">
                    {af.progressSteps.map((lbl, idx) => {
                      const active = idx + 1 <= status.stepIndex;
                      return (
                        <div
                          key={lbl}
                          className={`py-1 rounded ${
                            active
                              ? status.tone === 'red' && idx === 3
                                ? 'bg-rose-600 text-white'
                                : 'bg-[#0F5A4B] text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {lbl}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TASK 4: Offline Saved Samples & Sync Recovery */}
      {task === 'offline' && (
        <section className="bg-white border border-[#DDE3EA] rounded-[6px] p-6 space-y-4 gov-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#222B33]">
                {af.offlineTitle(offlineQueue.length)}
              </h2>
              <p className="text-xs text-slate-600">
                {af.offlineSub(
                  queueBackend === 'indexeddb'
                    ? 'IndexedDB'
                    : lang === 'hi'
                    ? 'लोकल स्टोरेज'
                    : lang === 'mr'
                    ? 'स्थानिक साठवणूक'
                    : 'local fallback'
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={!isOnline || syncing || offlineQueue.length === 0}
              onClick={handleSyncQueue}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] disabled:opacity-50 text-white rounded-[6px] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? af.syncingBtn : af.syncNowBtn}</span>
            </button>
          </div>

          {offlineQueue.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-[6px] text-sm text-slate-600">
              {af.offlineEmpty}
            </div>
          ) : (
            <div className="space-y-3">
              {offlineQueue.map((item) => (
                <div
                  key={item.localId}
                  className="p-4 border border-amber-200 bg-amber-50/40 rounded-[6px] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-mono text-sm font-bold text-[#222B33]">
                      {item.sampleCode}{' '}
                      <span className="px-2 py-0.5 text-[10px] rounded bg-white border border-amber-300">
                        {item.syncStatus}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 mt-0.5">
                      {item.villageName} · {item.sampleType}
                    </div>
                    {item.errorMessage && (
                      <div className="text-xs text-rose-800 mt-1">{item.errorMessage}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {item.syncStatus === 'CONFLICT' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            persistQueue(offlineQueue.filter((q) => q.localId !== item.localId))
                          }
                          className="px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded cursor-pointer"
                        >
                          {af.keepServerBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            persistQueue(
                              offlineQueue.map((q) =>
                                q.localId === item.localId
                                  ? {
                                      ...q,
                                      sampleCode: `${q.sampleCode}-R${q.retryCount + 1}`,
                                      syncStatus: 'PENDING',
                                      errorMessage: undefined,
                                    }
                                  : q
                              )
                            )
                          }
                          className="px-3 py-2 text-xs font-bold bg-[#0F5A4B] text-white rounded cursor-pointer"
                        >
                          {af.renameRetryBtn}
                        </button>
                      </>
                    )}
                    {item.syncStatus !== 'CONFLICT' && (
                      <button
                        type="button"
                        onClick={() =>
                          persistQueue(offlineQueue.filter((q) => q.localId !== item.localId))
                        }
                        className="px-3 py-2 text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        {st.common.remove}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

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
