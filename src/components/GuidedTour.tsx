import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  FileText,
  LayoutGrid,
  Loader2,
  LocateFixed,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { playLocalizedAudio, stopLocalizedAudio } from '../lib/speechAudio.ts';
import {
  buildPublicInteractiveTourSteps,
  buildWorkspaceInteractiveTourSteps,
  getTourUiLabels,
  resolveCurrentTourPage,
  type TourPageKey,
  type TourStep,
} from '../lib/tourContent.ts';
import type { AuthUser, TribalLanguageCode } from '../types/hvisa.ts';

export type { TourPageKey, TourStep };
export { resolveCurrentTourPage };

const TOUR_STORAGE_PREFIX = 'sukshmavedh_tour_seen_v1';

export function getTourStorageKey(user: AuthUser | null): string {
  if (!user) return `${TOUR_STORAGE_PREFIX}:public`;
  return `${TOUR_STORAGE_PREFIX}:${user.username}:${user.role}`;
}

export function hasCompletedTour(user: AuthUser | null): boolean {
  try {
    return window.localStorage.getItem(getTourStorageKey(user)) === '1';
  } catch {
    return false;
  }
}

export function markTourCompleted(user: AuthUser | null): void {
  try {
    window.localStorage.setItem(getTourStorageKey(user), '1');
  } catch {
    // ignore storage quota errors
  }
}

export function buildPublicTourSteps(lang: TribalLanguageCode = 'en'): TourStep[] {
  return buildPublicInteractiveTourSteps(lang);
}

export function buildWorkspaceTourSteps(
  user: AuthUser,
  lang: TribalLanguageCode = 'en'
): TourStep[] {
  return buildWorkspaceInteractiveTourSteps(user, lang);
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTourProps {
  open: boolean;
  steps: TourStep[];
  currentStepIndex: number;
  currentPageKey: TourPageKey;
  scopeMode: 'page' | 'all';
  onScopeModeChange: (nextScope: 'page' | 'all') => void;
  onStepChange: (nextIndex: number) => void;
  onClose: (markDone: boolean) => void;
  onRestart: () => void;
}

export function GuidedTour({
  open,
  steps,
  currentStepIndex,
  currentPageKey,
  scopeMode,
  onScopeModeChange,
  onStepChange,
  onClose,
  onRestart,
}: GuidedTourProps) {
  const { lang } = useI18n();
  const ui = getTourUiLabels(lang);

  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [pulseTick, setPulseTick] = useState(0);

  // Filter steps if viewing "This Page" only (fall back to all steps if page has no dedicated match)
  const visibleEntries = useMemo(() => {
    const indexed = steps.map((step, globalIndex) => ({ step, globalIndex }));
    if (scopeMode === 'page') {
      const pageMatches = indexed.filter((item) => item.step.pageKey === currentPageKey);
      if (pageMatches.length > 0) return pageMatches;
    }
    return indexed;
  }, [steps, scopeMode, currentPageKey]);

  const activeVisiblePos = useMemo(() => {
    const found = visibleEntries.findIndex((item) => item.globalIndex === currentStepIndex);
    return found >= 0 ? found : 0;
  }, [visibleEntries, currentStepIndex]);

  const activeEntry = visibleEntries[activeVisiblePos] ?? visibleEntries[0] ?? null;
  const step = activeEntry?.step ?? null;

  // Unique pages available in "All Pages" quick jumper
  const pageSummaries = useMemo(() => {
    const map = new Map<TourPageKey, { pageKey: TourPageKey; pageTitle: string; firstIndex: number }>();
    steps.forEach((s, idx) => {
      if (!map.has(s.pageKey)) {
        map.set(s.pageKey, { pageKey: s.pageKey, pageTitle: s.pageTitle, firstIndex: idx });
      }
    });
    return Array.from(map.values());
  }, [steps]);

  const currentPageStepCount = useMemo(() => {
    const count = steps.filter((s) => s.pageKey === currentPageKey).length;
    return count > 0 ? count : steps.length;
  }, [steps, currentPageKey]);

  const measureAndScrollSpotlight = useCallback(
    (shouldScroll: boolean) => {
      if (!open || !step?.targetSelector) {
        setSpotlight(null);
        return;
      }
      const el = document.querySelector(step.targetSelector) as HTMLElement | null;
      if (!el) {
        setSpotlight(null);
        return;
      }
      if (shouldScroll) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        setSpotlight(null);
        return;
      }
      // Clamp spotlight within viewport sensibly so tall main containers stay readable
      const pad = 6;
      const top = Math.max(8, rect.top - pad);
      const left = Math.max(8, rect.left - pad);
      const maxH = Math.min(rect.height + pad * 2, window.innerHeight - top - 12);
      const maxW = Math.min(rect.width + pad * 2, window.innerWidth - left - 12);
      setSpotlight({
        top,
        left,
        width: Math.max(40, maxW),
        height: Math.max(36, maxH),
      });
    },
    [open, step?.targetSelector]
  );

  // Update spotlight when step changes, and on scroll/resize
  useEffect(() => {
    if (!open) {
      setSpotlight(null);
      return;
    }
    const timer = window.setTimeout(() => measureAndScrollSpotlight(true), 180);
    const onViewportChange = () => measureAndScrollSpotlight(false);
    window.addEventListener('scroll', onViewportChange, { passive: true });
    window.addEventListener('resize', onViewportChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onViewportChange);
      window.removeEventListener('resize', onViewportChange);
    };
  }, [open, step?.id, pulseTick, measureAndScrollSpotlight]);

  // Stop voice readout when closing, changing step, or switching language
  useEffect(() => {
    stopLocalizedAudio();
    setVoiceState('idle');
    return () => {
      stopLocalizedAudio();
    };
  }, [open, step?.id, lang]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose(true);
      } else if (e.key === 'ArrowRight' && activeVisiblePos < visibleEntries.length - 1) {
        onStepChange(visibleEntries[activeVisiblePos + 1].globalIndex);
      } else if (e.key === 'ArrowLeft' && activeVisiblePos > 0) {
        onStepChange(visibleEntries[activeVisiblePos - 1].globalIndex);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, activeVisiblePos, visibleEntries, onStepChange, onClose]);

  const handleToggleVoice = async () => {
    if (!step) return;
    if (voiceState === 'playing' || voiceState === 'loading') {
      stopLocalizedAudio();
      setVoiceState('idle');
      return;
    }
    setVoiceState('loading');
    const actionsText =
      step.actions && step.actions.length > 0
        ? ' ' + step.actions.map((a) => `${a.label}: ${a.desc}`).join(' ')
        : '';
    const speechScript = `${step.title}. ${step.body}${actionsText}`;
    const res = await playLocalizedAudio({
      text: speechScript,
      lang,
      rate: 0.94,
      onStart: () => setVoiceState('playing'),
      onEnd: () => setVoiceState('idle'),
      onError: () => setVoiceState('idle'),
    });
    if (!res.ok) {
      setVoiceState('idle');
    }
  };

  if (!open || !step) return null;

  const isFirst = activeVisiblePos === 0;
  const isLast = activeVisiblePos === visibleEntries.length - 1;
  const progressPct = Math.round(((activeVisiblePos + 1) / visibleEntries.length) * 100);

  return (
    <>
      {/* Non-blocking visual spotlight ring on the active page area */}
      {spotlight && (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed z-40 rounded-xl border-2 border-[#0F5A4B] ring-4 ring-[#0F5A4B]/20 transition-all duration-300"
          style={{
            top: `${spotlight.top}px`,
            left: `${spotlight.left}px`,
            width: `${spotlight.width}px`,
            height: `${spotlight.height}px`,
          }}
        />
      )}

      <aside
        role="dialog"
        aria-label={ui.dialogAria}
        aria-live="polite"
        className="no-print fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[450px] bg-white border border-[#0F5A4B] rounded-xl shadow-2xl overflow-hidden"
      >
        {/* Top Progress Strip */}
        <div className="h-1.5 w-full bg-slate-100">
          <div
            className="h-full bg-[#0F5A4B] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header: Mode Switcher + Voice + Close */}
        <div className="px-4 py-2.5 bg-[#EEF7F5] border-b border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-[#0F5A4B] shrink-0" />
            <span className="text-xs font-bold text-[#0F5A4B] truncate">
              {step.pageTitle} · {ui.stepCounter(activeVisiblePos + 1, visibleEntries.length)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
                voiceState === 'playing'
                  ? 'bg-rose-700 border-rose-700 text-white'
                  : 'bg-white border-[#0F5A4B]/30 text-[#0F5A4B] hover:bg-white/80'
              }`}
            >
              {voiceState === 'loading' ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : voiceState === 'playing' ? (
                <VolumeX className="w-3 h-3" />
              ) : (
                <Volume2 className="w-3 h-3" />
              )}
              <span>
                {voiceState === 'playing'
                  ? ui.stopListenBtn
                  : voiceState === 'loading'
                  ? ui.loadingVoiceBtn
                  : ui.listenBtn}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onClose(true)}
              aria-label={ui.closeAria}
              className="p-1 rounded text-slate-600 hover:text-slate-900 hover:bg-white/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Clear Guide View Switcher ("This Page Only" vs "All Pages") */}
        <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#DDE3EA] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              {ui.scopeLabel}
            </span>
            {step.targetSelector && (
              <button
                type="button"
                onClick={() => setPulseTick((t) => t + 1)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-[#0F5A4B] bg-white border border-[#0F5A4B]/30 rounded hover:bg-[#EEF7F5] cursor-pointer whitespace-nowrap"
              >
                <LocateFixed className="w-3 h-3" />
                <span>{ui.highlightBtn}</span>
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label={ui.scopeLabel}
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={scopeMode === 'page'}
              onClick={() => onScopeModeChange('page')}
              className={`flex items-start gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                scopeMode === 'page'
                  ? 'bg-[#EEF7F5] border-[#0F5A4B] ring-1 ring-[#0F5A4B]/30 text-[#0B463A] shadow-xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-[#0F5A4B]/60 hover:bg-white'
              }`}
            >
              <FileText
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  scopeMode === 'page' ? 'text-[#0F5A4B]' : 'text-slate-500'
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">{ui.thisPageTab}</div>
                <div
                  className={`text-[10px] leading-tight mt-0.5 truncate ${
                    scopeMode === 'page' ? 'text-[#0F5A4B]' : 'text-slate-500'
                  }`}
                >
                  {ui.thisPageSub(currentPageStepCount)}
                </div>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={scopeMode === 'all'}
              onClick={() => onScopeModeChange('all')}
              className={`flex items-start gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                scopeMode === 'all'
                  ? 'bg-[#EEF7F5] border-[#0F5A4B] ring-1 ring-[#0F5A4B]/30 text-[#0B463A] shadow-xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-[#0F5A4B]/60 hover:bg-white'
              }`}
            >
              <LayoutGrid
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  scopeMode === 'all' ? 'text-[#0F5A4B]' : 'text-slate-500'
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">
                  {ui.allPagesTab(pageSummaries.length)}
                </div>
                <div
                  className={`text-[10px] leading-tight mt-0.5 truncate ${
                    scopeMode === 'all' ? 'text-[#0F5A4B]' : 'text-slate-500'
                  }`}
                >
                  {ui.allPagesSub(steps.length)}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Interactive Page-Map Pills in "All Pages" mode */}
        {scopeMode === 'all' && pageSummaries.length > 1 && (
          <div className="px-4 py-2 bg-[#F8FAFC] border-b border-[#DDE3EA]">
            <div className="text-[10px] font-semibold text-slate-500 mb-1.5">
              {ui.jumpToPageLabel}
            </div>
            <div className="flex flex-wrap gap-1">
              {pageSummaries.map((p) => {
                const isActivePage = step.pageKey === p.pageKey;
                return (
                  <button
                    key={p.pageKey}
                    type="button"
                    onClick={() => onStepChange(p.firstIndex)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      isActivePage
                        ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
                        : 'bg-white border-[#DDE3EA] text-slate-700 hover:border-[#0F5A4B]/50'
                    }`}
                  >
                    {p.pageTitle}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step Body & Plain-Language Control Guide */}
        <div className="p-4 space-y-3 max-h-[48vh] overflow-y-auto">
          <h3 className="text-base font-bold text-slate-900 leading-snug">{step.title}</h3>
          <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">{step.body}</p>

          {step.actions && step.actions.length > 0 && (
            <div className="rounded-lg border border-[#DDE3EA] bg-[#F8FAFC] p-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-800">{ui.whatYouCanDoLabel}</div>
              <ul className="space-y-1.5">
                {step.actions.map((act) => (
                  <li key={act.label} className="flex items-start gap-2 text-xs leading-snug">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">{act.label}: </span>
                      <span className="text-slate-600">{act.desc}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step.tip && (
            <div className="px-3 py-2 rounded-md bg-[#EEF7F5] border border-[#0F5A4B]/20 text-[11px] text-[#0B463A] flex items-start gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0 mt-0.5" />
              <span>{step.tip}</span>
            </div>
          )}
        </div>

        {/* Step Dots + Clear Switch-to-All-Pages Callout */}
        <div className="px-4 pb-2.5 space-y-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {visibleEntries.map(({ step: s, globalIndex }, pos) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onStepChange(globalIndex)}
                aria-label={`${s.pageTitle}: ${s.title}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  pos === activeVisiblePos
                    ? 'w-5 bg-[#0F5A4B]'
                    : pos < activeVisiblePos
                    ? 'w-2 bg-[#0F5A4B]/45'
                    : 'w-2 bg-slate-200'
                }`}
              />
            ))}
          </div>

          {scopeMode === 'page' && pageSummaries.length > 1 && (
            <button
              type="button"
              onClick={() => onScopeModeChange('all')}
              className="w-full px-3 py-1.5 rounded-lg border border-[#0F5A4B]/30 bg-[#EEF7F5]/70 hover:bg-[#EEF7F5] text-[#0F5A4B] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
              <span>{ui.browseAllPrompt(pageSummaries.length)}</span>
            </button>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-4 py-2.5 bg-[#F6F8FA] border-t border-[#DDE3EA] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onClose(true)}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {ui.skipBtn}
            </button>
            {!isFirst && (
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#0F5A4B] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{ui.restartBtn}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onStepChange(visibleEntries[activeVisiblePos - 1].globalIndex)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-800 rounded-md cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{ui.prevBtn}</span>
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => onClose(true)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
              >
                <span>{ui.finishBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStepChange(visibleEntries[activeVisiblePos + 1].globalIndex)}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
              >
                <span>{ui.nextBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
