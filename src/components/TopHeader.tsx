import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Compass,
  FlaskConical,
  Globe,
  Home,
  Loader2,
  LogOut,
  Menu,
  Settings,
  User,
  X,
} from 'lucide-react';
import { TRIBAL_LANGUAGES } from '../lib/communityHealthContent.ts';
import { useI18n } from '../lib/i18n.tsx';
import { PORTAL_CONTENT } from '../lib/portalContent.ts';
import { getSiteText } from '../lib/siteTranslations.ts';
import type {
  AppScreen,
  AuthConfigResponse,
  AuthUser,
  DemoPersonaRole,
  TribalLanguageCode,
} from '../types/hvisa.ts';

export type { AppScreen };

interface TopHeaderProps {
  viewMode: 'public' | 'workspace';
  activeScreen: AppScreen;
  activePublicSection?: string;
  currentUser: AuthUser | null;
  demoPersonas?: AuthConfigResponse['demoPersonas'];
  switchingDemoRole?: DemoPersonaRole | null;
  onSwitchDemoRole?: (role: DemoPersonaRole) => Promise<void> | void;
  onNavigate: (screen: AppScreen) => void;
  onOpenPublicHome: (sectionId?: string) => void;
  onOpenWorkspace: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenSettings: () => void;
  onOpenMobileSidebar?: () => void;
  onStartTour?: () => void;
  onLogout: () => void;
  onLanguageChange?: (nextLang: TribalLanguageCode) => void;
}

export function TopHeader({
  viewMode,
  activeScreen,
  activePublicSection = 'home',
  currentUser,
  demoPersonas = [],
  switchingDemoRole = null,
  onSwitchDemoRole,
  onOpenPublicHome,
  onOpenWorkspace,
  onOpenAuth,
  onOpenSettings,
  onOpenMobileSidebar,
  onStartTour,
  onLogout,
  onLanguageChange,
}: TopHeaderProps) {
  const {
    lang,
    setLang,
    fontScale,
    increaseFont,
    decreaseFont,
    resetFont,
    t,
    translateRoleShort,
  } = useI18n();

  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const h = content.header;
  const st = getSiteText(lang);
  const sh = st.header;

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobilePublicMenuOpen, setMobilePublicMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectLanguage = (nextLang: TribalLanguageCode) => {
    setLang(nextLang);
    if (onLanguageChange) {
      onLanguageChange(nextLang);
    }
  };

  const isWorkspaceShell = Boolean(currentUser && viewMode === 'workspace');

  useEffect(() => {
    if (isWorkspaceShell) {
      setScrollProgress(0);
      return;
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / max)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isWorkspaceShell]);

  const utilityControls = (
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      {onStartTour && (
        <button
          type="button"
          onClick={onStartTour}
          title={sh.tourBtnTitle}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#0F5A4B] bg-[#EEF7F5] hover:bg-[#ddf0ec] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span>{sh.tourBtn}</span>
        </button>
      )}

      <div
        className="hidden sm:inline-flex items-center gap-0.5 bg-white p-0.5 rounded-md border border-[#DDE3EA] shrink-0"
        role="group"
        aria-label={t('fontResetTitle')}
      >
        <button
          type="button"
          onClick={decreaseFont}
          disabled={fontScale <= 87.5}
          title={t('fontDecreaseTitle')}
          aria-label={t('fontDecreaseTitle')}
          className="px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded cursor-pointer whitespace-nowrap"
        >
          A-
        </button>
        <button
          type="button"
          onClick={resetFont}
          title={t('fontResetTitle')}
          aria-label={t('fontResetTitle')}
          className={`px-2 py-0.5 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
            fontScale === 100
              ? 'bg-slate-800 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          A
        </button>
        <button
          type="button"
          onClick={increaseFont}
          disabled={fontScale >= 125}
          title={t('fontIncreaseTitle')}
          aria-label={t('fontIncreaseTitle')}
          className="px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded cursor-pointer whitespace-nowrap"
        >
          A+
        </button>
      </div>

      <div className="inline-flex items-center gap-1.5 bg-white border border-[#DDE3EA] rounded-md px-2 py-1 shrink-0">
        <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
        <label htmlFor="header-lang-select" className="sr-only">
          {h.languageSelectLabel}
        </label>
        <select
          id="header-lang-select"
          value={lang}
          onChange={(e) => handleSelectLanguage(e.target.value as TribalLanguageCode)}
          aria-label={h.languageSelectLabel}
          className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer pr-1"
        >
          {TRIBAL_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.nativeLabel}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const authControls = currentUser ? (
    <div className="flex items-center gap-2 shrink-0">
      {!isWorkspaceShell && (
        <button
          type="button"
          onClick={onOpenWorkspace}
          className="px-3.5 py-2 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {sh.openWorkspaceBtn}
        </button>
      )}

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          data-tour="user-menu"
          onClick={() => setUserMenuOpen((prev) => !prev)}
          aria-expanded={userMenuOpen}
          aria-haspopup="menu"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#DDE3EA] bg-white hover:bg-slate-50 text-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <User className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0" />
          <span className="hidden md:inline max-w-[160px] truncate">
            {currentUser.displayName} · {translateRoleShort(currentUser.role)}
          </span>
          {currentUser.isDemo && (
            <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded">
              {st.common.demoBadge}
            </span>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        </button>

        {userMenuOpen && (
          <div
            role="menu"
            className={`absolute right-0 mt-1.5 ${
              currentUser.isDemo && demoPersonas.length > 0 ? 'w-72' : 'w-56'
            } bg-white border border-[#DDE3EA] rounded-lg z-50 py-1 shadow-md`}
          >
            <div className="px-3 py-2 border-b border-[#DDE3EA] text-[11px] text-slate-500 font-mono truncate">
              @{currentUser.username}
              {currentUser.isDemo ? sh.syntheticDemoSuffix : ''}
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                onOpenPublicHome('home');
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#0F5A4B]" />
              <span>{sh.publicLandingItem}</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                onOpenSettings();
              }}
              className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#0F5A4B]" />
              <span>{h.settingsMenuItem}</span>
            </button>

            {currentUser.isDemo && demoPersonas.length > 0 && onSwitchDemoRole && (
              <>
                <div className="border-t border-[#DDE3EA] my-1" />
                <div className="px-3 pt-1.5 pb-1 text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-[#B54708] shrink-0" />
                  <span>
                    {lang === 'mr'
                      ? 'इतर डेमो खात्यात लॉगिन करा'
                      : lang === 'hi'
                      ? 'अन्य डेमो खाते में स्विच करें'
                      : 'Switch Demo Account'}
                  </span>
                </div>
                <div className="px-1.5 pb-1 space-y-0.5 max-h-64 overflow-y-auto">
                  {demoPersonas.map((persona) => {
                    const isCurrent = currentUser.role === persona.role;
                    const isSwitching = switchingDemoRole === persona.role;
                    const localizedLabel = st.roles[persona.role]?.label ?? persona.label;

                    return (
                      <button
                        key={persona.role}
                        type="button"
                        role="menuitem"
                        disabled={isCurrent || switchingDemoRole !== null}
                        aria-current={isCurrent ? 'true' : undefined}
                        onClick={async () => {
                          if (isCurrent) return;
                          await onSwitchDemoRole(persona.role);
                          setUserMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 text-left text-xs rounded-md flex items-center justify-between gap-2 transition-colors ${
                          isCurrent
                            ? 'bg-[#EEF7F5] text-[#0F5A4B] font-bold cursor-default'
                            : 'text-slate-800 hover:bg-[#FFFAEB] hover:text-[#B54708] font-medium cursor-pointer disabled:opacity-50'
                        }`}
                      >
                        <span className="truncate">{localizedLabel}</span>
                        {isSwitching ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B54708] shrink-0" />
                        ) : isCurrent ? (
                          <Check className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0" />
                        ) : (
                          <span className="text-[10px] font-mono text-[#B54708] shrink-0">
                            {st.common.demoBadge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="border-t border-[#DDE3EA] my-1" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setUserMenuOpen(false);
                onLogout();
              }}
              className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{h.logoutMenuItem}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  ) : (
    <div className="inline-flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={() => onOpenAuth('login')}
        className="px-3.5 py-2 text-xs font-semibold border border-[#C2CCD6] bg-white hover:bg-[#EEF7F5] hover:border-[#0F5A4B] text-[#0F5A4B] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {h.loginBtn}
      </button>
      <button
        type="button"
        onClick={() => onOpenAuth('register')}
        className="px-4 py-2 text-xs font-semibold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        {h.registerBtn}
      </button>
    </div>
  );

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-2 focus:z-50 focus:px-3 focus:py-2 focus:rounded-md focus:bg-[#0F5A4B] focus:text-white focus:text-xs focus:font-bold"
      >
        {h.skipToContent}
      </a>

      {/* UX4G Tier 1: Civic Utility Strip (non-sticky on public view for clean viewport budget) */}
      {!isWorkspaceShell && (
        <div className="no-print bg-[#F8FAFC] border-b border-[#DDE3EA]">
          <div className="h-[3px] w-full flex" aria-hidden="true">
            <div className="w-1/3 bg-[#D97706]" />
            <div className="w-1/3 bg-[#E2E8F0]" />
            <div className="w-1/3 bg-[#0F5A4B]" />
          </div>
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 min-h-10 py-1.5 flex items-center justify-between gap-4">
            <div className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
              {st.brand.publicSubtitle}
            </div>
            {utilityControls}
          </div>
        </div>
      )}

      {/* UX4G Tier 2: Clean 3-Zone Sticky Navigation Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#DDE3EA]">
        {isWorkspaceShell && (
          <div className="h-[3px] w-full flex" aria-hidden="true">
            <div className="w-1/3 bg-[#D97706]" />
            <div className="w-1/3 bg-[#E2E8F0]" />
            <div className="w-1/3 bg-[#0F5A4B]" />
          </div>
        )}

        <div
          className={`${
            isWorkspaceShell ? 'px-4 sm:px-6 h-14' : 'max-w-[1280px] mx-auto px-4 sm:px-6 h-16'
          } flex items-center justify-between gap-6`}
        >
          {/* Zone 1: Brand Wordmark (public) OR Mobile Drawer + Screen Title (workspace) */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            {isWorkspaceShell ? (
              <>
                {onOpenMobileSidebar && (
                  <button
                    type="button"
                    onClick={onOpenMobileSidebar}
                    aria-label={sh.openMenuAria}
                    className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#DDE3EA] text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {currentUser?.role === 'ASHA_CHW' && activeScreen === 'dashboard'
                      ? sh.ashaFieldHome
                      : currentUser?.role === 'PHC_COORDINATOR' && activeScreen === 'dashboard'
                      ? sh.phcCoordDashboard
                      : sh.screenTitles[activeScreen] ?? st.brand.name}
                  </div>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobilePublicMenuOpen(false);
                  onOpenPublicHome('home');
                }}
                className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
              >
                <img
                  src="/assets/emblem.png"
                  alt={st.brand.emblemAlt}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
                />
                <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-[#0F5A4B] transition-colors whitespace-nowrap">
                  {st.brand.name}
                </span>
              </button>
            )}
          </div>

          {/* Zone 2: Spacious Single-Line Section Links (public desktop) */}
          {!isWorkspaceShell && (
            <nav
              aria-label={sh.publicNavAria}
              className="hidden lg:flex items-center justify-center gap-5 xl:gap-7"
            >
              {sh.publicNavLinks.map((item) => {
                const isActive = activePublicSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenPublicHome(item.id);
                    }}
                    className={`relative py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-[#0F5A4B]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#0F5A4B] transition-transform duration-200 origin-center ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </a>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Primary Actions (public) OR Utility + User Menu (workspace) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isWorkspaceShell && utilityControls}
            {authControls}

            {!isWorkspaceShell && (
              <button
                type="button"
                onClick={() => setMobilePublicMenuOpen((prev) => !prev)}
                aria-expanded={mobilePublicMenuOpen}
                aria-label={sh.openMenuAria}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DDE3EA] text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                {mobilePublicMenuOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Menu className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Public Navigation Drawer */}
        {!isWorkspaceShell && mobilePublicMenuOpen && (
          <nav
            aria-label={sh.publicNavAria}
            className="lg:hidden border-t border-[#DDE3EA] bg-white px-4 py-3 space-y-1"
          >
            {sh.publicNavLinks.map((item) => {
              const isActive = activePublicSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setMobilePublicMenuOpen(false);
                    onOpenPublicHome(item.id);
                  }}
                  className={`block px-3 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                    isActive
                      ? 'bg-[#EEF7F5] text-[#0F5A4B]'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}

        {!isWorkspaceShell && (
          <div className="h-[2px] w-full bg-slate-100 overflow-hidden" aria-hidden="true">
            <div
              className="h-full w-full bg-gradient-to-r from-[#D97706] via-[#0F5A4B] to-[#175CD3] origin-left transition-transform duration-75"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>
        )}
      </header>
    </>
  );
}
