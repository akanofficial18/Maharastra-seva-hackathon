import type { TribalLanguageCode } from '../types/hvisa.ts';

export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

export type RecordedAudioKey =
  | 'antibiotic_completion'
  | 'wound_hygiene'
  | 'sample_journey'
  | 'asha_sample_registration'
  | 'asha_phc_handover';

export interface RecordedAudioSpec {
  key: RecordedAudioKey;
  lang: TribalLanguageCode;
  path: string;
  description: string;
}

/**
 * Canonical paths for optional human-recorded Marathi fallback audio files.
 * Supply real MP3/WAV/OGG recordings under public/audio/mr/ when deploying to devices
 * without native mr-IN SpeechSynthesis voices. The client verifies Content-Type: audio/*
 * before attempting playback and never pretends missing assets exist.
 */
export const RECORDED_MARATHI_AUDIO_ASSETS: Record<RecordedAudioKey, RecordedAudioSpec> = {
  antibiotic_completion: {
    key: 'antibiotic_completion',
    lang: 'mr',
    path: '/audio/mr/antibiotic_completion.mp3',
    description: 'Marathi audio guide: Finish full prescribed medicine course',
  },
  wound_hygiene: {
    key: 'wound_hygiene',
    lang: 'mr',
    path: '/audio/mr/wound_hygiene.mp3',
    description: 'Marathi audio guide: Clean water & safe wound care',
  },
  sample_journey: {
    key: 'sample_journey',
    lang: 'mr',
    path: '/audio/mr/sample_journey.mp3',
    description: 'Marathi audio guide: Anonymized village sample journey & cold-chain',
  },
  asha_sample_registration: {
    key: 'asha_sample_registration',
    lang: 'mr',
    path: '/audio/mr/asha_sample_registration.mp3',
    description: 'Marathi ASHA instruction: Registering a field sample & QR label',
  },
  asha_phc_handover: {
    key: 'asha_phc_handover',
    lang: 'mr',
    path: '/audio/mr/asha_phc_handover.mp3',
    description: 'Marathi ASHA instruction: Handing over collected sample to PHC',
  },
};

export function getSpeechLocale(lang: TribalLanguageCode): string {
  switch (lang) {
    case 'mr':
      return 'mr-IN';
    case 'hi':
      return 'hi-IN';
    case 'en':
    default:
      return 'en-IN';
  }
}

function normalizeLangTag(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-');
}

/**
 * Strictly selects a SpeechSynthesis voice matching the requested language.
 * NEVER silently substitutes a Hindi or English voice when Marathi (mr-IN) is selected.
 */
export function selectStrictVoice<T extends VoiceLike>(
  voices: readonly T[],
  lang: TribalLanguageCode
): T | null {
  if (!voices || voices.length === 0) return null;

  if (lang === 'mr') {
    const exactMrIn = voices.find((v) => normalizeLangTag(v.lang) === 'mr-in');
    if (exactMrIn) return exactMrIn;

    const anyMr = voices.find((v) => {
      const tag = normalizeLangTag(v.lang);
      return tag === 'mr' || tag.startsWith('mr-');
    });
    if (anyMr) return anyMr;

    const namedMarathi = voices.find((v) => /\bmarathi\b|मराठी/i.test(v.name));
    if (namedMarathi) return namedMarathi;

    // Strictly return null — do NOT fall back to hi-IN or en-* for Marathi
    return null;
  }

  if (lang === 'hi') {
    const exactHiIn = voices.find((v) => normalizeLangTag(v.lang) === 'hi-in');
    if (exactHiIn) return exactHiIn;

    const anyHi = voices.find((v) => {
      const tag = normalizeLangTag(v.lang);
      return tag === 'hi' || tag.startsWith('hi-');
    });
    if (anyHi) return anyHi;

    const namedHindi = voices.find((v) => /\bhindi\b|हिन्दी|हिंदी/i.test(v.name));
    if (namedHindi) return namedHindi;

    return null;
  }

  // English: prefer en-IN, then en-GB / en-US, then any en-* voice
  const preferredOrder = ['en-in', 'en-gb', 'en-us'];
  for (const pref of preferredOrder) {
    const found = voices.find((v) => normalizeLangTag(v.lang) === pref);
    if (found) return found;
  }
  const anyEn = voices.find((v) => {
    const tag = normalizeLangTag(v.lang);
    return tag === 'en' || tag.startsWith('en-');
  });
  return anyEn ?? null;
}

/**
 * Verifies that a recorded audio asset genuinely exists and is served with an audio/* MIME type.
 * Rejects SPA fallback HTML responses (e.g. 200 text/html) so missing recordings are never faked.
 */
export async function checkRecordedAudioExists(
  url: string,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  try {
    const res = await fetchImpl(url, { method: 'HEAD', cache: 'no-store' });
    if (!res.ok) return false;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    return contentType.startsWith('audio/') || contentType.includes('ogg') || contentType.includes('mpeg');
  } catch {
    return false;
  }
}

const recordedExistsCache = new Map<string, boolean>();

export async function getVerifiedRecordedAudioUrl(
  lang: TribalLanguageCode,
  audioKey?: RecordedAudioKey
): Promise<{ url: string | null; expectedPath: string | null }> {
  if (lang !== 'mr' || !audioKey) {
    return { url: null, expectedPath: null };
  }
  const spec = RECORDED_MARATHI_AUDIO_ASSETS[audioKey];
  if (!spec) return { url: null, expectedPath: null };

  if (recordedExistsCache.has(spec.path)) {
    return {
      url: recordedExistsCache.get(spec.path) ? spec.path : null,
      expectedPath: spec.path,
    };
  }
  const exists = await checkRecordedAudioExists(spec.path);
  recordedExistsCache.set(spec.path, exists);
  return {
    url: exists ? spec.path : null,
    expectedPath: spec.path,
  };
}

/**
 * Loads browser SpeechSynthesis voices asynchronously, waiting for `voiceschanged`
 * when getVoices() initially returns empty (common on Chromium / Android / Edge).
 */
export function loadSpeechVoicesAsync(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }
  const synth = window.speechSynthesis;
  const initial = synth.getVoices();
  if (initial.length > 0) {
    return Promise.resolve(initial);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(synth.getVoices());
    };
    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) {
        finish();
      }
    };
    const timer = window.setTimeout(finish, timeoutMs);
    const cleanup = () => {
      window.clearTimeout(timer);
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', onVoicesChanged);
      }
    };
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', onVoicesChanged);
    } else {
      synth.onvoiceschanged = onVoicesChanged;
    }
  });
}

export function subscribeSpeechVoices(
  onUpdate: (voices: SpeechSynthesisVoice[]) => void
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onUpdate([]);
    return () => {};
  }
  const synth = window.speechSynthesis;
  const emit = () => onUpdate(synth.getVoices());
  emit();

  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', emit);
    return () => synth.removeEventListener('voiceschanged', emit);
  }
  const prev = synth.onvoiceschanged;
  synth.onvoiceschanged = emit;
  return () => {
    if (synth.onvoiceschanged === emit) {
      synth.onvoiceschanged = prev ?? null;
    }
  };
}

export interface AudioStatusReport {
  lang: TribalLanguageCode;
  locale: string;
  speechSupported: boolean;
  matchedVoiceName: string | null;
  matchedVoiceLang: string | null;
  availableVoiceCount: number;
  recordedFallbackAvailable: boolean;
  expectedRecordedPath: string | null;
  cloudTtsAvailable: boolean;
  cloudTtsModel: string | null;
}

export async function checkCloudTtsStatus(
  fetchImpl: typeof fetch = fetch
): Promise<{ available: boolean; model: string | null }> {
  try {
    const res = await fetchImpl('/api/tts/status', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return { available: false, model: null };
    const data = (await res.json()) as { available?: boolean; model?: string };
    return {
      available: Boolean(data.available),
      model: data.model ?? null,
    };
  } catch {
    return { available: false, model: null };
  }
}

export async function inspectAudioAvailability(
  lang: TribalLanguageCode,
  sampleAudioKey?: RecordedAudioKey
): Promise<AudioStatusReport> {
  const locale = getSpeechLocale(lang);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, recorded, cloudStatus] = await Promise.all([
    speechSupported ? loadSpeechVoicesAsync(800) : Promise.resolve([]),
    getVerifiedRecordedAudioUrl(lang, sampleAudioKey),
    checkCloudTtsStatus(),
  ]);
  const matched = selectStrictVoice(voices, lang);

  return {
    lang,
    locale,
    speechSupported,
    matchedVoiceName: matched?.name ?? null,
    matchedVoiceLang: matched?.lang ?? null,
    availableVoiceCount: voices.length,
    recordedFallbackAvailable: Boolean(recorded.url),
    expectedRecordedPath: recorded.expectedPath,
    cloudTtsAvailable: cloudStatus.available,
    cloudTtsModel: cloudStatus.model,
  };
}

export type AudioPlaybackSource = 'RECORDED_AUDIO' | 'CLOUD_TTS' | 'SPEECH_SYNTHESIS';

export type PlayAudioResult =
  | { ok: true; source: 'RECORDED_AUDIO'; assetPath: string; locale: string }
  | { ok: true; source: 'CLOUD_TTS'; model: string; voiceName: string; locale: string }
  | { ok: true; source: 'SPEECH_SYNTHESIS'; voiceName: string; locale: string }
  | {
      ok: false;
      reason: 'UNSUPPORTED' | 'NO_VOICE_FOR_LANGUAGE' | 'PLAYBACK_ERROR';
      message: string;
      expectedRecordedPath?: string | null;
    };

let activeHtmlAudio: HTMLAudioElement | null = null;
let activePlaySeq = 0;
const cloudWavUrlCache = new Map<string, string>();

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function stopLocalizedAudio(): void {
  activePlaySeq += 1;
  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function formatMissingVoiceMessage(
  lang: TribalLanguageCode,
  expectedRecordedPath?: string | null
): string {
  if (lang === 'mr') {
    const fileHint = expectedRecordedPath
      ? ` किंवा रेकॉर्ड केलेली ऑडिओ फाईल "${expectedRecordedPath}" उपलब्ध करा.`
      : ' किंवा public/audio/mr/ मध्ये रेकॉर्ड केलेल्या मराठी MP3 फाईल्स जोडा.';
    return `या ब्राउझर किंवा डिव्हाइसवर मराठी (mr-IN) आवाज उपलब्ध नाही. आम्ही मराठीऐवजी हिंदी किंवा इंग्रजी आवाज वापरत नाही. कृपया डिव्हाइसच्या TTS सेटिंग्जमध्ये मराठी (mr-IN) व्हॉइस पॅक सुरू करा${fileHint}`;
  }
  if (lang === 'hi') {
    return 'इस ब्राउज़र या डिवाइस पर हिन्दी (hi-IN) वॉइस उपलब्ध नहीं है। कृपया डिवाइस की Text-to-Speech सेटिंग्स में हिन्दी (hi-IN) वॉइस पैक सक्रिय करें।';
  }
  return 'No compatible English speech synthesis voice was found on this browser/device. Please check your system Text-to-Speech voice settings.';
}

async function fetchCloudTtsUrl(
  text: string,
  lang: TribalLanguageCode
): Promise<{ url: string; model: string; voiceName: string; locale: string } | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const cacheKey = `${lang}:${trimmed}`;
  const existingUrl = cloudWavUrlCache.get(cacheKey);
  if (existingUrl) {
    return {
      url: existingUrl,
      model: 'gemini-3.8-flash-lite-tts',
      voiceName: 'Kore',
      locale: getSpeechLocale(lang),
    };
  }

  try {
    const res = await fetch('/api/tts/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ text: trimmed, lang }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      audioBase64?: string;
      mimeType?: string;
      model?: string;
      voiceName?: string;
      locale?: string;
    };
    if (!data.ok || !data.audioBase64) return null;

    const blobUrl = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
    if (cloudWavUrlCache.size >= 30) {
      const oldest = cloudWavUrlCache.entries().next().value;
      if (oldest) {
        URL.revokeObjectURL(oldest[1]);
        cloudWavUrlCache.delete(oldest[0]);
      }
    }
    cloudWavUrlCache.set(cacheKey, blobUrl);
    return {
      url: blobUrl,
      model: data.model || 'gemini-3.8-flash-lite-tts',
      voiceName: data.voiceName || 'Kore',
      locale: data.locale || getSpeechLocale(lang),
    };
  } catch {
    return null;
  }
}

/**
 * Plays audio strictly in the requested language:
 * 1. For Marathi with a recorded key, prefers a verified real recorded audio file if present.
 * 2. For Marathi (or when no local browser voice exists for the requested language),
 *    synthesizes crisp native speech server-side via Gemini TTS (`POST /api/tts/speak`).
 * 3. Falls back to native Web SpeechSynthesis strictly matched to the requested language
 *    (mr-IN for Marathi, hi-IN for Hindi, en-* for English).
 * 4. NEVER silently substitutes Hindi or English when Marathi is selected.
 */
export async function playLocalizedAudio(options: {
  text: string;
  lang: TribalLanguageCode;
  recordedKey?: RecordedAudioKey;
  rate?: number;
  onStart?: (source: AudioPlaybackSource, detail: string) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}): Promise<PlayAudioResult> {
  const { text, lang, recordedKey, rate = 0.92, onStart, onEnd, onError } = options;
  const locale = getSpeechLocale(lang);

  stopLocalizedAudio();
  const playSeq = activePlaySeq;

  // 1. Check verified recorded Marathi audio fallback first
  const recorded = await getVerifiedRecordedAudioUrl(lang, recordedKey);
  if (playSeq !== activePlaySeq) {
    return { ok: false, reason: 'PLAYBACK_ERROR', message: 'Playback superseded.' };
  }
  if (recorded.url && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(recorded.url);
      activeHtmlAudio = audio;
      audio.onended = () => {
        if (activeHtmlAudio === audio) activeHtmlAudio = null;
        onEnd?.();
      };
      audio.onerror = () => {
        if (activeHtmlAudio === audio) activeHtmlAudio = null;
        const msg =
          lang === 'mr'
            ? `रेकॉर्ड केलेली मराठी ऑडिओ फाईल (${recorded.url}) प्ले करण्यात त्रुटी आली.`
            : `Failed to play recorded audio asset (${recorded.url}).`;
        onError?.(msg);
      };
      onStart?.('RECORDED_AUDIO', recorded.url);
      await audio.play();
      return { ok: true, source: 'RECORDED_AUDIO', assetPath: recorded.url, locale };
    } catch {
      activeHtmlAudio = null;
    }
  }

  // 2. Check native voices so we know whether browser TTS has a strict match
  const hasSpeechSynthesis = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const voices = hasSpeechSynthesis ? await loadSpeechVoicesAsync(1200) : [];
  if (playSeq !== activePlaySeq) {
    return { ok: false, reason: 'PLAYBACK_ERROR', message: 'Playback superseded.' };
  }
  const matchedVoice = selectStrictVoice(voices, lang);

  // For Marathi (which most desktop browsers lack natively) or when no local strict voice exists,
  // use server-side Gemini TTS (/api/tts/speak) first for clear, natural speech.
  if ((lang === 'mr' || !matchedVoice) && typeof Audio !== 'undefined') {
    const cloudAudio = await fetchCloudTtsUrl(text, lang);
    if (playSeq !== activePlaySeq) {
      return { ok: false, reason: 'PLAYBACK_ERROR', message: 'Playback superseded.' };
    }
    if (cloudAudio) {
      try {
        const audio = new Audio(cloudAudio.url);
        activeHtmlAudio = audio;
        audio.onended = () => {
          if (activeHtmlAudio === audio) activeHtmlAudio = null;
          onEnd?.();
        };
        audio.onerror = () => {
          if (activeHtmlAudio === audio) activeHtmlAudio = null;
          const msg =
            lang === 'mr'
              ? 'मराठी आवाज ऑडिओ प्ले करताना त्रुटी आली.'
              : 'Failed to play synthesized voice audio.';
          onError?.(msg);
        };
        const detail =
          lang === 'mr'
            ? `मराठी आवाज · Gemini TTS (${cloudAudio.locale})`
            : `${cloudAudio.voiceName} · Gemini TTS (${cloudAudio.locale})`;
        onStart?.('CLOUD_TTS', detail);
        await audio.play();
        return {
          ok: true,
          source: 'CLOUD_TTS',
          model: cloudAudio.model,
          voiceName: cloudAudio.voiceName,
          locale: cloudAudio.locale,
        };
      } catch {
        activeHtmlAudio = null;
        // Fall through to strict native TTS if audio element playback fails
      }
    }
  }

  // 3. Native Web Speech Synthesis with strict language matching (no cross-language fallback)
  if (!hasSpeechSynthesis) {
    const message =
      lang === 'mr'
        ? 'या ब्राउझरमध्ये ऑडिओ वाचन (SpeechSynthesis) समर्थित नाही आणि क्लाउड मराठी आवाज उपलब्ध नाही.'
        : lang === 'hi'
        ? 'इस ब्राउज़र में ऑडियो रीड-अलाउड समर्थित नहीं है।'
        : 'Browser speech synthesis is not supported on this device.';
    onError?.(message);
    return {
      ok: false,
      reason: 'UNSUPPORTED',
      message,
      expectedRecordedPath: recorded.expectedPath,
    };
  }

  if (!matchedVoice) {
    const message = formatMissingVoiceMessage(lang, recorded.expectedPath);
    onError?.(message);
    return {
      ok: false,
      reason: 'NO_VOICE_FOR_LANGUAGE',
      message,
      expectedRecordedPath: recorded.expectedPath,
    };
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = matchedVoice;
    utterance.lang = locale;
    utterance.rate = rate;
    utterance.onend = () => onEnd?.();
    utterance.onerror = (ev) => {
      if (ev.error === 'canceled' || ev.error === 'interrupted') {
        onEnd?.();
        return;
      }
      const msg =
        lang === 'mr'
          ? `मराठी ऑडिओ प्ले करताना त्रुटी आली (${ev.error}).`
          : lang === 'hi'
          ? `हिन्दी ऑडियो चलाने में त्रुटि (${ev.error})।`
          : `Audio playback error (${ev.error}).`;
      onError?.(msg);
    };
    onStart?.('SPEECH_SYNTHESIS', `${matchedVoice.name} (${matchedVoice.lang})`);
    window.speechSynthesis.speak(utterance);
    return {
      ok: true,
      source: 'SPEECH_SYNTHESIS',
      voiceName: matchedVoice.name,
      locale,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Speech playback failed.';
    onError?.(msg);
    return { ok: false, reason: 'PLAYBACK_ERROR', message: msg };
  }
}
