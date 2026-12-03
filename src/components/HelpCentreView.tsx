import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  HelpCircle,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getSiteText } from '../lib/siteTranslations.ts';
import type { AuthUser } from '../types/hvisa.ts';
import { AudioDiagnosticTester } from './AudioDiagnosticTester.tsx';
import {
  DisclosurePanel,
  ScientificTerm,
  type GlossaryEntry,
} from './ScientificTerm.tsx';

interface HelpCentreViewProps {
  currentUser: AuthUser;
  onStartTour?: () => void;
}

export function HelpCentreView({ currentUser, onStartTour }: HelpCentreViewProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const hc = st.help;
  const gCatLabels = st.glossary.categories;

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | GlossaryEntry['category']>('ALL');

  const roleLabel = st.roles[currentUser.role].label;
  const roleSteps = hc.roleGuides[currentUser.role];

  const filteredGlossary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return st.glossary.entries.filter((item) => {
      if (category !== 'ALL' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.plainSummary.toLowerCase().includes(q) ||
        item.technicalDetail.toLowerCase().includes(q)
      );
    });
  }, [st.glossary.entries, search, category]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F5A4B]">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{hc.badge}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">{hc.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{hc.subtitle}</p>
        </div>

        {onStartTour && (
          <button
            type="button"
            onClick={onStartTour}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>{hc.restartTourBtn}</span>
          </button>
        )}
      </div>

      {/* Role-Specific Quick Guide */}
      <section className="bg-white border border-[#DDE3EA] rounded-lg p-5 space-y-3 gov-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {hc.quickGuidePrefix} {roleLabel}
          </h2>
          <span className="px-2.5 py-0.5 rounded bg-[#EEF7F5] text-[#0F5A4B] text-xs font-semibold">
            {hc.activeRolePill}
          </span>
        </div>
        <ul className="space-y-2 text-sm text-slate-700">
          {roleSteps.map((step, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0F5A4B] shrink-0 mt-0.5" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Progressive Disclosure: PAP-AUC Method & Important Warnings */}
      <div className="space-y-3">
        <DisclosurePanel
          title={hc.methodTitle}
          summary={hc.methodSummary}
          tone="scientific"
          badge={hc.methodBadge}
        >
          <p className="leading-relaxed">
            {hc.methodIntro1} <ScientificTerm term="hVISA" /> {hc.methodIntro2}{' '}
            <ScientificTerm term="PAP-AUC" /> {hc.methodIntro3} (
            <ScientificTerm term="Log10" /> <ScientificTerm term="CFU/mL" />) —{' '}
            <ScientificTerm term="Trapezoidal AUC" />.
          </p>
          <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
            <li>
              <strong>{hc.methodStep1Title}</strong>{' '}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                CFU/mL = colonyCount / (dilutionFraction × platedVolumeMl)
              </code>
            </li>
            <li>
              <strong>{hc.methodStep2Title}</strong> {hc.methodStep2Text}
            </li>
            <li>
              <strong>{hc.methodStep3Title}</strong> {hc.methodStep3Part1}{' '}
              <ScientificTerm term="Mu3" /> {hc.methodStep3Part2}{' '}
              <ScientificTerm term="AUC Ratio" /> {hc.methodStep3Part3}
            </li>
            <li>
              <strong>{hc.methodStep4Title}</strong> {hc.methodStep4Text}
            </li>
          </ol>
        </DisclosurePanel>

        <DisclosurePanel
          title={hc.safetyTitle}
          summary={hc.safetySummary}
          tone="warning"
          badge={hc.safetyBadge}
        >
          <div className="space-y-2 leading-relaxed">
            <p className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />
              <span>{hc.safetyPoint1}</span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
              <span>
                {hc.safetyPoint2Part1}{' '}
                <strong className="font-mono">{st.common.syntheticDemoTag}</strong>{' '}
                {hc.safetyPoint2Part2} <strong className="font-mono">Manual OK</strong>{' '}
                {hc.safetyPoint2Part3}
              </span>
            </p>
          </div>
        </DisclosurePanel>
      </div>

      {/* Working Marathi / Hindi / English Audio Diagnostic & Playback Tester */}
      <AudioDiagnosticTester />

      {/* Interactive Scientific Terminology Glossary */}
      <section className="bg-white border border-[#DDE3EA] rounded-lg overflow-hidden gov-card">
        <div className="px-5 py-4 border-b border-[#DDE3EA] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0F5A4B]" />
              <h2 className="text-base font-bold text-slate-900">{hc.glossaryTitle}</h2>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {filteredGlossary.length} {st.common.termsUnit}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={hc.searchPlaceholder}
                className="w-full text-xs border border-[#DDE3EA] rounded-md pl-9 pr-3 py-2"
              />
            </div>

            {(
              [
                'ALL',
                'PAP-AUC',
                'Microbiology',
                'Quality & Governance',
                'Field & Cold Chain',
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  category === cat
                    ? 'bg-[#0F5A4B] border-[#0F5A4B] text-white'
                    : 'bg-white border-[#DDE3EA] text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat === 'ALL' ? hc.filterAll : gCatLabels[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#DDE3EA]">
          {filteredGlossary.map((item) => (
            <div key={item.key} className="p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{item.term}</h3>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                  {gCatLabels[item.category]}
                </span>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">{item.plainSummary}</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">{item.technicalDetail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
