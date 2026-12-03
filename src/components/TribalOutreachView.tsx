import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  CloudOff,
  Copy,
  Download,
  Droplets,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ThermometerSnowflake,
  Truck,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import { COMMUNITY_HEALTH_CARDS, TRIBAL_LANGUAGES } from '../lib/communityHealthContent.ts';
import { useI18n } from '../lib/i18n.tsx';
import {
  formatColdMethodLabel,
  formatLocalizedStageLabel,
  getSiteText,
} from '../lib/siteTranslations.ts';
import {
  loadOfflineDispatchQueue,
  saveOfflineDispatchQueue,
  type OfflineDispatchDraft,
} from '../lib/offlineQueueDb.ts';
import { getRolePermissions } from '../lib/permissions.ts';
import {
  inspectAudioAvailability,
  playLocalizedAudio,
  RECORDED_MARATHI_AUDIO_ASSETS,
  stopLocalizedAudio,
  subscribeSpeechVoices,
  type AudioStatusReport,
  type RecordedAudioKey,
} from '../lib/speechAudio.ts';
import type {
  CampStatus,
  ColdChainEvidenceType,
  ColdChainMethod,
  ConnectivityProfile,
  DispatchJourneyDetail,
  DispatchStatus,
  ExperimentSummaryItem,
  FieldSampleDispatch,
  SampleJourneyStage,
  TribalLanguageCode,
  TribalOutreachOverview,
  UserRole,
} from '../types/hvisa.ts';
import { OperationalNetworkPanel } from './OperationalNetworkPanel.tsx';
import {
  ColdChainEvidenceBadge,
  SampleJourneyModal,
} from './SampleJourneyModal.tsx';

export type OutreachTab =
  | 'dispatches'
  | 'operational_network'
  | 'clusters_camps'
  | 'community_cards';

interface TribalOutreachViewProps {
  role: UserRole;
  experiments: ExperimentSummaryItem[];
  selectedExperimentId: string | null;
  onSelectExperiment: (id: string) => void;
  initialTab?: OutreachTab;
}

const QUICK_SAMPLE_TYPES = ['Wound swab', 'Blood culture', 'Pus / abscess', 'Sputum'] as const;
const QUICK_TRANSIT_HOURS = ['2', '6', '12', '24'];

function getSampleTypeLabel(val: string, lang: TribalLanguageCode): string {
  if (lang === 'hi') {
    switch (val) {
      case 'Wound swab':
        return 'घाव स्वैब (Wound swab)';
      case 'Blood culture':
        return 'रक्त कल्चर (Blood culture)';
      case 'Pus / abscess':
        return 'मवाद / फोड़ा (Pus)';
      case 'Sputum':
        return 'बलगम (Sputum)';
      default:
        return val;
    }
  }
  if (lang === 'mr') {
    switch (val) {
      case 'Wound swab':
        return 'जखम स्वैब (Wound swab)';
      case 'Blood culture':
        return 'रक्त कल्चर (Blood culture)';
      case 'Pus / abscess':
        return 'पू / गळू (Pus)';
      case 'Sputum':
        return 'थुंकी / कफ (Sputum)';
      default:
        return val;
    }
  }
  return val;
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function TribalOutreachView({
  role,
  experiments,
  selectedExperimentId,
  onSelectExperiment,
  initialTab = 'dispatches',
}: TribalOutreachViewProps) {
  const permissions = getRolePermissions(role);
  const { lang: globalLang, setLang: setGlobalLang, t } = useI18n();
  const st = getSiteText(globalLang);
  const af = st.ashaField;
  const sj = st.sampleJourney;

  const [activeTab, setActiveTab] = useState<OutreachTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [overview, setOverview] = useState<TribalOutreachOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Offline-first IndexedDB queue & Service Worker state
  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineDispatchDraft[]>([]);
  const [queueStorageBackend, setQueueStorageBackend] = useState<'indexeddb' | 'localstorage_fallback'>(
    'indexeddb'
  );
  const [swActive, setSwActive] = useState(false);
  const [syncingQueue, setSyncingQueue] = useState(false);

  // Sample Journey & QR Lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [activeJourney, setActiveJourney] = useState<DispatchJourneyDetail | null>(null);

  // Dispatch form state
  const [sampleCode, setSampleCode] = useState(
    `TRB-FLD-${Math.floor(100 + Math.random() * 900)}`
  );
  const [sampleType, setSampleType] = useState('Wound swab');
  const [dispatchClusterId, setDispatchClusterId] = useState('');
  const [dispatchExpId, setDispatchExpId] = useState<string>('');
  const [villageName, setVillageName] = useState('');
  const [chwId, setChwId] = useState('ASHA-FLD-01');
  const [coldChainMethod, setColdChainMethod] = useState<ColdChainMethod>('ICE_BOX_2_8C');
  const [transitHours, setTransitHours] = useState('6');
  const [coldChainEvidenceType, setColdChainEvidenceType] =
    useState<ColdChainEvidenceType>('MANUAL_CONFIRMATION');
  const [recordedTempC, setRecordedTempC] = useState('');
  const [sensorDeviceId, setSensorDeviceId] = useState('');
  const [initialStage, setInitialStage] = useState<SampleJourneyStage>('IN_TRANSIT');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [submittingDispatch, setSubmittingDispatch] = useState(false);

  // Cluster registration form state
  const [showClusterForm, setShowClusterForm] = useState(false);
  const [clusterCode, setClusterCode] = useState('');
  const [clusterName, setClusterName] = useState('');
  const [clusterDistrict, setClusterDistrict] = useState('');
  const [clusterState, setClusterState] = useState('');
  const [clusterLang, setClusterLang] = useState<TribalLanguageCode>('hi');
  const [clusterConn, setClusterConn] = useState<ConnectivityProfile>('OFFLINE_FIRST');
  const [clusterLab, setClusterLab] = useState('');
  const [clusterChwCount, setClusterChwCount] = useState('10');
  const [submittingCluster, setSubmittingCluster] = useState(false);

  // Camp form state
  const [campCode, setCampCode] = useState(`CAMP-${Math.floor(100 + Math.random() * 900)}`);
  const [campClusterId, setCampClusterId] = useState('');
  const [campVillage, setCampVillage] = useState('');
  const [campDate, setCampDate] = useState(new Date().toISOString().slice(0, 10));
  const [campServices, setCampServices] = useState(
    'Wound hygiene kits, local-language antibiotic counseling, anonymized swab pickup'
  );
  const [campChwId, setCampChwId] = useState('ASHA-CAMP-01');
  const [campHouseholds, setCampHouseholds] = useState('40');
  const [submittingCamp, setSubmittingCamp] = useState(false);

  // Community cards & audio state (synced with global language)
  const selectedLanguage = globalLang;
  const setSelectedLanguage = setGlobalLang;
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<AudioStatusReport | null>(null);
  const [audioFeedback, setAudioFeedback] = useState<{
    type: 'info' | 'warning';
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [communitySummary, setCommunitySummary] = useState<string>('');
  const [summarySource, setSummarySource] = useState<string>('');
  const [loadingSummary, setLoadingSummary] = useState(false);

  const isEffectiveOnline = browserOnline && !simulateOffline;

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTribalOverview(role);
      setOverview(data);
      if (data.clusters.length > 0) {
        setDispatchClusterId((prev) =>
          prev && data.clusters.some((c) => c.id === prev) ? prev : data.clusters[0].id
        );
        setCampClusterId((prev) =>
          prev && data.clusters.some((c) => c.id === prev) ? prev : data.clusters[0].id
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : globalLang === 'hi'
          ? 'जनजातीय क्षेत्रीय डेटा लोड करना विफल रहा'
          : globalLang === 'mr'
          ? 'आदिवासी क्षेत्रीय डेटा लोड करणे अयशस्वी'
          : 'Failed to load tribal outreach data'
      );
    } finally {
      setLoading(false);
    }
  }, [role, globalLang]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadOfflineDispatchQueue().then(({ items, storageBackend }) => {
      setOfflineQueue(items);
      setQueueStorageBackend(storageBackend);
    });
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => setSwActive(Boolean(reg?.active || reg?.waiting || reg?.installing)))
        .catch(() => setSwActive(false));
    }
  }, []);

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
    return () => {
      stopLocalizedAudio();
    };
  }, []);

  // Re-check strict browser voice & recorded Marathi fallback whenever language or voiceschanged updates
  useEffect(() => {
    let active = true;
    stopLocalizedAudio();
    setSpeakingId(null);
    setAudioFeedback(null);

    const refreshAudioStatus = () => {
      inspectAudioAvailability(selectedLanguage, 'antibiotic_completion').then((report) => {
        if (active) setAudioStatus(report);
      });
    };

    refreshAudioStatus();
    const unsub = subscribeSpeechVoices(() => {
      refreshAudioStatus();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [selectedLanguage]);

  const handleGenerateCommunitySummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const res = await api.getCommunitySummary(
        role,
        selectedExperimentId,
        selectedLanguage
      );
      setCommunitySummary(res.summary);
      setSummarySource(res.source);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : globalLang === 'hi'
          ? 'सामुदायिक सारांश बनाना विफल रहा'
          : globalLang === 'mr'
          ? 'समुदाय सारांश तयार करणे अयशस्वी'
          : 'Failed to build community summary'
      );
    } finally {
      setLoadingSummary(false);
    }
  }, [role, selectedExperimentId, selectedLanguage, globalLang]);

  useEffect(() => {
    if (activeTab === 'community_cards') {
      handleGenerateCommunitySummary();
    }
  }, [activeTab, handleGenerateCommunitySummary]);

  const persistQueue = useCallback(async (items: OfflineDispatchDraft[]) => {
    setOfflineQueue(items);
    await saveOfflineDispatchQueue(items);
  }, []);

  const handleLookupSample = async (codeOverride?: string) => {
    const query = (codeOverride ?? lookupCode).trim();
    if (!query) return;
    setError(null);
    setLookingUp(true);
    try {
      const journey = await api.lookupDispatchByCode(query);
      setActiveJourney(journey);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : globalLang === 'hi'
          ? `नमूना "${query}" नहीं मिला।`
          : globalLang === 'mr'
          ? `नमुना "${query}" सापडला नाही.`
          : `Sample "${query}" not found.`
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleOpenJourney = async (dispatchId: string) => {
    setError(null);
    setLookingUp(true);
    try {
      const journey = await api.getDispatchJourney(dispatchId);
      setActiveJourney(journey);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : globalLang === 'hi'
          ? 'नमूना यात्रा समयरेखा लोड करना विफल रहा।'
          : globalLang === 'mr'
          ? 'नमुना प्रवास वेळापत्रक लोड करणे अयशस्वी.'
          : 'Failed to load sample journey timeline.'
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleSyncOfflineQueue = useCallback(async () => {
    const syncable = offlineQueue.filter(
      (i) => i.syncStatus === 'PENDING' || i.syncStatus === 'FAILED'
    );
    if (syncable.length === 0 || !isEffectiveOnline || !permissions.canLogFieldDispatches) return;

    setSyncingQueue(true);
    setError(null);
    setNotice(null);

    const markingSyncing = offlineQueue.map((i) =>
      syncable.some((s) => s.localId === i.localId)
        ? { ...i, syncStatus: 'SYNCING' as const }
        : i
    );
    setOfflineQueue(markingSyncing);

    try {
      const result = await api.bulkSyncFieldDispatches(
        role,
        syncable.map((item) => ({
          sampleCode: item.sampleCode,
          sampleType: item.sampleType,
          clusterId: item.clusterId,
          experimentId: item.experimentId,
          villageName: item.villageName,
          chwId: item.chwId,
          collectedAt: item.collectedAt,
          coldChainMethod: item.coldChainMethod,
          transitHours: item.transitHours,
          coldChainIntact: item.coldChainIntact,
          coldChainEvidenceType: item.coldChainEvidenceType,
          recordedTemperatureC: item.recordedTemperatureC,
          sensorDeviceId: item.sensorDeviceId,
          initialStage: item.initialStage,
          notes: item.notes,
        }))
      );

      const syncedSet = new Set(result.dispatches.map((d) => d.sampleCode.toUpperCase()));
      const skippedSet = new Set(result.skippedCodes.map((c) => c.toUpperCase()));
      const conflictByCode = new Map(
        result.conflicts.map((c) => [c.sampleCode.toUpperCase(), c])
      );
      const failedByCode = new Map(
        result.failedItems.map((f) => [f.sampleCode.toUpperCase(), f.error])
      );

      const remaining: OfflineDispatchDraft[] = [];
      for (const item of offlineQueue) {
        const upperCode = item.sampleCode.toUpperCase();
        if (syncedSet.has(upperCode) || skippedSet.has(upperCode)) {
          continue; // Successfully synced or idempotent duplicate already on server
        }
        const conflict = conflictByCode.get(upperCode);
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
        const failErr = failedByCode.get(upperCode);
        if (failErr) {
          remaining.push({
            ...item,
            syncStatus: 'FAILED',
            errorMessage: failErr,
            retryCount: item.retryCount + 1,
          });
          continue;
        }
        remaining.push(item);
      }

      await persistQueue(remaining);

      const parts: string[] = [];
      if (result.syncedCount > 0) parts.push(`Synced ${result.syncedCount} sample(s)`);
      if (result.skippedCodes.length > 0)
        parts.push(`Skipped ${result.skippedCodes.length} duplicate(s)`);
      if (result.conflicts.length > 0)
        parts.push(`${result.conflicts.length} conflict(s) require resolution`);
      if (result.failedItems.length > 0)
        parts.push(`${result.failedItems.length} failed item(s) kept for retry`);
      setNotice(parts.join(' · ') || 'Offline sync completed.');
      await loadOverview();
    } catch (err) {
      const recovered = offlineQueue.map((i) =>
        syncable.some((s) => s.localId === i.localId)
          ? {
              ...i,
              syncStatus: 'FAILED' as const,
              errorMessage: err instanceof Error ? err.message : 'Network/server sync error',
              retryCount: i.retryCount + 1,
            }
          : i
      );
      await persistQueue(recovered);
      setError(err instanceof Error ? err.message : 'Failed to sync offline queue');
    } finally {
      setSyncingQueue(false);
    }
  }, [offlineQueue, isEffectiveOnline, permissions.canLogFieldDispatches, role, persistQueue, loadOverview]);

  // Automatic sync when connectivity returns (if pending items exist)
  useEffect(() => {
    if (
      isEffectiveOnline &&
      !syncingQueue &&
      permissions.canLogFieldDispatches &&
      offlineQueue.some((i) => i.syncStatus === 'PENDING')
    ) {
      handleSyncOfflineQueue();
    }
  }, [isEffectiveOnline]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleResolveConflictKeepServer = async (localId: string) => {
    const next = offlineQueue.filter((i) => i.localId !== localId);
    await persistQueue(next);
    setNotice('Kept server record and removed conflicting local draft.');
  };

  const handleResolveConflictRename = async (localId: string) => {
    const next = offlineQueue.map((i) =>
      i.localId === localId
        ? {
            ...i,
            sampleCode: `${i.sampleCode}-R${Math.floor(10 + Math.random() * 89)}`,
            syncStatus: 'PENDING' as const,
            errorMessage: null,
            conflictServerRecord: null,
          }
        : i
    );
    await persistQueue(next);
    setNotice('Renamed local sample code to avoid collision. Click Sync Now to submit.');
  };

  const handleSubmitDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanCode = sampleCode.trim().toUpperCase();
    if (!cleanCode || !dispatchClusterId || !villageName.trim()) {
      setError('Sample Code, Tribal PHC Cluster, and Village/Hamlet are required.');
      return;
    }

    // Local duplicate check against offline queue
    if (offlineQueue.some((q) => q.sampleCode.toUpperCase() === cleanCode)) {
      setError(`Sample Code "${cleanCode}" is already queued offline. Use a unique sample identifier.`);
      return;
    }

    const tempVal =
      recordedTempC.trim() === ''
        ? null
        : Number.isFinite(Number(recordedTempC.trim()))
        ? Number(recordedTempC.trim())
        : null;
    if (recordedTempC.trim() !== '' && tempVal === null) {
      setError('Recorded temperature must be a valid number in °C.');
      return;
    }

    const payload = {
      sampleCode: cleanCode,
      sampleType: sampleType.trim() || 'Wound swab',
      clusterId: dispatchClusterId,
      experimentId: dispatchExpId || null,
      villageName: villageName.trim(),
      chwId: chwId.trim() || 'ASHA-FLD-01',
      collectedAt: new Date().toISOString(),
      coldChainMethod,
      transitHours: Number(transitHours) || 0,
      coldChainIntact: coldChainEvidenceType !== 'TEMPERATURE_EXCURSION',
      coldChainEvidenceType,
      recordedTemperatureC: tempVal,
      sensorDeviceId: sensorDeviceId.trim(),
      initialStage,
      notes: dispatchNotes.trim(),
    };

    if (!isEffectiveOnline) {
      const draft: OfflineDispatchDraft = {
        localId: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
        syncStatus: 'PENDING',
        errorMessage: null,
        conflictServerRecord: null,
        retryCount: 0,
        queuedAt: new Date().toISOString(),
      };
      const nextQueue = [draft, ...offlineQueue];
      await persistQueue(nextQueue);
      setNotice(
        `Saved ${payload.sampleCode} to Offline Queue (${queueStorageBackend === 'indexeddb' ? 'IndexedDB' : 'Local Fallback'} · ${nextQueue.length} pending).`
      );
      setSampleCode(`TRB-FLD-${Math.floor(100 + Math.random() * 900)}`);
      setVillageName('');
      setRecordedTempC('');
      setSensorDeviceId('');
      setDispatchNotes('');
      return;
    }

    setSubmittingDispatch(true);
    try {
      const created = await api.createFieldDispatch(role, payload);
      setNotice(
        `Logged sample ${created.sampleCode} (QR: ${created.qrToken} · ${created.coldChainEvidenceType.replace(/_/g, ' ')}).`
      );
      setSampleCode(`TRB-FLD-${Math.floor(100 + Math.random() * 900)}`);
      setVillageName('');
      setRecordedTempC('');
      setSensorDeviceId('');
      setDispatchNotes('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create field dispatch');
    } finally {
      setSubmittingDispatch(false);
    }
  };

  const handleAdvanceDispatch = async (
    dispatch: FieldSampleDispatch,
    nextStatus: DispatchStatus
  ) => {
    setError(null);
    setNotice(null);
    try {
      await api.updateDispatchStatus(role, dispatch.id, { status: nextStatus });
      setNotice(`Updated ${dispatch.sampleCode} status to ${nextStatus.replace(/_/g, ' ')}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update dispatch status');
    }
  };

  const handleLinkRunToDispatch = async (dispatchId: string, expId: string) => {
    setError(null);
    try {
      await api.updateDispatchStatus(role, dispatchId, {
        experimentId: expId || null,
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link experiment run');
    }
  };

  const handleCreateCluster = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmittingCluster(true);
    try {
      const created = await api.createTribalCluster(role, {
        clusterCode,
        name: clusterName,
        district: clusterDistrict,
        stateName: clusterState,
        primaryLanguage: clusterLang,
        connectivityProfile: clusterConn,
        referralLabName: clusterLab,
        activeChwCount: Number(clusterChwCount) || 5,
      });
      setNotice(`Registered tribal outreach cluster ${created.clusterCode} (${created.name}).`);
      setShowClusterForm(false);
      setClusterCode('');
      setClusterName('');
      setClusterDistrict('');
      setClusterState('');
      setClusterLab('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register tribal cluster');
    } finally {
      setSubmittingCluster(false);
    }
  };

  const handleCreateCamp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmittingCamp(true);
    try {
      const created = await api.createMobileCamp(role, {
        campCode,
        clusterId: campClusterId,
        villageName: campVillage,
        campDate,
        servicesSummary: campServices,
        leadChwId: campChwId,
        expectedHouseholds: Number(campHouseholds) || 25,
      });
      setNotice(`Scheduled mobile camp ${created.campCode} for ${created.villageName}.`);
      setCampCode(`CAMP-${Math.floor(100 + Math.random() * 900)}`);
      setCampVillage('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to schedule mobile camp');
    } finally {
      setSubmittingCamp(false);
    }
  };

  const handleUpdateCampStatus = async (campId: string, status: CampStatus) => {
    setError(null);
    try {
      await api.updateCampStatus(role, campId, status);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update camp status');
    }
  };

  const handleSpeak = async (
    id: string,
    text: string,
    langCode: TribalLanguageCode,
    recordedKey?: RecordedAudioKey
  ) => {
    setAudioFeedback(null);
    if (speakingId === id) {
      stopLocalizedAudio();
      setSpeakingId(null);
      return;
    }

    const result = await playLocalizedAudio({
      text,
      lang: langCode,
      recordedKey,
      rate: 0.92,
      onStart: (source, detail) => {
        setSpeakingId(id);
        setAudioFeedback({
          type: 'info',
          text:
            source === 'RECORDED_AUDIO'
              ? `Playing recorded audio: ${detail}`
              : source === 'CLOUD_TTS'
              ? detail
              : `Speaking via ${detail}`,
        });
      },
      onEnd: () => {
        setSpeakingId((prev) => (prev === id ? null : prev));
      },
      onError: (msg) => {
        setSpeakingId((prev) => (prev === id ? null : prev));
        setAudioFeedback({ type: 'warning', text: msg });
      },
    });

    if (!result.ok) {
      setSpeakingId(null);
      setAudioFeedback({ type: 'warning', text: result.message });
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError('Could not copy text to clipboard.');
    }
  };

  const buildSmsStatusSnippet = (d: FieldSampleDispatch) => {
    const statusText =
      d.status === 'REPORT_RETURNED'
        ? t('statusReturned')
        : d.status === 'RECEIVED_AT_LAB'
        ? t('statusAtLab')
        : t('statusInTransit');
    return `hVISA · ${d.sampleCode} (${d.villageName}) · ${statusText}${
      d.runId ? ` · ${t('colRunId')}: ${d.runId}` : ''
    }${d.viabilityAlert !== 'OK' ? ` · ${d.viabilityAlert === 'DELAY_WARNING' ? t('delayWarning') : t('coldChainBreach')}` : ''}`;
  };

  const handleExportFieldBundle = () => {
    downloadJsonFile(`tribal_field_bundle_${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      scope: 'ANONYMIZED_TRIBAL_FIELD_SYNC_BUNDLE',
      pendingOfflineQueue: offlineQueue,
      clusters: overview?.clusters ?? [],
      dispatches: overview?.dispatches ?? [],
      upcomingCamps: overview?.camps ?? [],
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Offline-First Field Sync Controls */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#222B33] tracking-tight">
            {t('outreachTitle')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t('outreachSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSimulateOffline((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
              isEffectiveOnline
                ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
            }`}
          >
            {isEffectiveOnline ? (
              <Wifi className="w-3.5 h-3.5 text-teal-700" />
            ) : (
              <CloudOff className="w-3.5 h-3.5 text-amber-700" />
            )}
            <span>
              {isEffectiveOnline ? t('onlineSimulateOffline') : t('offlineModeActive')}
            </span>
          </button>

          {offlineQueue.length > 0 && (
            <button
              type="button"
              disabled={!isEffectiveOnline || syncingQueue || !permissions.canLogFieldDispatches}
              onClick={handleSyncOfflineQueue}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
              <span>
                {t('syncQueuedBtn')} ({offlineQueue.length})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportFieldBundle}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('exportBundleBtn')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="no-print px-4 py-3 bg-rose-50 border border-rose-200 text-rose-900 text-xs rounded-lg">
          {error}
        </div>
      )}

      {notice && (
        <div className="no-print px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-lg">
          {notice}
        </div>
      )}

      {/* KPI Overview Strip */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('kpiClusters')}
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-bold text-[#222B33]">
            {loading ? '—' : overview?.totals.activeClusters ?? 0}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('kpiActiveSamples')}
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-bold text-[#0B5D1E]">
            {loading ? '—' : (overview?.totals.pendingSamples ?? 0) + offlineQueue.length}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('kpiColdAlerts')}
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-bold text-amber-700">
            {loading ? '—' : overview?.totals.coldChainAlerts ?? 0}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('kpiCamps')}
          </div>
          <div className="mt-2 text-2xl font-mono tabular-nums font-bold text-teal-800">
            {loading ? '—' : overview?.totals.upcomingCamps ?? 0}
          </div>
        </div>
      </div>

      {/* Segmented Sub-Navigation */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div
          className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg gap-1"
          role="tablist"
          aria-label="Tribal Outreach Sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dispatches'}
            onClick={() => setActiveTab('dispatches')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'dispatches'
                ? 'bg-white text-[#222B33] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('tabFieldSamples')} ({overview?.dispatches.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'operational_network'}
            onClick={() => setActiveTab('operational_network')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'operational_network'
                ? 'bg-white text-[#222B33] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            PHC &amp; Lab Network ({overview?.networkNodes?.length ?? overview?.clusters.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clusters_camps'}
            onClick={() => setActiveTab('clusters_camps')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'clusters_camps'
                ? 'bg-white text-[#222B33] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('tabClustersCamps')} ({overview?.camps.length ?? 0})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'community_cards'}
            onClick={() => setActiveTab('community_cards')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'community_cards'
                ? 'bg-white text-[#222B33] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('tabCardsAudio')}
          </button>
        </div>
      </div>

      {/* TAB 1: Field Sample, QR Lookup & Cold-Chain Tracker */}
      {activeTab === 'dispatches' && (
        <div className="space-y-5">
          {/* Quick QR / Sample Code Lookup Bar + Offline Storage Status */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleLookupSample();
              }}
              className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]"
            >
              <div className="relative flex-1 min-w-[200px]">
                <QrCode className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="Scan or enter QR code / Sample ID (e.g. TRB-GAD-014 or SVQR-...)"
                  className="w-full font-mono text-sm border border-slate-300 rounded pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                />
              </div>
              <button
                type="submit"
                disabled={lookingUp || !lookupCode.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                <span>{lookingUp ? 'Searching...' : 'Track Sample Journey'}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span
                className={`px-2.5 py-1 rounded border ${
                  queueStorageBackend === 'indexeddb'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                Queue: {queueStorageBackend === 'indexeddb' ? 'IndexedDB' : 'Local Fallback'}
              </span>
              <span
                className={`px-2.5 py-1 rounded border ${
                  swActive
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                App Shell SW: {swActive ? 'Active' : 'Production Build'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form: Field-Worker Friendly Sample Registration & Cold-Chain Monitoring */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#222B33]">
                {t('logSampleTitle')}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tap quick options below for fast field entry. An opaque non-PII QR code is generated
                automatically on save.
              </p>
            </div>

            <div className="p-3 bg-[#FFF9ED] border border-[#E5D5B5] rounded text-[11px] text-[#1F2933]">
              <strong>Manual Cold-Chain Monitoring:</strong> No live IoT sensor hardware is
              connected. Manual checkmarks are explicitly labeled as manual confirmation; sensor
              status is only assigned when a real data-logger ID and °C reading are recorded.
            </div>

            {!permissions.canLogFieldDispatches ? (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600">
                Read-only for your current role. ASHA/CHW, PHC Coordinator, or Lab Analyst role required to log field dispatches.
              </div>
            ) : (
              <form onSubmit={handleSubmitDispatch} className="space-y-4 text-xs">
                {/* Step 1: Sample & Village */}
                <div className="space-y-3 pb-3 border-b border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#0B5D1E]">
                    Step 1 · Sample &amp; Collection Village
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('sampleCodeLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={sampleCode}
                        onChange={(e) => setSampleCode(e.target.value)}
                        placeholder="TRB-GAD-042"
                        className="w-full font-mono text-sm border border-slate-300 rounded px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('chwIdLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={chwId}
                        onChange={(e) => setChwId(e.target.value)}
                        placeholder="ASHA-GAD-03"
                        className="w-full font-mono text-sm border border-slate-300 rounded px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Sample Type (Tap to select)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {QUICK_SAMPLE_TYPES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setSampleType(st)}
                          className={`px-3 py-2.5 text-xs font-bold rounded border text-left cursor-pointer transition-colors ${
                            sampleType === st
                              ? 'bg-[#0B5D1E] border-[#0B5D1E] text-white'
                              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('clusterSelectLabel')}
                    </label>
                    <select
                      value={dispatchClusterId}
                      onChange={(e) => setDispatchClusterId(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                    >
                      {(overview?.clusters ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.clusterCode} · {c.name} ({c.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('villageLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      value={villageName}
                      onChange={(e) => setVillageName(e.target.value)}
                      placeholder="Laheri Hamlet"
                      className="w-full text-sm border border-slate-300 rounded px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                    />
                  </div>
                </div>

                {/* Step 2: Cold-Chain Evidence & Transit */}
                <div className="space-y-3 pb-3 border-b border-slate-200">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#0B5D1E]">
                    Step 2 · Cold-Chain Evidence &amp; Transit
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('carrierLabel')}
                      </label>
                      <select
                        value={coldChainMethod}
                        onChange={(e) => setColdChainMethod(e.target.value as ColdChainMethod)}
                        className="w-full text-xs font-semibold border border-slate-300 rounded px-2.5 py-2.5 bg-white"
                      >
                        <option value="ICE_BOX_2_8C">{t('iceBoxOption')}</option>
                        <option value="PORTABLE_INCUBATOR">{t('incubatorOption')}</option>
                        <option value="AMBIENT_CARRIER">{t('ambientOption')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Initial Stage
                      </label>
                      <select
                        value={initialStage}
                        onChange={(e) => setInitialStage(e.target.value as SampleJourneyStage)}
                        className="w-full text-xs font-semibold border border-slate-300 rounded px-2.5 py-2.5 bg-white"
                      >
                        <option value="SAMPLE_COLLECTED">1. Collected</option>
                        <option value="REGISTERED_AT_PHC">2. Registered at PHC</option>
                        <option value="PREPARED_FOR_DISPATCH">3. Prepared for Dispatch</option>
                        <option value="DISPATCHED">4. Dispatched</option>
                        <option value="IN_TRANSIT">5. In Transit</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      {t('transitHoursLabel')} (Tap preset or type)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {QUICK_TRANSIT_HOURS.map((hrs) => (
                        <button
                          key={hrs}
                          type="button"
                          onClick={() => setTransitHours(hrs)}
                          className={`px-3 py-2 text-xs font-mono font-bold rounded border cursor-pointer ${
                            transitHours === hrs
                              ? 'bg-[#1F2933] border-[#1F2933] text-white'
                              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          {hrs}h
                        </button>
                      ))}
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        required
                        value={transitHours}
                        onChange={(e) => setTransitHours(e.target.value)}
                        className="w-20 font-mono text-sm tabular-nums border border-slate-300 rounded px-2.5 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Cold-Chain Evidence Status
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'MANUAL_CONFIRMATION', label: 'Manual OK (No sensor)' },
                          { id: 'SENSOR_RECORDED', label: 'Logger / Sensor Temp' },
                          { id: 'MISSING_EVIDENCE', label: 'Missing Temp Evidence' },
                          { id: 'TEMPERATURE_EXCURSION', label: 'Excursion / Breach' },
                        ] as Array<{ id: ColdChainEvidenceType; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setColdChainEvidenceType(opt.id)}
                          className={`px-2.5 py-2.5 text-[11px] font-bold rounded border text-left cursor-pointer ${
                            coldChainEvidenceType === opt.id
                              ? opt.id === 'TEMPERATURE_EXCURSION'
                                ? 'bg-rose-700 border-rose-700 text-white'
                                : opt.id === 'MISSING_EVIDENCE'
                                ? 'bg-amber-700 border-amber-700 text-white'
                                : 'bg-[#0B5D1E] border-[#0B5D1E] text-white'
                              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Temperature (°C, optional)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={recordedTempC}
                        onChange={(e) => setRecordedTempC(e.target.value)}
                        placeholder="e.g. 4.5"
                        className="w-full font-mono text-sm border border-slate-300 rounded px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Sensor / Logger ID
                      </label>
                      <input
                        type="text"
                        value={sensorDeviceId}
                        onChange={(e) => setSensorDeviceId(e.target.value)}
                        placeholder="Blank if manual"
                        className="w-full font-mono text-sm border border-slate-300 rounded px-3 py-2"
                      />
                    </div>
                  </div>
                </div>

                {/* Step 3: Optional Run Link & Notes */}
                <div className="space-y-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('linkRunLabel')}
                    </label>
                    <select
                      value={dispatchExpId}
                      onChange={(e) => setDispatchExpId(e.target.value)}
                      className="w-full font-mono text-xs border border-slate-300 rounded px-3 py-2 bg-white"
                    >
                      <option value="">—</option>
                      {experiments.map((exp) => (
                        <option key={exp.id} value={exp.id}>
                          {exp.runId}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('notesLabel')}
                    </label>
                    <textarea
                      rows={2}
                      value={dispatchNotes}
                      onChange={(e) => setDispatchNotes(e.target.value)}
                      placeholder="Ice-pack seal check, road delay, handoff note (no patient names)"
                      className="w-full border border-slate-300 rounded px-3 py-2"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingDispatch}
                    className={`w-full px-4 py-3.5 text-sm font-bold text-white rounded disabled:opacity-50 cursor-pointer ${
                      !isEffectiveOnline
                        ? 'bg-amber-700 hover:bg-amber-800'
                        : 'bg-[#0B5D1E] hover:bg-[#094a17]'
                    }`}
                  >
                    {!isEffectiveOnline
                      ? 'Save to Offline Queue (IndexedDB)'
                      : submittingDispatch
                      ? 'Saving...'
                      : 'Register Sample & Generate QR'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Right Column: IndexedDB Offline Queue (Conflict/Retry) + Sample Dispatches Table */}
          <div className="lg:col-span-7 space-y-5">
            {offlineQueue.length > 0 && (
              <section className="bg-[#FEF9EE] border border-[#E5D5B5] rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-950">
                      Offline Field Queue ({offlineQueue.length}) ·{' '}
                      <span className="font-mono text-xs">
                        {queueStorageBackend === 'indexeddb' ? 'IndexedDB' : 'Local Fallback'}
                      </span>
                    </h3>
                    <p className="text-xs text-amber-900">
                      Automatically syncs when connectivity returns. Conflicts and failures are
                      flagged explicitly for recovery.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => persistQueue([])}
                      className="px-3 py-2 text-xs font-semibold text-amber-900 border border-amber-300 rounded hover:bg-amber-100 cursor-pointer"
                    >
                      {t('clearQueueBtn')}
                    </button>
                    <button
                      type="button"
                      disabled={!isEffectiveOnline || syncingQueue || !permissions.canLogFieldDispatches}
                      onClick={handleSyncOfflineQueue}
                      className="px-4 py-2 text-xs font-bold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded cursor-pointer"
                    >
                      {syncingQueue ? t('syncingLabel') : 'Sync / Retry Now'}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto bg-white border border-amber-200 rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-amber-50/70 border-b border-amber-200 text-[11px] font-semibold text-amber-950">
                        <th className="py-2 px-3">Sample / Village</th>
                        <th className="py-2 px-3">Sync Status</th>
                        <th className="py-2 px-3 text-right">Resolution</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {offlineQueue.map((q) => (
                        <tr key={q.localId}>
                          <td className="py-2.5 px-3">
                            <div className="font-mono font-bold text-slate-900">{q.sampleCode}</div>
                            <div className="text-[11px] text-slate-600">
                              {q.villageName} · {q.sampleType} · {q.transitHours}h
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                                q.syncStatus === 'CONFLICT'
                                  ? 'bg-rose-100 text-rose-900'
                                  : q.syncStatus === 'FAILED'
                                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                  : q.syncStatus === 'SYNCING'
                                  ? 'bg-sky-100 text-sky-900'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {q.syncStatus}
                              {q.retryCount > 0 ? ` (retries: ${q.retryCount})` : ''}
                            </span>
                            {q.errorMessage && (
                              <div className="text-[11px] text-rose-800 mt-1 max-w-xs">
                                {q.errorMessage}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                            {q.syncStatus === 'CONFLICT' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleResolveConflictKeepServer(q.localId)}
                                  className="px-2 py-1 text-[11px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 rounded cursor-pointer"
                                >
                                  Keep Server
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveConflictRename(q.localId)}
                                  className="px-2 py-1 text-[11px] font-bold bg-[#0B5D1E] text-white hover:bg-[#094a17] rounded cursor-pointer"
                                >
                                  Rename &amp; Retry
                                </button>
                              </>
                            )}
                            {q.syncStatus !== 'CONFLICT' && (
                              <button
                                type="button"
                                onClick={() =>
                                  persistQueue(offlineQueue.filter((item) => item.localId !== q.localId))
                                }
                                className="px-2 py-1 text-[11px] font-medium text-rose-700 hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#222B33]">
                    {t('dispatchesTitle')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{t('dispatchesSub')}</p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {overview?.dispatches.length ?? 0}
                </span>
              </div>

              {loading ? (
                <div className="p-6 text-xs text-slate-500">...</div>
              ) : !overview || overview.dispatches.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">—</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F3] border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                        <th className="py-2.5 px-3">{t('sampleCodeLabel')} &amp; {t('villageLabel')}</th>
                        <th className="py-2.5 px-3">Cold-Chain Evidence</th>
                        <th className="py-2.5 px-3">{t('colRunId')}</th>
                        <th className="py-2.5 px-3">Journey Stage</th>
                        <th className="py-2.5 px-3 text-right">{t('colActions')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {overview.dispatches.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 align-top">
                            <div className="font-mono font-bold text-[#222B33]">
                              {d.sampleCode}
                            </div>
                            <div className="text-slate-700 mt-0.5">
                              {d.villageName} · <span className="text-slate-500">{d.clusterName}</span>
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {d.chwId} · {d.sampleType || 'Swab'}
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top space-y-1">
                            <div className="font-mono tabular-nums text-slate-800">
                              {d.transitHours.toFixed(1)} h · {d.coldChainMethod.replace(/_/g, ' ')}
                            </div>
                            <div>
                              <ColdChainEvidenceBadge
                                evidenceType={d.coldChainEvidenceType}
                                recordedTemperatureC={d.recordedTemperatureC}
                                sensorDeviceId={d.sensorDeviceId}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top">
                            {permissions.canUpdateDispatchStatus ? (
                              <select
                                value={d.experimentId ?? ''}
                                onChange={(e) => handleLinkRunToDispatch(d.id, e.target.value)}
                                className="font-mono text-[11px] border border-slate-300 rounded px-2 py-1.5 bg-white max-w-[165px]"
                              >
                                <option value="">—</option>
                                {experiments.map((exp) => (
                                  <option key={exp.id} value={exp.id}>
                                    {exp.runId}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="font-mono text-slate-700">
                                {d.runId ?? '—'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                              <Truck className="w-3.5 h-3.5 text-[#0B5D1E] shrink-0" />
                              <span>{formatLocalizedStageLabel(d.currentStage, globalLang)}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 align-top text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenJourney(d.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#0B5D1E] hover:bg-[#094a17] text-white rounded cursor-pointer whitespace-nowrap"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                <span>QR &amp; Journey</span>
                              </button>
                              {permissions.canUpdateDispatchStatus && d.status === 'IN_TRANSIT' && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceDispatch(d, 'RECEIVED_AT_LAB')}
                                  className="px-2 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded cursor-pointer whitespace-nowrap"
                                >
                                  {t('markReceivedBtn')}
                                </button>
                              )}
                              {permissions.canReturnCommunityReport &&
                                d.status === 'RECEIVED_AT_LAB' && (
                                  <button
                                    type="button"
                                    onClick={() => handleAdvanceDispatch(d, 'REPORT_RETURNED')}
                                    className="px-2 py-1.5 text-[11px] font-semibold bg-teal-700 hover:bg-teal-800 text-white rounded cursor-pointer whitespace-nowrap"
                                  >
                                    {t('returnPhcBtn')}
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={() => handleCopyText(d.id, buildSmsStatusSnippet(d))}
                                className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded cursor-pointer whitespace-nowrap"
                              >
                                {copiedId === d.id ? (
                                  <Check className="w-3 h-3 text-emerald-700" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                <span>{copiedId === d.id ? t('copiedSmsBtn') : t('copySmsBtn')}</span>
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
          </div>
        </div>
        </div>
      )}

      {/* TAB 1B: Operational PHC & Referral Lab Network */}
      {activeTab === 'operational_network' && (
        <div className="space-y-5">
          {loading ? (
            <div className="p-6 text-xs text-slate-500 bg-white border border-slate-200 rounded-lg">
              Loading operational network...
            </div>
          ) : (
            <OperationalNetworkPanel
              nodes={overview?.networkNodes ?? []}
              dispatches={overview?.dispatches ?? []}
              onInspectSample={(dispatchId) => handleOpenJourney(dispatchId)}
            />
          )}
        </div>
      )}

      {/* TAB 2: Cluster Resistance Surveillance & Mobile Medical Camps */}
      {activeTab === 'clusters_camps' && (
        <div className="space-y-6">
          {/* Cluster Resistance Surveillance Table */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#222B33]">
                  {t('clusterTableTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{t('clusterTableSub')}</p>
              </div>
              {permissions.canManageClustersAndCamps && (
                <button
                  type="button"
                  onClick={() => setShowClusterForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#0B5D1E]" />
                  <span>{t('registerClusterBtn')}</span>
                </button>
              )}
            </div>

            {showClusterForm && permissions.canManageClustersAndCamps && (
              <form
                onSubmit={handleCreateCluster}
                className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
              >
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('clusterCodeLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={clusterCode}
                    onChange={(e) => setClusterCode(e.target.value)}
                    placeholder="PHC-BAS-05"
                    className="w-full font-mono bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('clusterSelectLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={clusterName}
                    onChange={(e) => setClusterName(e.target.value)}
                    placeholder="Abujhmad Mobile Clinic"
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('districtLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={clusterDistrict}
                    onChange={(e) => setClusterDistrict(e.target.value)}
                    placeholder="Narayanpur"
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('stateLabel')}
                  </label>
                  <input
                    type="text"
                    value={clusterState}
                    onChange={(e) => setClusterState(e.target.value)}
                    placeholder="Chhattisgarh"
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('primaryLangLabel')}
                  </label>
                  <select
                    value={clusterLang}
                    onChange={(e) => setClusterLang(e.target.value as TribalLanguageCode)}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    {TRIBAL_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('connectivityLabel')}
                  </label>
                  <select
                    value={clusterConn}
                    onChange={(e) => setClusterConn(e.target.value as ConnectivityProfile)}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    <option value="OFFLINE_FIRST">Offline-First</option>
                    <option value="INTERMITTENT">Intermittent 2G/3G</option>
                    <option value="ONLINE">Stable Online</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t('referralLabLabel')}
                  </label>
                  <input
                    type="text"
                    value={clusterLab}
                    onChange={(e) => setClusterLab(e.target.value)}
                    placeholder="District Microbiology Lab"
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('ashaCountLabel')}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={clusterChwCount}
                      onChange={(e) => setClusterChwCount(e.target.value)}
                      className="w-full font-mono bg-white border border-slate-300 rounded px-2.5 py-1.5"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingCluster}
                    className="px-4 py-1.5 text-xs font-semibold bg-[#222B33] hover:bg-slate-800 text-white rounded cursor-pointer whitespace-nowrap"
                  >
                    {submittingCluster ? t('savingLabel') : t('saveClusterBtn')}
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F3] border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                    <th className="py-2.5 px-4">{t('colClusterDistrict')}</th>
                    <th className="py-2.5 px-4">{t('colLangSync')}</th>
                    <th className="py-2.5 px-4 text-right">{t('colFieldSamples')}</th>
                    <th className="py-2.5 px-4 text-right">{t('colLinkedRuns')}</th>
                    <th className="py-2.5 px-4 text-right">{t('colHvisaRange')}</th>
                    <th className="py-2.5 px-4 text-right">{t('colExpertReview')}</th>
                    <th className="py-2.5 px-4 text-right">{t('colColdAlerts')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(overview?.clusterStats ?? []).map((cs) => {
                    const clusterMeta = overview?.clusters.find((c) => c.id === cs.clusterId);
                    const langInfo = TRIBAL_LANGUAGES.find((l) => l.code === cs.primaryLanguage);
                    return (
                      <tr key={cs.clusterId} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#222B33]">
                            {cs.clusterName}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {cs.clusterCode} · {cs.district}
                            {clusterMeta ? `, ${clusterMeta.stateName}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-800">{langInfo?.label ?? cs.primaryLanguage}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {clusterMeta?.connectivityProfile} · {clusterMeta?.activeChwCount ?? 0} ASHAs
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          {cs.linkedDispatchesCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {cs.linkedRunsCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-800 font-semibold">
                          {cs.hvisaCompatibleCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-800 font-semibold">
                          {cs.expertReviewCount}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <span
                            className={
                              cs.coldChainAlertCount > 0
                                ? 'text-rose-700 font-semibold'
                                : 'text-slate-500'
                            }
                          >
                            {cs.coldChainAlertCount}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mobile Clinic Camps Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-[#0B5D1E]" />
                <h2 className="text-base font-semibold text-[#222B33]">
                  {t('scheduleCampTitle')}
                </h2>
              </div>
              {!permissions.canManageClustersAndCamps ? (
                <p className="text-xs text-slate-600">PHC Coordinator or Admin role required to schedule mobile outreach camps.</p>
              ) : (
                <form onSubmit={handleCreateCamp} className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('campCodeLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={campCode}
                        onChange={(e) => setCampCode(e.target.value)}
                        className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('campDateLabel')}
                      </label>
                      <input
                        type="date"
                        required
                        value={campDate}
                        onChange={(e) => setCampDate(e.target.value)}
                        className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('campClusterLabel')}
                    </label>
                    <select
                      value={campClusterId}
                      onChange={(e) => setCampClusterId(e.target.value)}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                    >
                      {(overview?.clusters ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.district})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('campVillageLabel')}
                    </label>
                    <input
                      type="text"
                      required
                      value={campVillage}
                      onChange={(e) => setCampVillage(e.target.value)}
                      placeholder="e.g. Kuwakodi & Laheri"
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('campChwLabel')}
                      </label>
                      <input
                        type="text"
                        required
                        value={campChwId}
                        onChange={(e) => setCampChwId(e.target.value)}
                        className="w-full font-mono border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t('campHouseholdsLabel')}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={campHouseholds}
                        onChange={(e) => setCampHouseholds(e.target.value)}
                        className="w-full font-mono tabular-nums border border-slate-300 rounded px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t('campServicesLabel')}
                    </label>
                    <textarea
                      rows={2}
                      value={campServices}
                      onChange={(e) => setCampServices(e.target.value)}
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingCamp}
                    className="w-full px-4 py-2 text-xs font-semibold bg-[#222B33] hover:bg-slate-800 text-white rounded disabled:opacity-50 cursor-pointer"
                  >
                    {submittingCamp ? t('savingLabel') : t('scheduleCampBtn')}
                  </button>
                </form>
              )}
            </section>

            <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#222B33]">
                    {t('campsTableTitle')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{t('campsTableSub')}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F3] border-b border-slate-200 text-[11px] font-semibold text-slate-700">
                      <th className="py-2.5 px-4">{t('colCampDate')}</th>
                      <th className="py-2.5 px-4">{t('colClusterHamlets')}</th>
                      <th className="py-2.5 px-4">{t('colServices')}</th>
                      <th className="py-2.5 px-4 text-right">{t('colHouseholds')}</th>
                      <th className="py-2.5 px-4 text-right">{t('colStatus')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(overview?.camps ?? []).map((camp) => (
                      <tr key={camp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 align-top">
                          <div className="font-mono font-semibold text-[#222B33]">
                            {camp.campCode}
                          </div>
                          <div className="font-mono text-slate-600 mt-0.5">{camp.campDate}</div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-slate-900">{camp.villageName}</div>
                          <div className="text-[11px] text-slate-500">
                            {camp.clusterName} · {camp.leadChwId}
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-slate-700 max-w-xs">
                          {camp.servicesSummary}
                        </td>
                        <td className="py-3 px-4 align-top text-right font-mono tabular-nums">
                          {camp.expectedHouseholds}
                        </td>
                        <td className="py-3 px-4 align-top text-right">
                          {permissions.canManageClustersAndCamps ? (
                            <select
                              value={camp.status}
                              onChange={(e) =>
                                handleUpdateCampStatus(camp.id, e.target.value as CampStatus)
                              }
                              className="text-xs font-medium border border-slate-300 rounded px-2 py-1 bg-white"
                            >
                              <option value="SCHEDULED">{t('campScheduled')}</option>
                              <option value="ACTIVE">{t('campActive')}</option>
                              <option value="COMPLETED">{t('campCompleted')}</option>
                            </select>
                          ) : (
                            <span className="font-mono text-slate-700">{camp.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: Local-Language Community Health Cards & Audio Guide */}
      {activeTab === 'community_cards' && (
        <div className="space-y-6">
          {/* Language & Print Controls */}
          <section className="no-print bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#222B33]">
                  {t('selectLangTitle')}
                </h2>
                <p className="text-xs text-slate-600">{t('selectLangSub')}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
                  role="group"
                  aria-label="Select interface and audio language"
                >
                  {TRIBAL_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      aria-pressed={selectedLanguage === lang.code}
                      onClick={() => setSelectedLanguage(lang.code)}
                      className={`px-3.5 py-2 min-h-[38px] text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedLanguage === lang.code
                          ? 'bg-[#0F5A4B] text-white'
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      {lang.nativeLabel} ({lang.speechLocale})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Honest Audio Voice & Recorded Fallback Status Bar */}
            {audioStatus && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-md border px-3.5 py-2.5 text-xs space-y-1 ${
                  audioStatus.recordedFallbackAvailable ||
                  audioStatus.cloudTtsAvailable ||
                  audioStatus.matchedVoiceName
                    ? 'bg-[#ECFDF3] border-emerald-200 text-emerald-950'
                    : 'bg-[#FFFAEB] border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {audioStatus.recordedFallbackAvailable
                      ? `Recorded Audio Ready (${audioStatus.locale})`
                      : selectedLanguage === 'mr' && audioStatus.cloudTtsAvailable
                      ? `मराठी आवाज तयार · Cloud Marathi Voice Ready (${audioStatus.locale})`
                      : audioStatus.matchedVoiceName
                      ? `Speech Voice Ready: ${audioStatus.matchedVoiceName} (${audioStatus.matchedVoiceLang})`
                      : audioStatus.cloudTtsAvailable
                      ? `Cloud Voice Ready (${audioStatus.locale})`
                      : selectedLanguage === 'mr'
                      ? 'या डिव्हाइसवर मराठी (mr-IN) आवाज आढळला नाही · Marathi (mr-IN) Voice Not Installed on This Browser'
                      : `No strict ${audioStatus.locale} speech voice detected on this browser (${audioStatus.availableVoiceCount} system voices scanned)`}
                  </span>
                  <span className="font-mono text-[11px]">Locale: {audioStatus.locale}</span>
                </div>
                {selectedLanguage === 'mr' &&
                  !audioStatus.matchedVoiceName &&
                  !audioStatus.recordedFallbackAvailable &&
                  !audioStatus.cloudTtsAvailable && (
                    <p className="text-[11px] leading-relaxed text-amber-900">
                      SukshmaVedh never substitutes a Hindi or English voice when Marathi is
                      selected. To enable Marathi audio on this device, install a Marathi (
                      <code className="font-mono">mr-IN</code>) TTS voice pack or supply human
                      recordings at{' '}
                      <code className="font-mono">
                        {RECORDED_MARATHI_AUDIO_ASSETS.antibiotic_completion.path}
                      </code>
                      ,{' '}
                      <code className="font-mono">
                        {RECORDED_MARATHI_AUDIO_ASSETS.wound_hygiene.path}
                      </code>
                      , and{' '}
                      <code className="font-mono">
                        {RECORDED_MARATHI_AUDIO_ASSETS.sample_journey.path}
                      </code>
                      .
                    </p>
                  )}
              </div>
            )}

            {audioFeedback && (
              <div
                role={audioFeedback.type === 'warning' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-md border px-3.5 py-2.5 text-xs ${
                  audioFeedback.type === 'warning'
                    ? 'bg-[#FEF3F2] border-rose-300 text-[#B42318] font-medium'
                    : 'bg-[#EFF8FF] border-blue-200 text-slate-800'
                }`}
              >
                {audioFeedback.text}
              </div>
            )}
          </section>

          {/* Run-Specific Community / ASHA Summary Generator */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#222B33]">
                  {t('runSummaryTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t('runSummarySub')}</p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2">
                <select
                  value={selectedExperimentId ?? ''}
                  onChange={(e) => {
                    if (e.target.value) onSelectExperiment(e.target.value);
                  }}
                  className="font-mono text-xs border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                >
                  {experiments.map((exp) => (
                    <option key={exp.id} value={exp.id}>
                      {exp.runId}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={loadingSummary}
                  onClick={handleGenerateCommunitySummary}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#0B5D1E] hover:bg-[#094a17] disabled:opacity-50 text-white rounded cursor-pointer whitespace-nowrap"
                >
                  {loadingSummary ? '...' : t('refreshSummaryBtn')}
                </button>
              </div>
            </div>

            <div className="bg-[#FAF8F3] border border-slate-200 rounded p-4 space-y-3">
              <p className="text-sm text-slate-900 leading-relaxed">
                {loadingSummary ? '...' : communitySummary || '—'}
              </p>
              {communitySummary && (
                <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200">
                  <span className="text-[11px] font-mono text-slate-500">
                    {summarySource}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak('run-summary', communitySummary, selectedLanguage)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded cursor-pointer"
                    >
                      {speakingId === 'run-summary' ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-700" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#0B5D1E]" />
                      )}
                      <span>
                        {speakingId === 'run-summary' ? t('stopAudioBtn') : t('listenAudioBtn')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText('run-summary', communitySummary)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded cursor-pointer"
                    >
                      {copiedId === 'run-summary' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === 'run-summary' ? t('copiedSmsBtn') : t('copyTextBtn')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 3 Visual & Audio Health Awareness Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COMMUNITY_HEALTH_CARDS.map((card) => {
              const content = card.translations[selectedLanguage] ?? card.translations.en;
              const isSpeaking = speakingId === card.id;
              return (
                <article
                  key={card.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between space-y-4 print-only-break"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="p-2 bg-[#FAF8F3] border border-slate-200 rounded-md text-[#222B33]">
                        {card.iconType === 'shield' ? (
                          <ShieldCheck className="w-5 h-5 text-teal-800" />
                        ) : card.iconType === 'droplets' ? (
                          <Droplets className="w-5 h-5 text-[#0B5D1E]" />
                        ) : (
                          <ThermometerSnowflake className="w-5 h-5 text-sky-800" />
                        )}
                      </div>
                      <button
                        type="button"
                        aria-pressed={isSpeaking}
                        aria-label={`${isSpeaking ? t('stopAudioBtn') : t('listenAudioBtn')}: ${content.title}`}
                        onClick={() =>
                          handleSpeak(
                            card.id,
                            content.spokenScript,
                            selectedLanguage,
                            card.topicKey
                          )
                        }
                        className="no-print inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-bold border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-4 h-4 text-rose-700" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-[#0F5A4B]" />
                        )}
                        <span>{isSpeaking ? t('stopAudioBtn') : t('listenAudioBtn')}</span>
                      </button>
                    </div>

                    <h3 className="text-base font-bold text-[#222B33] leading-snug">
                      {content.title}
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">{content.summary}</p>

                    <ol className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-800 list-decimal list-inside">
                      {content.actionSteps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{t('communityAidLabel')}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          card.id,
                          `${content.title}\n${content.summary}\n- ${content.actionSteps.join('\n- ')}`
                        )
                      }
                      className="no-print text-[#0B5D1E] hover:underline font-medium cursor-pointer"
                    >
                      {copiedId === card.id ? t('copiedSmsBtn') : t('copyCardBtn')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeJourney && (
        <SampleJourneyModal
          journey={activeJourney}
          role={role}
          onClose={() => setActiveJourney(null)}
          onUpdated={(next) => {
            setActiveJourney(next);
            loadOverview();
          }}
        />
      )}
    </div>
  );
}
