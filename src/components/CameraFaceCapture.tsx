import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  ScanFace,
  ShieldCheck,
  VideoOff,
} from 'lucide-react';
import {
  analyzeLiveFrameQuality,
  extractFaceCaptureFromSource,
  type FaceExtractionResult,
  type FaceQualityStatus,
} from '../lib/faceBiometrics.ts';

export interface CameraFaceCaptureCopy {
  startingCamera: string;
  cameraUnavailable: string;
  cameraHint: string;
  retryCameraBtn: string;
  shutterBtn: string;
  retakeBtn: string;
  confirmLoginBtn: string;
  confirmEnrollBtn: string;
  processingBtn: string;
  labelPrompt?: string;
  qualityGood: string;
  qualityLowLight: string;
  qualityTooBright: string;
  qualityLowDetail: string;
  capturedPreviewAlt: string;
  liveFeedAlt: string;
  livenessLabel: string;
}

interface CameraFaceCaptureProps {
  mode: 'login' | 'enroll';
  busy?: boolean;
  copy: CameraFaceCaptureCopy;
  onCaptureConfirmed: (payload: {
    captureDataUrl: string;
    descriptor: number[];
    livenessScore: number;
    label?: string;
  }) => void | Promise<void>;
  onCancel?: () => void;
  defaultLabel?: string;
  autoSubmitOnShutter?: boolean;
}

export function CameraFaceCapture({
  mode,
  busy = false,
  copy,
  onCaptureConfirmed,
  onCancel,
  defaultLabel = '',
  autoSubmitOnShutter = false,
}: CameraFaceCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevSampleRef = useRef<Uint8ClampedArray | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'unavailable'>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [quality, setQuality] = useState<FaceQualityStatus>('good');
  const [captureResult, setCaptureResult] = useState<FaceExtractionResult | null>(null);
  const [captureLabel, setCaptureLabel] = useState(defaultLabel);
  const [processingLocal, setProcessingLocal] = useState(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCameraStream();
    setCameraError(null);
    setCameraState('starting');

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraState('unavailable');
      setCameraError(copy.cameraUnavailable);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraState('active');
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraState('unavailable');
      setCameraError(
        err instanceof Error && err.message ? `${copy.cameraUnavailable} (${err.message})` : copy.cameraUnavailable
      );
    }
  }, [copy.cameraUnavailable, stopCameraStream]);

  useEffect(() => {
    if (!captureResult) {
      void startCamera();
    } else {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [captureResult, startCamera, stopCameraStream]);

  // Periodic frame lighting & sharpness analysis while camera is live
  useEffect(() => {
    if (cameraState !== 'active' || captureResult) return;
    const intervalId = window.setInterval(() => {
      const video = videoRef.current;
      if (!video) return;
      const analysis = analyzeLiveFrameQuality(video, prevSampleRef.current, true);
      if (analysis) {
        prevSampleRef.current = analysis.sample;
        setQuality(analysis.quality);
      }
    }, 450);
    return () => window.clearInterval(intervalId);
  }, [cameraState, captureResult]);

  const qualityText =
    quality === 'lowLight'
      ? copy.qualityLowLight
      : quality === 'tooBright'
      ? copy.qualityTooBright
      : quality === 'lowDetail'
      ? copy.qualityLowDetail
      : copy.qualityGood;

  const handleShutterCapture = async () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'active' || busy || processingLocal) return;
    setCameraError(null);
    setProcessingLocal(true);
    try {
      const extracted = extractFaceCaptureFromSource(video, {
        mirror: true,
        previousSample: prevSampleRef.current,
      });
      setQuality(extracted.quality);

      if (autoSubmitOnShutter) {
        setCaptureResult(extracted);
        await onCaptureConfirmed({
          captureDataUrl: extracted.captureDataUrl,
          descriptor: extracted.descriptor,
          livenessScore: extracted.livenessScore,
          label: captureLabel.trim() || undefined,
        });
      } else {
        setCaptureResult(extracted);
      }
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : copy.qualityLowDetail);
    } finally {
      setProcessingLocal(false);
    }
  };

  const handleConfirm = async () => {
    if (!captureResult || busy || processingLocal) return;
    await onCaptureConfirmed({
      captureDataUrl: captureResult.captureDataUrl,
      descriptor: captureResult.descriptor,
      livenessScore: captureResult.livenessScore,
      label: captureLabel.trim() || undefined,
    });
  };

  const handleRetake = () => {
    setCaptureResult(null);
    setCameraError(null);
  };

  const isDisabled = busy || processingLocal;

  return (
    <div className="rounded-2xl border border-[#DDE3EA] bg-[#F7FAFC] p-4 sm:p-5 space-y-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1F2933]">
          <ScanFace className="w-4 h-4 text-[#0F5A4B] shrink-0" />
          <span>{captureResult ? copy.livenessLabel : qualityText}</span>
        </div>
        {captureResult && (
          <span className="text-xs font-mono font-semibold text-[#0F5A4B]">
            {Math.round(captureResult.livenessScore * 100)}%
          </span>
        )}
      </div>

      {/* Touch-friendly 4:3 Viewfinder or Captured Preview */}
      <div className="relative aspect-[4/3] w-full max-w-[440px] mx-auto rounded-2xl overflow-hidden bg-[#0F1B20] border-2 border-[#0F5A4B]/30 shadow-inner flex items-center justify-center">
        {captureResult ? (
          <>
            <img
              src={captureResult.captureDataUrl}
              alt={copy.capturedPreviewAlt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-4 py-3 flex items-center justify-between text-white">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#6EE7B7]" />
                <span>{qualityText}</span>
              </div>
              <span className="text-[11px] font-mono opacity-90">
                {captureResult.descriptor.length}D
              </span>
            </div>
          </>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label={copy.liveFeedAlt}
              className={`w-full h-full object-cover -scale-x-100 transition-opacity duration-200 ${
                cameraState === 'active' ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Biometric Face Alignment Oval Reticle */}
            {cameraState === 'active' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div
                  className={`w-[56%] h-[74%] rounded-[50%] border-2 transition-colors duration-200 ${
                    quality === 'good'
                      ? 'border-[#34D399] shadow-[0_0_0_9999px_rgba(9,17,22,0.34)]'
                      : 'border-[#FBBF24] shadow-[0_0_0_9999px_rgba(9,17,22,0.42)]'
                  }`}
                />
              </div>
            )}

            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-white/90">
                <Camera className="w-8 h-8 text-[#6EE7B7]" />
                <span className="text-sm font-medium">{copy.startingCamera}</span>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white/90 bg-[#132127]">
                <VideoOff className="w-9 h-9 text-[#FBBF24]" />
                <p className="text-xs sm:text-sm leading-relaxed max-w-xs">
                  {cameraError || copy.cameraUnavailable}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {cameraError && cameraState !== 'unavailable' && (
        <div
          role="alert"
          className="text-xs text-[#B3261E] bg-[#FDF2F2] border border-[#E6B8B5] rounded-xl px-3.5 py-2.5"
        >
          {cameraError}
        </div>
      )}

      {!captureResult && (
        <p className="text-xs text-[#1F2933]/75 text-center leading-relaxed">{copy.cameraHint}</p>
      )}

      {/* Optional device label in enroll mode once captured */}
      {mode === 'enroll' && captureResult && copy.labelPrompt && (
        <div className="max-w-[440px] mx-auto">
          <label className="block text-xs font-semibold text-[#1F2933] mb-1.5">
            {copy.labelPrompt}
          </label>
          <input
            type="text"
            maxLength={60}
            value={captureLabel}
            onChange={(e) => setCaptureLabel(e.target.value)}
            placeholder="e.g. Lab Desk / Mobile Clinic"
            className="w-full min-h-[44px] text-sm border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 bg-white text-[#1F2933] focus:outline-2 focus:outline-[#0F5A4B]"
          />
        </div>
      )}

      {/* Thumb-zone touch actions — real-time camera only */}
      {!captureResult ? (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          {cameraState === 'active' && (
            <button
              type="button"
              disabled={isDisabled}
              onClick={handleShutterCapture}
              aria-label={copy.shutterBtn}
              className="w-full sm:w-auto min-h-[56px] px-8 py-3 text-base font-bold rounded-full bg-[#0F5A4B] hover:bg-[#0B463A] active:scale-[0.96] touch-manipulation text-white shadow-md inline-flex items-center justify-center gap-2.5 cursor-pointer transition-transform disabled:opacity-50 whitespace-nowrap"
            >
              <span className="w-5 h-5 rounded-full border-2 border-white flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
              </span>
              <span>{isDisabled ? copy.processingBtn : copy.shutterBtn}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => void startCamera()}
            className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] active:scale-[0.98] touch-manipulation text-[#1F2933] inline-flex items-center justify-center gap-2 cursor-pointer transition-transform disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{copy.retryCameraBtn}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 max-w-[440px] mx-auto">
          <button
            type="button"
            disabled={isDisabled}
            onClick={handleRetake}
            className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 text-sm font-semibold rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] active:scale-[0.98] touch-manipulation text-[#1F2933] inline-flex items-center justify-center gap-2 cursor-pointer transition-transform disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{copy.retakeBtn}</span>
          </button>

          <button
            type="button"
            disabled={isDisabled}
            onClick={handleConfirm}
            className="w-full sm:flex-1 min-h-[48px] px-6 py-2.5 text-sm sm:text-base font-bold rounded-xl bg-[#0F5A4B] hover:bg-[#0B463A] active:scale-[0.98] touch-manipulation text-white shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-transform disabled:opacity-50 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {isDisabled
                ? copy.processingBtn
                : mode === 'login'
                ? copy.confirmLoginBtn
                : copy.confirmEnrollBtn}
            </span>
          </button>
        </div>
      )}

      {onCancel && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onCancel();
            }}
            className="min-h-[44px] px-4 text-xs font-semibold text-[#1F2933]/75 hover:text-[#0F5A4B] cursor-pointer"
          >
            {copy.retakeBtn}
          </button>
        </div>
      )}
    </div>
  );
}
