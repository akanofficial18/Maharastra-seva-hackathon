import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  HelpCircle,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getGlossaryMap, getSiteText } from '../lib/siteTranslations.ts';

export interface GlossaryEntry {
  key: string;
  term: string;
  plainSummary: string;
  technicalDetail: string;
  category: 'PAP-AUC' | 'Microbiology' | 'Quality & Governance' | 'Field & Cold Chain';
}

export const SCIENTIFIC_GLOSSARY: GlossaryEntry[] = [
  {
    key: 'PAP-AUC',
    term: 'PAP-AUC (Population Analysis Profile – Area Under the Curve)',
    plainSummary:
      'A reference laboratory method that measures how well a bacterial sample survives across increasing levels of vancomycin antibiotic, compared against a known standard strain.',
    technicalDetail:
      'Viable counts (log10 CFU/mL) are plotted across graded vancomycin concentrations (e.g., 0.5 to 4.0 mg/L), integrated by the trapezoidal rule, and divided by the same-run Mu3 reference strain AUC.',
    category: 'PAP-AUC',
  },
  {
    key: 'hVISA',
    term: 'hVISA (Heterogeneous Vancomycin-Intermediate S. aureus)',
    plainSummary:
      'Staph bacteria where most cells look treatable on routine tests, but a small sub-population survives higher vancomycin levels.',
    technicalDetail:
      'Often missed by standard broth microdilution MIC testing. Under Wootton et al. (2001) / ICMR protocol profiles, a test-to-Mu3 PAP-AUC ratio from 0.90 to 1.30 (inclusive) is classified as compatible with hVISA.',
    category: 'Microbiology',
  },
  {
    key: 'VISA',
    term: 'VISA (Vancomycin-Intermediate S. aureus)',
    plainSummary:
      'Staph bacteria showing reduced susceptibility to vancomycin across the broader population.',
    technicalDetail:
      'PAP-AUC ratios strictly greater than 1.30 (> 1.30 under standard Wootton/ICMR protocol settings) fall in the VISA / expert-review range and require independent microbiology confirmation.',
    category: 'Microbiology',
  },
  {
    key: 'VSSA',
    term: 'VSSA (Vancomycin-Susceptible S. aureus)',
    plainSummary:
      'Staph bacteria that respond normally to vancomycin below the hVISA threshold.',
    technicalDetail:
      'PAP-AUC ratios strictly below the lower threshold (e.g., < 0.90) are classified as below the hVISA threshold (VSSA-like profile under the selected protocol).',
    category: 'Microbiology',
  },
  {
    key: 'Mu3',
    term: 'Mu3 Reference Strain (ATCC 700698)',
    plainSummary:
      'The internationally recognized control strain run alongside test samples in every experiment so results can be compared fairly.',
    technicalDetail:
      'Because plate media and incubation conditions vary slightly between runs, every PAP-AUC calculation requires a valid same-run Mu3 (ATCC 700698) reference profile as the denominator.',
    category: 'PAP-AUC',
  },
  {
    key: 'CFU/mL',
    term: 'CFU/mL (Colony-Forming Units per Millilitre)',
    plainSummary:
      'The estimated number of living bacterial cells in one millilitre of liquid sample, calculated from visible colonies on an agar plate.',
    technicalDetail:
      'Computed deterministically as colonyCount / (dilutionFraction * platedVolumeMl) before log10 transformation.',
    category: 'PAP-AUC',
  },
  {
    key: 'Log10',
    term: 'Log10 Transformation',
    plainSummary:
      'A mathematical scale where each step of +1 means ten times more bacteria (e.g., 1,000 = 3.0; 1,000,000 = 6.0).',
    technicalDetail:
      'Compresses wide bacterial count ranges onto a linear axis for trapezoidal integration. Zero-colony plates are governed strictly by the selected protocol zero-colony policy.',
    category: 'PAP-AUC',
  },
  {
    key: 'Trapezoidal AUC',
    term: 'Trapezoidal Rule Integration',
    plainSummary:
      'A standard geometry method that calculates the total area under the survival curve by adding up thin slices between measured antibiotic concentrations.',
    technicalDetail:
      'For each adjacent concentration pair (x_i, x_{i+1}), slice area = ((y_i + y_{i+1}) / 2) * (x_{i+1} - x_i), summed across the shared concentration grid.',
    category: 'PAP-AUC',
  },
  {
    key: 'AUC Ratio',
    term: 'PAP-AUC Ratio (Test / Mu3)',
    plainSummary:
      'The test isolate survival score divided by the Mu3 control score from the same run.',
    technicalDetail:
      'Ratio = AUC(Test) / AUC(Mu3). Compared against version-controlled protocol thresholds (default 0.90 and 1.30) without rounding distortions.',
    category: 'PAP-AUC',
  },
  {
    key: 'Replicate',
    term: 'Experimental Replicate (R1, R2, R3)',
    plainSummary:
      'Repeating the same plate measurement more than once to check consistency and catch counting or dilution mistakes.',
    technicalDetail:
      'Replicates at the same strain and vancomycin concentration are aggregated using the protocol aggregation method (arithmetic mean or median of log10 CFU/mL). High spread triggers a QA warning.',
    category: 'Quality & Governance',
  },
  {
    key: 'Cold-Chain Excursion',
    term: 'Cold-Chain Excursion',
    plainSummary:
      'When a sample carrier becomes too warm or too cold during transport, which can harm bacterial viability before lab testing.',
    technicalDetail:
      'Flagged automatically if recorded temperature falls outside carrier bounds (2-8 C for Ice Box, 20-40 C for Portable Incubator, >30 C for Ambient Carrier) or if manually marked breached.',
    category: 'Field & Cold Chain',
  },
  {
    key: 'Separation of Duties',
    term: 'Separation of Duties (Independent Review)',
    plainSummary:
      'The person who enters and calculates a lab experiment cannot be the same person who formally approves it.',
    technicalDetail:
      'Enforced server-side: Reviewers cannot approve runs they calculated, and System Administrators govern users and thresholds without altering raw plate observations.',
    category: 'Quality & Governance',
  },
];

const GLOSSARY_MAP = new Map<string, GlossaryEntry>(
  SCIENTIFIC_GLOSSARY.map((item) => [item.key.toLowerCase(), item])
);

interface ScientificTermProps {
  term: string;
  label?: string;
}

/**
 * Accessible inline terminology tooltip / click popover for unfamiliar scientific terms.
 */
export function ScientificTerm({ term, label }: ScientificTermProps) {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const entry = getGlossaryMap(lang).get(term.toLowerCase()) ?? GLOSSARY_MAP.get(term.toLowerCase());
  const display = label ?? term;

  if (!entry) {
    return <span className="font-semibold">{display}</span>;
  }

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        aria-expanded={open}
        title={entry.plainSummary}
        className="inline-flex items-center gap-0.5 font-semibold text-[#0F5A4B] border-b border-dotted border-[#0F5A4B] hover:text-[#0B463A] cursor-pointer align-baseline"
      >
        <span>{display}</span>
        <HelpCircle className="w-3 h-3 inline opacity-75 shrink-0" />
      </button>

      {open && (
        <span
          role="tooltip"
          className="absolute left-0 z-40 mt-1.5 w-72 sm:w-80 p-3 rounded-lg bg-slate-900 text-white text-xs shadow-lg border border-slate-700 text-left block"
        >
          <span className="block font-bold text-emerald-300 mb-1">{entry.term}</span>
          <span className="block text-slate-100 leading-relaxed">{entry.plainSummary}</span>
          <span className="block text-[11px] text-slate-300 mt-1.5 pt-1.5 border-t border-slate-700 leading-relaxed">
            {entry.technicalDetail}
          </span>
        </span>
      )}
    </span>
  );
}

interface DisclosurePanelProps {
  title: string;
  summary: string;
  tone?: 'neutral' | 'scientific' | 'warning' | 'critical';
  defaultOpen?: boolean;
  badge?: string;
  children: ReactNode;
}

/**
 * Progressive disclosure wrapper: presents a concise plain-language summary upfront
 * while keeping full scientific methodology, formulas, or QA details one click away.
 */
export function DisclosurePanel({
  title,
  summary,
  tone = 'neutral',
  defaultOpen = false,
  badge,
  children,
}: DisclosurePanelProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const [open, setOpen] = useState(defaultOpen);

  const toneStyles = {
    neutral: {
      box: 'bg-white border-[#DDE3EA]',
      header: 'hover:bg-slate-50/80',
      icon: <Info className="w-4 h-4 text-[#175CD3] shrink-0 mt-0.5" />,
      badge: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    scientific: {
      box: 'bg-white border-[#DDE3EA]',
      header: 'hover:bg-[#EEF7F5]/60',
      icon: <FlaskConical className="w-4 h-4 text-[#0F5A4B] shrink-0 mt-0.5" />,
      badge: 'bg-[#EEF7F5] text-[#0F5A4B] border-[#0F5A4B]/20',
    },
    warning: {
      box: 'bg-[#FFFAEB] border-[#F59E0B]/40',
      header: 'hover:bg-amber-50',
      icon: <AlertTriangle className="w-4 h-4 text-[#B54708] shrink-0 mt-0.5" />,
      badge: 'bg-amber-100 text-amber-900 border-amber-300',
    },
    critical: {
      box: 'bg-[#FEF3F2] border-[#B42318]/35',
      header: 'hover:bg-rose-50',
      icon: <ShieldAlert className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />,
      badge: 'bg-rose-100 text-rose-900 border-rose-300',
    },
  }[tone];

  return (
    <div className={`border rounded-lg overflow-hidden ${toneStyles.box}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`w-full px-4 py-3 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${toneStyles.header}`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          {toneStyles.icon}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">{title}</span>
              {badge && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${toneStyles.badge}`}
                >
                  {badge}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{summary}</p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5A4B] shrink-0 mt-0.5">
          <span className="hidden sm:inline">
            {open ? st.common.hideDetails : st.common.showDetails}
          </span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-4 py-3.5 border-t border-slate-200/80 bg-white text-xs text-slate-700 space-y-3">
          {children}
        </div>
      )}
    </div>
  );
}
