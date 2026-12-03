import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical, LogOut } from 'lucide-react';
import { api, clearLegacyAuthToken, setCsrfToken } from './lib/api.ts';
import { LanguageProvider, useI18n } from './lib/i18n.tsx';
import { getRolePermissions } from './lib/permissions.ts';
import { PORTAL_CONTENT } from './lib/portalContent.ts';
import { getSiteText } from './lib/siteTranslations.ts';
import type {
  AppScreen,
  AuthConfigResponse,
  AuthSessionResponse,
  AuthUser,
  DashboardSummary,
  DemoPersonaRole,
  ExperimentDetail,
  ExperimentSummaryItem,
  ProtocolProfile,
  ReferenceStrain,
  TribalLanguageCode,
  UserRole,
} from './types/hvisa.ts';
import { AppSidebar } from './components/AppSidebar.tsx';
import { AshaFieldView } from './components/AshaFieldView.tsx';
import { AuditLogsView } from './components/AuditLogsView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ExperimentWorkspaceView } from './components/ExperimentWorkspaceView.tsx';
import {
  buildPublicTourSteps,
  buildWorkspaceTourSteps,
  GuidedTour,
  hasCompletedTour,
  markTourCompleted,
  resolveCurrentTourPage,
} from './components/GuidedTour.tsx';
import { HelpCentreView } from './components/HelpCentreView.tsx';
import { LoginView } from './components/LoginView.tsx';
import { PapAucAnalysisView } from './components/PapAucAnalysisView.tsx';
import { PhcDashboardView } from './components/PhcDashboardView.tsx';
import { PortalFooter } from './components/PortalFooter.tsx';
import { PortalHomeView } from './components/PortalHomeView.tsx';
import { QualityAssuranceView } from './components/QualityAssuranceView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { TopHeader } from './components/TopHeader.tsx';
import { TribalOutreachView, type OutreachTab } from './components/TribalOutreachView.tsx';

const PROTECTED_ROUTES: AppScreen[] = [
  'overview',
  'dashboard',
  'samples',
  'experiments',
  'analysis',
  'qa',
  'phc_network',
  'field_ops',
  'reports',
  'audit_logs',
  'help',
  'outreach',
  'settings',
];

function parseProtectedHash(): AppScreen | null {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if ((PROTECTED_ROUTES as string[]).includes(hash)) {
    return hash as AppScreen;
  }
  return null;
}

function getDefaultScreenForRole(role: UserRole): AppScreen {
  const perms = getRolePermissions(role);
  if (perms.canViewLabRecords || perms.canViewOutreachRecords) return 'dashboard';
  return 'settings';
}

function isScreenAllowedForRole(screen: AppScreen, role: UserRole): boolean {
  if (screen === 'home' || screen === 'overview' || screen === 'help' || screen === 'settings') {
    return true;
  }
  const perms = getRolePermissions(role);
  if (screen === 'dashboard') return perms.canViewLabRecords || perms.canViewOutreachRecords;
  if (screen === 'audit_logs') return perms.canViewAuditHistory;
  if (
    screen === 'samples' ||
    screen === 'phc_network' ||
    screen === 'field_ops' ||
    screen === 'outreach'
  ) {
    return perms.canViewOutreachRecords;
  }
  return perms.canViewLabRecords;
}

function PortalShell() {
  const { lang, setLang, setHighContrast, t } = useI18n();
  const content = PORTAL_CONTENT[lang] ?? PORTAL_CONTENT.en;
  const st = getSiteText(lang);

  const [checkingSession, setCheckingSession] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfigResponse>({
    demoAccessEnabled: false,
    demoPersonas: [],
  });
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'workspace'>('public');
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [authInitialScreen, setAuthInitialScreen] = useState<'login' | 'register'>('login');
  const [pendingScreen, setPendingScreen] = useState<AppScreen | null>(null);
  const [pendingExperimentId, setPendingExperimentId] = useState<string | null>(null);
  const [activePublicSection, setActivePublicSection] = useState<string>('home');

  const [activeScreen, setActiveScreen] = useState<AppScreen>('dashboard');
  const [analysisMode, setAnalysisMode] = useState<'single' | 'comparative'>('single');
  const [outreachTab, setOutreachTab] = useState<OutreachTab>('dispatches');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStepIdx, setTourStepIdx] = useState(0);
  const [tourScope, setTourScope] = useState<'page' | 'all'>('page');

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [outreachExperiments, setOutreachExperiments] = useState<ExperimentSummaryItem[]>([]);
  const [protocols, setProtocols] = useState<ProtocolProfile[]>([]);
  const [referenceStrains, setReferenceStrains] = useState<ReferenceStrain[]>([]);
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(null);
  const [experimentDetail, setExperimentDetail] = useState<ExperimentDetail | null>(null);

  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [highlightObservationId, setHighlightObservationId] = useState<string | null>(null);
  const [openProtocolConfigTick, setOpenProtocolConfigTick] = useState(0);
  const [switchingDemoRole, setSwitchingDemoRole] = useState<DemoPersonaRole | null>(null);

  // Authoritative role is ALWAYS derived strictly from the server-verified user session
  const role: UserRole = currentUser?.role ?? 'LABORATORY_USER';
  const permissions = getRolePermissions(role);

  // Restore existing HttpOnly-cookie session and fetch server auth/runtime config
  useEffect(() => {
    clearLegacyAuthToken();
    const requestedHash = parseProtectedHash();

    api
      .getAuthConfig()
      .then((cfg) => setAuthConfig(cfg))
      .catch(() => {});

    api
      .getAuthSession()
      .then((res) => {
        setCsrfToken(res.csrfToken ?? null);
        setCurrentUser(res.user);
        if (res.user.preferredLanguage) {
          setLang(res.user.preferredLanguage);
        }
        if (typeof res.user.highContrast === 'boolean') {
          setHighContrast(res.user.highContrast);
        }
        setViewMode('workspace');
        const nextScreen =
          requestedHash && isScreenAllowedForRole(requestedHash, res.user.role)
            ? requestedHash
            : getDefaultScreenForRole(res.user.role);
        setActiveScreen(nextScreen);
      })
      .catch(() => {
        setCsrfToken(null);
        setCurrentUser(null);
        if (requestedHash) {
          setPendingScreen(requestedHash);
          setAuthInitialScreen('login');
          setShowAuthScreen(true);
        }
      })
      .finally(() => {
        setCheckingSession(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Protect manual hash changes while logged out or unauthorized
  useEffect(() => {
    const handleHashChange = () => {
      const requestedHash = parseProtectedHash();
      if (!requestedHash) return;
      if (!currentUser) {
        setPendingScreen(requestedHash);
        setAuthInitialScreen('login');
        setShowAuthScreen(true);
      } else {
        const target = isScreenAllowedForRole(requestedHash, currentUser.role)
          ? requestedHash
          : getDefaultScreenForRole(currentUser.role);
        setViewMode('workspace');
        setActiveScreen(target);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentUser]);

  const currentUserId = currentUser?.id ?? null;
  const currentUserRole = currentUser?.role ?? null;

  const refreshWorkspaceData = useCallback(async () => {
    if (!currentUserId || !currentUserRole) return;
    const perms = getRolePermissions(currentUserRole);
    setLoadingDashboard(true);
    setGlobalError(null);
    try {
      if (perms.canViewLabRecords) {
        const [dash, protoRes] = await Promise.all([
          api.getDashboard(),
          api.getProtocols(),
        ]);
        setDashboard(dash);
        setOutreachExperiments(dash.recentExperiments);
        setProtocols(protoRes.protocols);
        setReferenceStrains(protoRes.referenceStrains);

        setSelectedExperimentId((prev) => {
          if (prev && dash.recentExperiments.some((e) => e.id === prev)) {
            return prev;
          }
          return dash.recentExperiments[0]?.id ?? null;
        });
      } else if (perms.canViewOutreachRecords) {
        setDashboard(null);
        setProtocols([]);
        setReferenceStrains([]);
        const exps = await api.listExperiments();
        setOutreachExperiments(exps);
        setSelectedExperimentId((prev) => {
          if (prev && exps.some((e) => e.id === prev)) return prev;
          return exps[0]?.id ?? null;
        });
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to load workspace data');
    } finally {
      setLoadingDashboard(false);
    }
  }, [currentUserId, currentUserRole]);

  const loadExperimentDetail = useCallback(
    async (expId: string) => {
      if (!currentUserId || !currentUserRole) return;
      if (!getRolePermissions(currentUserRole).canViewLabRecords) return;
      setLoadingDetail(true);
      try {
        const detail = await api.getExperiment(currentUserRole, expId);
        setExperimentDetail(detail);
      } catch (err) {
        setGlobalError(err instanceof Error ? err.message : 'Failed to load experiment');
      } finally {
        setLoadingDetail(false);
      }
    },
    [currentUserId, currentUserRole]
  );

  useEffect(() => {
    if (currentUserId && currentUserRole) {
      refreshWorkspaceData();
    } else {
      setDashboard(null);
      setOutreachExperiments([]);
      setExperimentDetail(null);
    }
  }, [currentUserId, currentUserRole, refreshWorkspaceData]);

  useEffect(() => {
    if (currentUserId && permissions.canViewLabRecords && selectedExperimentId) {
      loadExperimentDetail(selectedExperimentId);
    } else if (!currentUserId || !permissions.canViewLabRecords) {
      setExperimentDetail(null);
    }
  }, [currentUserId, permissions.canViewLabRecords, selectedExperimentId, loadExperimentDetail]);

  const screenLabel = (screen: AppScreen): string => {
    return st.header.screenTitles[screen] ?? st.brand.name;
  };

  const navigateOrPromptAuth = (screen: AppScreen, expId?: string) => {
    if (screen !== 'experiments') {
      setHighlightObservationId(null);
    }
    if (screen === 'home') {
      openPublicHome('home');
      return;
    }
    if (!currentUser) {
      setPendingScreen(screen);
      setPendingExperimentId(expId ?? null);
      setAuthInitialScreen('login');
      setShowAuthScreen(true);
      return;
    }
    const target = isScreenAllowedForRole(screen, currentUser.role)
      ? screen
      : getDefaultScreenForRole(currentUser.role);
    if (expId) {
      setSelectedExperimentId(expId);
    }
    setShowAuthScreen(false);
    setViewMode('workspace');
    setActiveScreen(target);
    window.history.replaceState(null, '', `#${target}`);
  };

  const openPublicHome = (sectionId = 'home') => {
    setShowAuthScreen(false);
    setViewMode('public');
    setActivePublicSection(sectionId);
    window.history.replaceState(null, '', `#${sectionId}`);
    requestAnimationFrame(() => {
      if (sectionId === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleAuthenticated = (session: AuthSessionResponse) => {
    clearLegacyAuthToken();
    setCsrfToken(session.csrfToken ?? null);
    setCurrentUser(session.user);
    if (session.user.preferredLanguage) {
      setLang(session.user.preferredLanguage);
    }
    if (typeof session.user.highContrast === 'boolean') {
      setHighContrast(session.user.highContrast);
    }
    setShowAuthScreen(false);
    setViewMode('workspace');
    if (pendingExperimentId) {
      setSelectedExperimentId(pendingExperimentId);
      setPendingExperimentId(null);
    }
    const desired = pendingScreen ?? getDefaultScreenForRole(session.user.role);
    const target = isScreenAllowedForRole(desired, session.user.role)
      ? desired
      : getDefaultScreenForRole(session.user.role);
    setPendingScreen(null);
    setActiveScreen(target);
    window.history.replaceState(null, '', `#${target}`);
  };

  const handleLogout = async (allDevices = false) => {
    try {
      await api.logout(allDevices);
    } catch {
      // ignore
    }
    clearLegacyAuthToken();
    setCsrfToken(null);
    setCurrentUser(null);
    setShowAuthScreen(false);
    setViewMode('public');
    setActivePublicSection('home');
    window.history.replaceState(null, '', '#home');
  };

  const handleSwitchDemoRole = async (targetRole: DemoPersonaRole) => {
    if (!currentUser?.isDemo || targetRole === currentUser.role) return;
    setGlobalError(null);
    setSwitchingDemoRole(targetRole);
    try {
      const session = await api.loginAsDemo(targetRole);
      clearLegacyAuthToken();
      setCsrfToken(session.csrfToken ?? null);
      setCurrentUser(session.user);
      setShowAuthScreen(false);
      setViewMode('workspace');
      const nextScreen = isScreenAllowedForRole(activeScreen, session.user.role)
        ? activeScreen
        : getDefaultScreenForRole(session.user.role);
      setActiveScreen(nextScreen);
      window.history.replaceState(null, '', `#${nextScreen}`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to switch demo account');
    } finally {
      setSwitchingDemoRole(null);
    }
  };

  const handleLanguageChangeFromHeader = (nextLang: TribalLanguageCode) => {
    if (!currentUser) return;
    api
      .updateUserPreferences(role, { preferredLanguage: nextLang })
      .then((res) => setCurrentUser(res.user))
      .catch(() => {});
  };

  const handleDetailUpdated = (next: ExperimentDetail) => {
    setExperimentDetail(next);
    setSelectedExperimentId(next.experiment.id);
    if (currentUser && permissions.canViewLabRecords) {
      api.getDashboard().then(setDashboard).catch(() => {});
    }
  };

  const handleSelectExperiment = (id: string, targetScreen?: AppScreen) => {
    setHighlightObservationId(null);
    setSelectedExperimentId(id);
    if (targetScreen) {
      navigateOrPromptAuth(targetScreen, id);
    }
  };

  const handleCreateExperiment = async (input: {
    runId: string;
    sampleId?: string;
    collectionLocation?: string;
    sampleType?: string;
    associatedFacility?: string;
    responsiblePerson?: string;
    experimentDate: string;
    protocolProfileId: string;
    referenceStrainId: string;
    analystId: string;
    notes: string;
    isSyntheticDemo: boolean;
  }) => {
    const created = await api.createExperiment(role, input);
    await refreshWorkspaceData();
    setSelectedExperimentId(created.experiment.id);
    setExperimentDetail(created);
    setViewMode('workspace');
    setActiveScreen('experiments');
  };

  const handleLoadSampleDemo = async () => {
    setGlobalError(null);
    try {
      const created = await api.loadSampleDemo(role);
      await refreshWorkspaceData();
      setSelectedExperimentId(created.experiment.id);
      setExperimentDetail(created);
      setViewMode('workspace');
      setActiveScreen('experiments');
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to load sample run');
    }
  };

  const handleJumpToRow = (observationId: string) => {
    setHighlightObservationId(observationId);
    setViewMode('workspace');
    setActiveScreen('experiments');
  };

  const runScopedScreen =
    currentUser &&
    permissions.canViewLabRecords &&
    viewMode === 'workspace' &&
    ['experiments', 'analysis', 'qa', 'reports'].includes(activeScreen);

  const isWorkspaceShell = Boolean(currentUser && viewMode === 'workspace' && !showAuthScreen);

  const tourSteps = useMemo(() => {
    if (currentUser && isWorkspaceShell) {
      return buildWorkspaceTourSteps(currentUser, lang);
    }
    return buildPublicTourSteps(lang);
  }, [currentUser, isWorkspaceShell, lang]);

  // Auto-launch role-aware guided tour once for first-time authenticated users
  useEffect(() => {
    if (checkingSession) return;
    if (currentUser && isWorkspaceShell && !hasCompletedTour(currentUser)) {
      setTourScope('all');
      setTourStepIdx(0);
      setTourOpen(true);
    }
  }, [checkingSession, currentUser, isWorkspaceShell]);

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F7F8F9] flex items-center justify-center text-sm text-[#1F2933]">
        {st.app.loadingApp}
      </div>
    );
  }

  const applyTourStepNavigation = (idx: number) => {
    const step = tourSteps[idx];
    if (!step) return;
    if (step.targetScreen && currentUser) {
      if (step.targetScreen === 'samples') setOutreachTab('dispatches');
      else if (step.targetScreen === 'phc_network') setOutreachTab('operational_network');
      else if (step.targetScreen === 'field_ops') {
        setOutreachTab(role === 'ASHA_CHW' ? 'community_cards' : 'clusters_camps');
      }
      navigateOrPromptAuth(step.targetScreen);
    } else if (step.publicAction === 'login' && !currentUser) {
      setPendingScreen(null);
      setAuthInitialScreen('login');
      setShowAuthScreen(true);
    } else if (step.publicAction === 'home') {
      openPublicHome(step.publicSectionId ?? 'home');
    }
  };

  const currentTourPage = resolveCurrentTourPage({
    currentUser,
    viewMode,
    showAuthScreen,
    activeScreen,
  });

  const handleStartTour = () => {
    const firstMatchIdx = tourSteps.findIndex((s) => s.pageKey === currentTourPage);
    setTourScope('page');
    setTourStepIdx(firstMatchIdx >= 0 ? firstMatchIdx : 0);
    setTourOpen(true);
  };

  const handleTourStepChange = (nextIdx: number) => {
    setTourStepIdx(nextIdx);
    applyTourStepNavigation(nextIdx);
  };

  const handleCloseTour = (markDone: boolean) => {
    setTourOpen(false);
    if (markDone) {
      markTourCompleted(currentUser && isWorkspaceShell ? currentUser : null);
    }
  };

  const effectiveOutreachTab: OutreachTab =
    activeScreen === 'samples'
      ? 'dispatches'
      : activeScreen === 'phc_network'
      ? 'operational_network'
      : activeScreen === 'field_ops'
      ? role === 'ASHA_CHW'
        ? 'community_cards'
        : 'clusters_camps'
      : outreachTab;

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] text-[#1E293B]">
      {isWorkspaceShell && currentUser && (
        <AppSidebar
          currentUser={currentUser}
          activeScreen={activeScreen}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onNavigate={(screen) => {
            if (screen === 'samples') setOutreachTab('dispatches');
            else if (screen === 'phc_network') setOutreachTab('operational_network');
            else if (screen === 'field_ops') {
              setOutreachTab(role === 'ASHA_CHW' ? 'community_cards' : 'clusters_camps');
            }
            navigateOrPromptAuth(screen);
          }}
          onStartTour={handleStartTour}
          onLogout={() => handleLogout(false)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <TopHeader
          viewMode={showAuthScreen && !currentUser ? 'public' : viewMode}
          activeScreen={activeScreen}
          activePublicSection={activePublicSection}
          currentUser={currentUser}
          demoPersonas={authConfig.demoAccessEnabled ? authConfig.demoPersonas : []}
          switchingDemoRole={switchingDemoRole}
          onSwitchDemoRole={handleSwitchDemoRole}
          onNavigate={(screen) => navigateOrPromptAuth(screen)}
          onOpenPublicHome={(sectionId) => openPublicHome(sectionId ?? 'home')}
          onOpenWorkspace={() => {
            setShowAuthScreen(false);
            setViewMode('workspace');
            const next =
              currentUser && isScreenAllowedForRole(activeScreen, currentUser.role)
                ? activeScreen
                : currentUser
                ? getDefaultScreenForRole(currentUser.role)
                : 'dashboard';
            setActiveScreen(next === 'home' ? 'dashboard' : next);
          }}
          onOpenAuth={(mode) => {
            setPendingScreen(null);
            setAuthInitialScreen(mode);
            setShowAuthScreen(true);
          }}
          onOpenSettings={() => navigateOrPromptAuth('settings')}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onStartTour={handleStartTour}
          onLogout={() => handleLogout(false)}
          onLanguageChange={handleLanguageChangeFromHeader}
        />

        {currentUser?.isDemo && (
          <div
            role="status"
            className="no-print bg-[#FFFAEB] border-b border-amber-300 text-slate-900 text-xs"
          >
            <div className="px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <FlaskConical className="w-3.5 h-3.5 text-[#B54708] shrink-0" />
                <span>
                  {st.app.demoModeBannerPrefix} ({st.roles[currentUser.role].label}) —{' '}
                  {st.app.demoModeBannerSuffix}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleLogout(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white border border-amber-400 text-[#B54708] hover:bg-amber-50 rounded-md cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{st.app.exitDemoBtn}</span>
              </button>
            </div>
          </div>
        )}

        <main
          id="main-content"
          className={`flex-1 w-full mx-auto ${
            isWorkspaceShell
              ? 'max-w-[1320px] px-4 sm:px-6 py-6'
              : showAuthScreen && !currentUser
              ? 'max-w-[1240px] px-4 sm:px-6 py-6'
              : ''
          }`}
        >
          {globalError && (
            <div className="mb-5 px-4 py-3 bg-[#FEF3F2] border border-rose-300 text-[#B42318] text-sm rounded-lg">
              {globalError}
            </div>
          )}

          {showAuthScreen && !currentUser ? (
            <LoginView
              key={authInitialScreen}
              authConfig={authConfig}
              onAuthenticated={handleAuthenticated}
              initialScreen={authInitialScreen}
              pendingScreenLabel={pendingScreen ? screenLabel(pendingScreen) : null}
              onBackToHome={() => openPublicHome('home')}
            />
          ) : !currentUser || viewMode === 'public' ? (
            <PortalHomeView
              currentUser={currentUser}
              onOpenAuth={(mode) => {
                setPendingScreen(null);
                setAuthInitialScreen(mode);
                setShowAuthScreen(true);
              }}
              onOpenWorkspace={() => {
                setViewMode('workspace');
                setActiveScreen(
                  currentUser ? getDefaultScreenForRole(currentUser.role) : 'dashboard'
                );
              }}
              onStartTour={handleStartTour}
              onActiveSectionChange={setActivePublicSection}
            />
          ) : (
            <div className="space-y-5" data-tour="main-workspace">
              {runScopedScreen && (
                <div
                  data-tour="active-run-bar"
                  className="no-print bg-white border border-[#DDE3EA] rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 gov-card"
                >
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <label htmlFor="workspace-active-run" className="font-bold text-slate-800">
                      {t('activeRunLabel')}:
                    </label>
                    <select
                      id="workspace-active-run"
                      value={selectedExperimentId ?? ''}
                      onChange={(e) => {
                        if (e.target.value) handleSelectExperiment(e.target.value);
                      }}
                      className="font-mono text-xs font-bold text-slate-900 bg-[#F6F8FA] border border-[#DDE3EA] rounded-md px-2.5 py-1.5"
                    >
                      {(dashboard?.recentExperiments ?? []).length === 0 ? (
                        <option value="">—</option>
                      ) : (
                        (dashboard?.recentExperiments ?? []).map((exp) => (
                          <option key={exp.id} value={exp.id}>
                            {exp.runId} ({exp.experimentDate})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {permissions.canCreateExperiment && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveScreen('dashboard');
                        setShowNewModal(true);
                      }}
                      className="px-3 py-1.5 text-xs font-bold bg-[#0F5A4B] hover:bg-[#0B463A] text-white rounded-md cursor-pointer"
                    >
                      {content.dashboard.btnNewExperiment}
                    </button>
                  )}
                </div>
              )}

              {activeScreen === 'overview' && (
                <PortalHomeView
                  currentUser={currentUser}
                  embedded
                  onOpenAuth={(mode) => {
                    setPendingScreen(null);
                    setAuthInitialScreen(mode);
                    setShowAuthScreen(true);
                  }}
                  onOpenWorkspace={() => navigateOrPromptAuth('dashboard')}
                />
              )}

              {activeScreen === 'dashboard' && role === 'PHC_COORDINATOR' && (
                <PhcDashboardView
                  currentUser={currentUser}
                  onOpenOutreachTab={(tab) => {
                    setOutreachTab(tab);
                    navigateOrPromptAuth(
                      tab === 'operational_network'
                        ? 'phc_network'
                        : tab === 'dispatches'
                        ? 'samples'
                        : 'field_ops'
                    );
                  }}
                />
              )}

              {activeScreen === 'dashboard' && role === 'ASHA_CHW' && (
                <AshaFieldView
                  currentUser={currentUser}
                  onOpenHealthCards={() => {
                    setOutreachTab('community_cards');
                    navigateOrPromptAuth('field_ops');
                  }}
                />
              )}

              {activeScreen === 'dashboard' && permissions.canViewLabRecords && (
                <DashboardView
                  currentUser={currentUser}
                  summary={dashboard}
                  loading={loadingDashboard}
                  role={role}
                  isDemoUser={currentUser.isDemo}
                  protocols={protocols}
                  referenceStrains={referenceStrains}
                  onSelectExperiment={(id, targetScreen) => handleSelectExperiment(id, targetScreen)}
                  onNavigate={(screen) => navigateOrPromptAuth(screen)}
                  onOpenOutreachNetwork={() => {
                    setOutreachTab('operational_network');
                    navigateOrPromptAuth('phc_network');
                  }}
                  onCreateExperiment={handleCreateExperiment}
                  onLoadSampleDemo={handleLoadSampleDemo}
                  onOpenComparative={() => {
                    setAnalysisMode('comparative');
                    setActiveScreen('analysis');
                  }}
                  showNewModal={showNewModal}
                  setShowNewModal={setShowNewModal}
                />
              )}

              {activeScreen === 'experiments' && permissions.canViewLabRecords && (
                <ExperimentWorkspaceView
                  detail={experimentDetail}
                  loading={loadingDetail}
                  role={role}
                  protocols={protocols}
                  referenceStrains={referenceStrains}
                  highlightObservationId={highlightObservationId}
                  onDetailUpdated={handleDetailUpdated}
                  onNavigate={(screen) => {
                    if (screen === 'lab') navigateOrPromptAuth('experiments');
                    else navigateOrPromptAuth(screen);
                  }}
                  onOpenProtocolSettings={() => {
                    setAnalysisMode('single');
                    setOpenProtocolConfigTick((tick) => tick + 1);
                    setActiveScreen('analysis');
                  }}
                />
              )}

              {activeScreen === 'analysis' && permissions.canViewLabRecords && (
                <PapAucAnalysisView
                  detail={experimentDetail}
                  loading={loadingDetail}
                  role={role}
                  analysisMode={analysisMode}
                  onAnalysisModeChange={setAnalysisMode}
                  onSelectRunAndOpen={(expId) => handleSelectExperiment(expId, 'analysis')}
                  openProtocolConfigTick={openProtocolConfigTick}
                  onDetailUpdated={handleDetailUpdated}
                  onProtocolUpdated={async () => {
                    await refreshWorkspaceData();
                    if (selectedExperimentId) {
                      await loadExperimentDetail(selectedExperimentId);
                    }
                  }}
                  onNavigate={(screen) => {
                    if (screen === 'lab') navigateOrPromptAuth('experiments');
                    else navigateOrPromptAuth(screen);
                  }}
                />
              )}

              {activeScreen === 'qa' && permissions.canViewLabRecords && (
                <QualityAssuranceView
                  detail={experimentDetail}
                  loading={loadingDetail}
                  role={role}
                  onDetailUpdated={handleDetailUpdated}
                  onJumpToRow={handleJumpToRow}
                />
              )}

              {activeScreen === 'reports' && permissions.canViewLabRecords && (
                <ReportsView detail={experimentDetail} loading={loadingDetail} role={role} />
              )}

              {(activeScreen === 'samples' ||
                activeScreen === 'phc_network' ||
                activeScreen === 'field_ops' ||
                activeScreen === 'outreach') &&
                permissions.canViewOutreachRecords && (
                  <TribalOutreachView
                    role={role}
                    experiments={outreachExperiments}
                    selectedExperimentId={selectedExperimentId}
                    onSelectExperiment={(id) => handleSelectExperiment(id)}
                    initialTab={effectiveOutreachTab}
                  />
                )}

              {activeScreen === 'audit_logs' && permissions.canViewAuditHistory && (
                <AuditLogsView currentUser={currentUser} />
              )}

              {activeScreen === 'help' && (
                <HelpCentreView currentUser={currentUser} onStartTour={handleStartTour} />
              )}

              {activeScreen === 'settings' && (
                <SettingsView
                  currentUser={currentUser}
                  role={role}
                  onUserUpdated={(nextUser) => setCurrentUser(nextUser)}
                  onGoHome={() => openPublicHome('home')}
                  onLogout={(allDevices) => handleLogout(Boolean(allDevices))}
                />
              )}
            </div>
          )}
        </main>

        <PortalFooter onJumpSection={(sectionId) => openPublicHome(sectionId)} />
      </div>

      <GuidedTour
        open={tourOpen}
        steps={tourSteps}
        currentStepIndex={tourStepIdx}
        currentPageKey={currentTourPage}
        scopeMode={tourScope}
        onScopeModeChange={(nextScope) => {
          setTourScope(nextScope);
          if (nextScope === 'page') {
            const firstMatch = tourSteps.findIndex((s) => s.pageKey === currentTourPage);
            if (firstMatch >= 0) setTourStepIdx(firstMatch);
          }
        }}
        onStepChange={handleTourStepChange}
        onClose={handleCloseTour}
        onRestart={() => {
          if (tourScope === 'all') {
            handleTourStepChange(0);
          } else {
            handleStartTour();
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <PortalShell />
    </LanguageProvider>
  );
}
