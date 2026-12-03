import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck2,
  FlaskConical,
  Loader2,
  MapPin,
  Microscope,
  QrCode,
  ShieldCheck,
  Truck,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import { playLocalizedAudio, stopLocalizedAudio } from '../lib/speechAudio.ts';
import type { AuthUser } from '../types/hvisa.ts';
import { Home3DStage } from './Home3DStage.tsx';
import { HomeCarousel } from './HomeCarousel.tsx';
import { DisclosurePanel, ScientificTerm } from './ScientificTerm.tsx';
import { TiltFloatCard } from './TiltFloatCard.tsx';

interface PortalHomeViewProps {
  currentUser: AuthUser | null;
  embedded?: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenWorkspace: () => void;
  onStartTour?: () => void;
  onActiveSectionChange?: (sectionId: string) => void;
}

const SECTION_IDS = [
  'home',
  'pap-auc-explained',
  'sample-journey',
  'who-uses',
  'scope-limits',
] as const;

export function PortalHomeView({
  currentUser,
  embedded = false,
  onOpenAuth,
  onOpenWorkspace,
  onStartTour,
  onActiveSectionChange,
}: PortalHomeViewProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const h = st.home;
  const prefersReduced = useReducedMotion();

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activeBandIdx, setActiveBandIdx] = useState<number>(1); // Default highlight on 0.90–1.30 hVISA band
  const [activeJourneyIdx, setActiveJourneyIdx] = useState<number>(0);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    stopLocalizedAudio();
    setVoiceState('idle');
    setVoiceError(null);
    return () => {
      stopLocalizedAudio();
    };
  }, [lang]);

  const handleToggleHeroVoice = async () => {
    setVoiceError(null);
    if (voiceState === 'playing' || voiceState === 'loading') {
      stopLocalizedAudio();
      setVoiceState('idle');
      return;
    }
    setVoiceState('loading');
    const overviewSpeech = `${h.heroTitle}. ${h.heroDescPart1} PAP-AUC ${h.heroDescPart2} hVISA ${h.heroDescPart3}`;
    const result = await playLocalizedAudio({
      text: overviewSpeech,
      lang,
      recordedKey: 'sample_journey',
      rate: 0.94,
      onStart: () => setVoiceState('playing'),
      onEnd: () => setVoiceState('idle'),
      onError: (msg) => {
        setVoiceState('idle');
        setVoiceError(msg);
      },
    });
    if (!result.ok) {
      setVoiceState('idle');
      setVoiceError(result.message);
    }
  };

  const scrollToSection = (id: string) => {
    if (onActiveSectionChange) onActiveSectionChange(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  };

  // Sync top header active section underline as the user scrolls
  useEffect(() => {
    if (embedded || !onActiveSectionChange) return;
    const observers: IntersectionObserver[] = [];
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              onActiveSectionChange(id);
            }
          });
        },
        { rootMargin: '-25% 0px -55% 0px', threshold: 0.05 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [embedded, onActiveSectionChange]);

  const journeyIcons = [QrCode, Truck, Microscope, FlaskConical, FileCheck2];
  const activeJourneyStep = h.journeySteps[activeJourneyIdx] ?? h.journeySteps[0];
  const ActiveJourneyIcon = journeyIcons[activeJourneyIdx] ?? QrCode;

  const containerClass = embedded
    ? 'space-y-10'
    : 'max-w-[1280px] mx-auto px-4 sm:px-6';

  const revealMotion = prefersReduced
    ? {}
    : {
        initial: { opacity: 0, y: 20 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
        transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
      };

  const ratioBands = [
    {
      idx: 0,
      title: h.bandBelowTitle,
      range: '< 0.90',
      desc: h.bandBelowDesc,
      accentText: 'text-[#067647]',
      accentBg: 'bg-[#ECFDF3]',
      accentBorder: 'border-emerald-300',
      markerLeft: '18%',
      glow: 'rgba(6, 118, 71, 0.10)',
    },
    {
      idx: 1,
      title: h.bandHvisaTitle,
      range: '0.90 – 1.30',
      desc: h.bandHvisaDesc,
      accentText: 'text-[#B54708]',
      accentBg: 'bg-[#FFFAEB]',
      accentBorder: 'border-amber-300',
      markerLeft: '54%',
      glow: 'rgba(217, 119, 6, 0.12)',
    },
    {
      idx: 2,
      title: h.bandVisaTitle,
      range: '> 1.30',
      desc: h.bandVisaDesc,
      accentText: 'text-[#B42318]',
      accentBg: 'bg-[#FEF3F2]',
      accentBorder: 'border-rose-300',
      markerLeft: '86%',
      glow: 'rgba(180, 35, 24, 0.10)',
    },
  ];

  return (
    <div id="home" className={embedded ? 'space-y-10' : 'pb-16'}>
      {/* 1. UX4G-Inspired Architectural Hero Band with 3D Interactive Stage */}
      <section
        className={`relative overflow-hidden ${
          embedded
            ? 'rounded-xl border border-[#DDE3EA] bg-white p-6 sm:p-8'
            : 'border-b border-[#DDE3EA] bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#EEF7F5]/65 pt-8 pb-12 sm:pt-12 sm:pb-16'
        }`}
      >
        {/* Subtle technical coordinate grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(203,213,225,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(203,213,225,0.35) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 45%, transparent 100%)',
          }}
        />
        {/* Subtle atmospheric corner glow (10% accent discipline) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(15,90,75,0.22) 0%, rgba(217,119,6,0.12) 55%, transparent 75%)',
          }}
        />

        <div className={`relative z-[1] ${embedded ? '' : containerClass}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: UX4G Editorial Headline + Actions + Floating Trust Strip */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F5A4B]">
                  <FlaskConical className="w-4 h-4 shrink-0" />
                  <span>{h.heroBadge}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-slate-600">EN / हिं / म</span>
                </div>

                <h1 className="text-[clamp(2rem,3.6vw,3.15rem)] font-bold text-slate-900 leading-[1.12] tracking-tight text-balance max-w-2xl">
                  {h.heroTitle}
                </h1>

                <p className="text-base text-slate-600 leading-relaxed max-w-[62ch]">
                  {h.heroDescPart1} <ScientificTerm term="PAP-AUC" /> {h.heroDescPart2}{' '}
                  <ScientificTerm term="hVISA" /> {h.heroDescPart3}
                </p>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-3">
                {currentUser ? (
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg shadow-sm hover:-translate-y-0.5 transition-all duration-150 cursor-pointer whitespace-nowrap"
                  >
                    <span>{embedded ? h.btnGoDashboard : h.btnOpenWorkspace}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg shadow-sm hover:-translate-y-0.5 transition-all duration-150 cursor-pointer whitespace-nowrap"
                    >
                      <span>{h.btnSignInDemo}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="px-4 py-3 text-sm font-semibold border border-[#C2CCD6] text-slate-800 bg-white hover:bg-slate-50 hover:border-[#0F5A4B]/50 rounded-lg transition-all duration-150 cursor-pointer whitespace-nowrap"
                    >
                      {h.btnCreateAccount}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => scrollToSection('pap-auc-explained')}
                  className="px-4 py-3 text-sm font-semibold text-[#0F5A4B] hover:bg-[#EEF7F5] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {h.btnHowPapWorks}
                </button>

                {onStartTour && (
                  <button
                    type="button"
                    onClick={onStartTour}
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-4 h-4 text-[#0F5A4B]" />
                    <span>{h.btnGuidedTour}</span>
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={voiceState !== 'idle'}
                  onClick={handleToggleHeroVoice}
                  className={`inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    voiceState === 'playing'
                      ? 'bg-rose-700 border-rose-700 text-white hover:bg-rose-800'
                      : 'border-[#0F5A4B]/35 bg-[#EEF7F5] hover:bg-[#DFEFEA] text-[#0F5A4B]'
                  }`}
                >
                  {voiceState === 'loading' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : voiceState === 'playing' ? (
                    <VolumeX className="w-4 h-4 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {voiceState === 'playing'
                      ? lang === 'mr'
                        ? 'थांबा'
                        : lang === 'hi'
                        ? 'रोकें'
                        : 'Stop'
                      : voiceState === 'loading'
                      ? lang === 'mr'
                        ? 'आवाज तयार होत आहे...'
                        : lang === 'hi'
                        ? 'आवाज़ तैयार हो रही है...'
                        : 'Preparing voice...'
                      : lang === 'mr'
                      ? 'मराठीत ऐका'
                      : lang === 'hi'
                      ? 'हिन्दी में सुनें'
                      : 'Listen'}
                  </span>
                </button>
              </div>

              {voiceError && (
                <div
                  role="alert"
                  className="text-xs text-[#B42318] bg-[#FEF3F2] border border-rose-200 rounded-md px-3 py-2"
                >
                  {voiceError}
                </div>
              )}

              {/* 3 Floating Architectural Cards beneath Hero Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <TiltFloatCard
                  floatVariant="none"
                  maxTilt={4}
                  className="bg-white/95 border border-[#DDE3EA] rounded-lg p-3.5 shadow-sm hover:border-[#0F5A4B]/45"
                >
                  <div className="text-[11px] font-semibold text-slate-500">
                    Wootton / ICMR Cutoff
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-[#0F5A4B] mt-0.5">
                    0.90 – 1.30
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Same-run Mu3 AUC Ratio
                  </div>
                </TiltFloatCard>

                <TiltFloatCard
                  floatVariant="none"
                  maxTilt={4}
                  glowColor="rgba(217, 119, 6, 0.10)"
                  className="bg-white/95 border border-[#DDE3EA] rounded-lg p-3.5 shadow-sm hover:border-amber-400/70"
                >
                  <div className="text-[11px] font-semibold text-slate-500">
                    Deterministic QA
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                    8 Rules
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Fixed math · Zero AI guessing
                  </div>
                </TiltFloatCard>

                <TiltFloatCard
                  floatVariant="none"
                  maxTilt={4}
                  glowColor="rgba(23, 92, 211, 0.10)"
                  className="bg-white/95 border border-[#DDE3EA] rounded-lg p-3.5 shadow-sm hover:border-blue-400/60"
                >
                  <div className="text-[11px] font-semibold text-slate-500">
                    Sample Custody
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                    9 Stages
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Non-PII QR · Offline sync
                  </div>
                </TiltFloatCard>
              </div>
            </div>

            {/* Right Column: Interactive 3D PAP-AUC Survival Landscape + Floating Telemetry */}
            <div className="lg:col-span-5">
              <Home3DStage />
            </div>
          </div>
        </div>
      </section>

      <div className={`${embedded ? 'space-y-12' : `${containerClass} space-y-16 mt-8`}`}>
        {/* Separated Safety / Prototype Disclosure Strip */}
        <div
          role="note"
          className="bg-[#FFFAEB] border border-amber-300/80 rounded-xl px-5 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        >
          <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>{h.prototypeNoticeTitle}</strong> {h.prototypeNoticeBody1}{' '}
            <strong className="font-mono text-xs">{st.common.syntheticDemoTag}</strong>{' '}
            {h.prototypeNoticeBody2} <strong>{h.prototypeNoticeStrong}</strong>{' '}
            {h.prototypeNoticeBody3}
          </p>
        </div>

        {/* 2. Interactive PAP-AUC Ratio Thresholds & Scientific Methodology */}
        <motion.section
          id="pap-auc-explained"
          {...revealMotion}
          className="scroll-mt-20 space-y-6"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                {h.papSectionTitle}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {h.papSectionIntro1}
                <ScientificTerm term="hVISA" />
                {h.papSectionIntro2} <ScientificTerm term="PAP-AUC" /> {h.papSectionIntro3}{' '}
                <ScientificTerm term="Mu3" /> {h.papSectionIntro4}
              </p>
            </div>
          </div>

          {/* Interactive Ratio Spectrum Track */}
          <div className="bg-white border border-[#DDE3EA] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                Interactive Test / Mu3 AUC Ratio Spectrum
              </span>
              <span className="font-mono tabular-nums text-slate-600">
                Mu3 Baseline = 1.00 · Active Band:{' '}
                <strong className="text-slate-900">{ratioBands[activeBandIdx].range}</strong>
              </span>
            </div>

            <div className="relative h-3 rounded-full overflow-hidden flex bg-slate-100 border border-[#DDE3EA]">
              <button
                type="button"
                aria-label="Inspect below 0.90 band"
                onClick={() => setActiveBandIdx(0)}
                className={`h-full w-[36%] transition-opacity cursor-pointer ${
                  activeBandIdx === 0 ? 'bg-[#067647]' : 'bg-[#067647]/45 hover:bg-[#067647]/70'
                }`}
              />
              <button
                type="button"
                aria-label="Inspect 0.90 to 1.30 band"
                onClick={() => setActiveBandIdx(1)}
                className={`h-full w-[34%] transition-opacity cursor-pointer ${
                  activeBandIdx === 1 ? 'bg-[#D97706]' : 'bg-[#D97706]/45 hover:bg-[#D97706]/70'
                }`}
              />
              <button
                type="button"
                aria-label="Inspect above 1.30 band"
                onClick={() => setActiveBandIdx(2)}
                className={`h-full w-[30%] transition-opacity cursor-pointer ${
                  activeBandIdx === 2 ? 'bg-[#B42318]' : 'bg-[#B42318]/45 hover:bg-[#B42318]/70'
                }`}
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>0.00</span>
              <span>0.90</span>
              <span className="font-bold text-slate-800">1.00 (Mu3)</span>
              <span>1.30</span>
              <span>1.60+</span>
            </div>
          </div>

          {/* 3 Interactive Floating Band Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ratioBands.map((band) => {
              const isSelected = activeBandIdx === band.idx;
              return (
                <TiltFloatCard
                  key={band.range}
                  floatVariant={band.idx === 1 ? 'slow' : 'none'}
                  maxTilt={5}
                  glowColor={band.glow}
                  className={`h-full bg-white rounded-xl border p-5 transition-colors cursor-pointer ${
                    isSelected
                      ? `${band.accentBorder} shadow-[0_12px_28px_-12px_rgba(15,23,42,0.16)]`
                      : 'border-[#DDE3EA] hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveBandIdx(band.idx)}
                    onMouseEnter={() => setActiveBandIdx(band.idx)}
                    className="w-full h-full text-left flex flex-col justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">{band.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono tabular-nums text-xs font-bold shrink-0 ${band.accentBg} ${band.accentText}`}
                        >
                          {band.range}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {band.desc}
                      </p>
                    </div>
                  </button>
                </TiltFloatCard>
              );
            })}
          </div>

          <DisclosurePanel
            title={h.methodPanelTitle}
            summary={h.methodPanelSummary}
            tone="scientific"
            badge="Wootton et al. (2001) / ICMR"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <div className="font-bold text-slate-900">{h.methodPipelineTitle}</div>
                <ol className="list-decimal pl-5 space-y-1.5 text-slate-700 leading-relaxed">
                  <li>
                    <ScientificTerm term="CFU/mL" /> ={' '}
                    <code className="font-mono bg-slate-100 px-1 rounded">
                      {h.methodStep1Label}
                    </code>
                  </li>
                  <li>
                    <ScientificTerm term="Log10" /> {h.methodStep2Text}
                  </li>
                  <li>
                    <ScientificTerm term="Replicate" /> {h.methodStep3Text}
                  </li>
                  <li>
                    <ScientificTerm term="Trapezoidal AUC" /> {h.methodStep4Text}
                  </li>
                </ol>
              </div>
              <div className="space-y-2">
                <div className="font-bold text-slate-900">{h.methodQaTitle}</div>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700 leading-relaxed">
                  <li>{h.methodQaBullet1}</li>
                  <li>{h.methodQaBullet2}</li>
                  <li>
                    <ScientificTerm term="Separation of Duties" /> {h.methodQaBullet3Suffix}
                  </li>
                </ul>
              </div>
            </div>
          </DisclosurePanel>
        </motion.section>

        {/* 3. Interactive 3D-Perspective Laboratory & Field Showcase Carousel */}
        <motion.div {...revealMotion}>
          <HomeCarousel />
        </motion.div>

        {/* 4. How Samples Move Through the System (Interactive 5-Stage Carousel + Track) */}
        <motion.section
          id="sample-journey"
          {...revealMotion}
          className="scroll-mt-20 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-3xl space-y-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                {h.journeySectionTitle}
              </h2>
              <p className="text-sm text-slate-600">{h.journeySectionSub}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Previous stage"
                onClick={() =>
                  setActiveJourneyIdx(
                    (prev) => (prev - 1 + h.journeySteps.length) % h.journeySteps.length
                  )
                }
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next stage"
                onClick={() =>
                  setActiveJourneyIdx((prev) => (prev + 1) % h.journeySteps.length)
                }
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#0F5A4B] bg-[#0F5A4B] hover:bg-[#0B463A] text-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive 5-Stage Step Selector Track */}
          <div className="bg-white border border-[#DDE3EA] rounded-xl overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE3EA]">
              {h.journeySteps.map((item, idx) => {
                const isActive = idx === activeJourneyIdx;
                const StepIcon = journeyIcons[idx] ?? QrCode;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveJourneyIdx(idx)}
                    aria-pressed={isActive}
                    className={`p-4 text-left transition-colors cursor-pointer space-y-1.5 ${
                      isActive ? 'bg-[#EEF7F5]' : 'bg-white hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isActive ? 'text-[#0F5A4B]' : 'text-slate-500'
                        }`}
                      >
                        {item.step}
                      </span>
                      <StepIcon
                        className={`w-4 h-4 ${
                          isActive ? 'text-[#0F5A4B]' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                  </button>
                );
              })}
            </div>

            {/* Animated Stage Spotlight Bar */}
            <div className="border-t border-[#DDE3EA] bg-[#F8FAFC] px-5 py-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeJourneyStep.step}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#0F5A4B] text-white flex items-center justify-center shrink-0">
                      <ActiveJourneyIcon className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs font-mono font-bold text-[#0F5A4B]">
                        {activeJourneyStep.step} / 0{h.journeySteps.length}
                      </div>
                      <div className="text-sm sm:text-base font-bold text-slate-900">
                        {activeJourneyStep.title}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {activeJourneyStep.detail}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      currentUser ? onOpenWorkspace() : onOpenAuth('login')
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-white border border-[#DDE3EA] hover:border-[#0F5A4B] text-[#0F5A4B] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>
                      {currentUser ? h.btnOpenWorkspace : h.btnSignInDemo}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.section>

        {/* 5. Who Uses SukshmaVedh (3D Tilt Role Cards) */}
        <motion.section id="who-uses" {...revealMotion} className="scroll-mt-20 space-y-5">
          <div className="max-w-3xl space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {h.whoUsesTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">{h.whoUsesSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {h.userGroups.map((group, idx) => {
              const Icon = idx === 0 ? MapPin : idx === 1 ? FlaskConical : ShieldCheck;
              return (
                <TiltFloatCard
                  key={group.title}
                  floatVariant={idx === 1 ? 'slow' : 'none'}
                  maxTilt={5}
                  className="h-full bg-white border border-[#DDE3EA] hover:border-[#0F5A4B]/50 rounded-xl p-6 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#EEF7F5] text-[#0F5A4B] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">{group.title}</h3>
                      <div className="text-xs font-mono font-semibold text-[#0F5A4B]">
                        {group.roles}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {group.detail}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DDE3EA]">
                    <button
                      type="button"
                      onClick={() =>
                        currentUser ? onOpenWorkspace() : onOpenAuth('login')
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5A4B] hover:text-[#0B463A] cursor-pointer"
                    >
                      <span>{currentUser ? h.btnOpenWorkspace : h.btnSignInDemo}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </TiltFloatCard>
              );
            })}
          </div>
        </motion.section>

        {/* 6. What the Platform Can and Cannot Establish */}
        <motion.section id="scope-limits" {...revealMotion} className="scroll-mt-20 space-y-5">
          <div className="max-w-3xl space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {h.scopeTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">{h.scopeSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-[#DDE3EA] rounded-xl p-6 space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#067647]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{h.establishesTitle}</span>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {h.establishesPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#067647] font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FEF3F2]/45 border border-rose-200 rounded-xl p-6 space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#B42318]">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{h.cannotEstablishTitle}</span>
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {h.cannotEstablishPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#B42318] font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.section>

        {/* 7. Smooth Animated FAQ Accordion */}
        <motion.section {...revealMotion} className="space-y-4 pt-2">
          <h2 className="text-xl font-bold text-slate-900">{h.faqTitle}</h2>
          <div className="divide-y divide-[#DDE3EA] border border-[#DDE3EA] rounded-xl bg-white overflow-hidden">
            {h.faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0F5A4B]' : 'text-slate-500'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="px-5 pb-4 pt-2 text-xs sm:text-sm text-slate-600 leading-relaxed bg-[#F8FAFC] border-t border-[#DDE3EA]"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
