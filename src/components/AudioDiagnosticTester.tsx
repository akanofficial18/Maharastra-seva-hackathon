import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileAudio,
  RefreshCw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import {
  checkCloudTtsStatus,
  checkRecordedAudioExists,
  getSpeechLocale,
  loadSpeechVoicesAsync,
  playLocalizedAudio,
  RECORDED_MARATHI_AUDIO_ASSETS,
  selectStrictVoice,
  stopLocalizedAudio,
  subscribeSpeechVoices,
  type RecordedAudioKey,
} from '../lib/speechAudio.ts';
import type { TribalLanguageCode } from '../types/hvisa.ts';

interface LangVoiceCheck {
  lang: TribalLanguageCode;
  label: string;
  locale: string;
  sampleText: string;
  recordedKey?: RecordedAudioKey;
  matchedVoiceName: string | null;
  matchedVoiceLang: string | null;
}

const TEST_SAMPLES: Array<{
  lang: TribalLanguageCode;
  label: string;
  sampleText: string;
  recordedKey?: RecordedAudioKey;
}> = [
  {
    lang: 'mr',
    label: 'Marathi (मराठी)',
    sampleText:
      'औषधांचा पूर्ण कोर्स वेळेवर पूर्ण करा. नमुन्यावर तुमचे नाव नसते तर फक्त सांकेतिक कोड असतो.',
    recordedKey: 'antibiotic_completion',
  },
  {
    lang: 'hi',
    label: 'Hindi (हिन्दी)',
    sampleText:
      'दवा का पूरा कोर्स समय पर खत्म करें। सैंपल बिना नाम के गुप्त कोड के साथ जिला लैब जाता है।',
  },
  {
    lang: 'en',
    label: 'English',
    sampleText:
      'Finish your full prescribed medicine course. Village samples travel with an anonymous code, never your name.',
  },
];

export function AudioDiagnosticTester() {
  const { lang } = useI18n();
  const at = getSiteText(lang).audioTester;

  const [voiceChecks, setVoiceChecks] = useState<LangVoiceCheck[]>([]);
  const [totalSystemVoices, setTotalSystemVoices] = useState(0);
  const [recordedStatus, setRecordedStatus] = useState<Record<string, boolean>>({});
  const [cloudTtsAvailable, setCloudTtsAvailable] = useState(false);
  const [checking, setChecking] = useState(true);
  const [playingLang, setPlayingLang] = useState<TribalLanguageCode | null>(null);
  const [activeSourceBanner, setActiveSourceBanner] = useState<{
    tone: 'ok' | 'warn';
    title: string;
    detail: string;
  } | null>(null);

  const runDiagnostics = useCallback(async () => {
    setChecking(true);
    const [voices, cloudStatus] = await Promise.all([
      loadSpeechVoicesAsync(1200),
      checkCloudTtsStatus(),
    ]);
    setTotalSystemVoices(voices.length);
    setCloudTtsAvailable(cloudStatus.available);

    setVoiceChecks(
      TEST_SAMPLES.map((s) => {
        const matched = selectStrictVoice(voices, s.lang);
        return {
          ...s,
          locale: getSpeechLocale(s.lang),
          matchedVoiceName: matched?.name ?? null,
          matchedVoiceLang: matched?.lang ?? null,
        };
      })
    );

    // Probe each of the 5 expected Marathi fallback files honestly (rejects HTML SPA fallbacks)
    const specs = Object.values(RECORDED_MARATHI_AUDIO_ASSETS);
    const entries = await Promise.all(
      specs.map(async (spec) => [spec.key, await checkRecordedAudioExists(spec.path)] as const)
    );
    setRecordedStatus(Object.fromEntries(entries));
    setChecking(false);
  }, []);

  useEffect(() => {
    runDiagnostics();
    const unsub = subscribeSpeechVoices(() => {
      runDiagnostics();
    });
    return () => {
      unsub();
      stopLocalizedAudio();
    };
  }, [runDiagnostics]);

  const handleTestPlay = async (item: LangVoiceCheck) => {
    if (playingLang === item.lang) {
      stopLocalizedAudio();
      setPlayingLang(null);
      return;
    }

    const localizedLabel = at.langLabels[item.lang] ?? item.label;
    setActiveSourceBanner(null);
    const res = await playLocalizedAudio({
      text: item.sampleText,
      lang: item.lang,
      recordedKey: item.recordedKey,
      rate: 0.92,
      onStart: (source, detail) => {
        setPlayingLang(item.lang);
        setActiveSourceBanner({
          tone: 'ok',
          title:
            source === 'RECORDED_AUDIO'
              ? at.recordedPlayingTitle(item.locale)
              : source === 'CLOUD_TTS'
              ? lang === 'mr'
                ? `मराठी क्लाउड आवाज सुरू आहे (${item.locale})`
                : lang === 'hi'
                ? `क्लाउड आवाज चल रही है (${item.locale})`
                : `Playing Gemini Cloud Voice (${item.locale})`
              : at.nativePlayingTitle(item.locale),
          detail:
            source === 'RECORDED_AUDIO'
              ? at.recordedDetail(detail)
              : source === 'CLOUD_TTS'
              ? detail
              : at.nativeDetail(detail),
        });
      },
      onEnd: () => {
        setPlayingLang((prev) => (prev === item.lang ? null : prev));
      },
      onError: (msg) => {
        setPlayingLang((prev) => (prev === item.lang ? null : prev));
        setActiveSourceBanner({
          tone: 'warn',
          title: at.unavailableTitle(localizedLabel),
          detail: msg,
        });
      },
    });

    if (!res.ok) {
      setPlayingLang(null);
      setActiveSourceBanner({
        tone: 'warn',
        title: at.notAvailableTitle(localizedLabel),
        detail: res.message,
      });
    }
  };

  const recordedSpecs = Object.values(RECORDED_MARATHI_AUDIO_ASSETS);
  const suppliedCount = recordedSpecs.filter((s) => recordedStatus[s.key]).length;

  return (
    <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
      <div className="px-5 py-4 border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">{at.title}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{at.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={runDiagnostics}
          disabled={checking}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 rounded-md cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          <span>{at.rescanBtn(totalSystemVoices)}</span>
        </button>
      </div>

      <div className="p-5 space-y-5">
        {activeSourceBanner && (
          <div
            role={activeSourceBanner.tone === 'warn' ? 'alert' : 'status'}
            aria-live="polite"
            className={`px-4 py-3 rounded-lg border text-xs space-y-1 ${
              activeSourceBanner.tone === 'ok'
                ? 'bg-[#ECFDF3] border-emerald-200 text-emerald-950'
                : 'bg-[#FEF3F2] border-rose-300 text-[#B42318]'
            }`}
          >
            <div className="font-bold flex items-center gap-1.5">
              {activeSourceBanner.tone === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-[#067647] shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#B42318] shrink-0" />
              )}
              <span>{activeSourceBanner.title}</span>
            </div>
            <p className="leading-relaxed">{activeSourceBanner.detail}</p>
          </div>
        )}

        {/* Language Test Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {voiceChecks.map((item) => {
            const isPlaying = playingLang === item.lang;
            const hasRecorded =
              item.lang === 'mr' && item.recordedKey ? Boolean(recordedStatus[item.recordedKey]) : false;
            const playable = Boolean(item.matchedVoiceName || hasRecorded || cloudTtsAvailable);
            const localizedLabel = at.langLabels[item.lang] ?? item.label;

            return (
              <div
                key={item.lang}
                className="p-4 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{localizedLabel}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#DDE3EA] text-slate-700">
                      {item.locale}
                    </span>
                  </div>

                  <div className="text-xs">
                    {hasRecorded ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#067647]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{at.recordedReady}</span>
                      </span>
                    ) : item.lang === 'mr' && cloudTtsAvailable ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#067647]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'mr'
                            ? 'मराठी क्लाउड आवाज तयार (Gemini mr-IN)'
                            : lang === 'hi'
                            ? 'मराठी क्लाउड वॉइस तैयार (Gemini mr-IN)'
                            : 'Cloud Voice Ready (Gemini mr-IN)'}
                        </span>
                      </span>
                    ) : item.matchedVoiceName ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#067647]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {at.nativeVoicePrefix} {item.matchedVoiceName}
                        </span>
                      </span>
                    ) : cloudTtsAvailable ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#067647]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {lang === 'mr'
                            ? `क्लाउड आवाज तयार (${item.locale})`
                            : lang === 'hi'
                            ? `क्लाउड वॉइस तैयार (${item.locale})`
                            : `Cloud Voice Ready (${item.locale})`}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#B54708]">
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{at.noVoiceInstalled(item.locale)}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                    &ldquo;{item.sampleText}&rdquo;
                  </p>
                </div>

                <button
                  type="button"
                  aria-pressed={isPlaying}
                  onClick={() => handleTestPlay(item)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-bold rounded-md border cursor-pointer transition-colors ${
                    isPlaying
                      ? 'bg-rose-700 border-rose-700 text-white'
                      : playable
                      ? 'bg-[#0F5A4B] border-[#0F5A4B] hover:bg-[#0B463A] text-white'
                      : 'bg-white border-amber-400 text-[#B54708] hover:bg-amber-50'
                  }`}
                >
                  {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>
                    {isPlaying
                      ? at.stopPlayback
                      : playable
                      ? at.testBtn(localizedLabel)
                      : at.testVerifyErrBtn(localizedLabel)}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Recorded Marathi Audio Files Inventory */}
        <div className="space-y-2.5 pt-2 border-t border-[#DDE3EA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <FileAudio className="w-4 h-4 text-[#0F5A4B]" />
              <span>{at.fallbackTitle(suppliedCount)}</span>
            </div>
            <span className="text-[11px] text-slate-500">{at.verifiedHint}</span>
          </div>

          <div className="overflow-x-auto border border-[#DDE3EA] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F8FA] border-b border-[#DDE3EA] text-[11px] font-bold text-slate-700">
                  <th className="py-2 px-3">{at.colAssetPath}</th>
                  <th className="py-2 px-3">{at.colPurpose}</th>
                  <th className="py-2 px-3 text-right">{at.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE3EA]">
                {recordedSpecs.map((spec) => {
                  const present = Boolean(recordedStatus[spec.key]);
                  return (
                    <tr key={spec.key}>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-900">
                        public{spec.path}
                      </td>
                      <td className="py-2 px-3 text-slate-600">
                        {at.assetDescriptions[spec.key] ?? spec.description}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        {present ? (
                          <span className="px-2 py-0.5 rounded bg-[#ECFDF3] text-[#067647] font-mono text-[10px] font-bold">
                            {at.verifiedBadge}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-[#FFFAEB] text-[#B54708] border border-amber-300 font-mono text-[10px] font-bold">
                            {at.missingBadge}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
