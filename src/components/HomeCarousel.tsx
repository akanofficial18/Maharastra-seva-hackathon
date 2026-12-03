import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  MapPin,
  Microscope,
  Pause,
  Play,
  Users,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { getSiteText } from '../lib/siteTranslations.ts';

interface CarouselSlide {
  key: 'petri' | 'pap_svg' | 'rural' | 'team';
  imageSrc: string;
  caption: string;
  alt: string;
  tag: string;
}

const IMAGE_MAP: Record<CarouselSlide['key'], { src: string; tag: string }> = {
  petri: {
    src: '/src/assets/images/petri_dish_colonies_1794751930996.jpg',
    tag: 'Agar Culture Plates',
  },
  pap_svg: {
    src: '/src/assets/images/division_microbiology_lab_1794750571817.jpg',
    tag: 'Reference Microbiology Lab',
  },
  rural: {
    src: '/src/assets/images/division_rural_outreach_1794750570994.jpg',
    tag: 'Primary Health Centre Bridge',
  },
  team: {
    src: '/src/assets/images/lab_team_analysis_1794751930253.jpg',
    tag: 'Independent QA Verification',
  },
};

export function HomeCarousel() {
  const { lang } = useI18n();
  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const st = getSiteText(lang);
  const prefersReduced = useReducedMotion();

  const slides: CarouselSlide[] = content.publicHome.galleryItems.map((item) => {
    const mapped = IMAGE_MAP[item.key] ?? IMAGE_MAP.petri;
    return {
      key: item.key,
      imageSrc: mapped.src,
      caption: item.caption,
      alt: item.alt,
      tag: mapped.tag,
    };
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPlaying, setIsPlaying] = useState(!prefersReduced);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const total = slides.length;
  const currentSlide = slides[activeIndex] ?? slides[0];
  const prevIndex = (activeIndex - 1 + total) % total;
  const nextIndex = (activeIndex + 1) % total;

  useEffect(() => {
    if (!isPlaying || isPausedByHover || prefersReduced || total <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPlaying, isPausedByHover, prefersReduced, total]);

  const goTo = (nextIdx: number) => {
    const normalized = ((nextIdx % total) + total) % total;
    setDirection(normalized >= activeIndex ? 1 : -1);
    setActiveIndex(normalized);
  };

  const handlePrev = () => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const getFallbackIcon = (key: CarouselSlide['key']) => {
    if (key === 'rural') return <MapPin className="w-10 h-10 text-emerald-300" />;
    if (key === 'team') return <Users className="w-10 h-10 text-emerald-300" />;
    if (key === 'pap_svg') return <Microscope className="w-10 h-10 text-emerald-300" />;
    return <FlaskConical className="w-10 h-10 text-emerald-300" />;
  };

  return (
    <section
      aria-label={content.publicHome.galleryTitle}
      className="space-y-5"
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => setIsPausedByHover(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') handlePrev();
        if (e.key === 'ArrowRight') handleNext();
      }}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            {content.publicHome.galleryTitle}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {content.publicHome.gallerySubtitle}
          </p>
        </div>

        {/* Carousel Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono tabular-nums text-slate-600 mr-1">
            0{activeIndex + 1} / 0{total}
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#0F5A4B] bg-[#0F5A4B] hover:bg-[#0B463A] text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div className="perspective-1200 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Left Peek Card (Desktop) */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label={`Previous: ${slides[prevIndex].caption}`}
          className="hidden lg:block lg:col-span-2 group relative h-[280px] rounded-xl overflow-hidden border border-[#DDE3EA] bg-slate-900 cursor-pointer text-left focus-visible:outline-2"
          style={{
            transform: prefersReduced ? undefined : 'rotateY(10deg) scale(0.94)',
            transition: 'transform 250ms cubic-bezier(0.16, 1, 0.3, 1), opacity 250ms ease',
          }}
        >
          {!brokenImages[slides[prevIndex].key] ? (
            <img
              src={slides[prevIndex].imageSrc}
              alt={slides[prevIndex].alt}
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenImages((prev) => ({ ...prev, [slides[prevIndex].key]: true }))
              }
              className="w-full h-full object-cover opacity-65 group-hover:opacity-85 group-hover:scale-105 transition-all duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-emerald-950 flex items-center justify-center">
              {getFallbackIcon(slides[prevIndex].key)}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="text-[11px] font-mono text-emerald-300">0{prevIndex + 1}</div>
            <div className="text-xs font-semibold line-clamp-2 mt-0.5">
              {slides[prevIndex].tag}
            </div>
          </div>
        </button>

        {/* Active Center Stage */}
        <div className="lg:col-span-8 relative h-[320px] sm:h-[400px] rounded-xl overflow-hidden border border-[#DDE3EA] bg-slate-950 shadow-[0_18px_40px_-15px_rgba(15,23,42,0.22)]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentSlide.key}
              custom={direction}
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 40, scale: 0.98 }
              }
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * -40, scale: 0.98 }
              }
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full h-full"
            >
              {!brokenImages[currentSlide.key] ? (
                <img
                  src={currentSlide.imageSrc}
                  alt={currentSlide.alt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSlide.key]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#0F5A4B]/40 to-slate-950 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  {getFallbackIcon(currentSlide.key)}
                  <span className="text-sm font-semibold text-white">{currentSlide.tag}</span>
                </div>
              )}

              {/* Measured Scrim for >= 4.5:1 text legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-300">
                  <span>0{activeIndex + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentSlide.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300">{st.common.syntheticDemoTag}</span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-white leading-snug max-w-2xl">
                  {currentSlide.caption}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Peek Card (Desktop) */}
        <button
          type="button"
          onClick={handleNext}
          aria-label={`Next: ${slides[nextIndex].caption}`}
          className="hidden lg:block lg:col-span-2 group relative h-[280px] rounded-xl overflow-hidden border border-[#DDE3EA] bg-slate-900 cursor-pointer text-left focus-visible:outline-2"
          style={{
            transform: prefersReduced ? undefined : 'rotateY(-10deg) scale(0.94)',
            transition: 'transform 250ms cubic-bezier(0.16, 1, 0.3, 1), opacity 250ms ease',
          }}
        >
          {!brokenImages[slides[nextIndex].key] ? (
            <img
              src={slides[nextIndex].imageSrc}
              alt={slides[nextIndex].alt}
              referrerPolicy="no-referrer"
              onError={() =>
                setBrokenImages((prev) => ({ ...prev, [slides[nextIndex].key]: true }))
              }
              className="w-full h-full object-cover opacity-65 group-hover:opacity-85 group-hover:scale-105 transition-all duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-emerald-950 flex items-center justify-center">
              {getFallbackIcon(slides[nextIndex].key)}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="text-[11px] font-mono text-emerald-300">0{nextIndex + 1}</div>
            <div className="text-xs font-semibold line-clamp-2 mt-0.5">
              {slides[nextIndex].tag}
            </div>
          </div>
        </button>
      </div>

      {/* Thumbnail / Chapter Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={slide.key}
              type="button"
              onClick={() => goTo(idx)}
              aria-current={isCurrent ? 'true' : undefined}
              className={`group text-left p-3 rounded-lg border transition-all cursor-pointer ${
                isCurrent
                  ? 'bg-[#EEF7F5] border-[#0F5A4B] shadow-sm'
                  : 'bg-white border-[#DDE3EA] hover:border-[#0F5A4B]/40 hover:bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className={isCurrent ? 'font-bold text-[#0F5A4B]' : 'text-slate-500'}>
                  0{idx + 1}
                </span>
                <span className="truncate text-slate-500">{slide.tag}</span>
              </div>
              <div className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2 leading-snug">
                {slide.caption}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
