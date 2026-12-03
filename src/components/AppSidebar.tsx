import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileBarChart2,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Microscope,
  Network,
  Package,
  ScrollText,
  Settings,
  X,
} from 'lucide-react';
import { useI18n } from '../lib/i18n.tsx';
import { getRolePermissions } from '../lib/permissions.ts';
import { getSiteText } from '../lib/siteTranslations.ts';
import type { AppScreen, AuthUser, TribalLanguageCode } from '../types/hvisa.ts';

interface SidebarItem {
  id: AppScreen;
  label: string;
  group: 'Core' | 'Laboratory' | 'Field & PHC' | 'Governance & Support';
  icon: typeof LayoutDashboard;
}

interface AppSidebarProps {
  currentUser: AuthUser;
  activeScreen: AppScreen;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
  onNavigate: (screen: AppScreen) => void;
  onStartTour: () => void;
  onLogout: () => void;
}

export function getPermittedSidebarItems(
  role: AuthUser['role'],
  lang: TribalLanguageCode = 'en'
): SidebarItem[] {
  const perms = getRolePermissions(role);
  const s = getSiteText(lang).sidebar.items;
  const items: SidebarItem[] = [];

  // Simplified, focused navigation for ASHA / CHW workers (no laboratory clutter)
  if (role === 'ASHA_CHW') {
    return [
      { id: 'dashboard', label: s.fieldHome, group: 'Core', icon: LayoutDashboard },
      { id: 'samples', label: s.samplesQr, group: 'Field & PHC', icon: Package },
      { id: 'field_ops', label: s.audioHealthCards, group: 'Field & PHC', icon: MapPin },
      { id: 'overview', label: s.overview, group: 'Governance & Support', icon: Compass },
      { id: 'help', label: s.helpCentre, group: 'Governance & Support', icon: HelpCircle },
      { id: 'settings', label: s.settings, group: 'Governance & Support', icon: Settings },
    ];
  }

  // Core
  items.push({ id: 'overview', label: s.overview, group: 'Core', icon: Compass });
  items.push({
    id: 'dashboard',
    label: role === 'PHC_COORDINATOR' ? s.phcDashboard : s.dashboard,
    group: 'Core',
    icon: LayoutDashboard,
  });

  // Field & PHC (shown to PHC_COORDINATOR, ADMIN, ANALYST, REVIEWER, AUDITOR — NOT LABORATORY_USER)
  if (perms.canViewOutreachRecords) {
    items.push({ id: 'samples', label: s.samples, group: 'Field & PHC', icon: Package });
    items.push({ id: 'phc_network', label: s.phcNetwork, group: 'Field & PHC', icon: Network });
    items.push({
      id: 'field_ops',
      label: s.fieldOps,
      group: 'Field & PHC',
      icon: MapPin,
    });
  }

  // Laboratory (shown ONLY to roles with canViewLabRecords)
  if (perms.canViewLabRecords) {
    items.push({
      id: 'experiments',
      label: s.experiments,
      group: 'Laboratory',
      icon: FlaskConical,
    });
    items.push({
      id: 'analysis',
      label: s.papAucAnalysis,
      group: 'Laboratory',
      icon: Activity,
    });
    items.push({
      id: 'qa',
      label: s.laboratory,
      group: 'Laboratory',
      icon: Microscope,
    });
    items.push({
      id: 'reports',
      label: s.reports,
      group: 'Laboratory',
      icon: FileBarChart2,
    });
  }

  // Governance & Support
  if (perms.canViewAuditHistory) {
    items.push({
      id: 'audit_logs',
      label: s.auditLogs,
      group: 'Governance & Support',
      icon: ScrollText,
    });
  }
  items.push({
    id: 'help',
    label: s.helpCentre,
    group: 'Governance & Support',
    icon: HelpCircle,
  });
  items.push({
    id: 'settings',
    label: s.settings,
    group: 'Governance & Support',
    icon: Settings,
  });

  return items;
}

export function AppSidebar({
  currentUser,
  activeScreen,
  collapsed,
  mobileOpen,
  onToggleCollapsed,
  onCloseMobile,
  onNavigate,
  onStartTour,
  onLogout,
}: AppSidebarProps) {
  const { lang } = useI18n();
  const st = getSiteText(lang);
  const items = getPermittedSidebarItems(currentUser.role, lang);
  const roleLabel = st.roles[currentUser.role].label;

  const groupLabels: Record<SidebarItem['group'], string> = {
    Core: st.sidebar.groups.core,
    Laboratory: st.sidebar.groups.laboratory,
    'Field & PHC': st.sidebar.groups.fieldPhc,
    'Governance & Support': st.sidebar.groups.governance,
  };

  const groups: Array<SidebarItem['group']> = [
    'Core',
    'Laboratory',
    'Field & PHC',
    'Governance & Support',
  ];

  const renderNavContent = (isCollapsedDesktop: boolean) => (
    <div className="flex flex-col h-full bg-white border-r border-[#DDE3EA]">
      {/* Brand header */}
      <div className="h-14 px-3.5 border-b border-[#DDE3EA] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          title={st.brand.name}
        >
          <img
            src="/assets/emblem.png"
            alt={st.brand.emblemAlt}
            referrerPolicy="no-referrer"
            className="h-8 w-8 object-contain shrink-0"
          />
          {!isCollapsedDesktop && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 leading-tight truncate">
                {st.brand.name}
              </div>
              <div className="text-[10px] font-medium text-slate-500 truncate">
                {st.brand.sidebarSubtitle}
              </div>
            </div>
          )}
        </button>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={isCollapsedDesktop ? st.sidebar.expandSidebar : st.sidebar.collapseSidebar}
          title={isCollapsedDesktop ? st.sidebar.expandSidebar : st.sidebar.collapseSidebar}
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
        >
          {isCollapsedDesktop ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={st.sidebar.closeNavMenu}
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role identity pill */}
      {!isCollapsedDesktop && (
        <div className="px-3.5 py-2.5 border-b border-[#DDE3EA] bg-[#F6F8FA]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#0F5A4B] truncate">{roleLabel}</span>
            {currentUser.isDemo && (
              <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-[#FFFAEB] text-[#B54708] border border-amber-300 rounded shrink-0">
                {st.common.demoBadge}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 truncate mt-0.5">
            {currentUser.displayName} (@{currentUser.username})
          </div>
        </div>
      )}

      {/* Navigation groups */}
      <nav
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
        aria-label={st.sidebar.workspaceNavAria}
      >
        {groups.map((groupName) => {
          const groupItems = items.filter((item) => item.group === groupName);
          if (groupItems.length === 0) return null;

          return (
            <div key={groupName} className="space-y-0.5">
              {!isCollapsedDesktop && (
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {groupLabels[groupName]}
                </div>
              )}
              {groupItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeScreen === item.id ||
                  (activeScreen === 'outreach' && item.id === 'samples');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    title={isCollapsedDesktop ? item.label : undefined}
                    className={`relative w-full flex items-center gap-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      isCollapsedDesktop ? 'justify-center px-2 py-2.5' : 'px-2.5 py-2'
                    } ${
                      isActive
                        ? 'bg-[#EEF7F5] text-[#0F5A4B]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#0F5A4B]"
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#0F5A4B]' : 'text-slate-500'
                      }`}
                    />
                    {!isCollapsedDesktop && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom footer actions */}
      <div className="p-2.5 border-t border-[#DDE3EA] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onStartTour();
            onCloseMobile();
          }}
          title={st.sidebar.restartGuidedTour}
          className={`w-full flex items-center gap-2.5 rounded-md text-xs font-semibold text-[#0F5A4B] hover:bg-[#EEF7F5] transition-colors cursor-pointer ${
            isCollapsedDesktop ? 'justify-center px-2 py-2' : 'px-2.5 py-2'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          {!isCollapsedDesktop && <span>{st.sidebar.guidedTour}</span>}
        </button>
        {!isCollapsedDesktop && (
          <div className="px-2.5 py-1.5 rounded-md bg-[#F6F8FA] text-[10px] text-slate-500 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#0F5A4B] shrink-0" />
            <span className="leading-snug">{st.sidebar.researchDisclaimer}</span>
          </div>
        )}
        <button
          type="button"
          onClick={onLogout}
          title={st.sidebar.signOut}
          className={`w-full flex items-center gap-2.5 rounded-md text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer ${
            isCollapsedDesktop ? 'justify-center px-2 py-2' : 'px-2.5 py-2'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsedDesktop && <span>{st.sidebar.signOut}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sticky vertical sidebar */}
      <aside
        data-tour="sidebar-nav"
        className={`no-print hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        {renderNavContent(collapsed)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/45"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full shadow-xl">
            {renderNavContent(false)}
          </aside>
        </div>
      )}
    </>
  );
}
