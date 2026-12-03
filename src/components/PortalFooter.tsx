import { useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { getSiteText } from '../lib/siteTranslations.ts';

type FooterDialogKey = 'accessibility' | 'terms' | 'privacy' | 'help';

interface PortalFooterProps {
  onJumpSection?: (sectionId: string) => void;
}

export function PortalFooter({ onJumpSection }: PortalFooterProps) {
  const { lang } = useI18n();
  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const f = content.footer;
  const st = getSiteText(lang);

  const [openDialog, setOpenDialog] = useState<FooterDialogKey | null>(null);

  return (
    <footer className="no-print bg-white text-slate-600 border-t border-[#DDE3EA] mt-auto">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDE3EA] pb-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-bold text-slate-800">{st.brand.name}</span>
            {st.footer.sectionLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (onJumpSection) {
                    onJumpSection(item.id);
                  } else {
                    const el = document.getElementById(item.id);
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="text-slate-600 hover:text-[#0F5A4B] hover:underline underline-offset-4 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {(['accessibility', 'terms', 'privacy', 'help'] as FooterDialogKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setOpenDialog(key)}
                className="text-slate-600 hover:text-[#0F5A4B] hover:underline underline-offset-4 cursor-pointer"
              >
                {f[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-[11px] text-slate-500">
          <div>{st.footer.tagline}</div>
          <div>{st.footer.disclaimer}</div>
        </div>
      </div>

      {openDialog && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-info-title"
        >
          <div className="bg-white text-slate-900 border border-[#DDE3EA] rounded-lg max-w-lg w-full overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h2 id="footer-info-title" className="text-sm font-bold">
                {f.infoTexts[openDialog].title}
              </h2>
              <button
                type="button"
                onClick={() => setOpenDialog(null)}
                aria-label={f.dialogClose}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700">
                {f.infoTexts[openDialog].body}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpenDialog(null)}
                  className="px-4 py-2 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
                >
                  {f.dialogClose}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
