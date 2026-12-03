import type {
  AppScreen,
  ColdChainMethod,
  SampleJourneyStage,
  TribalLanguageCode,
  UserRole,
} from '../types/hvisa.ts';

export interface SiteTranslationBundle {
  localeCode: string;
  brand: {
    name: string;
    publicSubtitle: string;
    sidebarSubtitle: string;
    emblemAlt: string;
  };
  common: {
    demoBadge: string;
    syntheticDemoTag: string;
    registeredFacilityTag: string;
    registeredTag: string;
    demoOnlyTag: string;
    refresh: string;
    loading: string;
    close: string;
    showDetails: string;
    hideDetails: string;
    inspect: string;
    openRun: string;
    review: string;
    remove: string;
    yes: string;
    no: string;
    runsUnit: string;
    itemsUnit: string;
    termsUnit: string;
  };
  roles: Record<UserRole, { label: string; shortLabel: string; description: string; demoDescription: string }>;
  header: {
    openMenuAria: string;
    publicNavAria: string;
    publicNavLinks: Array<{ id: string; label: string }>;
    screenTitles: Record<AppScreen, string>;
    ashaFieldHome: string;
    phcCoordDashboard: string;
    tourBtn: string;
    tourBtnTitle: string;
    openWorkspaceBtn: string;
    publicLandingItem: string;
    syntheticDemoSuffix: string;
  };
  footer: {
    sectionLinks: Array<{ id: string; label: string }>;
    tagline: string;
    disclaimer: string;
  };
  sidebar: {
    groups: {
      core: string;
      laboratory: string;
      fieldPhc: string;
      governance: string;
    };
    items: {
      fieldHome: string;
      samplesQr: string;
      audioHealthCards: string;
      overview: string;
      helpCentre: string;
      settings: string;
      phcDashboard: string;
      dashboard: string;
      samples: string;
      phcNetwork: string;
      fieldOps: string;
      experiments: string;
      papAucAnalysis: string;
      laboratory: string;
      reports: string;
      auditLogs: string;
    };
    expandSidebar: string;
    collapseSidebar: string;
    closeNavMenu: string;
    workspaceNavAria: string;
    guidedTour: string;
    restartGuidedTour: string;
    researchDisclaimer: string;
    signOut: string;
  };
  app: {
    loadingApp: string;
    demoModeBannerPrefix: string;
    demoModeBannerSuffix: string;
    exitDemoBtn: string;
  };
  login: {
    accessHeading: string;
    accessIntro: string;
    loadingDemoRoles: string;
    demoBoxTitle: string;
    demoBoxDesc: string;
    demoRolePrefix: string;
    launching: string;
    launchArrow: string;
    figureCaption: string;
    passwordLoginSub: string;
    registerRoleNoticePrefix: string;
    registerRoleNoticeSuffix: string;
  };
  home: {
    chartAria: string;
    chartTestIsolateLegend: string;
    chartMu3Legend: string;
    chartVancomycinTooltip: string;
    chartTestTooltip: string;
    chartMu3Tooltip: string;
    chartXAxisCaption: string;
    heroBadge: string;
    heroTitle: string;
    heroDescPart1: string;
    heroDescPart2: string;
    heroDescPart3: string;
    btnGoDashboard: string;
    btnOpenWorkspace: string;
    btnSignInDemo: string;
    btnCreateAccount: string;
    btnHowPapWorks: string;
    btnGuidedTour: string;
    figTitle: string;
    figBadge: string;
    figCaption: string;
    prototypeNoticeTitle: string;
    prototypeNoticeBody1: string;
    prototypeNoticeBody2: string;
    prototypeNoticeStrong: string;
    prototypeNoticeBody3: string;
    papSectionTitle: string;
    papSectionIntro1: string;
    papSectionIntro2: string;
    papSectionIntro3: string;
    papSectionIntro4: string;
    bandBelowTitle: string;
    bandBelowDesc: string;
    bandHvisaTitle: string;
    bandHvisaDesc: string;
    bandVisaTitle: string;
    bandVisaDesc: string;
    methodPanelTitle: string;
    methodPanelSummary: string;
    methodPipelineTitle: string;
    methodStep1Label: string;
    methodStep2Text: string;
    methodStep3Text: string;
    methodStep4Text: string;
    methodQaTitle: string;
    methodQaBullet1: string;
    methodQaBullet2: string;
    methodQaBullet3Suffix: string;
    journeySectionTitle: string;
    journeySectionSub: string;
    journeySteps: Array<{ step: string; title: string; detail: string }>;
    whoUsesTitle: string;
    whoUsesSub: string;
    userGroups: Array<{ title: string; roles: string; detail: string }>;
    scopeTitle: string;
    scopeSub: string;
    establishesTitle: string;
    establishesPoints: string[];
    cannotEstablishTitle: string;
    cannotEstablishPoints: string[];
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
  };
  guidedTour: {
    dialogAria: string;
    stepHeader: (step: number, total: number) => string;
    skipAria: string;
    goToStepAria: (step: number, title: string) => string;
    skipBtn: string;
    restartBtn: string;
    restartTitle: string;
    prevBtn: string;
    nextBtn: string;
    finishBtn: string;
    publicSteps: Array<{
      id: string;
      title: string;
      body: string;
      tip?: string;
      publicAction: 'home' | 'login';
      publicSectionId?: string;
    }>;
    workspace: {
      signedInAsPrefix: string;
      demoBody: string;
      authBody: string;
      sessionTip: string;
      fieldHomeTitle: string;
      roleDashboardTitle: string;
      dashboardDescByRole: Record<UserRole, string>;
      sidebarTitle: string;
      sidebarBody: string;
      experimentsTitle: string;
      experimentsEditBody: string;
      experimentsViewBody: string;
      analysisTitle: string;
      analysisBody: string;
      samplesTitleAsha: string;
      samplesTitleOther: string;
      samplesBody: string;
      reportsTitleAudit: string;
      reportsTitleStd: string;
      reportsBodyAudit: string;
      reportsBodyStd: string;
      helpTitle: string;
      helpBody: string;
    };
  };
  glossary: {
    categories: {
      'PAP-AUC': string;
      Microbiology: string;
      'Quality & Governance': string;
      'Field & Cold Chain': string;
    };
    entries: Array<{
      key: string;
      term: string;
      plainSummary: string;
      technicalDetail: string;
      category: 'PAP-AUC' | 'Microbiology' | 'Quality & Governance' | 'Field & Cold Chain';
    }>;
  };
  help: {
    badge: string;
    title: string;
    subtitle: string;
    restartTourBtn: string;
    quickGuidePrefix: string;
    activeRolePill: string;
    roleGuides: Record<UserRole, string[]>;
    methodTitle: string;
    methodSummary: string;
    methodBadge: string;
    methodIntro1: string;
    methodIntro2: string;
    methodIntro3: string;
    methodStep1Title: string;
    methodStep2Title: string;
    methodStep2Text: string;
    methodStep3Title: string;
    methodStep3Part1: string;
    methodStep3Part2: string;
    methodStep3Part3: string;
    methodStep4Title: string;
    methodStep4Text: string;
    safetyTitle: string;
    safetySummary: string;
    safetyBadge: string;
    safetyPoint1: string;
    safetyPoint2Part1: string;
    safetyPoint2Part2: string;
    safetyPoint2Part3: string;
    glossaryTitle: string;
    searchPlaceholder: string;
    filterAll: string;
  };
  audioTester: {
    title: string;
    subtitle: string;
    rescanBtn: (count: number) => string;
    recordedPlayingTitle: (locale: string) => string;
    nativePlayingTitle: (locale: string) => string;
    recordedDetail: (path: string) => string;
    nativeDetail: (voice: string) => string;
    unavailableTitle: (label: string) => string;
    notAvailableTitle: (label: string) => string;
    recordedReady: string;
    nativeVoicePrefix: string;
    noVoiceInstalled: (locale: string) => string;
    stopPlayback: string;
    testBtn: (label: string) => string;
    testVerifyErrBtn: (label: string) => string;
    fallbackTitle: (count: number) => string;
    verifiedHint: string;
    colAssetPath: string;
    colPurpose: string;
    colStatus: string;
    verifiedBadge: string;
    missingBadge: string;
    langLabels: Record<TribalLanguageCode, string>;
    assetDescriptions: Record<string, string>;
  };
  auditLogs: {
    badge: string;
    title: string;
    subtitle: string;
    demoScopeNotice: string;
    workspaceScopeNotice: string;
    searchPlaceholder: string;
    allActionsOption: (count: number) => string;
    matchingCount: (count: number) => string;
    loadingText: string;
    emptyText: string;
    colTimestamp: string;
    colActorRole: string;
    colRun: string;
    colActor: string;
    colRole: string;
    colAction: string;
    colSummary: string;
    colDetails: string;
    colSnapshotDiff: string;
    globalScope: string;
    runPrefix: string;
    hidePayload: string;
    hideDiff: string;
    inspectPayload: string;
    snapshotHeading: string;
    filterAria: string;
  };
  phcDashboard: {
    badge: string;
    welcomePrefix: string;
    subtitle: string;
    btnManageSamples: string;
    btnClustersCamps: string;
    kpiRegistered: string;
    kpiPendingDispatch: string;
    kpiInTransit: string;
    kpiReceivedLab: string;
    kpiRejected: string;
    kpiColdAlerts: string;
    lookupPlaceholder: string;
    searchingBtn: string;
    trackSampleBtn: string;
    pendingActionsTitle: string;
    pendingActionsSub: string;
    awaitingDispatchHeading: (count: number) => string;
    noPendingDispatch: string;
    stageLabel: string;
    chwLabel: string;
    updatingBtn: string;
    markDispatchedBtn: string;
    qrJourneyBtn: string;
    coldAlertsHeading: (count: number) => string;
    noColdAlerts: string;
    rejectedTag: string;
    campsHeading: (count: number) => string;
    manageCampsBtn: string;
    noUpcomingCamps: string;
    leadLabel: string;
    estHouseholds: (n: number) => string;
    recentActivityTitle: string;
    recentActivitySub: string;
    loadingActivity: string;
    noActivityYet: string;
    byLabel: string;
    dispatchedNotice: (code: string) => string;
  };
  ashaField: {
    taskListAria: string;
    onlineBtn: string;
    offlineBtn: string;
    activeAudioSource: string;
    recordedAudioSource: string;
    nativeVoiceSource: string;
    tabRegisterTitle: string;
    tabRegisterSub: string;
    tabHandoverTitle: (n: number) => string;
    tabHandoverSub: string;
    tabTrackTitle: (n: number) => string;
    tabTrackSub: string;
    tabOfflineTitle: (n: number) => string;
    tabOfflineSub: (backend: string) => string;
    formTitle: string;
    formSub: string;
    sampleIdLabel: string;
    newIdBtn: string;
    newIdTitle: string;
    phcLabel: string;
    villageLabel: string;
    villagePlaceholder: string;
    sampleTypeLabel: string;
    sampleTypes: Array<{ value: string; label: string }>;
    coldBoxTitle: string;
    coldBoxOptions: {
      MANUAL_CONFIRMATION: string;
      MISSING_EVIDENCE: string;
      TEMPERATURE_EXCURSION: string;
    };
    carrierBoxLabel: string;
    carrierOptions: Record<ColdChainMethod, string>;
    tempInputLabel: string;
    tempPlaceholder: string;
    noteLabel: string;
    notePlaceholder: string;
    submitOfflineBtn: string;
    submitSavingBtn: string;
    submitOnlineBtn: string;
    handoverTitle: string;
    handoverSub: string;
    handoverEmptyTitle: string;
    handoverEmptySub: string;
    handedOverPhcBtn: string;
    sentToCourierBtn: string;
    showQrBtn: string;
    trackPlaceholder: string;
    findingBtn: string;
    findSampleBtn: string;
    qrStepsBtn: string;
    progressSteps: [string, string, string, string, string];
    plainStatus: {
      collected: string;
      atPhc: string;
      inTransit: string;
      receivedLab: string;
      completed: string;
      rejected: string;
    };
    offlineTitle: (n: number) => string;
    offlineSub: (backend: string) => string;
    syncingBtn: string;
    syncNowBtn: string;
    offlineEmpty: string;
    keepServerBtn: string;
    renameRetryBtn: string;
    missingRequiredError: string;
    savedOfflineNotice: (code: string) => string;
    registeredOnlineNotice: (code: string, qr: string) => string;
    markedPhcNotice: (code: string) => string;
    markedDispatchedNotice: (code: string) => string;
  };
  dashboard: {
    roleSubtitleMap: Record<UserRole, { badge: string; desc: string }>;
    workspaceSuffix: string;
    adminKpis: [string, string, string, string];
    reviewerKpis: [string, string, string, string];
    auditorKpis: [string, string, string, string];
    labUserKpis: [string, string, string, string];
    analystDraftKpi: string;
    rbacDistTitle: string;
    openUserAdminLink: string;
    readOnlyLabPrefix: string;
    readOnlyLabBody: string;
    networkSnapTitle: string;
    registeredFacilitiesChip: string;
    syntheticDemoChip: string;
    inTransitChip: string;
    receivedLabChip: string;
    rejectedChip: string;
    openOperationalNetworkLink: string;
    recentAuditTitle: string;
    recentAuditSub: string;
    fullAuditTrailLink: string;
    noAuditEvents: string;
    colTimestamp: string;
    colActorRole: string;
    colAction: string;
    colSummary: string;
    reviewQueueTitle: (n: number) => string;
    reviewQueueSub: string;
    noReviewQueue: string;
    anotherReviewerBadge: string;
    readySignOffBadge: string;
    analystPrefix: string;
    datePrefix: string;
    isolatesUnit: string;
    inspectQaBtn: string;
    reviewApproveBtn: string;
    curvesBtn: string;
    activeProtocolsTitle: (n: number) => string;
    activeProtocolsSub: string;
    configureLink: string;
    zeroPolicyPrefix: string;
    gridPrefix: string;
    benchWorkTitle: (n: number) => string;
    benchWorkSub: string;
    criticalQaTag: string;
    fixQaBtn: string;
    enterCountsBtn: string;
    adminRegisterTitle: (n: number) => string;
    adminRegisterSummary: string;
    readOnlyBadge: string;
    colInspect: string;
    viewReportBtn: string;
    auditorRegisterTitle: string;
    labUserRegisterTitle: string;
    noExperimentsYet: string;
    samplePrefix: string;
    quickActionsPermittedPrefix: string;
    manageUsersBtn: string;
    openQaApprovalBtn: string;
    papProtocolsBtn: string;
    reportsAuditBtn: string;
    phcLabNetworkBtn: string;
    codedSampleLabel: string;
    codedSamplePlaceholder: string;
    sampleTypeLabel: string;
    sampleTypePlaceholder: string;
    collectionLocationLabel: string;
    collectionLocationPlaceholder: string;
    facilityLabel: string;
    facilityPlaceholder: string;
    responsiblePersonLabel: string;
    responsiblePersonPlaceholder: string;
    demoIsolationNote: string;
    markDemoNote: string;
  };
  charts: {
    loadingAnalytics: string;
    labWorkflowTitle: string;
    labWorkflowSub: (n: number) => string;
    labEmptyState: string;
    processingPipeline: string;
    qaValidationStatus: string;
    workflowLabels: {
      reviewed: string;
      calculated: string;
      validated: string;
      draft: string;
      invalidated: string;
    };
    qaLabels: {
      clear: string;
      warningOnly: string;
      critical: string;
    };
    labActivityTitle: string;
    labActivitySub: string;
    labActivityEmpty: string;
    legendTotalRuns: string;
    legendReviewed: string;
    singleDateNote: (date: string) => string;
    phcDistTitle: string;
    phcDistSub: (n: number) => string;
    phcNoSamples: string;
    phcColdTitle: string;
    phcColdSub: string;
    phcNoCold: string;
    phcStages: {
      pending: string;
      inTransit: string;
      received: string;
      processing: string;
      completed: string;
      rejected: string;
    };
    coldEvidence: {
      manual: string;
      sensor: string;
      missing: string;
      excursion: string;
    };
  };
  network: {
    title: string;
    subtitle: string;
    filterAll: (n: number) => string;
    filterRegistered: (n: number) => string;
    filterDemo: (n: number) => string;
    scopeTitle: string;
    scopePart1: string;
    scopePart2: string;
    emptyRegisteredTitle: string;
    emptyRegisteredSub: string;
    emptyAll: string;
    colPhcUnit: string;
    colSampleMovement: string;
    colReferralLab: string;
    pendingDispatchLabel: string;
    inTransitLabel: string;
    coldAlertSuffix: string;
    atLabLabel: string;
    processingLabel: string;
    doneLabel: string;
    rejectedLabel: string;
    drilldownTitle: (name: string, n: number) => string;
    drilldownSub: (lab: string) => string;
    closeDrilldown: string;
    drilldownEmpty: string;
    colSampleVillage: string;
    colCurrentStage: string;
    colColdEvidence: string;
    colJourney: string;
    labSummaryHeading: (n: number) => string;
    linkedPhcs: string;
    labReferenceStatus: string;
  };
  sampleJourney: {
    stages: Record<SampleJourneyStage, { label: string; shortLabel: string }>;
    evidenceBadges: {
      excursion: string;
      sensor: string;
      missing: string;
      manual: string;
      noSensor: string;
      typedSuffix: string;
      loggerFallback: string;
    };
    modalTitle: string;
    currentStageLabel: string;
    closeAria: string;
    nonPiiQrTitle: string;
    nonPiiQrDesc: string;
    copiedBtn: string;
    copyCodeBtn: string;
    printLabelBtn: string;
    coldChainStatusTitle: string;
    carrierMethodLabel: string;
    transitDurationLabel: string;
    linkedRunLabel: string;
    notLinkedYet: string;
    monitoringTransparencyTitle: string;
    monitoringTransparencyBody: string;
    progressTitle: string;
    recordNextTitle: string;
    stageFieldLabel: string;
    locationFieldLabel: string;
    locationPlaceholder: string;
    coldEvidenceFieldLabel: string;
    coldEvidenceOptions: {
      MANUAL_CONFIRMATION: string;
      SENSOR_RECORDED: string;
      MISSING_EVIDENCE: string;
      TEMPERATURE_EXCURSION: string;
    };
    tempFieldLabel: string;
    sensorIdFieldLabel: string;
    sensorIdPlaceholder: string;
    notesFieldLabel: string;
    notesPlaceholder: string;
    recordingBtn: string;
    recordEventBtn: string;
    timelineHeading: (n: number) => string;
    byPrefix: string;
  };
  scientificQuality: {
    title: string;
    subtitle: string;
    pillarsPassing: (pass: number, fail: number) => string;
    statusLabels: { PASS: string; FAIL: string; ATTENTION: string };
    footerNote: string;
    pillars: {
      completeness: string;
      qa: string;
      reference: string;
      protocol: string;
      reproducibility: string;
    };
    reviewedLocked: string;
    notCalculated: string;
    noObsYet: string;
    qaClearMsg: string;
    zeroUnspecifiedMsg: string;
    reproMissingMsg: string;
  };
  sideBySide: {
    title: string;
    subtitle: string;
    minTwoRequired: (n: number) => string;
    runALabel: string;
    runBLabel: string;
    expALabel: string;
    expBLabel: string;
    compatWarningTitle: (n: number) => string;
    compatOkTitle: string;
    compatOkBody: string;
    noCalcYet: string;
    protoVersionLabel: string;
    refStrainLabel: string;
    thresholdsLabel: string;
    sameRunMu3Label: string;
    zeroPolicyLabel: string;
    qaWarnCritLabel: string;
    colTestIsolate: string;
    colAuc: string;
    colRatio: string;
    colClassification: string;
  };
  thresholdChart: {
    noIsolates: string;
    title: string;
    subtitle: (refCode: string, atcc: string, ver: string | number) => string;
    belowPrefix: string;
    hvisaPrefix: string;
    inclSuffix: string;
    visaPrefix: string;
    incompleteLabel: string;
    xAxisLabel: string;
    testAucPrefix: string;
    mu3AucPrefix: string;
    ratioPrefix: string;
  };
  settingsExtra: {
    adminMenuLabel: string;
    demoPasswordDisabled: string;
    controlledDemoSession: string;
    adminTitle: string;
    adminSub: string;
    provisionTitle: string;
    usernamePlaceholder: string;
    fullNamePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    createAccountBtn: string;
    colUser: string;
    colRole: string;
    colStatus: string;
    colActions: string;
    loadingUsers: string;
    statusDeactivated: string;
    statusLocked: string;
    statusActive: string;
    unlockBtn: string;
    deactivateBtn: string;
    activateBtn: string;
  };
  faceCamera: {
    passwordTab: string;
    cameraTab: string;
    cameraLoginSub: string;
    optionalUsernameLabel: string;
    optionalUsernameHint: string;
    startingCamera: string;
    cameraUnavailable: string;
    cameraHint: string;
    retryCameraBtn: string;
    shutterBtn: string;
    retakeBtn: string;
    confirmLoginBtn: string;
    confirmEnrollBtn: string;
    processingBtn: string;
    labelPrompt: string;
    qualityGood: string;
    qualityLowLight: string;
    qualityTooBright: string;
    qualityLowDetail: string;
    capturedPreviewAlt: string;
    liveFeedAlt: string;
    livenessLabel: string;
    regToggleAddFace: string;
    regToggleRemoveFace: string;
    regFaceReady: string;
    settingsMenuLabel: string;
    settingsHeading: string;
    settingsSub: string;
    settingsDemoDisabled: string;
    settingsStorageNote: string;
    storedCapturesHeading: string;
    noCapturesYet: string;
    addCaptureHeading: string;
    maxCapturesNote: string;
    deleteCaptureBtn: string;
    disableAllBtn: string;
    capturedOnPrefix: string;
    enrollSuccess: string;
    deleteCaptureSuccess: string;
    disableSuccess: string;
    regWithFaceTab: string;
    regWithPasswordTab: string;
    regFaceNoPasswordNote: string;
    cameraCaptureRequired: string;
  };
}

const EN_BUNDLE: SiteTranslationBundle = {
  localeCode: 'en-IN',
  brand: {
    name: 'SukshmaVedh',
    publicSubtitle: 'hVISA PAP-AUC Research & PHC Traceability',
    sidebarSubtitle: 'PAP-AUC & Field Portal',
    emblemAlt: 'SukshmaVedh Research Platform Emblem',
  },
  common: {
    demoBadge: 'DEMO',
    syntheticDemoTag: 'SYNTHETIC DEMO',
    registeredFacilityTag: 'REGISTERED FACILITY',
    registeredTag: 'REGISTERED',
    demoOnlyTag: 'DEMO ONLY',
    refresh: 'Refresh',
    loading: 'Loading...',
    close: 'Close',
    showDetails: 'Show details',
    hideDetails: 'Hide details',
    inspect: 'Inspect',
    openRun: 'Open Run',
    review: 'Review',
    remove: 'Remove',
    yes: 'Yes',
    no: 'No',
    runsUnit: 'runs',
    itemsUnit: 'items',
    termsUnit: 'terms',
  },
  roles: {
    ADMIN: {
      label: 'System Administrator',
      shortLabel: 'Admin',
      description: 'Manages staff user accounts, role assignments, and governance oversight without altering raw experimental plate observations.',
      demoDescription: 'System configuration, RBAC management & audit overview',
    },
    ANALYST: {
      label: 'Research Analyst',
      shortLabel: 'Analyst',
      description: 'Creates experiments, enters/imports colony counts, resolves QA blockers, and executes deterministic PAP-AUC calculations.',
      demoDescription: 'Plate counts, CSV uploads, PAP-AUC calculation',
    },
    REVIEWER: {
      label: 'Microbiology Reviewer',
      shortLabel: 'Reviewer',
      description: 'Independently inspects calculated runs, acknowledges QA warnings, configures versioned thresholds, and signs off reports.',
      demoDescription: 'QA sign-off, independent approval, protocol thresholds',
    },
    AUDITOR: {
      label: 'Quality Auditor (Read-Only)',
      shortLabel: 'Auditor',
      description: 'Strictly read-only access across laboratory calculations, threshold histories, sample custody journeys, and audit logs.',
      demoDescription: 'Read-only audit trail, compliance verification',
    },
    PHC_COORDINATOR: {
      label: 'PHC Coordinator',
      shortLabel: 'PHC Coordinator',
      description: 'Monitors registered Primary Health Centre samples, cold-chain evidence, dispatches, and referral laboratory handoffs.',
      demoDescription: 'PHC sample queues, dispatches, cold-chain alerts',
    },
    ASHA_CHW: {
      label: 'ASHA / Community Health Worker',
      shortLabel: 'ASHA / CHW',
      description: 'Simplified field interface for offline/online anonymized sample registration, QR labels, PHC handover, and audio cards.',
      demoDescription: 'Simplified field registration, PHC handover & offline queue',
    },
    LABORATORY_USER: {
      label: 'Laboratory User (Read-Only)',
      shortLabel: 'Lab User',
      description: 'Standard read-only laboratory access to inspect experiments, survival curves, and exported reports.',
      demoDescription: 'Standard read-only laboratory viewer',
    },
  },
  header: {
    openMenuAria: 'Open navigation menu',
    publicNavAria: 'Landing page sections',
    publicNavLinks: [
      { id: 'home', label: 'Overview' },
      { id: 'pap-auc-explained', label: 'PAP-AUC Method' },
      { id: 'sample-journey', label: 'How Samples Move' },
      { id: 'who-uses', label: 'Users & Roles' },
      { id: 'scope-limits', label: 'Scope & Limits' },
    ],
    screenTitles: {
      home: 'Overview',
      overview: 'Platform Overview',
      dashboard: 'Dashboard',
      samples: 'Samples & Cold-Chain Tracking',
      experiments: 'Laboratory Experiments',
      analysis: 'PAP-AUC Analysis',
      qa: 'Laboratory Quality Assurance & Review',
      phc_network: 'PHC & Referral Laboratory Network',
      field_ops: 'Field Operations & Community Health',
      reports: 'Reports & Export',
      audit_logs: 'Immutable Audit Logs',
      help: 'Help Centre & Scientific Glossary',
      outreach: 'Field Operations & Samples',
      settings: 'Account & System Settings',
    },
    ashaFieldHome: 'ASHA / CHW Field Home',
    phcCoordDashboard: 'PHC Coordinator Dashboard',
    tourBtn: 'Tour',
    tourBtnTitle: 'Start interactive guided tour',
    openWorkspaceBtn: 'Open Workspace',
    publicLandingItem: 'Public Landing Page',
    syntheticDemoSuffix: ' (Synthetic Demo)',
  },
  footer: {
    sectionLinks: [
      { id: 'home', label: 'Overview' },
      { id: 'pap-auc-explained', label: 'PAP-AUC Method' },
      { id: 'sample-journey', label: 'Sample Journey' },
      { id: 'who-uses', label: 'Users & Roles' },
      { id: 'scope-limits', label: 'Scope & Limits' },
    ],
    tagline: 'SukshmaVedh Research Platform · Deterministic PAP-AUC Engine & Anonymized Sample Traceability',
    disclaimer: 'Research prototype — synthetic demo records labeled explicitly; not an independent clinical diagnostic device.',
  },
  sidebar: {
    groups: {
      core: 'Core',
      laboratory: 'Laboratory',
      fieldPhc: 'Field & PHC',
      governance: 'Governance & Support',
    },
    items: {
      fieldHome: 'Field Home',
      samplesQr: 'Samples & QR',
      audioHealthCards: 'Audio Health Cards',
      overview: 'Overview',
      helpCentre: 'Help Centre',
      settings: 'Settings',
      phcDashboard: 'PHC Dashboard',
      dashboard: 'Dashboard',
      samples: 'Samples',
      phcNetwork: 'PHC Network',
      fieldOps: 'Field Operations',
      experiments: 'Experiments',
      papAucAnalysis: 'PAP-AUC Analysis',
      laboratory: 'Laboratory',
      reports: 'Reports',
      auditLogs: 'Audit Logs',
    },
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    closeNavMenu: 'Close navigation menu',
    workspaceNavAria: 'Workspace navigation',
    guidedTour: 'Guided Tour',
    restartGuidedTour: 'Restart Guided Tour',
    researchDisclaimer: 'Research tool — not a diagnostic device',
    signOut: 'Sign Out',
  },
  app: {
    loadingApp: 'Loading सूक्ष्मवेध (SukshmaVedh)...',
    demoModeBannerPrefix: 'CONTROLLED DEMO MODE',
    demoModeBannerSuffix: 'Isolated synthetic demonstration data only. Real workspace records and shared settings are inaccessible.',
    exitDemoBtn: 'Exit Demo',
  },
  login: {
    accessHeading: 'Access SukshmaVedh',
    accessIntro: 'Sign in with credentials or launch a one-click synthetic demo role below to explore laboratory PAP-AUC workflows and PHC sample tracking.',
    loadingDemoRoles: 'Loading Controlled Demo Access roles...',
    demoBoxTitle: 'DEMO ACCESS — One-Click Synthetic Roles',
    demoBoxDesc: 'Sandboxed demonstration data only. Isolated from real laboratory and PHC records; never grants Administrator privileges.',
    demoRolePrefix: 'Demo:',
    launching: 'Opening...',
    launchArrow: 'Launch →',
    figureCaption: 'Research laboratory workflow — synthetic demo records clearly labeled.',
    passwordLoginSub: 'Sign in with your verified password credentials. Roles and permissions are enforced strictly from your server-side session.',
    registerRoleNoticePrefix: 'New public accounts are created with the standard',
    registerRoleNoticeSuffix: 'role (read-only). A System Administrator must assign elevated roles such as Analyst, Reviewer, Auditor, PHC Coordinator, or ASHA/CHW.',
  },
  home: {
    chartAria: 'Interactive synthetic illustration of a PAP-AUC survival curve comparing a test isolate against the Mu3 reference strain',
    chartTestIsolateLegend: 'Test Isolate (Synthetic)',
    chartMu3Legend: 'Mu3 Reference (ATCC 700698)',
    chartVancomycinTooltip: 'Vancomycin',
    chartTestTooltip: 'Test',
    chartMu3Tooltip: 'Mu3',
    chartXAxisCaption: 'Vancomycin Concentration (mg/L) · Hover or click points to inspect',
    heroBadge: 'Antimicrobial Surveillance & PAP-AUC Research Platform',
    heroTitle: 'Reproducible PAP-AUC analysis connected to traceable PHC sample workflows.',
    heroDescPart1: 'SukshmaVedh helps microbiology laboratories run transparent',
    heroDescPart2: 'calculations for',
    heroDescPart3: 'research while giving Primary Health Centres and ASHA/CHW workers a simple, offline-capable way to track anonymized samples from collection to lab receipt.',
    btnGoDashboard: 'Go to My Dashboard',
    btnOpenWorkspace: 'Open Workspace',
    btnSignInDemo: 'Sign In / Demo Access',
    btnCreateAccount: 'Create Account',
    btnHowPapWorks: 'How PAP-AUC Works',
    btnGuidedTour: 'Guided Tour',
    figTitle: 'Illustrative PAP-AUC Curve',
    figBadge: 'SYNTHETIC DEMO',
    figCaption: 'Comparing surviving bacterial counts (log10 CFU/mL) of a test isolate against same-run Mu3 (ATCC 700698) across vancomycin concentrations.',
    prototypeNoticeTitle: 'Research Prototype Notice:',
    prototypeNoticeBody1: 'Seeded experiments and sample PHC clusters use',
    prototypeNoticeBody2: 'data for demonstration. SukshmaVedh is a structured research and workflow tool — it is',
    prototypeNoticeStrong: 'not an independent clinical diagnostic device',
    prototypeNoticeBody3: 'and must not be used alone to make patient treatment decisions.',
    papSectionTitle: 'What PAP-AUC Analysis Means',
    papSectionIntro1: 'Some Staphylococcus aureus strains look treatable on routine tests even though a small sub-population survives higher vancomycin doses (',
    papSectionIntro2: ').',
    papSectionIntro3: 'measures bacterial survival across increasing vancomycin concentrations and compares the curve area directly against the standard',
    papSectionIntro4: 'control strain run in the same experiment.',
    bandBelowTitle: 'Below Threshold (VSSA-like)',
    bandBelowDesc: "Test isolate survival curve area is lower than the protocol's hVISA cutoff relative to same-run Mu3.",
    bandHvisaTitle: 'Compatible with hVISA',
    bandHvisaDesc: 'Survival profile matches or approaches the Mu3 reference range (inclusive of 0.90 and 1.30), warranting structured microbiologist review.',
    bandVisaTitle: 'VISA / Expert Review Range',
    bandVisaDesc: 'Elevated survival relative to Mu3; flagged for independent microbiology confirmation and quality review.',
    methodPanelTitle: 'Expand Scientific Methodology, Equations & Quality Controls',
    methodPanelSummary: 'View deterministic CFU/mL conversion, log10 zero-colony policies, trapezoidal integration, and version-controlled protocol thresholds.',
    methodPipelineTitle: 'Deterministic Calculation Pipeline',
    methodStep1Label: 'colonies / (dilutionFraction × platedVolumeMl)',
    methodStep2Text: 'transformation with explicit protocol zero-colony policy (Detection Limit, Floor Zero, or Exclude Point).',
    methodStep3Text: 'aggregation (mean or median log10 CFU/mL) at each vancomycin concentration.',
    methodStep4Text: 'integrated across the shared concentration grid, then divided by same-run Mu3 (ATCC 700698) AUC.',
    methodQaTitle: 'Quality Assurance & Traceability',
    methodQaBullet1: 'Blocking QA validation catches missing Mu3 references, negative counts, duplicate replicates, and invalid dilutions before calculation.',
    methodQaBullet2: 'Thresholds are version-controlled: changes require Reviewer/Admin authority and a documented reason, while locked historical runs preserve their original snapshot.',
    methodQaBullet3Suffix: 'prevents an analyst from self-approving calculated results.',
    journeySectionTitle: 'How Samples Move Through the System',
    journeySectionSub: 'Each anonymized sample follows a 9-stage custody timeline from rural collection to laboratory sign-off.',
    journeySteps: [
      {
        step: '01',
        title: 'Field Collection & QR',
        detail: 'ASHA/CHW registers an anonymized sample (offline or online) and generates a non-PII QR label.',
      },
      {
        step: '02',
        title: 'PHC Dispatch & Cold-Chain',
        detail: 'PHC Coordinator verifies handover and logs manual confirmation or logger temperature evidence.',
      },
      {
        step: '03',
        title: 'Lab Receipt & Acceptance',
        detail: 'Referral lab records receipt, checks sample integrity, and accepts or rejects the sample.',
      },
      {
        step: '04',
        title: 'Plate Counts & PAP-AUC',
        detail: 'Analyst enters/imports counts, resolves QA checks, and runs deterministic Mu3-referenced AUC.',
      },
      {
        step: '05',
        title: 'Review, Report & Audit',
        detail: 'Independent Reviewer signs off; structured reports and immutable audit logs remain traceable.',
      },
    ],
    whoUsesTitle: 'Who Uses SukshmaVedh',
    whoUsesSub: 'Every role sees a tailored interface containing only the information and actions permitted to it.',
    userGroups: [
      {
        title: 'Field & PHC Teams',
        roles: 'ASHA / CHW · PHC Coordinator',
        detail: 'Simplified large-button sample registration, offline IndexedDB queue sync, one-tap PHC handover, QR status lookup, cold-chain tracking, and multilingual audio health cards.',
      },
      {
        title: 'Microbiology Laboratories',
        roles: 'Lab Analyst · Reviewer · Lab User',
        detail: 'Validated plate-count entry and CSV import preview, deterministic PAP-AUC survival curves, QA flagging, comparative run inspection, and independent reviewer sign-off.',
      },
      {
        title: 'Governance & Oversight',
        roles: 'Quality Auditor · System Administrator',
        detail: 'Role-based user administration, version-controlled protocol thresholds with documented rationale, read-only compliance verification, and append-only system audit logs.',
      },
    ],
    scopeTitle: 'What SukshmaVedh Can and Cannot Establish',
    scopeSub: 'Clear scientific and operational boundaries prevent misinterpretation of research outputs.',
    establishesTitle: 'What This Platform Establishes',
    establishesPoints: [
      'Deterministic CFU/mL, log10, trapezoidal AUC, and Test/Mu3 ratios under explicit, version-controlled protocol configurations.',
      'Transparent quality-assurance checks (missing Mu3 controls, replicate variance, duplicate IDs, incomplete metadata) with traceable provenance.',
      'Timestamped 9-stage anonymized sample custody, authenticated non-PII QR tracking, and honest manual vs. sensor-recorded cold-chain labeling.',
      'Server-enforced RBAC, separation of duties, and strict isolation of synthetic demo sessions from workspace records.',
    ],
    cannotEstablishTitle: 'What This Platform Cannot Establish',
    cannotEstablishPoints: [
      'Cannot independently diagnose clinical infection, prescribe antibiotics, or modify patient treatment plans.',
      'Does not replace accredited reference laboratory confirmation, external quality assessment (EQA), or clinician judgment.',
      'Seeded demonstration records do not represent real hospital partnerships, live state surveillance statistics, or external LIS integrations.',
      'Manually checked cold-chain confirmations are not automated IoT temperature sensor telemetry.',
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Why does PAP-AUC require running the Mu3 control strain in the same experiment?',
        a: 'Agar preparation, inoculum density, and incubator conditions vary slightly day to day. Running Mu3 (ATCC 700698) alongside test isolates gives a same-run denominator so the Test / Mu3 AUC ratio stays reproducible.',
      },
      {
        q: 'Does SukshmaVedh store patient names or medical records?',
        a: 'No. Field samples use anonymous sample codes and opaque non-PII QR identifiers (SVQR-...) that require authenticated login to view. Patient names and phone numbers should never be entered.',
      },
      {
        q: 'Can ASHA / CHW workers use the platform in areas with weak mobile signal?',
        a: 'Yes for field sample registration. Offline entries are saved locally in IndexedDB and synced automatically when connectivity returns, with explicit duplicate and conflict checks. Laboratory PAP-AUC calculations and admin actions require connectivity.',
      },
      {
        q: 'Are the pre-loaded runs and PHC clusters real hospital data?',
        a: 'No. Pre-loaded entries are clearly tagged as SYNTHETIC DEMO records for evaluation and training. Real facilities and experiments entered by authorized users are kept strictly separate from demo accounts.',
      },
    ],
  },
  guidedTour: {
    dialogAria: 'Interactive SukshmaVedh Guided Tour',
    stepHeader: (s, t) => `Guided Tour · Step ${s} of ${t}`,
    skipAria: 'Skip guided tour',
    goToStepAria: (s, title) => `Go to step ${s}: ${title}`,
    skipBtn: 'Skip',
    restartBtn: 'Restart',
    restartTitle: 'Restart tour from Step 1',
    prevBtn: 'Previous',
    nextBtn: 'Next',
    finishBtn: 'Finish Tour',
    publicSteps: [
      {
        id: 'pub-welcome',
        title: 'Welcome to SukshmaVedh',
        body: 'This platform supports reproducible PAP-AUC laboratory analysis alongside anonymized village-to-lab sample tracking. It is a research tool, not an independent diagnostic device.',
        tip: 'You can skip this guide at any time or restart it from the top bar.',
        publicAction: 'home',
        publicSectionId: 'home',
      },
      {
        id: 'pub-pap-auc',
        title: 'PAP-AUC in Plain Language',
        body: 'PAP-AUC measures how bacteria survive across increasing vancomycin doses and compares the curve against the same-run Mu3 (ATCC 700698) control strain. Hover or click dotted terms for quick definitions.',
        publicAction: 'home',
        publicSectionId: 'pap-auc-explained',
      },
      {
        id: 'pub-login',
        title: 'Password Login & Controlled Demo Access',
        body: 'Sign in with your assigned password account, or use Controlled Demo Access to explore synthetic data for Analyst, Reviewer, Auditor, PHC Coordinator, or ASHA/CHW roles without touching real records.',
        tip: 'Once signed in, a role-specific workspace tour guides you through every permitted screen.',
        publicAction: 'login',
      },
    ],
    workspace: {
      signedInAsPrefix: 'Signed in as',
      demoBody: 'You are in Controlled Demo Mode. Everything you see and create stays isolated inside the synthetic demo sandbox — real workspace records cannot be viewed or changed.',
      authBody: 'Your permissions are verified on the server from your signed-in session. You only see screens and actions allowed for your role.',
      sessionTip: 'Use the top-right menu anytime to change language (English / Hindi / Marathi), adjust text size (A-/A/A+), or sign out.',
      fieldHomeTitle: 'Your Field Home',
      roleDashboardTitle: 'Your Role Dashboard',
      dashboardDescByRole: {
        ADMIN: 'Your Administrator dashboard focuses on user accounts, locked-account recovery, protocol versions, and recent audit events — keeping raw lab data separate.',
        ANALYST: 'Your Analyst workbench highlights draft runs, QA blockers, and quick actions to start a new experiment or load a demo dataset.',
        REVIEWER: 'Your Reviewer desk puts calculated runs awaiting independent approval first, alongside unacknowledged QA warnings and threshold governance.',
        AUDITOR: 'Your Auditor view is strictly read-only, highlighting immutable audit events, protocol threshold changes, and sample compliance signals.',
        LABORATORY_USER: 'Your Laboratory User dashboard lets you monitor calculated PAP-AUC runs, curves, and reports in read-only mode.',
        PHC_COORDINATOR: 'Your PHC Dashboard tracks registered, pending dispatch, in-transit, received, and rejected samples, plus cold-chain alerts and recent handoffs.',
        ASHA_CHW: 'Your simplified Field Home uses large buttons for registering samples, one-tap PHC handover, checking progress in plain words, and saving entries offline.',
      },
      sidebarTitle: 'Vertical Sidebar Navigation',
      sidebarBody: 'Use the left sidebar to move between permitted sections. On desktop, click the arrow at the top of the sidebar to collapse it into a compact icon rail; on phones, tap the menu button in the header.',
      experimentsTitle: 'Experiments & CSV Upload',
      experimentsEditBody: 'Enter raw colony counts, dilution fractions, and plated volumes directly, or upload CSV files with preview, column mapping, and row-level error checking.',
      experimentsViewBody: 'Inspect experiment metadata, sample provenance, and raw plate-count observations recorded by the laboratory analyst.',
      analysisTitle: 'PAP-AUC Analysis & Comparisons',
      analysisBody: 'Inspect interactive survival curves with concentration zoom, compare Test/Mu3 ratios against versioned thresholds, review the 5-pillar Scientific Quality panel, or switch to Comparative Mode for side-by-side run checks.',
      samplesTitleAsha: 'Sample Tracking & QR Labels',
      samplesTitleOther: 'Sample Tracking & Cold Chain',
      samplesBody: 'Track every sample across its 9-stage journey from village collection to lab completion. Scan or type any Sample ID / QR code to inspect custody events, honest cold-chain evidence, and offline queue sync.',
      reportsTitleAudit: 'Reports & Immutable Audit Logs',
      reportsTitleStd: 'Structured Lab Reports',
      reportsBodyAudit: 'Export printable PAP-AUC & QA summaries from Reports, and inspect timestamped, append-only system activity in Audit Logs.',
      reportsBodyStd: 'Export structured PAP-AUC summaries, raw and derived CSV datasets, or printable laboratory reports.',
      helpTitle: 'Help Centre, Glossary & Marathi Audio Check',
      helpBody: 'Visit Help Centre anytime for plain-language explanations of technical terms, a live Marathi/Hindi/English audio diagnostic tester, and a button to restart this guided tour.',
    },
  },
  glossary: {
    categories: {
      'PAP-AUC': 'PAP-AUC',
      Microbiology: 'Microbiology',
      'Quality & Governance': 'Quality & Governance',
      'Field & Cold Chain': 'Field & Cold Chain',
    },
    entries: [
      {
        key: 'PAP-AUC',
        term: 'PAP-AUC (Population Analysis Profile – Area Under the Curve)',
        plainSummary: 'A reference laboratory method that measures how well a bacterial sample survives across increasing levels of vancomycin antibiotic, compared against a known standard strain.',
        technicalDetail: 'Viable counts (log10 CFU/mL) are plotted across graded vancomycin concentrations (e.g., 0.5 to 4.0 mg/L), integrated by the trapezoidal rule, and divided by the same-run Mu3 reference strain AUC.',
        category: 'PAP-AUC',
      },
      {
        key: 'hVISA',
        term: 'hVISA (Heterogeneous Vancomycin-Intermediate S. aureus)',
        plainSummary: 'Staph bacteria where most cells look treatable on routine tests, but a small sub-population survives higher vancomycin levels.',
        technicalDetail: 'Often missed by standard broth microdilution MIC testing. Under Wootton et al. (2001) / ICMR protocol profiles, a test-to-Mu3 PAP-AUC ratio from 0.90 to 1.30 (inclusive) is classified as compatible with hVISA.',
        category: 'Microbiology',
      },
      {
        key: 'VISA',
        term: 'VISA (Vancomycin-Intermediate S. aureus)',
        plainSummary: 'Staph bacteria showing reduced susceptibility to vancomycin across the broader population.',
        technicalDetail: 'PAP-AUC ratios strictly greater than 1.30 (> 1.30 under standard Wootton/ICMR protocol settings) fall in the VISA / expert-review range and require independent microbiology confirmation.',
        category: 'Microbiology',
      },
      {
        key: 'VSSA',
        term: 'VSSA (Vancomycin-Susceptible S. aureus)',
        plainSummary: 'Staph bacteria that respond normally to vancomycin below the hVISA threshold.',
        technicalDetail: 'PAP-AUC ratios strictly below the lower threshold (e.g., < 0.90) are classified as below the hVISA threshold (VSSA-like profile under the selected protocol).',
        category: 'Microbiology',
      },
      {
        key: 'Mu3',
        term: 'Mu3 Reference Strain (ATCC 700698)',
        plainSummary: 'The internationally recognized control strain run alongside test samples in every experiment so results can be compared fairly.',
        technicalDetail: 'Because plate media and incubation conditions vary slightly between runs, every PAP-AUC calculation requires a valid same-run Mu3 (ATCC 700698) reference profile as the denominator.',
        category: 'PAP-AUC',
      },
      {
        key: 'CFU/mL',
        term: 'CFU/mL (Colony-Forming Units per Millilitre)',
        plainSummary: 'The estimated number of living bacterial cells in one millilitre of liquid sample, calculated from visible colonies on an agar plate.',
        technicalDetail: 'Computed deterministically as colonyCount / (dilutionFraction * platedVolumeMl) before log10 transformation.',
        category: 'PAP-AUC',
      },
      {
        key: 'Log10',
        term: 'Log10 Transformation',
        plainSummary: 'A mathematical scale where each step of +1 means ten times more bacteria (e.g., 1,000 = 3.0; 1,000,000 = 6.0).',
        technicalDetail: 'Compresses wide bacterial count ranges onto a linear axis for trapezoidal integration. Zero-colony plates are governed strictly by the selected protocol zero-colony policy.',
        category: 'PAP-AUC',
      },
      {
        key: 'Trapezoidal AUC',
        term: 'Trapezoidal Rule Integration',
        plainSummary: 'A standard geometry method that calculates the total area under the survival curve by adding up thin slices between measured antibiotic concentrations.',
        technicalDetail: 'For each adjacent concentration pair (x_i, x_{i+1}), slice area = ((y_i + y_{i+1}) / 2) * (x_{i+1} - x_i), summed across the shared concentration grid.',
        category: 'PAP-AUC',
      },
      {
        key: 'AUC Ratio',
        term: 'PAP-AUC Ratio (Test / Mu3)',
        plainSummary: 'The test isolate survival score divided by the Mu3 control score from the same run.',
        technicalDetail: 'Ratio = AUC(Test) / AUC(Mu3). Compared against version-controlled protocol thresholds (default 0.90 and 1.30) without rounding distortions.',
        category: 'PAP-AUC',
      },
      {
        key: 'Replicate',
        term: 'Experimental Replicate (R1, R2, R3)',
        plainSummary: 'Repeating the same plate measurement more than once to check consistency and catch counting or dilution mistakes.',
        technicalDetail: 'Replicates at the same strain and vancomycin concentration are aggregated using the protocol aggregation method (arithmetic mean or median of log10 CFU/mL). High spread triggers a QA warning.',
        category: 'Quality & Governance',
      },
      {
        key: 'Cold-Chain Excursion',
        term: 'Cold-Chain Excursion',
        plainSummary: 'When a sample carrier becomes too warm or too cold during transport, which can harm bacterial viability before lab testing.',
        technicalDetail: 'Flagged automatically if recorded temperature falls outside carrier bounds (2-8 C for Ice Box, 20-40 C for Portable Incubator, >30 C for Ambient Carrier) or if manually marked breached.',
        category: 'Field & Cold Chain',
      },
      {
        key: 'Separation of Duties',
        term: 'Separation of Duties (Independent Review)',
        plainSummary: 'The person who enters and calculates a lab experiment cannot be the same person who formally approves it.',
        technicalDetail: 'Enforced server-side: Reviewers cannot approve runs they calculated, and System Administrators govern users and thresholds without altering raw plate observations.',
        category: 'Quality & Governance',
      },
    ],
  },
  help: {
    badge: 'Plain-Language Guide & Reference',
    title: 'Help Centre',
    subtitle: 'Short guides for your role, a live Marathi/Hindi/English audio check, and clear definitions for lab terms.',
    restartTourBtn: 'Restart Guided Tour',
    quickGuidePrefix: 'Quick Guide for',
    activeRolePill: 'Your Active Role',
    roleGuides: {
      ADMIN: [
        'Use Settings to manage user accounts, assign roles, unlock locked accounts, and deactivate accounts.',
        'Review Audit Logs and Protocol Threshold Versions to verify governance and compliance.',
        'Raw plate counts and clinical reviews remain separated from Administrator accounts by design.',
      ],
      ANALYST: [
        'Create a new experiment from Dashboard, enter raw colony counts or upload CSV rows in Experiments, and run PAP-AUC Analysis.',
        'Every run requires a valid same-run Mu3 (ATCC 700698) reference profile before trapezoidal AUC ratios are computed.',
        'Fix all Critical (Blocking) QA errors before handing a calculated run to an independent Reviewer.',
      ],
      REVIEWER: [
        'Check your Priority Review Queue on Dashboard for calculated runs awaiting independent sign-off.',
        'Inspect curves, QA flags, and calculation provenance in Laboratory QA before marking a run Reviewed or Returned.',
        'Threshold edits in PAP-AUC Analysis require a documented scientific reason and never retroactively alter locked historical runs.',
      ],
      AUDITOR: [
        'Your workspace is strictly read-only across laboratory runs, PHC sample journeys, and system Audit Logs.',
        'Inspect experiment provenance, protocol threshold revision logs, and field cold-chain evidence for traceability.',
      ],
      LABORATORY_USER: [
        'Browse laboratory experiments, interactive PAP-AUC survival curves, QA checks, and printable reports in read-only mode.',
        'Contact your System Administrator if you require Analyst or Reviewer permissions.',
      ],
      PHC_COORDINATOR: [
        'Monitor Registered, Pending Dispatch, In Transit, Received, and Rejected samples on your PHC Dashboard.',
        'Use PHC Network to inspect sample movement toward referral labs (clearly distinguishing registered facilities from synthetic demo records).',
        'Never enter patient names or phone numbers in sample codes or field notes.',
      ],
      ASHA_CHW: [
        'Start from Field Home: tap New Sample to register a collected swab and display its QR code.',
        'When you drop samples off at the PHC or hand them to a courier, tap PHC Handover for one-tap status updates.',
        'If mobile signal drops, samples are saved safely offline in your device queue and sync automatically once online.',
      ],
    },
    methodTitle: 'How PAP-AUC Works (Step-by-Step)',
    methodSummary: 'Plain summary: We compare how well a bacterial isolate survives across increasing vancomycin doses against the Mu3 reference strain run on the same day.',
    methodBadge: 'Reference Methodology',
    methodIntro1: 'Routine antibiotic tests can miss',
    methodIntro2: 'because only a small sub-population of cells survives higher vancomycin concentrations.',
    methodIntro3: 'solves this by plotting viable counts across graded vancomycin agar plates and integrating the curve via the',
    methodStep1Title: 'Colony Count to CFU/mL:',
    methodStep2Title: 'Log10 & Replicate Aggregation:',
    methodStep2Text: "Each count is transformed to log10 (respecting the protocol's explicit zero-colony policy) and replicates are aggregated by arithmetic mean or median.",
    methodStep3Title: 'Same-Run Mu3 Comparison:',
    methodStep3Part1: "The test isolate's trapezoidal AUC is divided by the same-run",
    methodStep3Part2: 'AUC to produce the',
    methodStep3Part3: '.',
    methodStep4Title: 'Versioned Classification Thresholds (Wootton et al., 2001 / ICMR):',
    methodStep4Text: 'Ratio < 0.90 = Below hVISA threshold; 0.90 to 1.30 (inclusive) = Compatible with hVISA; > 1.30 = VISA / Expert Review range.',
    safetyTitle: 'Important Safety & Scope Boundary',
    safetySummary: 'SukshmaVedh is a research & laboratory workflow platform — not an independent clinical diagnostic device.',
    safetyBadge: 'Required Disclosure',
    safetyPoint1: 'PAP-AUC ratios require qualified microbiology oversight and cannot alone prescribe, stop, or modify patient antibiotic therapy.',
    safetyPoint2Part1: 'Records marked',
    safetyPoint2Part2: 'are seeded illustrative examples only. Cold-chain indicators marked',
    safetyPoint2Part3: 'reflect human confirmation, not live IoT sensor telemetry.',
    glossaryTitle: 'Scientific & Field Terminology Glossary',
    searchPlaceholder: 'Search terms (e.g. hVISA, Mu3, CFU/mL, Cold-Chain)...',
    filterAll: 'All',
  },
  audioTester: {
    title: 'Marathi, Hindi & English Audio Diagnostics',
    subtitle: 'Test speech playback separately by language. Marathi (mr-IN) never silently falls back to Hindi or English.',
    rescanBtn: (n) => `Re-scan Voices (${n})`,
    recordedPlayingTitle: (loc) => `Playing Recorded Marathi Audio (${loc})`,
    nativePlayingTitle: (loc) => `Playing via Native Browser Speech Voice (${loc})`,
    recordedDetail: (p) => `Source: Verified recorded audio file ${p}`,
    nativeDetail: (v) => `Source: Web SpeechSynthesis — ${v}`,
    unavailableTitle: (l) => `${l} Playback Unavailable`,
    notAvailableTitle: (l) => `${l} Audio Not Available on This Device`,
    recordedReady: 'Recorded Audio Ready',
    nativeVoicePrefix: 'Native Voice:',
    noVoiceInstalled: (loc) => `No ${loc} voice installed`,
    stopPlayback: 'Stop Playback',
    testBtn: (l) => `Test ${l}`,
    testVerifyErrBtn: (l) => `Test ${l} (Verify Error)`,
    fallbackTitle: (n) => `Required Recorded Marathi Fallback Files (${n}/5 present)`,
    verifiedHint: 'Verified via HTTP Content-Type: audio/*',
    colAssetPath: 'Expected Asset Path',
    colPurpose: 'Instruction Purpose',
    colStatus: 'Status',
    verifiedBadge: 'VERIFIED AUDIO',
    missingBadge: 'MISSING FILE',
    langLabels: {
      mr: 'Marathi (मराठी)',
      hi: 'Hindi (हिन्दी)',
      en: 'English',
    },
    assetDescriptions: {
      asha_sample_registration: 'Step-by-step Marathi voice prompt for ASHA sample registration',
      asha_phc_handover: 'Marathi voice prompt for PHC sample handover & courier dispatch',
      antibiotic_completion: 'Marathi community awareness card: complete full antibiotic course',
      cold_chain_storage: 'Marathi community awareness card: keep sample cool inside ice box',
      sample_privacy: 'Marathi community awareness card: anonymized sample privacy notice',
    },
  },
  auditLogs: {
    badge: 'Immutable Compliance Trail',
    title: 'System Audit Logs',
    subtitle: 'Append-only server-side record of authentication events, PAP-AUC calculations, threshold version revisions, independent reviews, and field sample handoffs.',
    demoScopeNotice: 'Showing isolated synthetic demonstration audit events only. Real user records remain strictly separated.',
    workspaceScopeNotice: 'Showing workspace audit history. Audit entries cannot be edited or deleted from the web interface.',
    searchPlaceholder: 'Filter by actor, run ID, action, or summary...',
    allActionsOption: (n) => `All Actions (${n})`,
    matchingCount: (n) => `${n} matching event(s)`,
    loadingText: 'Loading audit events...',
    emptyText: 'No audit events match the selected filter.',
    colTimestamp: 'Timestamp',
    colActorRole: 'Actor & Role',
    colRun: 'Run ID',
    colActor: 'Actor',
    colRole: 'Role',
    colAction: 'Action',
    colSummary: 'Summary',
    colDetails: 'Details',
    colSnapshotDiff: 'Snapshot Diff',
    globalScope: 'Global',
    runPrefix: 'Run:',
    hidePayload: 'Hide Payload',
    hideDiff: 'Hide Diff',
    inspectPayload: 'Inspect',
    snapshotHeading: 'Audit Snapshot Payload',
    filterAria: 'Filter by action type',
  },
  phcDashboard: {
    badge: 'PHC Coordinator Dashboard',
    welcomePrefix: 'Welcome,',
    subtitle: 'Track registered PHC samples, pending dispatches, cold-chain alerts, and lab handoffs.',
    btnManageSamples: 'Register / Manage Samples',
    btnClustersCamps: 'Clusters & Camps',
    kpiRegistered: 'Registered Samples',
    kpiPendingDispatch: 'Pending Dispatches',
    kpiInTransit: 'In Transit',
    kpiReceivedLab: 'Received at Lab',
    kpiRejected: 'Rejected Samples',
    kpiColdAlerts: 'Cold-Chain Alerts',
    lookupPlaceholder: 'Scan QR token or enter Sample ID to view authorized sample journey...',
    searchingBtn: 'Searching...',
    trackSampleBtn: 'Track Sample',
    pendingActionsTitle: 'Pending PHC Actions',
    pendingActionsSub: 'Samples waiting to be dispatched, cold-chain follow-ups, rejected samples, and upcoming outreach camps.',
    awaitingDispatchHeading: (n) => `Awaiting Dispatch from PHC (${n})`,
    noPendingDispatch: 'No samples waiting at PHC for dispatch.',
    stageLabel: 'Stage:',
    chwLabel: 'CHW:',
    updatingBtn: 'Updating...',
    markDispatchedBtn: 'Mark Dispatched',
    qrJourneyBtn: 'QR & Journey',
    coldAlertsHeading: (n) => `Cold-Chain Alerts, Missing Evidence & Rejections (${n})`,
    noColdAlerts: 'No cold-chain alerts, missing temperature evidence, or rejected samples.',
    rejectedTag: 'REJECTED',
    campsHeading: (n) => `Scheduled / Active Mobile Camps (${n})`,
    manageCampsBtn: 'Manage Camps',
    noUpcomingCamps: 'No upcoming mobile outreach camps scheduled.',
    leadLabel: 'Lead:',
    estHouseholds: (n) => `Est. ${n} households`,
    recentActivityTitle: 'Recent Sample Activity',
    recentActivitySub: 'Latest timestamped handoffs and laboratory status updates across your PHCs.',
    loadingActivity: 'Loading activity...',
    noActivityYet: 'No sample journey events recorded yet.',
    byLabel: 'By',
    dispatchedNotice: (c) => `Sample ${c} marked as Dispatched.`,
  },
  ashaField: {
    taskListAria: 'ASHA Field Tasks',
    onlineBtn: 'Online (Tap to Test Offline)',
    offlineBtn: 'Offline Mode Active',
    activeAudioSource: 'Active audio source:',
    recordedAudioSource: 'Recorded Audio',
    nativeVoiceSource: 'Native Browser Voice',
    tabRegisterTitle: '1. New Sample',
    tabRegisterSub: 'Register & get QR code',
    tabHandoverTitle: (n) => `2. PHC Handover (${n})`,
    tabHandoverSub: 'Confirm drop-off at PHC',
    tabTrackTitle: (n) => `3. Track Status (${n})`,
    tabTrackSub: 'Scan QR or check progress',
    tabOfflineTitle: (n) => `4. Offline Queue (${n})`,
    tabOfflineSub: (b) => `Saved on device (${b})`,
    formTitle: 'Register a Collected Sample',
    formSub: 'Only enter the anonymous Sample ID and village — never write patient names or mobile numbers.',
    sampleIdLabel: 'Sample ID (Label Code)',
    newIdBtn: 'New ID',
    newIdTitle: 'Generate a fresh code',
    phcLabel: 'Primary Health Centre (PHC)',
    villageLabel: 'Village / Hamlet Name',
    villagePlaceholder: 'Example: Laheri Hamlet',
    sampleTypeLabel: 'What Type of Sample? (Tap one)',
    sampleTypes: [
      { value: 'Wound swab', label: 'Wound swab' },
      { value: 'Pus / abscess', label: 'Pus / abscess' },
      { value: 'Sputum', label: 'Sputum' },
      { value: 'Blood sample', label: 'Blood sample' },
    ],
    coldBoxTitle: 'Cold-Box Check (Manual Monitoring — No Live Sensor)',
    coldBoxOptions: {
      MANUAL_CONFIRMATION: 'Ice Pack Cool & Sealed (Manual OK)',
      MISSING_EVIDENCE: 'No Thermometer / Temp Unknown',
      TEMPERATURE_EXCURSION: 'Ice Melted / Box Warm (Alert)',
    },
    carrierBoxLabel: 'Carrier Box',
    carrierOptions: {
      ICE_BOX_2_8C: 'Vaccine / Ice Box (2–8 °C)',
      PORTABLE_INCUBATOR: 'Portable Carrier',
      AMBIENT_CARRIER: 'Room Temp Carrier',
    },
    tempInputLabel: 'Thermometer Reading (°C, optional)',
    tempPlaceholder: 'Leave blank if unavailable',
    noteLabel: 'Short Field Note (Optional — No Patient Name)',
    notePlaceholder: 'Example: Collected during morning home visit, sealed with two ice packs',
    submitOfflineBtn: 'Save Sample Offline on This Device',
    submitSavingBtn: 'Saving Sample...',
    submitOnlineBtn: 'Save Sample & Show QR Label',
    handoverTitle: 'PHC Handover Checklist',
    handoverSub: 'Tap a button below when you drop off a collected sample at the Primary Health Centre or hand it to the transport courier.',
    handoverEmptyTitle: 'All collected samples handed over!',
    handoverEmptySub: 'Register a new sample or check Track Status to see samples currently on their way to the lab.',
    handedOverPhcBtn: 'Handed Over at PHC',
    sentToCourierBtn: 'Sent to Lab Courier',
    showQrBtn: 'Show QR',
    trackPlaceholder: 'Type Sample ID or scan QR code...',
    findingBtn: 'Finding...',
    findSampleBtn: 'Find Sample',
    qrStepsBtn: 'QR & Steps',
    progressSteps: ['Collected', 'At PHC', 'In Transit', 'At Lab', 'Done'],
    plainStatus: {
      collected: 'Collected — Ready for PHC',
      atPhc: 'At PHC — Ready to Send',
      inTransit: 'On the Way to Lab',
      receivedLab: 'Received at Lab',
      completed: 'Check Completed',
      rejected: 'Rejected — Contact PHC',
    },
    offlineTitle: (n) => `Saved Offline on This Device (${n})`,
    offlineSub: (b) => `Stored in browser ${b}. Samples sync automatically when network returns.`,
    syncingBtn: 'Syncing...',
    syncNowBtn: 'Sync Now',
    offlineEmpty: 'No waiting offline samples — everything saved on this device is synced.',
    keepServerBtn: 'Keep Server',
    renameRetryBtn: 'Rename & Retry',
    missingRequiredError: 'Please enter Sample ID, Village / Hamlet name, and PHC Centre.',
    savedOfflineNotice: (c) => `Saved ${c} offline on this device. It will sync automatically once online.`,
    registeredOnlineNotice: (c, qr) => `Sample ${c} registered! QR code ${qr} is ready.`,
    markedPhcNotice: (c) => `${c} marked as handed over to PHC.`,
    markedDispatchedNotice: (c) => `${c} marked as dispatched to lab.`,
  },
  dashboard: {
    roleSubtitleMap: {
      ADMIN: {
        badge: 'Administrator Console',
        desc: 'Manage user accounts, role assignments, protocol versions, and audit logs. Lab plate counts and reviews stay separate.',
      },
      ANALYST: {
        badge: 'Research Analyst Workbench',
        desc: 'Create runs, enter or import plate counts, resolve QA flags, and run PAP-AUC calculations.',
      },
      REVIEWER: {
        badge: 'Reviewer Sign-Off Desk',
        desc: 'Review calculated runs independently, acknowledge QA warnings, and manage versioned protocol thresholds.',
      },
      AUDITOR: {
        badge: 'Auditor Compliance View (Read-Only)',
        desc: 'Verify audit history, protocol changes, experiment provenance, and field cold-chain records without edit access.',
      },
      LABORATORY_USER: {
        badge: 'Laboratory Monitor (Read-Only)',
        desc: 'Browse PAP-AUC curves, QA status, and exported reports. Ask an Administrator to assign Analyst or Reviewer permissions.',
      },
      PHC_COORDINATOR: {
        badge: 'PHC Coordinator Dashboard',
        desc: 'Track Primary Health Centre samples, dispatches, and cold-chain alerts.',
      },
      ASHA_CHW: {
        badge: 'ASHA / CHW Field Home',
        desc: 'Register village samples, confirm PHC handovers, and save entries offline.',
      },
    },
    workspaceSuffix: 'WORKSPACE',
    adminKpis: [
      'Active Non-Demo Accounts',
      'Locked / Inactive Accounts',
      'Protocol Threshold Revisions',
      'Total Audit Events Logged',
    ],
    reviewerKpis: [
      'Calculated Runs Awaiting Review',
      'Unacknowledged QA Flags',
      'Reviewed & Locked Runs',
      'Versioned Protocol Profiles',
    ],
    auditorKpis: [
      'Auditable Events in Scope',
      'Threshold Governance Changes',
      'Reviewed / Total Experiments',
      'Field Cold-Chain Compliance Alerts',
    ],
    labUserKpis: [
      'Visible Lab Experiments',
      'Calculated PAP-AUC Runs',
      'Reviewer-Approved Runs',
      'Runs with Blocking QA',
    ],
    analystDraftKpi: 'Draft / Needs Calculation',
    rbacDistTitle: 'RBAC User Distribution (Non-Demo Accounts)',
    openUserAdminLink: 'Open User & Role Administration →',
    readOnlyLabPrefix: 'Read-Only Laboratory Access:',
    readOnlyLabBody: 'You can inspect PAP-AUC experiments, survival curves, QA status, and reports. Creating runs, editing plate counts, reviewing runs, viewing audit logs, and field PHC modules are restricted to authorized roles.',
    networkSnapTitle: 'PHC & Lab Network Snapshot:',
    registeredFacilitiesChip: 'Registered Facilities',
    syntheticDemoChip: 'Synthetic Demo',
    inTransitChip: 'In Transit',
    receivedLabChip: 'Received at Lab',
    rejectedChip: 'Rejected',
    openOperationalNetworkLink: 'Open Operational Network →',
    recentAuditTitle: 'Recent Immutable Audit Events',
    recentAuditSub: 'Latest verified security, protocol threshold, review, and field traceability actions.',
    fullAuditTrailLink: 'Full Audit Trail',
    noAuditEvents: 'No audit events recorded yet.',
    colTimestamp: 'Timestamp',
    colActorRole: 'Actor & Role',
    colAction: 'Action',
    colSummary: 'Summary',
    reviewQueueTitle: (n) => `Independent Review Queue (${n})`,
    reviewQueueSub: 'Calculated runs waiting for sign-off. You cannot approve runs you calculated yourself.',
    noReviewQueue: 'No calculated runs waiting for review right now.',
    anotherReviewerBadge: 'Another Reviewer Required',
    readySignOffBadge: 'Ready for Sign-Off',
    analystPrefix: 'Analyst:',
    datePrefix: 'Date:',
    isolatesUnit: 'test isolate(s)',
    inspectQaBtn: 'Inspect QA',
    reviewApproveBtn: 'Review & Approve',
    curvesBtn: 'Curves',
    activeProtocolsTitle: (n) => `Active Protocol Thresholds (${n})`,
    activeProtocolsSub: 'Threshold edits require a written reason and never alter locked historical runs.',
    configureLink: 'Configure →',
    zeroPolicyPrefix: 'Zero policy:',
    gridPrefix: 'Grid:',
    benchWorkTitle: (n) => `Bench Work Needing Action (${n})`,
    benchWorkSub: 'Runs in Draft/Invalidated status or blocked by QA errors.',
    criticalQaTag: 'Critical QA',
    fixQaBtn: 'Fix QA Errors',
    enterCountsBtn: 'Enter Counts',
    adminRegisterTitle: (n) => `Laboratory Experiments Register (${n} runs)`,
    adminRegisterSummary: 'Administrators govern accounts, protocols, and audit logs without altering raw counts. Expand to inspect runs in read-only mode.',
    readOnlyBadge: 'Read-Only',
    colInspect: 'Inspect',
    viewReportBtn: 'View Report',
    auditorRegisterTitle: 'Experiment Provenance & Compliance Register (Read-Only)',
    labUserRegisterTitle: 'Laboratory PAP-AUC Runs (Read-Only)',
    noExperimentsYet: 'No experiments recorded yet.',
    samplePrefix: 'Sample:',
    quickActionsPermittedPrefix: 'Showing actions permitted for',
    manageUsersBtn: 'Manage Users & Roles',
    openQaApprovalBtn: 'Open QA & Approval Queue',
    papProtocolsBtn: 'PAP-AUC & Protocol Thresholds',
    reportsAuditBtn: 'Reports & Audit History',
    phcLabNetworkBtn: 'PHC & Lab Operational Network',
    codedSampleLabel: 'Coded Sample ID (Unique, Non-Identifying)',
    codedSamplePlaceholder: 'e.g. SMP-WARDHA-2026-014',
    sampleTypeLabel: 'Sample Type',
    sampleTypePlaceholder: 'e.g. Blood culture / Wound swab isolate',
    collectionLocationLabel: 'Collection Location',
    collectionLocationPlaceholder: 'e.g. Gadchiroli Block / Wardha District',
    facilityLabel: 'Associated PHC or Laboratory',
    facilityPlaceholder: 'e.g. District Referral Microbiology Lab',
    responsiblePersonLabel: 'Responsible Person',
    responsiblePersonPlaceholder: 'Lead analyst or microbiologist',
    demoIsolationNote: 'Controlled Demo Mode: all created runs are strictly isolated as synthetic demo data',
    markDemoNote: 'Mark this run as synthetic / demonstration data',
  },
  charts: {
    loadingAnalytics: 'Loading visual analytics...',
    labWorkflowTitle: 'Experiment Workflow & QA Distribution',
    labWorkflowSub: (n) => `Actual status counts across ${n} experiment(s) in current scope.`,
    labEmptyState: 'No laboratory experiments recorded yet. Create an experiment or load a demo run to populate workflow and QA distributions.',
    processingPipeline: 'Processing & Review Pipeline',
    qaValidationStatus: 'QA Validation Status Across Runs',
    workflowLabels: {
      reviewed: 'Reviewed',
      calculated: 'Pending Review',
      validated: 'Validated',
      draft: 'Draft',
      invalidated: 'Invalidated',
    },
    qaLabels: {
      clear: 'QA Clear',
      warningOnly: 'Warnings Only',
      critical: 'Critical Blocking',
    },
    labActivityTitle: 'Laboratory Activity by Experiment Date',
    labActivitySub: 'Runs recorded (total vs. reviewer-approved) grouped strictly by actual dates.',
    labActivityEmpty: 'Insufficient data to plot laboratory activity timeline. Record experiments to view processing trends over time.',
    legendTotalRuns: 'Total Runs',
    legendReviewed: 'Reviewed',
    singleDateNote: (d) => `Showing single active date (${d})`,
    phcDistTitle: 'Sample Status & Movement Distribution',
    phcDistSub: (n) => `Live stage counts across ${n} registered field sample(s).`,
    phcNoSamples: 'No field samples registered yet.',
    phcColdTitle: 'Cold-Chain Evidence Breakdown',
    phcColdSub: 'Distinguishes manual confirmation from logger-recorded readings and excursions.',
    phcNoCold: 'No cold-chain evidence records yet.',
    phcStages: {
      pending: 'Pending Dispatch (PHC)',
      inTransit: 'In Transit to Lab',
      received: 'Received / Accepted at Lab',
      processing: 'Processing Started',
      completed: 'Analysis Completed',
      rejected: 'Rejected Samples',
    },
    coldEvidence: {
      manual: 'Manual Confirmation (No sensor)',
      sensor: 'Sensor / Logger Recorded',
      missing: 'Missing Temperature Evidence',
      excursion: 'Temperature Excursion',
    },
  },
  network: {
    title: 'PHC & Referral Laboratory Operational Network',
    subtitle: 'Live sample movement from registered Primary Health Centres to referral microbiology laboratories, separating user-registered facilities from synthetic demo records.',
    filterAll: (n) => `All (${n})`,
    filterRegistered: (n) => `Registered (${n})`,
    filterDemo: (n) => `Synthetic Demo (${n})`,
    scopeTitle: 'Directory Scope:',
    scopePart1: 'Displays only facilities saved inside this SukshmaVedh database. Entries marked',
    scopePart2: 'are seeded illustrative examples — not live government or partner laboratory integrations.',
    emptyRegisteredTitle: 'No verified user-registered PHC or laboratory facilities recorded yet.',
    emptyRegisteredSub: 'A PHC Coordinator or Administrator can register real PHC clusters and referral laboratories under Field Operations → Clusters & Camps.',
    emptyAll: 'No operational network nodes available in the current workspace scope.',
    colPhcUnit: 'PHC / Field Collection Unit',
    colSampleMovement: 'Sample Movement & Pending Queue',
    colReferralLab: 'Referral Lab Target & Processing',
    pendingDispatchLabel: 'Pending Dispatch:',
    inTransitLabel: 'In Transit:',
    coldAlertSuffix: 'Cold Alert',
    atLabLabel: 'At Lab:',
    processingLabel: 'Processing:',
    doneLabel: 'Done:',
    rejectedLabel: 'Rejected:',
    drilldownTitle: (name, n) => `Samples for ${name} (${n})`,
    drilldownSub: (lab) => `Referral target: ${lab} · Click any sample to inspect its full QR & 9-stage journey timeline.`,
    closeDrilldown: 'Close Drill-Down',
    drilldownEmpty: 'No field samples logged for this PHC cluster yet.',
    colSampleVillage: 'Sample ID & Village',
    colCurrentStage: 'Current Stage',
    colColdEvidence: 'Cold-Chain Evidence',
    colJourney: 'Journey',
    labSummaryHeading: (n) => `Referral Laboratory Targets Referenced in Local Records (${n})`,
    linkedPhcs: 'Linked PHCs:',
    labReferenceStatus: 'Status: Portal reference target (no external HL7/LIS integration active)',
  },
  sampleJourney: {
    stages: {
      SAMPLE_COLLECTED: { label: '1. Sample Collected', shortLabel: 'Collected' },
      REGISTERED_AT_PHC: { label: '2. Registered at PHC', shortLabel: 'PHC Reg' },
      PREPARED_FOR_DISPATCH: { label: '3. Prepared for Dispatch', shortLabel: 'Prepared' },
      DISPATCHED: { label: '4. Sample Dispatched', shortLabel: 'Dispatched' },
      IN_TRANSIT: { label: '5. Sample in Transit', shortLabel: 'In Transit' },
      RECEIVED_AT_LAB: { label: '6. Received by Laboratory', shortLabel: 'At Lab' },
      SAMPLE_ACCEPTED: { label: '7a. Sample Accepted', shortLabel: 'Accepted' },
      SAMPLE_REJECTED: { label: '7b. Sample Rejected', shortLabel: 'Rejected' },
      PROCESSING_STARTED: { label: '8. Processing Started', shortLabel: 'Processing' },
      ANALYSIS_COMPLETED: { label: '9. Analysis Completed', shortLabel: 'Completed' },
    },
    evidenceBadges: {
      excursion: 'Temp Excursion / Breach',
      sensor: 'Sensor Recorded',
      missing: 'Missing Temp Evidence',
      manual: 'Manual Confirm Only',
      noSensor: '(No sensor)',
      typedSuffix: 'typed',
      loggerFallback: 'Logger',
    },
    modalTitle: 'Sample Journey & QR Traceability',
    currentStageLabel: 'Current Stage:',
    closeAria: 'Close sample journey',
    nonPiiQrTitle: 'Non-PII QR Sample Identifier',
    nonPiiQrDesc: 'Contains only an opaque sample code. Requires authenticated login to view journey; no private patient data exposed.',
    copiedBtn: 'Copied',
    copyCodeBtn: 'Copy Code',
    printLabelBtn: 'Print Label',
    coldChainStatusTitle: 'Cold-Chain Evidence Status',
    carrierMethodLabel: 'Carrier Method',
    transitDurationLabel: 'Transit Duration',
    linkedRunLabel: 'Linked Lab Run',
    notLinkedYet: 'Not linked yet',
    monitoringTransparencyTitle: 'Monitoring transparency:',
    monitoringTransparencyBody: 'Manual confirmation checkboxes are never treated as live sensor readings. Sensor-verified status requires both a recorded temperature (°C) and a data-logger / sensor device ID.',
    progressTitle: 'Sample Journey Progress',
    recordNextTitle: 'Record Next Sample Journey Event',
    stageFieldLabel: 'Journey Stage',
    locationFieldLabel: 'Location / Facility',
    locationPlaceholder: 'PHC / Transit Point / Lab Bench',
    coldEvidenceFieldLabel: 'Cold-Chain Evidence',
    coldEvidenceOptions: {
      MANUAL_CONFIRMATION: 'Manual confirmation (no sensor)',
      SENSOR_RECORDED: 'Sensor / Data-logger reading',
      MISSING_EVIDENCE: 'Missing temperature evidence',
      TEMPERATURE_EXCURSION: 'Temperature excursion / breach',
    },
    tempFieldLabel: 'Recorded Temp (°C, optional)',
    sensorIdFieldLabel: 'Sensor / Logger ID (only if real sensor)',
    sensorIdPlaceholder: 'Leave blank if manual',
    notesFieldLabel: 'Event Notes',
    notesPlaceholder: 'Seal check, specimen quality, handoff details',
    recordingBtn: 'Recording...',
    recordEventBtn: 'Record Journey Event',
    timelineHeading: (n) => `Recorded Sample Journey Timeline (${n} events)`,
    byPrefix: 'By:',
  },
  scientificQuality: {
    title: 'Scientific Quality & Reproducibility Assessment',
    subtitle: 'Five deterministic audit pillars derived directly from run observations, QA flags, reference identity, protocol configuration, and provenance.',
    pillarsPassing: (p, f) => `${p}/5 Pillars Passing${f > 0 ? ` · ${f} Failing` : ''}`,
    statusLabels: { PASS: 'PASS', FAIL: 'FAIL', ATTENTION: 'CHECK' },
    footerNote: 'Deterministic quality criteria only — no synthetic clinical confidence percentage or diagnostic probability is generated.',
    pillars: {
      completeness: 'Data Completeness',
      qa: 'QA Validation',
      reference: 'Reference Validity',
      protocol: 'Protocol Validity',
      reproducibility: 'Reproducibility',
    },
    reviewedLocked: 'Reviewed & Locked',
    notCalculated: 'Not Calculated',
    noObsYet: 'No plate-count observations recorded yet.',
    qaClearMsg: 'All deterministic QA checks clear.',
    zeroUnspecifiedMsg: 'Zero-colony handling policy is UNSPECIFIED — select an explicit protocol rule.',
    reproMissingMsg: 'Calculation missing or invalidated after observation edits; recalculate to lock snapshot.',
  },
  sideBySide: {
    title: 'Side-by-Side Experiment Comparison',
    subtitle: 'Compare PAP-AUC curves, Mu3 baselines, thresholds, QA warnings, and isolate classifications across any two selected runs.',
    minTwoRequired: (n) => `At least two experiments are required for side-by-side comparison. Currently ${n} experiment is available in your workspace scope.`,
    runALabel: 'Run A:',
    runBLabel: 'Run B:',
    expALabel: 'Experiment A',
    expBLabel: 'Experiment B',
    compatWarningTitle: (n) => `Methodological Compatibility Warning (${n} difference${n > 1 ? 's' : ''} detected)`,
    compatOkTitle: 'Protocol Compatible:',
    compatOkBody: 'Both experiments share the same protocol version, concentration grid, thresholds, zero-colony rule, reference strain, and valid calculation status.',
    noCalcYet: 'No PAP-AUC calculation computed yet for this experiment.',
    protoVersionLabel: 'Protocol & Version',
    refStrainLabel: 'Reference Strain',
    thresholdsLabel: 'Thresholds (hVISA / VISA)',
    sameRunMu3Label: 'Same-Run Mu3 AUC',
    zeroPolicyLabel: 'Zero Policy',
    qaWarnCritLabel: 'QA Warnings / Critical',
    colTestIsolate: 'Test Isolate',
    colAuc: 'AUC',
    colRatio: 'Ratio',
    colClassification: 'Classification',
  },
  thresholdChart: {
    noIsolates: 'No calculated test isolates available yet to plot PAP-AUC ratios against protocol thresholds.',
    title: 'PAP-AUC Ratio vs. Protocol Thresholds',
    subtitle: (ref, atcc, v) =>
      `Same-run Test / ${ref} (${atcc}) AUC ratios plotted against protocol v${v} classification cutoffs. Click any isolate to highlight its curve above.`,
    belowPrefix: 'Below <',
    hvisaPrefix: 'hVISA',
    inclSuffix: '(incl.)',
    visaPrefix: 'VISA >',
    incompleteLabel: 'Incomplete / Not Calculable',
    xAxisLabel: 'PAP-AUC Ratio (Test Isolate AUC ÷ Same-Run Mu3 AUC, dimensionless)',
    testAucPrefix: 'Test AUC:',
    mu3AucPrefix: 'Mu3 AUC:',
    ratioPrefix: 'Ratio:',
  },
  settingsExtra: {
    adminMenuLabel: 'Admin: Users & Roles',
    demoPasswordDisabled: 'Password changes are disabled for controlled Demo Access accounts. Sign in with a registered institutional account to manage password credentials.',
    controlledDemoSession: 'CONTROLLED DEMO SESSION',
    adminTitle: 'System Administrator: User & Role Management',
    adminSub: "Provision staff accounts, assign RBAC roles, deactivate compromised accounts, or unlock accounts locked after failed password attempts. Changing a user's role automatically revokes their existing sessions.",
    provisionTitle: 'Provision New Staff Account',
    usernamePlaceholder: 'Username (e.g. dr.kulkarni)',
    fullNamePlaceholder: 'Full Name',
    emailPlaceholder: 'Institutional Email',
    passwordPlaceholder: 'Initial Password (8+ chars, letter+num)',
    createAccountBtn: 'Create Account',
    colUser: 'User',
    colRole: 'Role',
    colStatus: 'Status',
    colActions: 'Actions',
    loadingUsers: 'Loading users...',
    statusDeactivated: 'Deactivated',
    statusLocked: 'Locked',
    statusActive: 'Active',
    unlockBtn: 'Unlock',
    deactivateBtn: 'Deactivate',
    activateBtn: 'Activate',
  },
  faceCamera: {
    passwordTab: 'Password',
    cameraTab: 'Camera Face Login',
    cameraLoginSub: 'Center your face inside the oval guide and tap Capture to authenticate against your stored face captures.',
    optionalUsernameLabel: 'Username (optional for 1-tap match)',
    optionalUsernameHint: 'Leave blank for automatic matching across enrolled accounts, or enter your username for targeted verification.',
    startingCamera: 'Starting front camera...',
    cameraUnavailable: 'Live camera access is unavailable or permission was declined. Enable camera permission in your browser and tap Retry Camera.',
    cameraHint: 'Keep good front lighting and hold steady inside the oval guide.',
    retryCameraBtn: 'Retry Camera',
    shutterBtn: 'Capture Face',
    retakeBtn: 'Retake',
    confirmLoginBtn: 'Verify & Sign In',
    confirmEnrollBtn: 'Save Face Capture',
    processingBtn: 'Processing...',
    labelPrompt: 'Capture label (optional)',
    qualityGood: 'Lighting & framing look good',
    qualityLowLight: 'Too dark — move toward front light',
    qualityTooBright: 'Too bright — avoid direct glare',
    qualityLowDetail: 'Center face closer for clearer detail',
    capturedPreviewAlt: 'Captured face preview',
    liveFeedAlt: 'Live camera face capture preview',
    livenessLabel: 'Liveness & framing score',
    regToggleAddFace: 'Capture face now for Camera Login',
    regToggleRemoveFace: 'Skip face capture for now',
    regFaceReady: 'Face capture ready to save with your new account.',
    settingsMenuLabel: 'Camera Face Lock',
    settingsHeading: 'Camera Face Lock & Stored Captures',
    settingsSub: 'Enroll up to 5 reference face captures from different lighting angles for reliable touch-friendly Camera Face Login.',
    settingsDemoDisabled: 'Camera Face Lock enrollment is disabled for controlled Demo Access sessions. Register or sign in with a standard institutional account to store face captures.',
    settingsStorageNote: 'Captured images and normalized biometric descriptors are stored securely in your account vault on this server and can be deleted anytime.',
    storedCapturesHeading: 'Stored Face Captures',
    noCapturesYet: 'No face captures saved yet. Use the camera capture panel below to enroll your first face capture.',
    addCaptureHeading: 'Enroll New Face Capture',
    maxCapturesNote: 'Up to 5 captures are retained per account; adding a 6th automatically replaces the oldest capture.',
    deleteCaptureBtn: 'Delete',
    disableAllBtn: 'Disable Face Lock & Clear Captures',
    capturedOnPrefix: 'Captured:',
    enrollSuccess: 'Face capture saved and Camera Face Login enabled.',
    deleteCaptureSuccess: 'Selected face capture removed.',
    disableSuccess: 'Camera Face Lock disabled and all stored face captures cleared.',
    regWithFaceTab: 'Face Cam (No Password)',
    regWithPasswordTab: 'Password Setup',
    regFaceNoPasswordNote: 'No password needed — enroll your live camera face capture to sign in with Camera Face Login.',
    cameraCaptureRequired: 'Please capture your face using the live camera before creating your account.',
  },
};

const HI_BUNDLE: SiteTranslationBundle = {
  localeCode: 'hi-IN',
  brand: {
    name: 'सूक्ष्मवेध (SukshmaVedh)',
    publicSubtitle: 'hVISA PAP-AUC अनुसंधान और PHC सैंपल ट्रैकिंग',
    sidebarSubtitle: 'PAP-AUC और फील्ड पोर्टल',
    emblemAlt: 'सूक्ष्मवेध अनुसंधान पोर्टल प्रतीक',
  },
  common: {
    demoBadge: 'डेमो',
    syntheticDemoTag: 'कृत्रिम डेमो',
    registeredFacilityTag: 'पंजीकृत केंद्र',
    registeredTag: 'पंजीकृत',
    demoOnlyTag: 'केवल डेमो',
    refresh: 'ताज़ा करें',
    loading: 'लोड हो रहा है...',
    close: 'बंद करें',
    showDetails: 'विवरण देखें',
    hideDetails: 'विवरण छिपाएं',
    inspect: 'जांचें',
    openRun: 'रन खोलें',
    review: 'समीक्षा',
    remove: 'हटाएं',
    yes: 'हाँ',
    no: 'नहीं',
    runsUnit: 'रन',
    itemsUnit: 'आइटम',
    termsUnit: 'शब्द',
  },
  roles: {
    ADMIN: {
      label: 'सिस्टम प्रशासक (Admin)',
      shortLabel: 'प्रशासक',
      description: 'कच्चे प्रयोग डेटा को बदले बिना कर्मचारी खाते, भूमिका आवंटन और शासन निगरानी का प्रबंधन करते हैं।',
      demoDescription: 'सिस्टम सेटिंग्स, भूमिका प्रबंधन और ऑडिट अवलोकन',
    },
    ANALYST: {
      label: 'शोध विश्लेषक (Analyst)',
      shortLabel: 'विश्लेषक',
      description: 'प्रयोग बनाते हैं, कॉलोनी गिनती दर्ज/आयात करते हैं, QA त्रुटियां ठीक करते हैं और PAP-AUC गणना चलाते हैं।',
      demoDescription: 'प्लेट गिनती, CSV अपलोड, PAP-AUC गणना',
    },
    REVIEWER: {
      label: 'माइक्रोबायोलॉजी समीक्षक (Reviewer)',
      shortLabel: 'समीक्षक',
      description: 'गणना किए गए रन की स्वतंत्र जांच करते हैं, QA चेतावनियां स्वीकार करते हैं और रिपोर्ट अनुमोदित करते हैं।',
      demoDescription: 'QA जांच, स्वतंत्र अनुमोदन, प्रोटोकॉल सीमाएं',
    },
    AUDITOR: {
      label: 'गुणवत्ता ऑडिटर (केवल पठनीय)',
      shortLabel: 'ऑडिटर',
      description: 'प्रयोगशाला गणना, प्रोटोकॉल इतिहास, सैंपल यात्रा और ऑडिट लॉग की केवल-पठनीय (Read-Only) जांच करते हैं।',
      demoDescription: 'केवल-पठनीय ऑडिट ट्रेल और अनुपालन जांच',
    },
    PHC_COORDINATOR: {
      label: 'PHC समन्वयक',
      shortLabel: 'PHC समन्वयक',
      description: 'पंजीकृत प्राथमिक स्वास्थ्य केंद्र सैंपल, कोल्ड-चेन साक्ष्य, प्रेषण और रेफरल लैब हैंडऑफ की निगरानी करते हैं।',
      demoDescription: 'PHC सैंपल कतार, प्रेषण, कोल्ड-चेन अलर्ट',
    },
    ASHA_CHW: {
      label: 'आशा / सामुदायिक स्वास्थ्य कार्यकर्ता',
      shortLabel: 'आशा / CHW',
      description: 'ऑफ़लाइन/ऑनलाइन अनाम सैंपल पंजीकरण, QR लेबल, PHC हैंडओवर और ऑडियो कार्ड के लिए सरल फील्ड इंटरफ़ेस।',
      demoDescription: 'सरल फील्ड पंजीकरण, PHC हैंडओवर और ऑफ़लाइन कतार',
    },
    LABORATORY_USER: {
      label: 'प्रयोगशाला उपयोगकर्ता (केवल पठनीय)',
      shortLabel: 'लैब उपयोगकर्ता',
      description: 'प्रयोग, उत्तरजीविता वक्र और निर्यात की गई रिपोर्ट देखने के लिए मानक केवल-पठनीय प्रयोगशाला पहुंच।',
      demoDescription: 'मानक केवल-पठनीय प्रयोगशाला दर्शक',
    },
  },
  header: {
    openMenuAria: 'नेविगेशन मेनू खोलें',
    publicNavAria: 'मुख्य पृष्ठ अनुभाग',
    publicNavLinks: [
      { id: 'home', label: 'अवलोकन' },
      { id: 'pap-auc-explained', label: 'PAP-AUC विधि' },
      { id: 'sample-journey', label: 'सैंपल यात्रा' },
      { id: 'who-uses', label: 'उपयोगकर्ता व भूमिकाएं' },
      { id: 'scope-limits', label: 'कार्यक्षेत्र व सीमाएं' },
    ],
    screenTitles: {
      home: 'अवलोकन',
      overview: 'प्लेटफ़ॉर्म अवलोकन',
      dashboard: 'डैशबोर्ड',
      samples: 'सैंपल और कोल्ड-चेन ट्रैकिंग',
      experiments: 'प्रयोगशाला प्रयोग',
      analysis: 'PAP-AUC विश्लेषण',
      qa: 'प्रयोगशाला QA और समीक्षा',
      phc_network: 'PHC और रेफरल लैब नेटवर्क',
      field_ops: 'फील्ड संचालन व सामुदायिक स्वास्थ्य',
      reports: 'रिपोर्ट और निर्यात',
      audit_logs: 'अपरिवर्तनीय ऑडिट लॉग',
      help: 'सहायता केंद्र और शब्दावली',
      outreach: 'फील्ड संचालन व सैंपल',
      settings: 'खाता व सिस्टम सेटिंग्स',
    },
    ashaFieldHome: 'आशा / CHW फील्ड होम',
    phcCoordDashboard: 'PHC समन्वयक डैशबोर्ड',
    tourBtn: 'गाइड टूर',
    tourBtnTitle: 'इंटरैक्टिव गाइड टूर शुरू करें',
    openWorkspaceBtn: 'कार्यक्षेत्र खोलें',
    publicLandingItem: 'सार्वजनिक मुख्य पृष्ठ',
    syntheticDemoSuffix: ' (कृत्रिम डेमो)',
  },
  footer: {
    sectionLinks: [
      { id: 'home', label: 'अवलोकन' },
      { id: 'pap-auc-explained', label: 'PAP-AUC विधि' },
      { id: 'sample-journey', label: 'सैंपल यात्रा' },
      { id: 'who-uses', label: 'उपयोगकर्ता व भूमिकाएं' },
      { id: 'scope-limits', label: 'कार्यक्षेत्र व सीमाएं' },
    ],
    tagline: 'सूक्ष्मवेध अनुसंधान प्लेटफ़ॉर्म · नियतात्मक PAP-AUC इंजन और अनाम सैंपल ट्रैसेबिलिटी',
    disclaimer: 'अनुसंधान प्रोटोटाइप — कृत्रिम डेमो रिकॉर्ड स्पष्ट रूप से चिह्नित हैं; यह स्वतंत्र नैदानिक उपकरण नहीं है।',
  },
  sidebar: {
    groups: {
      core: 'मुख्य',
      laboratory: 'प्रयोगशाला',
      fieldPhc: 'फील्ड और PHC',
      governance: 'शासन और सहायता',
    },
    items: {
      fieldHome: 'फील्ड होम',
      samplesQr: 'सैंपल व QR',
      audioHealthCards: 'ऑडियो स्वास्थ्य कार्ड',
      overview: 'अवलोकन',
      helpCentre: 'सहायता केंद्र',
      settings: 'सेटिंग्स',
      phcDashboard: 'PHC डैशबोर्ड',
      dashboard: 'डैशबोर्ड',
      samples: 'सैंपल',
      phcNetwork: 'PHC नेटवर्क',
      fieldOps: 'फील्ड संचालन',
      experiments: 'प्रयोग',
      papAucAnalysis: 'PAP-AUC विश्लेषण',
      laboratory: 'प्रयोगशाला QA',
      reports: 'रिपोर्ट',
      auditLogs: 'ऑडिट लॉग',
    },
    expandSidebar: 'साइडबार बड़ा करें',
    collapseSidebar: 'साइडबार छोटा करें',
    closeNavMenu: 'नेविगेशन मेनू बंद करें',
    workspaceNavAria: 'कार्यक्षेत्र नेविगेशन',
    guidedTour: 'गाइड टूर',
    restartGuidedTour: 'गाइड टूर पुनः शुरू करें',
    researchDisclaimer: 'अनुसंधान उपकरण — नैदानिक उपकरण नहीं',
    signOut: 'लॉगआउट',
  },
  app: {
    loadingApp: 'सूक्ष्मवेध (SukshmaVedh) लोड हो रहा है...',
    demoModeBannerPrefix: 'नियंत्रित डेमो मोड',
    demoModeBannerSuffix: 'केवल पृथक कृत्रिम प्रदर्शन डेटा। वास्तविक कार्यक्षेत्र रिकॉर्ड और साझा सेटिंग्स सुलभ नहीं हैं।',
    exitDemoBtn: 'डेमो से बाहर निकलें',
  },
  login: {
    accessHeading: 'सूक्ष्मवेध में प्रवेश करें',
    accessIntro: 'अपने क्रेडेंशियल से लॉगिन करें या प्रयोगशाला PAP-AUC कार्यप्रवाह और PHC सैंपल ट्रैकिंग देखने के लिए नीचे एक-क्लिक कृत्रिम डेमो भूमिका शुरू करें।',
    loadingDemoRoles: 'नियंत्रित डेमो भूमिकाएं लोड हो रही हैं...',
    demoBoxTitle: 'डेमो एक्सेस — एक-क्लिक कृत्रिम भूमिकाएं',
    demoBoxDesc: 'केवल सैंडबॉक्स प्रदर्शन डेटा। वास्तविक लैब और PHC रिकॉर्ड से पूर्णतः अलग; इसमें प्रशासक अधिकार नहीं मिलते।',
    demoRolePrefix: 'डेमो:',
    launching: 'खुल रहा है...',
    launchArrow: 'खोलें →',
    figureCaption: 'अनुसंधान प्रयोगशाला कार्यप्रवाह — कृत्रिम डेमो रिकॉर्ड स्पष्ट रूप से चिह्नित हैं।',
    passwordLoginSub: 'अपने सत्यापित पासवर्ड से लॉगिन करें। भूमिकाएं और अनुमतियां पूरी तरह सर्वर सत्र से लागू होती हैं।',
    registerRoleNoticePrefix: 'नए सार्वजनिक खाते मानक',
    registerRoleNoticeSuffix: 'भूमिका (केवल पठनीय) के साथ बनाए जाते हैं। उच्च भूमिकाएं (विश्लेषक, समीक्षक, ऑडिटर, PHC समन्वयक, या आशा/CHW) सिस्टम प्रशासक द्वारा दी जाती हैं।',
  },
  home: {
    chartAria: 'Mu3 संदर्भ स्ट्रेन के विरुद्ध परीक्षण आइसोलेट के PAP-AUC उत्तरजीविता वक्र का इंटरैक्टिव कृत्रिम चित्रण',
    chartTestIsolateLegend: 'परीक्षण आइसोलेट (कृत्रिम)',
    chartMu3Legend: 'Mu3 संदर्भ (ATCC 700698)',
    chartVancomycinTooltip: 'वैनकोमाइसिन',
    chartTestTooltip: 'परीक्षण',
    chartMu3Tooltip: 'Mu3',
    chartXAxisCaption: 'वैनकोमाइसिन सांद्रता (mg/L) · जांचने के लिए बिंदुओं पर होवर या क्लिक करें',
    heroBadge: 'रोगाणुरोधी निगरानी और PAP-AUC अनुसंधान प्लेटफ़ॉर्म',
    heroTitle: 'ट्रेसेबल PHC सैंपल वर्कफ़्लो से जुड़ा पुनरुत्पादनीय PAP-AUC विश्लेषण।',
    heroDescPart1: 'सूक्ष्मवेध सूक्ष्मजीव विज्ञान प्रयोगशालाओं को',
    heroDescPart2: 'अनुसंधान के लिए पारदर्शी',
    heroDescPart3: 'गणना करने में मदद करता है, जबकि प्राथमिक स्वास्थ्य केंद्रों और आशा/CHW कार्यकर्ताओं को संग्रह से लैब प्राप्ति तक अनाम सैंपल ट्रैक करने का सरल ऑफ़लाइन-सक्षम तरीका देता है।',
    btnGoDashboard: 'मेरे डैशबोर्ड पर जाएं',
    btnOpenWorkspace: 'कार्यक्षेत्र खोलें',
    btnSignInDemo: 'लॉगिन / डेमो एक्सेस',
    btnCreateAccount: 'खाता बनाएं',
    btnHowPapWorks: 'PAP-AUC कैसे काम करता है',
    btnGuidedTour: 'गाइड टूर',
    figTitle: 'उदाहरण PAP-AUC वक्र',
    figBadge: 'कृत्रिम डेमो',
    figCaption: 'वैनकोमाइसिन सांद्रता के पार एक ही रन के Mu3 (ATCC 700698) के विरुद्ध परीक्षण आइसोलेट की जीवित बैक्टीरिया संख्या (log10 CFU/mL) की तुलना।',
    prototypeNoticeTitle: 'अनुसंधान प्रोटोटाइप सूचना:',
    prototypeNoticeBody1: 'पूर्व-लोड किए गए प्रयोग और PHC क्लस्टर प्रदर्शन के लिए',
    prototypeNoticeBody2: 'डेटा का उपयोग करते हैं। सूक्ष्मवेध एक संरचित अनुसंधान और वर्कफ़्लो उपकरण है — यह',
    prototypeNoticeStrong: 'स्वतंत्र नैदानिक निदान उपकरण नहीं है',
    prototypeNoticeBody3: 'और रोगी उपचार निर्णय लेने के लिए अकेले उपयोग नहीं किया जाना चाहिए।',
    papSectionTitle: 'PAP-AUC विश्लेषण का क्या अर्थ है',
    papSectionIntro1: 'कुछ Staphylococcus aureus स्ट्रेन सामान्य जांच में उपचार योग्य दिखते हैं, जबकि उनकी एक छोटी उप-आबादी उच्च वैनकोमाइसिन खुराक में भी जीवित रहती है (',
    papSectionIntro2: ')।',
    papSectionIntro3: 'बढ़ती वैनकोमाइसिन सांद्रता में बैक्टीरिया के जीवित रहने को मापता है और उसी प्रयोग में चलाए गए मानक',
    papSectionIntro4: 'नियंत्रण स्ट्रेन के वक्र क्षेत्र से सीधी तुलना करता है।',
    bandBelowTitle: 'सीमा से नीचे (VSSA जैसा)',
    bandBelowDesc: 'उसी रन के Mu3 की तुलना में परीक्षण आइसोलेट का वक्र क्षेत्रफल प्रोटोकॉल की hVISA सीमा से कम है।',
    bandHvisaTitle: 'hVISA के अनुरूप',
    bandHvisaDesc: 'उत्तरजीविता प्रोफ़ाइल Mu3 संदर्भ सीमा (0.90 और 1.30 सहित) के बराबर या करीब है, जिसके लिए सूक्ष्मजीवविज्ञानी समीक्षा आवश्यक है।',
    bandVisaTitle: 'VISA / विशेषज्ञ समीक्षा श्रेणी',
    bandVisaDesc: 'Mu3 की तुलना में उच्च उत्तरजीविता; स्वतंत्र सूक्ष्मजीव विज्ञान पुष्टि और गुणवत्ता समीक्षा के लिए चिह्नित।',
    methodPanelTitle: 'वैज्ञानिक पद्धति, समीकरण और गुणवत्ता नियंत्रण देखें',
    methodPanelSummary: 'नियतात्मक CFU/mL रूपांतरण, log10 शून्य-कॉलोनी नीति, ट्रैपेज़ॉइडल एकीकरण और संस्करण-नियंत्रित प्रोटोकॉल सीमाएं देखें।',
    methodPipelineTitle: 'नियतात्मक गणना पाइपलाइन',
    methodStep1Label: 'कॉलोनी / (डाइल्यूशन × प्लेटेड वॉल्यूम mL)',
    methodStep2Text: 'स्पष्ट प्रोटोकॉल शून्य-कॉलोनी नीति (डिटेक्शन लिमिट, फ़्लोर ज़ीरो, या बिंदु छोड़ें) के साथ रूपांतरण।',
    methodStep3Text: 'प्रत्येक वैनकोमाइसिन सांद्रता पर (माध्य या माध्यिका log10 CFU/mL) एकत्रीकरण।',
    methodStep4Text: 'साझा सांद्रता ग्रिड पर एकीकृत, फिर उसी रन के Mu3 (ATCC 700698) AUC से विभाजित।',
    methodQaTitle: 'गुणवत्ता आश्वासन व ट्रैसेबिलिटी',
    methodQaBullet1: 'अवरोधक QA सत्यापन गणना से पहले अनुपस्थित Mu3 नियंत्रण, नकारात्मक गिनती, डुप्लिकेट प्रतिकृति और अमान्य तनुकरण पकड़ता है।',
    methodQaBullet2: 'सीमाएं संस्करण-नियंत्रित हैं: बदलाव के लिए समीक्षक/प्रशासक अधिकार व लिखित कारण आवश्यक है, जबकि लॉक किए गए पुराने रन सुरक्षित रहते हैं।',
    methodQaBullet3Suffix: 'विश्लेषक को अपने द्वारा गणना किए गए परिणामों को स्वयं अनुमोदित करने से रोकता है।',
    journeySectionTitle: 'सिस्टम में सैंपल कैसे आगे बढ़ते हैं',
    journeySectionSub: 'प्रत्येक अनाम सैंपल ग्रामीण संग्रह से प्रयोगशाला अनुमोदन तक 9-चरणीय अभिरक्षा समयरेखा का पालन करता है।',
    journeySteps: [
      {
        step: '01',
        title: 'फील्ड संग्रह और QR',
        detail: 'आशा/CHW अनाम सैंपल (ऑफ़लाइन या ऑनलाइन) दर्ज करती हैं और बिना नाम वाला QR लेबल बनाती हैं।',
      },
      {
        step: '02',
        title: 'PHC प्रेषण व कोल्ड-चेन',
        detail: 'PHC समन्वयक हैंडओवर सत्यापित करते हैं और मैन्युअल पुष्टि या लॉगर तापमान साक्ष्य दर्ज करते हैं।',
      },
      {
        step: '03',
        title: 'लैब प्राप्ति व स्वीकृति',
        detail: 'रेफरल लैब प्राप्ति दर्ज करती है, सैंपल गुणवत्ता जांचती है और उसे स्वीकार या अस्वीकार करती है।',
      },
      {
        step: '04',
        title: 'प्लेट गिनती व PAP-AUC',
        detail: 'विश्लेषक गिनती दर्ज/आयात करते हैं, QA जांच हल करते हैं और Mu3-संदर्भित AUC चलाते हैं।',
      },
      {
        step: '05',
        title: 'समीक्षा, रिपोर्ट व ऑडिट',
        detail: 'स्वतंत्र समीक्षक अनुमोदन करते हैं; संरचित रिपोर्ट और अपरिवर्तनीय ऑडिट लॉग ट्रेसेबल रहते हैं।',
      },
    ],
    whoUsesTitle: 'सूक्ष्मवेध का उपयोग कौन करता है',
    whoUsesSub: 'प्रत्येक भूमिका को केवल उसकी अनुमति के अनुसार ही जानकारी और कार्य विकल्प दिखाई देते हैं।',
    userGroups: [
      {
        title: 'फील्ड और PHC टीमें',
        roles: 'आशा / CHW · PHC समन्वयक',
        detail: 'बड़े बटन वाला सरल सैंपल पंजीकरण, ऑफ़लाइन IndexedDB सिंक, एक-टैप PHC हैंडओवर, QR स्थिति खोज, कोल्ड-चेन ट्रैकिंग और बहुभाषी ऑडियो स्वास्थ्य कार्ड।',
      },
      {
        title: 'माइक्रोबायोलॉजी प्रयोगशालाएं',
        roles: 'लैब विश्लेषक · समीक्षक · लैब उपयोगकर्ता',
        detail: 'सत्यापित प्लेट-गिनती प्रविष्टि और CSV आयात पूर्वावलोकन, नियतात्मक PAP-AUC उत्तरजीविता वक्र, QA फ्लैगिंग, तुलनात्मक जांच और स्वतंत्र समीक्षक अनुमोदन।',
      },
      {
        title: 'शासन और निगरानी',
        roles: 'गुणवत्ता ऑडिटर · सिस्टम प्रशासक',
        detail: 'भूमिका-आधारित उपयोगकर्ता प्रशासन, लिखित कारण सहित संस्करण-नियंत्रित प्रोटोकॉल सीमाएं, केवल-पठनीय अनुपालन जांच और अपरिवर्तनीय ऑडिट लॉग।',
      },
    ],
    scopeTitle: 'सूक्ष्मवेध क्या स्थापित कर सकता है और क्या नहीं',
    scopeSub: 'स्पष्ट वैज्ञानिक और परिचालन सीमाएं अनुसंधान परिणामों की गलत व्याख्या रोकती हैं।',
    establishesTitle: 'यह प्लेटफ़ॉर्म क्या स्थापित करता है',
    establishesPoints: [
      'स्पष्ट, संस्करण-नियंत्रित प्रोटोकॉल के तहत नियतात्मक CFU/mL, log10, ट्रैपेज़ॉइडल AUC और Test/Mu3 अनुपात।',
      'अनुपस्थित Mu3 नियंत्रण, प्रतिकृति विचलन, डुप्लिकेट आईडी और अधूरे मेटाडेटा की पारदर्शी QA जांच।',
      'समय-चिह्नित 9-चरणीय अनाम सैंपल कस्टडी, प्रमाणित गैर-PII QR ट्रैकिंग और मैन्युअल बनाम सेंसर कोल्ड-चेन लेबलिंग।',
      'सर्वर-प्रवर्तित RBAC, कर्तव्यों का पृथक्करण और कृत्रिम डेमो सत्रों का वास्तविक रिकॉर्ड से पूर्ण अलगाव।',
    ],
    cannotEstablishTitle: 'यह प्लेटफ़ॉर्म क्या स्थापित नहीं कर सकता',
    cannotEstablishPoints: [
      'स्वतंत्र रूप से संक्रमण का नैदानिक निदान नहीं कर सकता, एंटीबायोटिक नहीं लिख सकता या उपचार योजना नहीं बदल सकता।',
      'मान्यता प्राप्त रेफरल प्रयोगशाला पुष्टि, बाहरी गुणवत्ता मूल्यांकन (EQA) या चिकित्सक निर्णय का स्थान नहीं लेता।',
      'प्रदर्शन डेटा वास्तविक अस्पताल साझेदारी, लाइव राज्य आंकड़ों या बाहरी LIS एकीकरण का प्रतिनिधित्व नहीं करता।',
      'मैन्युअल रूप से जांची गई कोल्ड-चेन पुष्टि स्वचालित IoT तापमान सेंसर टेलीमेट्री नहीं है।',
    ],
    faqTitle: 'अक्सर पूछे जाने वाले प्रश्न',
    faqs: [
      {
        q: 'PAP-AUC में उसी प्रयोग के साथ Mu3 नियंत्रण स्ट्रेन चलाना क्यों आवश्यक है?',
        a: 'एगर तैयारी, इनोकुलम घनत्व और इनक्यूबेटर स्थितियां दिन-प्रतिदिन थोड़ी बदलती हैं। परीक्षण आइसोलेट के साथ Mu3 (ATCC 700698) चलाने से एक समान आधार मिलता है जिससे Test / Mu3 अनुपात सटीक रहता है।',
      },
      {
        q: 'क्या सूक्ष्मवेध रोगी के नाम या मेडिकल रिकॉर्ड सहेजता है?',
        a: 'नहीं। फील्ड सैंपल में अनाम कोड और गैर-PII QR पहचानकर्ता (SVQR-...) उपयोग होते हैं जिन्हें देखने के लिए लॉगिन आवश्यक है। रोगी के नाम और फोन नंबर कभी दर्ज नहीं करने चाहिए।',
      },
      {
        q: 'क्या आशा / CHW कार्यकर्ता कमजोर नेटवर्क वाले क्षेत्रों में इसका उपयोग कर सकते हैं?',
        a: 'हाँ, फील्ड सैंपल पंजीकरण के लिए। ऑफ़लाइन प्रविष्टियां IndexedDB में सुरक्षित रहती हैं और नेटवर्क आने पर डुप्लिकेट जांच के साथ अपने आप सिंक हो जाती हैं।',
      },
      {
        q: 'क्या पहले से लोड किए गए रन और PHC क्लस्टर वास्तविक अस्पताल डेटा हैं?',
        a: 'नहीं। पहले से लोड प्रविष्टियां प्रशिक्षण और मूल्यांकन के लिए स्पष्ट रूप से कृत्रिम डेमो (SYNTHETIC DEMO) के रूप में चिह्नित हैं, और वास्तविक रिकॉर्ड से अलग रखी जाती हैं।',
      },
    ],
  },
  guidedTour: {
    dialogAria: 'इंटरैक्टिव सूक्ष्मवेध गाइड टूर',
    stepHeader: (s, t) => `गाइड टूर · चरण ${s} / ${t}`,
    skipAria: 'गाइड टूर छोड़ें',
    goToStepAria: (s, title) => `चरण ${s} पर जाएं: ${title}`,
    skipBtn: 'छोड़ें',
    restartBtn: 'पुनः शुरू करें',
    restartTitle: 'चरण 1 से पुनः शुरू करें',
    prevBtn: 'पिछला',
    nextBtn: 'अगला',
    finishBtn: 'टूर समाप्त करें',
    publicSteps: [
      {
        id: 'pub-welcome',
        title: 'सूक्ष्मवेध में आपका स्वागत है',
        body: 'यह प्लेटफ़ॉर्म अनाम गांव-से-लैब सैंपल ट्रैकिंग के साथ पुनरुत्पादनीय PAP-AUC प्रयोगशाला विश्लेषण का समर्थन करता है। यह एक अनुसंधान उपकरण है, स्वतंत्र निदान उपकरण नहीं।',
        tip: 'आप इसे कभी भी छोड़ सकते हैं या ऊपर बार से पुनः शुरू कर सकते हैं।',
        publicAction: 'home',
        publicSectionId: 'home',
      },
      {
        id: 'pub-pap-auc',
        title: 'सरल शब्दों में PAP-AUC',
        body: 'PAP-AUC मापता है कि बढ़ती वैनकोमाइसिन खुराक पर बैक्टीरिया कैसे जीवित रहते हैं और उसी रन के Mu3 (ATCC 700698) नियंत्रण से तुलना करता है। परिभाषा के लिए बिंदुदार शब्दों पर क्लिक करें।',
        publicAction: 'home',
        publicSectionId: 'pap-auc-explained',
      },
      {
        id: 'pub-login',
        title: 'पासवर्ड लॉगिन और नियंत्रित डेमो एक्सेस',
        body: 'अपने खाते से लॉगिन करें, या वास्तविक रिकॉर्ड को छुए बिना विश्लेषक, समीक्षक, ऑडिटर, PHC समन्वयक या आशा/CHW भूमिकाएं देखने के लिए नियंत्रित डेमो एक्सेस का उपयोग करें।',
        tip: 'लॉगिन के बाद आपकी भूमिका के अनुसार कार्यक्षेत्र टूर खुलेगा।',
        publicAction: 'login',
      },
    ],
    workspace: {
      signedInAsPrefix: 'लॉगिन भूमिका:',
      demoBody: 'आप नियंत्रित डेमो मोड में हैं। सब कुछ कृत्रिम डेमो सैंडबॉक्स में अलग रहता है — वास्तविक कार्यक्षेत्र रिकॉर्ड बदले नहीं जा सकते।',
      authBody: 'आपकी अनुमतियां सर्वर सत्र से सत्यापित हैं। आपको केवल अपनी भूमिका के लिए अनुमत स्क्रीन और बटन दिखते हैं।',
      sessionTip: 'ऊपर दाईं ओर से कभी भी भाषा (English / हिन्दी / मराठी), अक्षर आकार (A-/A/A+) बदलें या लॉगआउट करें।',
      fieldHomeTitle: 'आपका फील्ड होम',
      roleDashboardTitle: 'आपका भूमिका डैशबोर्ड',
      dashboardDescByRole: {
        ADMIN: 'प्रशासक डैशबोर्ड उपयोगकर्ता खातों, लॉक खाता अनलॉक, प्रोटोकॉल संस्करणों और ऑडिट घटनाओं पर केंद्रित है।',
        ANALYST: 'विश्लेषक कार्यक्षेत्र ड्राफ़्ट रन, QA अवरोध और नया प्रयोग शुरू करने के त्वरित बटन दिखाता है।',
        REVIEWER: 'समीक्षक डेस्क स्वतंत्र अनुमोदन के लिए प्रतीक्षित गणना किए गए रन, QA चेतावनियां और सीमा शासन दिखाता है।',
        AUDITOR: 'ऑडिटर दृश्य पूरी तरह केवल-पठनीय है, जो ऑडिट घटनाओं और अनुपालन संकेतों को उजागर करता है।',
        LABORATORY_USER: 'लैब उपयोगकर्ता डैशबोर्ड गणना किए गए PAP-AUC रन, वक्र और रिपोर्ट केवल-पठनीय मोड में दिखाता है।',
        PHC_COORDINATOR: 'PHC डैशबोर्ड पंजीकृत, प्रेषण-प्रतीक्षित, मार्गस्थ, प्राप्त व अस्वीकृत सैंपल और कोल्ड-चेन अलर्ट ट्रैक करता है।',
        ASHA_CHW: 'सरल फील्ड होम में सैंपल पंजीकरण, एक-टैप PHC हैंडओवर, प्रगति जांच और ऑफ़लाइन सहेजने के बड़े बटन हैं।',
      },
      sidebarTitle: 'बायां साइडबार नेविगेशन',
      sidebarBody: 'अनुमत अनुभागों के बीच जाने के लिए बाएं साइडबार का उपयोग करें। डेस्कटॉप पर इसे छोटा करने के लिए तीर पर क्लिक करें; फ़ोन पर हेडर में मेनू बटन दबाएं।',
      experimentsTitle: 'प्रयोग और CSV अपलोड',
      experimentsEditBody: 'कच्ची कॉलोनी गिनती सीधे दर्ज करें या पूर्वावलोकन और त्रुटि जांच के साथ CSV फ़ाइल अपलोड करें।',
      experimentsViewBody: 'प्रयोगशाला विश्लेषक द्वारा दर्ज प्रयोग मेटाडेटा, सैंपल स्रोत और प्लेट गिनती की जांच करें।',
      analysisTitle: 'PAP-AUC विश्लेषण और तुलना',
      analysisBody: 'ज़ूम के साथ उत्तरजीविता वक्र देखें, संस्करणित सीमाओं से Test/Mu3 अनुपात की तुलना करें, या दो रन की आमने-सामने तुलना करें।',
      samplesTitleAsha: 'सैंपल ट्रैकिंग और QR लेबल',
      samplesTitleOther: 'सैंपल ट्रैकिंग और कोल्ड-चेन',
      samplesBody: 'गांव संग्रह से लैब पूर्णता तक 9 चरणों में हर सैंपल ट्रैक करें। किसी भी Sample ID / QR कोड को स्कैन या टाइप करें।',
      reportsTitleAudit: 'रिपोर्ट और अपरिवर्तनीय ऑडिट लॉग',
      reportsTitleStd: 'संरचित प्रयोगशाला रिपोर्ट',
      reportsBodyAudit: 'रिपोर्ट से प्रिंट करने योग्य PAP-AUC और QA सारांश निर्यात करें, तथा ऑडिट लॉग में समय-चिह्नित गतिविधि देखें।',
      reportsBodyStd: 'संरचित PAP-AUC सारांश, CSV डेटासेट और प्रिंट करने योग्य प्रयोगशाला रिपोर्ट निर्यात करें।',
      helpTitle: 'सहायता केंद्र, शब्दावली और ऑडियो जांच',
      helpBody: 'तकनीकी शब्दों के सरल अर्थ, लाइव मराठी/हिन्दी/अंग्रेज़ी ऑडियो जांच और गाइड टूर फिर से शुरू करने के लिए सहायता केंद्र खोलें।',
    },
  },
  glossary: {
    categories: {
      'PAP-AUC': 'PAP-AUC',
      Microbiology: 'माइक्रोबायोलॉजी',
      'Quality & Governance': 'गुणवत्ता व शासन',
      'Field & Cold Chain': 'फील्ड व कोल्ड-चेन',
    },
    entries: [
      {
        key: 'PAP-AUC',
        term: 'PAP-AUC (पॉपुलेशन एनालिसिस प्रोफ़ाइल – एरिया अंडर द कर्व)',
        plainSummary: 'एक संदर्भ प्रयोगशाला विधि जो मापती है कि मानक नियंत्रण स्ट्रेन की तुलना में बैक्टीरिया बढ़ती वैनकोमाइसिन खुराक पर कैसे जीवित रहता है।',
        technicalDetail: 'जीवित गिनती (log10 CFU/mL) को वैनकोमाइसिन सांद्रता (जैसे 0.5–4.0 mg/L) पर प्लॉट किया जाता है, ट्रैपेज़ॉइडल नियम से क्षेत्रफल निकाला जाता है और उसी रन के Mu3 AUC से विभाजित किया जाता है।',
        category: 'PAP-AUC',
      },
      {
        key: 'hVISA',
        term: 'hVISA (हेटेरोजिनस वैनकोमाइसिन-इंटरमीडिएट S. aureus)',
        plainSummary: 'स्टैफ़ बैक्टीरिया जहां अधिकांश कोशिकाएं सामान्य जांच में संवेदनशील दिखती हैं, पर एक छोटी उप-आबादी उच्च वैनकोमाइसिन में भी जीवित रहती है।',
        technicalDetail: 'अक्सर नियमित MIC जांच में छूट जाता है। Wootton et al. (2001) / ICMR प्रोटोकॉल में 0.90 से 1.30 (सहित) के Test/Mu3 PAP-AUC अनुपात को hVISA के अनुरूप माना जाता है।',
        category: 'Microbiology',
      },
      {
        key: 'VISA',
        term: 'VISA (वैनकोमाइसिन-इंटरमीडिएट S. aureus)',
        plainSummary: 'स्टैफ़ बैक्टीरिया जो व्यापक आबादी में वैनकोमाइसिन के प्रति कम संवेदनशीलता दिखाता है।',
        technicalDetail: '1.30 से अधिक (> 1.30) का PAP-AUC अनुपात VISA / विशेषज्ञ-समीक्षा श्रेणी में आता है और स्वतंत्र पुष्टि की आवश्यकता होती है।',
        category: 'Microbiology',
      },
      {
        key: 'VSSA',
        term: 'VSSA (वैनकोमाइसिन-ससेप्टिबल S. aureus)',
        plainSummary: 'स्टैफ़ बैक्टीरिया जो hVISA सीमा से नीचे वैनकोमाइसिन के प्रति सामान्य रूप से प्रतिक्रिया करता है।',
        technicalDetail: 'निचली सीमा से कम (जैसे < 0.90) PAP-AUC अनुपात को hVISA सीमा से नीचे (VSSA जैसा) वर्गीकृत किया जाता है।',
        category: 'Microbiology',
      },
      {
        key: 'Mu3',
        term: 'Mu3 संदर्भ स्ट्रेन (ATCC 700698)',
        plainSummary: 'अंतरराष्ट्रीय स्तर पर मान्य नियंत्रण स्ट्रेन जिसे हर प्रयोग में परीक्षण सैंपल के साथ चलाया जाता है ताकि निष्पक्ष तुलना हो सके।',
        technicalDetail: 'प्लेट मीडिया और इनक्यूबेशन में दैनिक सूक्ष्म अंतर के कारण हर PAP-AUC गणना में उसी रन का वैध Mu3 (ATCC 700698) प्रोफ़ाइल हर (denominator) के रूप में अनिवार्य है।',
        category: 'PAP-AUC',
      },
      {
        key: 'CFU/mL',
        term: 'CFU/mL (कॉलोनी-फॉर्मिंग यूनिट्स प्रति मिलीलीटर)',
        plainSummary: 'एगर प्लेट पर दिखने वाली कॉलोनियों से गणना की गई प्रति मिलीलीटर जीवित बैक्टीरिया कोशिकाओं की अनुमानित संख्या।',
        technicalDetail: 'log10 रूपांतरण से पहले नियतात्मक रूप से colonyCount / (dilutionFraction * platedVolumeMl) से गणना की जाती है।',
        category: 'PAP-AUC',
      },
      {
        key: 'Log10',
        term: 'Log10 रूपांतरण',
        plainSummary: 'एक गणितीय पैमाना जहां +1 का हर चरण दस गुना अधिक बैक्टीरिया दर्शाता है (जैसे 1,000 = 3.0; 1,000,000 = 6.0)।',
        technicalDetail: 'ट्रैपेज़ॉइडल एकीकरण के लिए बड़े मानों को रैखिक अक्ष पर लाता है। शून्य-कॉलोनी प्लेटें प्रोटोकॉल की शून्य-कॉलोनी नीति से नियंत्रित होती हैं।',
        category: 'PAP-AUC',
      },
      {
        key: 'Trapezoidal AUC',
        term: 'ट्रैपेज़ॉइडल नियम एकीकरण',
        plainSummary: 'एक मानक ज्यामितीय विधि जो मापी गई एंटीबायोटिक सांद्रताओं के बीच के हिस्सों को जोड़कर वक्र के नीचे का कुल क्षेत्रफल निकालती है।',
        technicalDetail: 'प्रत्येक आसन्न युग्म (x_i, x_{i+1}) के लिए क्षेत्रफल = ((y_i + y_{i+1}) / 2) * (x_{i+1} - x_i) का योग साझा सांद्रता ग्रिड पर किया जाता है।',
        category: 'PAP-AUC',
      },
      {
        key: 'AUC Ratio',
        term: 'PAP-AUC अनुपात (Test / Mu3)',
        plainSummary: 'परीक्षण आइसोलेट के उत्तरजीविता स्कोर को उसी रन के Mu3 नियंत्रण स्कोर से भाग देना।',
        technicalDetail: 'अनुपात = AUC(Test) / AUC(Mu3)। बिना राउंडिंग त्रुटि के संस्करण-नियंत्रित सीमाओं (डिफ़ॉल्ट 0.90 व 1.30) से तुलना की जाती है।',
        category: 'PAP-AUC',
      },
      {
        key: 'Replicate',
        term: 'प्रायोगिक प्रतिकृति (Replicate: R1, R2, R3)',
        plainSummary: 'गिनती या तनुकरण की गलती पकड़ने और स्थिरता जांचने के लिए एक ही प्लेट माप को एक से अधिक बार दोहराना।',
        technicalDetail: 'एक ही स्ट्रेन व सांद्रता की प्रतिकृतियों को प्रोटोकॉल विधि (अंकगणितीय माध्य या माध्यिका log10 CFU/mL) से जोड़ा जाता है। अधिक अंतर QA चेतावनी देता है।',
        category: 'Quality & Governance',
      },
      {
        key: 'Cold-Chain Excursion',
        term: 'कोल्ड-चेन विचलन (Excursion)',
        plainSummary: 'परिवहन के दौरान सैंपल वाहक का बहुत गर्म या बहुत ठंडा हो जाना, जिससे लैब जांच से पहले बैक्टीरिया प्रभावित हो सकते हैं।',
        technicalDetail: 'यदि तापमान वाहक सीमा (आइस बॉक्स 2–8°C, पोर्टेबल इनक्यूबेटर 20–40°C, एम्बिएंट >30°C) से बाहर हो या मैन्युअल रूप से उल्लंघन चिह्नित हो तो स्वचालित रूप से चिह्नित होता है।',
        category: 'Field & Cold Chain',
      },
      {
        key: 'Separation of Duties',
        term: 'कर्तव्यों का पृथक्करण (स्वतंत्र समीक्षा)',
        plainSummary: 'जो व्यक्ति प्रयोग का डेटा दर्ज और गणना करता है, वही व्यक्ति उसे औपचारिक रूप से अनुमोदित नहीं कर सकता।',
        technicalDetail: 'सर्वर पर लागू: समीक्षक अपने द्वारा गणना किए गए रन अनुमोदित नहीं कर सकते, और प्रशासक कच्ची प्लेट गिनती बदले बिना उपयोगकर्ताओं का प्रबंधन करते हैं।',
        category: 'Quality & Governance',
      },
    ],
  },
  help: {
    badge: 'सरल भाषा मार्गदर्शिका व संदर्भ',
    title: 'सहायता केंद्र',
    subtitle: 'आपकी भूमिका के लिए संक्षिप्त मार्गदर्शिका, लाइव मराठी/हिन्दी/अंग्रेज़ी ऑडियो जांच और लैब शब्दों के सरल अर्थ।',
    restartTourBtn: 'गाइड टूर पुनः शुरू करें',
    quickGuidePrefix: 'त्वरित मार्गदर्शिका:',
    activeRolePill: 'आपकी सक्रिय भूमिका',
    roleGuides: {
      ADMIN: [
        'उपयोगकर्ता खातों, भूमिकाओं, लॉक अनलॉक और निष्क्रिय करने के लिए सेटिंग्स का उपयोग करें।',
        'शासन और अनुपालन सत्यापित करने के लिए ऑडिट लॉग और प्रोटोकॉल सीमा संस्करण देखें।',
        'कच्ची प्लेट गिनती और नैदानिक समीक्षाएं डिज़ाइन के अनुसार प्रशासक खातों से अलग रखी गई हैं।',
      ],
      ANALYST: [
        'डैशबोर्ड से नया प्रयोग बनाएं, प्रयोग स्क्रीन में कॉलोनी गिनती दर्ज करें या CSV अपलोड करें, और PAP-AUC विश्लेषण चलाएं।',
        'अनुपात गणना से पहले हर रन में उसी रन का वैध Mu3 (ATCC 700698) संदर्भ प्रोफ़ाइल होना आवश्यक है।',
        'स्वतंत्र समीक्षक को भेजने से पहले सभी गंभीर (Blocking) QA त्रुटियां ठीक करें।',
      ],
      REVIEWER: [
        'स्वतंत्र अनुमोदन की प्रतीक्षा कर रहे गणना किए गए रन के लिए डैशबोर्ड पर अपनी प्राथमिकता कतार देखें।',
        'रन को Reviewed या Returned चिह्नित करने से पहले प्रयोगशाला QA में वक्र, QA फ्लैग और स्रोत जांचें।',
        'PAP-AUC विश्लेषण में सीमा परिवर्तन के लिए लिखित वैज्ञानिक कारण आवश्यक है और पुराने लॉक रन कभी नहीं बदलते।',
      ],
      AUDITOR: [
        'प्रयोगशाला रन, PHC सैंपल यात्रा और सिस्टम ऑडिट लॉग में आपका कार्यक्षेत्र पूरी तरह केवल-पठनीय (Read-Only) है।',
        'ट्रैसेबिलिटी के लिए प्रयोग स्रोत, प्रोटोकॉल सीमा संशोधन लॉग और फील्ड कोल्ड-चेन साक्ष्य की जांच करें।',
      ],
      LABORATORY_USER: [
        'केवल-पठनीय मोड में प्रयोगशाला प्रयोग, इंटरैक्टिव PAP-AUC वक्र, QA जांच और प्रिंट करने योग्य रिपोर्ट देखें।',
        'विश्लेषक या समीक्षक अनुमतियों के लिए अपने सिस्टम प्रशासक से संपर्क करें।',
      ],
      PHC_COORDINATOR: [
        'अपने PHC डैशबोर्ड पर पंजीकृत, प्रेषण-प्रतीक्षित, मार्गस्थ, प्राप्त और अस्वीकृत सैंपल की निगरानी करें।',
        'रेफरल लैब की ओर सैंपल गतिविधि देखने के लिए PHC नेटवर्क का उपयोग करें (पंजीकृत व डेमो केंद्र स्पष्ट अलग दिखते हैं)।',
        'सैंपल कोड या फील्ड नोट्स में कभी भी रोगी का नाम या फोन नंबर न लिखें।',
      ],
      ASHA_CHW: [
        'फील्ड होम से शुरू करें: एकत्रित स्वैब दर्ज करने और QR कोड दिखाने के लिए नया सैंपल दबाएं।',
        'PHC पर सैंपल सौंपते समय एक-टैप अपडेट के लिए PHC हैंडओवर दबाएं।',
        'नेटवर्क न होने पर सैंपल आपके डिवाइस पर सुरक्षित ऑफ़लाइन सहेजे जाते हैं और ऑनलाइन होते ही अपने आप सिंक हो जाते हैं।',
      ],
    },
    methodTitle: 'PAP-AUC कैसे काम करता है (चरण-दर-चरण)',
    methodSummary: 'सरल सारांश: हम मापते हैं कि उसी दिन चलाए गए Mu3 नियंत्रण स्ट्रेन की तुलना में परीक्षण बैक्टीरिया बढ़ती वैनकोमाइसिन खुराक पर कितना जीवित रहता है।',
    methodBadge: 'संदर्भ पद्धति',
    methodIntro1: 'सामान्य एंटीबायोटिक जांच',
    methodIntro2: 'को छोड़ सकती है क्योंकि केवल कुछ ही कोशिकाएं उच्च वैनकोमाइसिन सांद्रता में जीवित बचती हैं।',
    methodIntro3: 'श्रेणीबद्ध वैनकोमाइसिन एगर प्लेटों पर जीवित गिनती प्लॉट करके और वक्र को एकीकृत करके इसे हल करता है:',
    methodStep1Title: 'कॉलोनी गिनती से CFU/mL:',
    methodStep2Title: 'Log10 और प्रतिकृति एकत्रीकरण:',
    methodStep2Text: 'प्रत्येक गिनती को (प्रोटोकॉल की स्पष्ट शून्य-कॉलोनी नीति अनुसार) log10 में बदला जाता है और प्रतिकृतियों का माध्य या माध्यिका लिया जाता है।',
    methodStep3Title: 'उसी रन के Mu3 से तुलना:',
    methodStep3Part1: 'परीक्षण आइसोलेट के ट्रैपेज़ॉइडल AUC को उसी रन के',
    methodStep3Part2: 'AUC से भाग देकर',
    methodStep3Part3: 'निकाला जाता है।',
    methodStep4Title: 'संस्करणित वर्गीकरण सीमाएं (Wootton et al., 2001 / ICMR):',
    methodStep4Text: 'अनुपात < 0.90 = hVISA सीमा से नीचे; 0.90 से 1.30 (सहित) = hVISA के अनुरूप; > 1.30 = VISA / विशेषज्ञ समीक्षा श्रेणी।',
    safetyTitle: 'महत्वपूर्ण सुरक्षा और कार्यक्षेत्र सीमा',
    safetySummary: 'सूक्ष्मवेध एक अनुसंधान और प्रयोगशाला वर्कफ़्लो प्लेटफ़ॉर्म है — यह स्वतंत्र नैदानिक निदान उपकरण नहीं है।',
    safetyBadge: 'अनिवार्य सूचना',
    safetyPoint1: 'PAP-AUC अनुपातों के लिए योग्य सूक्ष्मजीव विज्ञान निरीक्षण आवश्यक है; यह अकेले रोगी की एंटीबायोटिक चिकित्सा तय या बदल नहीं सकता।',
    safetyPoint2Part1: 'जो रिकॉर्ड',
    safetyPoint2Part2: 'चिह्नित हैं वे केवल उदाहरण हैं। जो कोल्ड-चेन संकेतक',
    safetyPoint2Part3: 'चिह्नित हैं वे मानवीय पुष्टि हैं, लाइव IoT सेंसर रीडिंग नहीं।',
    glossaryTitle: 'वैज्ञानिक और फील्ड शब्दावली',
    searchPlaceholder: 'शब्द खोजें (जैसे hVISA, Mu3, CFU/mL, कोल्ड-चेन)...',
    filterAll: 'सभी',
  },
  audioTester: {
    title: 'मराठी, हिन्दी और अंग्रेज़ी ऑडियो डायग्नोस्टिक्स',
    subtitle: 'प्रत्येक भाषा का ध्वनि परीक्षण अलग-अलग करें। मराठी (mr-IN) कभी भी चुपचाप हिन्दी या अंग्रेज़ी पर नहीं जाती।',
    rescanBtn: (n) => `आवाज़ें पुनः स्कैन करें (${n})`,
    recordedPlayingTitle: (loc) => `रिकॉर्डेड मराठी ऑडियो चल रहा है (${loc})`,
    nativePlayingTitle: (loc) => `ब्राउज़र की स्थानीय आवाज़ चल रही है (${loc})`,
    recordedDetail: (p) => `स्रोत: सत्यापित रिकॉर्डेड ऑडियो फ़ाइल ${p}`,
    nativeDetail: (v) => `स्रोत: Web SpeechSynthesis — ${v}`,
    unavailableTitle: (l) => `${l} प्लेबैक अनुपलब्ध`,
    notAvailableTitle: (l) => `इस डिवाइस पर ${l} ऑडियो उपलब्ध नहीं है`,
    recordedReady: 'रिकॉर्डेड ऑडियो तैयार',
    nativeVoicePrefix: 'स्थानीय आवाज़:',
    noVoiceInstalled: (loc) => `${loc} आवाज़ इंस्टॉल नहीं है`,
    stopPlayback: 'ऑडियो रोकें',
    testBtn: (l) => `${l} जांचें`,
    testVerifyErrBtn: (l) => `${l} जांचें (त्रुटि सत्यापित करें)`,
    fallbackTitle: (n) => `आवश्यक रिकॉर्डेड मराठी ऑडियो फ़ाइलें (${n}/5 उपलब्ध)`,
    verifiedHint: 'HTTP Content-Type: audio/* द्वारा सत्यापित',
    colAssetPath: 'अपेक्षित फ़ाइल पथ',
    colPurpose: 'निर्देश का उद्देश्य',
    colStatus: 'स्थिति',
    verifiedBadge: 'सत्यापित ऑडियो',
    missingBadge: 'फ़ाइल अनुपलब्ध',
    langLabels: {
      mr: 'मराठी (Marathi)',
      hi: 'हिन्दी (Hindi)',
      en: 'अंग्रेज़ी (English)',
    },
    assetDescriptions: {
      asha_sample_registration: 'आशा सैंपल पंजीकरण के लिए चरण-दर-चरण मराठी ध्वनि निर्देश',
      asha_phc_handover: 'PHC सैंपल हैंडओवर और कूरियर प्रेषण के लिए मराठी ध्वनि निर्देश',
      antibiotic_completion: 'मराठी सामुदायिक जागरूकता कार्ड: एंटीबायोटिक कोर्स पूरा करें',
      cold_chain_storage: 'मराठी सामुदायिक जागरूकता कार्ड: सैंपल आइस बॉक्स में ठंडा रखें',
      sample_privacy: 'मराठी सामुदायिक जागरूकता कार्ड: अनाम सैंपल गोपनीयता सूचना',
    },
  },
  auditLogs: {
    badge: 'अपरिवर्तनीय अनुपालन श्रृंखला',
    title: 'सिस्टम ऑडिट लॉग',
    subtitle: 'लॉगिन घटनाओं, PAP-AUC गणनाओं, प्रोटोकॉल सीमा संशोधनों, स्वतंत्र समीक्षाओं और सैंपल हैंडऑफ का सर्वर-पक्ष अपरिवर्तनीय रिकॉर्ड।',
    demoScopeNotice: 'केवल पृथक कृत्रिम प्रदर्शन ऑडिट घटनाएं दिख रही हैं। वास्तविक उपयोगकर्ता रिकॉर्ड पूरी तरह अलग हैं।',
    workspaceScopeNotice: 'कार्यक्षेत्र ऑडिट इतिहास दिख रहा है। वेब इंटरफ़ेस से ऑडिट प्रविष्टियां संपादित या हटाई नहीं जा सकतीं।',
    searchPlaceholder: 'अभिनेता, रन आईडी, क्रिया या सारांश से फ़िल्टर करें...',
    allActionsOption: (n) => `सभी क्रियाएं (${n})`,
    matchingCount: (n) => `${n} मेल खाने वाली घटना(एं)`,
    loadingText: 'ऑडिट घटनाएं लोड हो रही हैं...',
    emptyText: 'चयनित फ़िल्टर से कोई ऑडिट घटना मेल नहीं खाती।',
    colTimestamp: 'समय-चिह्न',
    colActorRole: 'अभिनेता व भूमिका',
    colRun: 'रन आईडी',
    colActor: 'अभिनेता',
    colRole: 'भूमिका',
    colAction: 'क्रिया',
    colSummary: 'सारांश',
    colDetails: 'विवरण',
    colSnapshotDiff: 'स्नैपशॉट अंतर',
    globalScope: 'वैश्विक',
    runPrefix: 'रन:',
    hidePayload: 'पेलोड छिपाएं',
    hideDiff: 'अंतर छिपाएं',
    inspectPayload: 'जांचें',
    snapshotHeading: 'ऑडिट स्नैपशॉट डेटा',
    filterAria: 'क्रिया प्रकार से फ़िल्टर करें',
  },
  phcDashboard: {
    badge: 'PHC समन्वयक डैशबोर्ड',
    welcomePrefix: 'स्वागत है,',
    subtitle: 'पंजीकृत PHC सैंपल, लंबित प्रेषण, कोल्ड-चेन अलर्ट और लैब हैंडऑफ ट्रैक करें।',
    btnManageSamples: 'सैंपल पंजीकरण / प्रबंधन',
    btnClustersCamps: 'क्लस्टर और शिविर',
    kpiRegistered: 'पंजीकृत सैंपल',
    kpiPendingDispatch: 'प्रेषण लंबित',
    kpiInTransit: 'मार्ग में (In Transit)',
    kpiReceivedLab: 'लैब में प्राप्त',
    kpiRejected: 'अस्वीकृत सैंपल',
    kpiColdAlerts: 'कोल्ड-चेन अलर्ट',
    lookupPlaceholder: 'अधिकृत सैंपल यात्रा देखने के लिए QR टोकन स्कैन करें या Sample ID दर्ज करें...',
    searchingBtn: 'खोज रहा है...',
    trackSampleBtn: 'सैंपल ट्रैक करें',
    pendingActionsTitle: 'लंबित PHC कार्य',
    pendingActionsSub: 'प्रेषण की प्रतीक्षा कर रहे सैंपल, कोल्ड-चेन फॉलो-अप, अस्वीकृत सैंपल और आगामी शिविर।',
    awaitingDispatchHeading: (n) => `PHC से प्रेषण की प्रतीक्षा (${n})`,
    noPendingDispatch: 'प्रेषण के लिए PHC में कोई सैंपल प्रतीक्षारत नहीं है।',
    stageLabel: 'चरण:',
    chwLabel: 'CHW:',
    updatingBtn: 'अपडेट हो रहा है...',
    markDispatchedBtn: 'प्रेषित चिह्नित करें',
    qrJourneyBtn: 'QR व यात्रा',
    coldAlertsHeading: (n) => `कोल्ड-चेन अलर्ट, अनुपस्थित साक्ष्य व अस्वीकृतियां (${n})`,
    noColdAlerts: 'कोई कोल्ड-चेन अलर्ट, अनुपस्थित तापमान साक्ष्य या अस्वीकृत सैंपल नहीं।',
    rejectedTag: 'अस्वीकृत',
    campsHeading: (n) => `निर्धारित / सक्रिय मोबाइल शिविर (${n})`,
    manageCampsBtn: 'शिविर प्रबंधन',
    noUpcomingCamps: 'कोई आगामी मोबाइल आउटरीच शिविर निर्धारित नहीं है।',
    leadLabel: 'प्रमुख:',
    estHouseholds: (n) => `अनुमानित ${n} घर`,
    recentActivityTitle: 'हाल की सैंपल गतिविधि',
    recentActivitySub: 'आपके PHC में नवीनतम समय-चिह्नित हैंडऑफ और प्रयोगशाला स्थिति अपडेट।',
    loadingActivity: 'गतिविधि लोड हो रही है...',
    noActivityYet: 'अभी तक कोई सैंपल यात्रा घटना दर्ज नहीं है।',
    byLabel: 'द्वारा',
    dispatchedNotice: (c) => `सैंपल ${c} को प्रेषित चिह्नित किया गया।`,
  },
  ashaField: {
    taskListAria: 'आशा फील्ड कार्य',
    onlineBtn: 'ऑनलाइन (ऑफ़लाइन जांचने के लिए दबाएं)',
    offlineBtn: 'ऑफ़लाइन मोड सक्रिय',
    activeAudioSource: 'सक्रिय ऑडियो स्रोत:',
    recordedAudioSource: 'रिकॉर्डेड ऑडियो',
    nativeVoiceSource: 'ब्राउज़र आवाज़',
    tabRegisterTitle: '1. नया सैंपल',
    tabRegisterSub: 'दर्ज करें व QR कोड पाएं',
    tabHandoverTitle: (n) => `2. PHC हैंडओवर (${n})`,
    tabHandoverSub: 'PHC में जमा पुष्टि करें',
    tabTrackTitle: (n) => `3. स्थिति ट्रैक करें (${n})`,
    tabTrackSub: 'QR स्कैन या प्रगति जांचें',
    tabOfflineTitle: (n) => `4. ऑफ़लाइन कतार (${n})`,
    tabOfflineSub: (b) => `डिवाइस पर सहेजे गए (${b})`,
    formTitle: 'एकत्रित सैंपल दर्ज करें',
    formSub: 'केवल अनाम सैंपल आईडी और गांव का नाम लिखें — कभी रोगी का नाम या मोबाइल नंबर न लिखें।',
    sampleIdLabel: 'सैंपल आईडी (लेबल कोड)',
    newIdBtn: 'नया कोड',
    newIdTitle: 'नया कोड बनाएं',
    phcLabel: 'प्राथमिक स्वास्थ्य केंद्र (PHC)',
    villageLabel: 'गांव / पाड़ा नाम',
    villagePlaceholder: 'उदाहरण: लाहेरी पाड़ा',
    sampleTypeLabel: 'सैंपल किस प्रकार का है? (एक चुनें)',
    sampleTypes: [
      { value: 'Wound swab', label: 'घाव स्वैब (Wound swab)' },
      { value: 'Pus / abscess', label: 'मवाद / फोड़ा (Pus)' },
      { value: 'Sputum', label: 'बलगम (Sputum)' },
      { value: 'Blood sample', label: 'रक्त सैंपल (Blood)' },
    ],
    coldBoxTitle: 'कोल्ड-बॉक्स जांच (मैन्युअल निगरानी — कोई लाइव सेंसर नहीं)',
    coldBoxOptions: {
      MANUAL_CONFIRMATION: 'आइस पैक ठंडा व सील बंद (मैन्युअल ठीक)',
      MISSING_EVIDENCE: 'थर्मामीटर नहीं / तापमान अज्ञात',
      TEMPERATURE_EXCURSION: 'बर्फ पिघली / बॉक्स गर्म (अलर्ट)',
    },
    carrierBoxLabel: 'वाहक बॉक्स',
    carrierOptions: {
      ICE_BOX_2_8C: 'वैक्सीन / आइस बॉक्स (2–8 °C)',
      PORTABLE_INCUBATOR: 'पोर्टेबल वाहक',
      AMBIENT_CARRIER: 'सामान्य तापमान वाहक',
    },
    tempInputLabel: 'थर्मामीटर तापमान (°C, वैकल्पिक)',
    tempPlaceholder: 'उपलब्ध न हो तो खाली छोड़ें',
    noteLabel: 'संक्षिप्त फील्ड नोट (वैकल्पिक — रोगी का नाम नहीं)',
    notePlaceholder: 'उदाहरण: सुबह गृह भेंट के दौरान एकत्रित, दो आइस पैक के साथ सील',
    submitOfflineBtn: 'इस डिवाइस पर ऑफ़लाइन सहेजें',
    submitSavingBtn: 'सैंपल सहेजा जा रहा है...',
    submitOnlineBtn: 'सैंपल सहेजें और QR लेबल दिखाएं',
    handoverTitle: 'PHC हैंडओवर चेकलिस्ट',
    handoverSub: 'जब आप सैंपल प्राथमिक स्वास्थ्य केंद्र में जमा करें या परिवहन कूरियर को दें तो नीचे बटन दबाएं।',
    handoverEmptyTitle: 'सभी एकत्रित सैंपल सौंप दिए गए!',
    handoverEmptySub: 'नया सैंपल दर्ज करें या लैब भेजे गए सैंपल देखने के लिए स्थिति ट्रैक करें।',
    handedOverPhcBtn: 'PHC में सौंपा गया',
    sentToCourierBtn: 'लैब कूरियर को भेजा गया',
    showQrBtn: 'QR दिखाएं',
    trackPlaceholder: 'Sample ID लिखें या QR कोड स्कैन करें...',
    findingBtn: 'खोज रहा है...',
    findSampleBtn: 'सैंपल खोजें',
    qrStepsBtn: 'QR व चरण',
    progressSteps: ['एकत्रित', 'PHC पर', 'मार्ग में', 'लैब में', 'पूर्ण'],
    plainStatus: {
      collected: 'एकत्रित — PHC के लिए तैयार',
      atPhc: 'PHC पर — भेजने के लिए तैयार',
      inTransit: 'लैब के रास्ते में',
      receivedLab: 'लैब में प्राप्त',
      completed: 'जांच पूर्ण',
      rejected: 'अस्वीकृत — PHC से संपर्क करें',
    },
    offlineTitle: (n) => `इस डिवाइस पर ऑफ़लाइन सहेजे गए (${n})`,
    offlineSub: (b) => `ब्राउज़र ${b} में संग्रहीत। नेटवर्क आते ही सैंपल स्वचालित रूप से सिंक होंगे।`,
    syncingBtn: 'सिंक हो रहा है...',
    syncNowBtn: 'अभी सिंक करें',
    offlineEmpty: 'कोई प्रतीक्षारत ऑफ़लाइन सैंपल नहीं — डिवाइस का सारा डेटा सिंक हो चुका है।',
    keepServerBtn: 'सर्वर रिकॉर्ड रखें',
    renameRetryBtn: 'नाम बदलकर पुनः प्रयास करें',
    missingRequiredError: 'कृपया Sample ID, गांव / पाड़ा का नाम और PHC केंद्र दर्ज करें।',
    savedOfflineNotice: (c) => `${c} इस डिवाइस पर ऑफ़लाइन सहेजा गया। ऑनलाइन होते ही यह सिंक हो जाएगा।`,
    registeredOnlineNotice: (c, qr) => `सैंपल ${c} पंजीकृत! QR कोड ${qr} तैयार है।`,
    markedPhcNotice: (c) => `${c} को PHC में सौंपा गया चिह्नित किया गया।`,
    markedDispatchedNotice: (c) => `${c} को लैब के लिए प्रेषित चिह्नित किया गया।`,
  },
  dashboard: {
    roleSubtitleMap: {
      ADMIN: {
        badge: 'प्रशासक कंसोल',
        desc: 'उपयोगकर्ता खातों, भूमिकाओं, प्रोटोकॉल संस्करणों और ऑडिट लॉग का प्रबंधन करें। लैब प्लेट गिनती व समीक्षा अलग रहती है।',
      },
      ANALYST: {
        badge: 'शोध विश्लेषक कार्यक्षेत्र',
        desc: 'रन बनाएं, प्लेट गिनती दर्ज या आयात करें, QA फ्लैग हल करें और PAP-AUC गणना चलाएं।',
      },
      REVIEWER: {
        badge: 'समीक्षक अनुमोदन डेस्क',
        desc: 'गणना किए गए रन की स्वतंत्र समीक्षा करें, QA चेतावनियां स्वीकार करें और प्रोटोकॉल सीमाएं प्रबंधित करें।',
      },
      AUDITOR: {
        badge: 'ऑडिटर अनुपालन दृश्य (केवल पठनीय)',
        desc: 'बिना संपादन अधिकार के ऑडिट इतिहास, प्रोटोकॉल बदलाव, प्रयोग स्रोत और कोल्ड-चेन रिकॉर्ड सत्यापित करें।',
      },
      LABORATORY_USER: {
        badge: 'प्रयोगशाला मॉनिटर (केवल पठनीय)',
        desc: 'PAP-AUC वक्र, QA स्थिति और निर्यात रिपोर्ट देखें। विश्लेषक या समीक्षक अधिकार के लिए प्रशासक से संपर्क करें।',
      },
      PHC_COORDINATOR: {
        badge: 'PHC समन्वयक डैशबोर्ड',
        desc: 'प्राथमिक स्वास्थ्य केंद्र सैंपल, प्रेषण और कोल्ड-चेन अलर्ट ट्रैक करें।',
      },
      ASHA_CHW: {
        badge: 'आशा / CHW फील्ड होम',
        desc: 'गांव के सैंपल दर्ज करें, PHC हैंडओवर की पुष्टि करें और ऑफ़लाइन प्रविष्टियां सहेजें।',
      },
    },
    workspaceSuffix: 'कार्यक्षेत्र',
    adminKpis: [
      'सक्रिय गैर-डेमो खाते',
      'लॉक / निष्क्रिय खाते',
      'प्रोटोकॉल सीमा संशोधन',
      'कुल दर्ज ऑडिट घटनाएं',
    ],
    reviewerKpis: [
      'समीक्षा के लिए प्रतीक्षित रन',
      'अस्वीकृत QA चेतावनियां',
      'समीक्षित व लॉक रन',
      'संस्करणित प्रोटोकॉल प्रोफ़ाइल',
    ],
    auditorKpis: [
      'दायरे में ऑडिट घटनाएं',
      'सीमा शासन परिवर्तन',
      'समीक्षित / कुल प्रयोग',
      'फील्ड कोल्ड-चेन अनुपालन अलर्ट',
    ],
    labUserKpis: [
      'दृश्य प्रयोगशाला प्रयोग',
      'गणना किए गए PAP-AUC रन',
      'समीक्षक-अनुमोदित रन',
      'अवरोधक QA वाले रन',
    ],
    analystDraftKpi: 'ड्राफ़्ट / गणना आवश्यक',
    rbacDistTitle: 'RBAC उपयोगकर्ता वितरण (गैर-डेमो खाते)',
    openUserAdminLink: 'उपयोगकर्ता व भूमिका प्रबंधन खोलें →',
    readOnlyLabPrefix: 'केवल-पठनीय प्रयोगशाला पहुंच:',
    readOnlyLabBody: 'आप PAP-AUC प्रयोग, उत्तरजीविता वक्र, QA स्थिति और रिपोर्ट देख सकते हैं। रन बनाना, गिनती बदलना, समीक्षा करना, ऑडिट लॉग और फील्ड मॉड्यूल अधिकृत भूमिकाओं तक सीमित हैं।',
    networkSnapTitle: 'PHC व लैब नेटवर्क सारांश:',
    registeredFacilitiesChip: 'पंजीकृत केंद्र',
    syntheticDemoChip: 'कृत्रिम डेमो',
    inTransitChip: 'मार्ग में',
    receivedLabChip: 'लैब में प्राप्त',
    rejectedChip: 'अस्वीकृत',
    openOperationalNetworkLink: 'परिचालन नेटवर्क खोलें →',
    recentAuditTitle: 'हालिया अपरिवर्तनीय ऑडिट घटनाएं',
    recentAuditSub: 'नवीनतम सत्यापित सुरक्षा, प्रोटोकॉल सीमा, समीक्षा और फील्ड ट्रैसेबिलिटी क्रियाएं।',
    fullAuditTrailLink: 'पूर्ण ऑडिट ट्रेल',
    noAuditEvents: 'अभी तक कोई ऑडिट घटना दर्ज नहीं है।',
    colTimestamp: 'समय-चिह्न',
    colActorRole: 'अभिनेता व भूमिका',
    colAction: 'क्रिया',
    colSummary: 'सारांश',
    reviewQueueTitle: (n) => `स्वतंत्र समीक्षा कतार (${n})`,
    reviewQueueSub: 'अनुमोदन की प्रतीक्षा कर रहे गणना किए गए रन। आप अपने द्वारा गणना किए गए रन को अनुमोदित नहीं कर सकते।',
    noReviewQueue: 'अभी समीक्षा के लिए कोई गणना किया गया रन प्रतीक्षारत नहीं है।',
    anotherReviewerBadge: 'अन्य समीक्षक आवश्यक',
    readySignOffBadge: 'अनुमोदन के लिए तैयार',
    analystPrefix: 'विश्लेषक:',
    datePrefix: 'दिनांक:',
    isolatesUnit: 'परीक्षण आइसोलेट',
    inspectQaBtn: 'QA जांचें',
    reviewApproveBtn: 'समीक्षा व अनुमोदन',
    curvesBtn: 'वक्र',
    activeProtocolsTitle: (n) => `सक्रिय प्रोटोकॉल सीमाएं (${n})`,
    activeProtocolsSub: 'सीमा संपादन के लिए लिखित कारण आवश्यक है और यह लॉक किए गए पुराने रन नहीं बदलता।',
    configureLink: 'कॉन्फ़िगर करें →',
    zeroPolicyPrefix: 'शून्य नीति:',
    gridPrefix: 'ग्रिड:',
    benchWorkTitle: (n) => `कार्रवाई योग्य कार्य (${n})`,
    benchWorkSub: 'ड्राफ़्ट/अमान्य स्थिति में या QA त्रुटियों से अवरुद्ध रन।',
    criticalQaTag: 'गंभीर QA',
    fixQaBtn: 'QA त्रुटियां ठीक करें',
    enterCountsBtn: 'गिनती दर्ज करें',
    adminRegisterTitle: (n) => `प्रयोगशाला प्रयोग रजिस्टर (${n} रन)`,
    adminRegisterSummary: 'प्रशासक कच्ची गिनती बदले बिना खातों, प्रोटोकॉल और ऑडिट लॉग का प्रबंधन करते हैं। केवल-पठनीय मोड में देखने के लिए खोलें।',
    readOnlyBadge: 'केवल पठनीय',
    colInspect: 'जांचें',
    viewReportBtn: 'रिपोर्ट देखें',
    auditorRegisterTitle: 'प्रयोग स्रोत व अनुपालन रजिस्टर (केवल पठनीय)',
    labUserRegisterTitle: 'प्रयोगशाला PAP-AUC रन (केवल पठनीय)',
    noExperimentsYet: 'अभी तक कोई प्रयोग दर्ज नहीं है।',
    samplePrefix: 'सैंपल:',
    quickActionsPermittedPrefix: 'अनुमत कार्य:',
    manageUsersBtn: 'उपयोगकर्ता व भूमिकाएं प्रबंधित करें',
    openQaApprovalBtn: 'QA व अनुमोदन कतार खोलें',
    papProtocolsBtn: 'PAP-AUC व प्रोटोकॉल सीमाएं',
    reportsAuditBtn: 'रिपोर्ट व ऑडिट इतिहास',
    phcLabNetworkBtn: 'PHC व लैब परिचालन नेटवर्क',
    codedSampleLabel: 'कोडेड सैंपल आईडी (अद्वितीय, अनाम)',
    codedSamplePlaceholder: 'जैसे SMP-WARDHA-2026-014',
    sampleTypeLabel: 'सैंपल प्रकार',
    sampleTypePlaceholder: 'जैसे रक्त कल्चर / घाव स्वैब',
    collectionLocationLabel: 'संग्रह स्थान',
    collectionLocationPlaceholder: 'जैसे गढ़चिरौली ब्लॉक / वर्धा जिला',
    facilityLabel: 'संबद्ध PHC या प्रयोगशाला',
    facilityPlaceholder: 'जैसे जिला रेफरल माइक्रोबायोलॉजी लैब',
    responsiblePersonLabel: 'जिम्मेदार व्यक्ति',
    responsiblePersonPlaceholder: 'मुख्य विश्लेषक या माइक्रोबायोलॉजिस्ट',
    demoIsolationNote: 'नियंत्रित डेमो मोड: सभी बनाए गए रन पूरी तरह कृत्रिम डेमो डेटा के रूप में अलग रखे जाते हैं',
    markDemoNote: 'इस रन को कृत्रिम / प्रदर्शन डेटा के रूप में चिह्नित करें',
  },
  charts: {
    loadingAnalytics: 'विज़ुअल एनालिटिक्स लोड हो रहा है...',
    labWorkflowTitle: 'प्रयोग कार्यप्रवाह व QA वितरण',
    labWorkflowSub: (n) => `वर्तमान दायरे में ${n} प्रयोग(ओं) की वास्तविक स्थिति गिनती।`,
    labEmptyState: 'अभी तक कोई प्रयोग दर्ज नहीं है। चार्ट देखने के लिए नया प्रयोग बनाएं या डेमो रन लोड करें।',
    processingPipeline: 'प्रसंस्करण व समीक्षा पाइपलाइन',
    qaValidationStatus: 'रन में QA सत्यापन स्थिति',
    workflowLabels: {
      reviewed: 'समीक्षित',
      calculated: 'समीक्षा लंबित',
      validated: 'सत्यापित',
      draft: 'ड्राफ़्ट',
      invalidated: 'अमान्य',
    },
    qaLabels: {
      clear: 'QA स्पष्ट',
      warningOnly: 'केवल चेतावनियां',
      critical: 'गंभीर अवरोधक',
    },
    labActivityTitle: 'प्रयोग दिनांक अनुसार लैब गतिविधि',
    labActivitySub: 'वास्तविक दिनांक के अनुसार दर्ज रन (कुल बनाम समीक्षक-अनुमोदित)।',
    labActivityEmpty: 'प्रयोगशाला गतिविधि समयरेखा बनाने के लिए पर्याप्त डेटा नहीं है।',
    legendTotalRuns: 'कुल रन',
    legendReviewed: 'समीक्षित',
    singleDateNote: (d) => `एकल सक्रिय दिनांक (${d}) दिख रहा है`,
    phcDistTitle: 'सैंपल स्थिति व आवाजाही वितरण',
    phcDistSub: (n) => `${n} पंजीकृत फील्ड सैंपल में लाइव चरण गिनती।`,
    phcNoSamples: 'अभी तक कोई फील्ड सैंपल पंजीकृत नहीं है।',
    phcColdTitle: 'कोल्ड-चेन साक्ष्य विवरण',
    phcColdSub: 'मैन्युअल पुष्टि को लॉगर रीडिंग और तापमान विचलन से अलग दिखाता है।',
    phcNoCold: 'अभी तक कोई कोल्ड-चेन साक्ष्य रिकॉर्ड नहीं है।',
    phcStages: {
      pending: 'प्रेषण लंबित (PHC)',
      inTransit: 'लैब के रास्ते में',
      received: 'लैब में प्राप्त / स्वीकृत',
      processing: 'प्रसंस्करण शुरू',
      completed: 'विश्लेषण पूर्ण',
      rejected: 'अस्वीकृत सैंपल',
    },
    coldEvidence: {
      manual: 'मैन्युअल पुष्टि (बिना सेंसर)',
      sensor: 'सेंसर / लॉगर रिकॉर्डेड',
      missing: 'तापमान साक्ष्य अनुपस्थित',
      excursion: 'तापमान विचलन (Excursion)',
    },
  },
  network: {
    title: 'PHC व रेफरल प्रयोगशाला परिचालन नेटवर्क',
    subtitle: 'पंजीकृत प्राथमिक स्वास्थ्य केंद्रों से रेफरल लैब तक लाइव सैंपल आवाजाही — उपयोगकर्ता-पंजीकृत केंद्रों को कृत्रिम डेमो से अलग दिखाते हुए।',
    filterAll: (n) => `सभी (${n})`,
    filterRegistered: (n) => `पंजीकृत (${n})`,
    filterDemo: (n) => `कृत्रिम डेमो (${n})`,
    scopeTitle: 'निर्देशिका दायरा:',
    scopePart1: 'केवल इस सूक्ष्मवेध डेटाबेस में सहेजे गए केंद्र दिखाए जाते हैं। चिह्नित प्रविष्टियां',
    scopePart2: 'केवल उदाहरण हैं — लाइव सरकारी या भागीदार लैब एकीकरण नहीं।',
    emptyRegisteredTitle: 'अभी तक कोई सत्यापित उपयोगकर्ता-पंजीकृत PHC या लैब केंद्र दर्ज नहीं है।',
    emptyRegisteredSub: 'PHC समन्वयक या प्रशासक फील्ड संचालन → क्लस्टर व शिविर में वास्तविक PHC क्लस्टर दर्ज कर सकते हैं।',
    emptyAll: 'वर्तमान कार्यक्षेत्र में कोई नेटवर्क नोड उपलब्ध नहीं है।',
    colPhcUnit: 'PHC / फील्ड संग्रह इकाई',
    colSampleMovement: 'सैंपल आवाजाही व लंबित कतार',
    colReferralLab: 'रेफरल लैब लक्ष्य व प्रसंस्करण',
    pendingDispatchLabel: 'प्रेषण लंबित:',
    inTransitLabel: 'मार्ग में:',
    coldAlertSuffix: 'कोल्ड अलर्ट',
    atLabLabel: 'लैब में:',
    processingLabel: 'प्रक्रिया:',
    doneLabel: 'पूर्ण:',
    rejectedLabel: 'अस्वीकृत:',
    drilldownTitle: (name, n) => `${name} के सैंपल (${n})`,
    drilldownSub: (lab) => `रेफरल लक्ष्य: ${lab} · पूरा QR व 9-चरणीय यात्रा समयरेखा देखने के लिए किसी भी सैंपल पर क्लिक करें।`,
    closeDrilldown: 'विवरण बंद करें',
    drilldownEmpty: 'इस PHC क्लस्टर के लिए अभी कोई फील्ड सैंपल दर्ज नहीं है।',
    colSampleVillage: 'सैंपल आईडी व गांव',
    colCurrentStage: 'वर्तमान चरण',
    colColdEvidence: 'कोल्ड-चेन साक्ष्य',
    colJourney: 'यात्रा',
    labSummaryHeading: (n) => `स्थानीय रिकॉर्ड में संदर्भित रेफरल प्रयोगशालाएं (${n})`,
    linkedPhcs: 'जुड़े PHC:',
    labReferenceStatus: 'स्थिति: पोर्टल संदर्भ लक्ष्य (कोई बाहरी HL7/LIS एकीकरण सक्रिय नहीं)',
  },
  sampleJourney: {
    stages: {
      SAMPLE_COLLECTED: { label: '1. सैंपल एकत्रित', shortLabel: 'एकत्रित' },
      REGISTERED_AT_PHC: { label: '2. PHC में पंजीकृत', shortLabel: 'PHC पंजी.' },
      PREPARED_FOR_DISPATCH: { label: '3. प्रेषण के लिए तैयार', shortLabel: 'तैयार' },
      DISPATCHED: { label: '4. सैंपल प्रेषित', shortLabel: 'प्रेषित' },
      IN_TRANSIT: { label: '5. सैंपल मार्ग में', shortLabel: 'मार्ग में' },
      RECEIVED_AT_LAB: { label: '6. प्रयोगशाला द्वारा प्राप्त', shortLabel: 'लैब में' },
      SAMPLE_ACCEPTED: { label: '7a. सैंपल स्वीकृत', shortLabel: 'स्वीकृत' },
      SAMPLE_REJECTED: { label: '7b. सैंपल अस्वीकृत', shortLabel: 'अस्वीकृत' },
      PROCESSING_STARTED: { label: '8. प्रसंस्करण शुरू', shortLabel: 'प्रक्रिया में' },
      ANALYSIS_COMPLETED: { label: '9. विश्लेषण पूर्ण', shortLabel: 'पूर्ण' },
    },
    evidenceBadges: {
      excursion: 'तापमान विचलन / उल्लंघन',
      sensor: 'सेंसर रिकॉर्डेड',
      missing: 'तापमान साक्ष्य अनुपस्थित',
      manual: 'केवल मैन्युअल पुष्टि',
      noSensor: '(बिना सेंसर)',
      typedSuffix: 'दर्ज',
      loggerFallback: 'लॉगर',
    },
    modalTitle: 'सैंपल यात्रा और QR ट्रैसेबिलिटी',
    currentStageLabel: 'वर्तमान चरण:',
    closeAria: 'सैंपल यात्रा बंद करें',
    nonPiiQrTitle: 'गैर-PII QR सैंपल पहचानकर्ता',
    nonPiiQrDesc: 'इसमें केवल अनाम सैंपल कोड होता है। यात्रा देखने के लिए लॉगिन आवश्यक है; कोई निजी रोगी डेटा उजागर नहीं होता।',
    copiedBtn: 'कॉपी हुआ',
    copyCodeBtn: 'कोड कॉपी करें',
    printLabelBtn: 'लेबल प्रिंट करें',
    coldChainStatusTitle: 'कोल्ड-चेन साक्ष्य स्थिति',
    carrierMethodLabel: 'वाहक विधि',
    transitDurationLabel: 'पारगमन अवधि',
    linkedRunLabel: 'संबद्ध लैब रन',
    notLinkedYet: 'अभी जुड़ा नहीं है',
    monitoringTransparencyTitle: 'निगरानी पारदर्शिता:',
    monitoringTransparencyBody: 'मैन्युअल पुष्टि चेकबॉक्स को कभी लाइव सेंसर रीडिंग नहीं माना जाता। सेंसर-सत्यापित स्थिति के लिए तापमान (°C) और लॉगर/सेंसर डिवाइस आईडी दोनों आवश्यक हैं।',
    progressTitle: 'सैंपल यात्रा प्रगति',
    recordNextTitle: 'अगला सैंपल यात्रा चरण दर्ज करें',
    stageFieldLabel: 'यात्रा चरण',
    locationFieldLabel: 'स्थान / केंद्र',
    locationPlaceholder: 'PHC / पारगमन बिंदु / लैब बेंच',
    coldEvidenceFieldLabel: 'कोल्ड-चेन साक्ष्य',
    coldEvidenceOptions: {
      MANUAL_CONFIRMATION: 'मैन्युअल पुष्टि (बिना सेंसर)',
      SENSOR_RECORDED: 'सेंसर / डेटा-लॉगर रीडिंग',
      MISSING_EVIDENCE: 'तापमान साक्ष्य अनुपस्थित',
      TEMPERATURE_EXCURSION: 'तापमान विचलन / उल्लंघन',
    },
    tempFieldLabel: 'दर्ज तापमान (°C, वैकल्पिक)',
    sensorIdFieldLabel: 'सेंसर / लॉगर आईडी (केवल वास्तविक सेंसर होने पर)',
    sensorIdPlaceholder: 'मैन्युअल होने पर खाली छोड़ें',
    notesFieldLabel: 'घटना टिप्पणी',
    notesPlaceholder: 'सील जांच, नमूना गुणवत्ता, हैंडऑफ विवरण',
    recordingBtn: 'दर्ज हो रहा है...',
    recordEventBtn: 'यात्रा घटना दर्ज करें',
    timelineHeading: (n) => `दर्ज सैंपल यात्रा समयरेखा (${n} घटनाएं)`,
    byPrefix: 'द्वारा:',
  },
  scientificQuality: {
    title: 'वैज्ञानिक गुणवत्ता और पुनरुत्पादनीयता मूल्यांकन',
    subtitle: 'रन अवलोकन, QA फ्लैग, संदर्भ पहचान, प्रोटोकॉल कॉन्फ़िगरेशन और स्रोत से प्राप्त पांच नियतात्मक ऑडिट स्तंभ।',
    pillarsPassing: (p, f) => `${p}/5 स्तंभ उत्तीर्ण${f > 0 ? ` · ${f} विफल` : ''}`,
    statusLabels: { PASS: 'उत्तीर्ण', FAIL: 'विफल', ATTENTION: 'जांचें' },
    footerNote: 'केवल नियतात्मक गुणवत्ता मानदंड — कोई कृत्रिम नैदानिक विश्वास प्रतिशत उत्पन्न नहीं किया जाता।',
    pillars: {
      completeness: 'डेटा पूर्णता',
      qa: 'QA सत्यापन',
      reference: 'संदर्भ वैधता',
      protocol: 'प्रोटोकॉल वैधता',
      reproducibility: 'पुनरुत्पादनीयता',
    },
    reviewedLocked: 'समीक्षित व लॉक',
    notCalculated: 'गणना नहीं हुई',
    noObsYet: 'अभी तक कोई प्लेट-गिनती अवलोकन दर्ज नहीं है।',
    qaClearMsg: 'सभी नियतात्मक QA जांच स्पष्ट हैं।',
    zeroUnspecifiedMsg: 'शून्य-कॉलोनी नीति अनिर्दिष्ट (UNSPECIFIED) है — स्पष्ट नियम चुनें।',
    reproMissingMsg: 'गणना अनुपस्थित या संपादन के बाद अमान्य; स्नैपशॉट लॉक करने के लिए पुनः गणना करें।',
  },
  sideBySide: {
    title: 'आमने-सामने प्रयोग तुलना',
    subtitle: 'किन्हीं दो चयनित रन में PAP-AUC वक्र, Mu3 आधार, सीमाएं, QA चेतावनियां और आइसोलेट वर्गीकरण की तुलना करें।',
    minTwoRequired: (n) => `आमने-सामने तुलना के लिए कम से कम दो प्रयोग आवश्यक हैं। वर्तमान में ${n} प्रयोग उपलब्ध है।`,
    runALabel: 'रन A:',
    runBLabel: 'रन B:',
    expALabel: 'प्रयोग A',
    expBLabel: 'प्रयोग B',
    compatWarningTitle: (n) => `पद्धतिगत संगतता चेतावनी (${n} अंतर पाए गए)`,
    compatOkTitle: 'प्रोटोकॉल संगत:',
    compatOkBody: 'दोनों प्रयोगों में समान प्रोटोकॉल संस्करण, सांद्रता ग्रिड, सीमाएं, शून्य-कॉलोनी नियम, संदर्भ स्ट्रेन और वैध गणना स्थिति है।',
    noCalcYet: 'इस प्रयोग के लिए अभी तक PAP-AUC गणना नहीं हुई है।',
    protoVersionLabel: 'प्रोटोकॉल व संस्करण',
    refStrainLabel: 'संदर्भ स्ट्रेन',
    thresholdsLabel: 'सीमाएं (hVISA / VISA)',
    sameRunMu3Label: 'समान-रन Mu3 AUC',
    zeroPolicyLabel: 'शून्य नीति',
    qaWarnCritLabel: 'QA चेतावनियां / गंभीर',
    colTestIsolate: 'परीक्षण आइसोलेट',
    colAuc: 'AUC',
    colRatio: 'अनुपात',
    colClassification: 'वर्गीकरण',
  },
  thresholdChart: {
    noIsolates: 'प्रोटोकॉल सीमाओं के विरुद्ध PAP-AUC अनुपात प्लॉट करने के लिए अभी कोई गणना किया गया परीक्षण आइसोलेट उपलब्ध नहीं है।',
    title: 'PAP-AUC अनुपात बनाम प्रोटोकॉल सीमाएं',
    subtitle: (ref, atcc, v) =>
      `प्रोटोकॉल v${v} वर्गीकरण सीमाओं के विरुद्ध समान-रन Test / ${ref} (${atcc}) AUC अनुपात। वक्र हाइलाइट करने के लिए किसी आइसोलेट पर क्लिक करें।`,
    belowPrefix: 'नीचे <',
    hvisaPrefix: 'hVISA',
    inclSuffix: '(सहित)',
    visaPrefix: 'VISA >',
    incompleteLabel: 'अपूर्ण / गणना योग्य नहीं',
    xAxisLabel: 'PAP-AUC अनुपात (Test आइसोलेट AUC ÷ समान-रन Mu3 AUC)',
    testAucPrefix: 'Test AUC:',
    mu3AucPrefix: 'Mu3 AUC:',
    ratioPrefix: 'अनुपात:',
  },
  settingsExtra: {
    adminMenuLabel: 'प्रशासक: उपयोगकर्ता व भूमिकाएं',
    demoPasswordDisabled: 'नियंत्रित डेमो खातों के लिए पासवर्ड बदलना अक्षम है। पासवर्ड बदलने के लिए पंजीकृत संस्थागत खाते से लॉगिन करें।',
    controlledDemoSession: 'नियंत्रित डेमो सत्र',
    adminTitle: 'सिस्टम प्रशासक: उपयोगकर्ता व भूमिका प्रबंधन',
    adminSub: 'कर्मचारी खाते बनाएं, RBAC भूमिकाएं सौंपें, खाते निष्क्रिय करें या विफल लॉगिन प्रयासों के बाद लॉक खाते अनलॉक करें। भूमिका बदलने पर मौजूदा सत्र स्वतः रद्द हो जाते हैं।',
    provisionTitle: 'नया कर्मचारी खाता बनाएं',
    usernamePlaceholder: 'उपयोगकर्ता नाम (जैसे dr.kulkarni)',
    fullNamePlaceholder: 'पूरा नाम',
    emailPlaceholder: 'संस्थागत ईमेल',
    passwordPlaceholder: 'प्रारंभिक पासवर्ड (8+ अक्षर, अक्षर+अंक)',
    createAccountBtn: 'खाता बनाएं',
    colUser: 'उपयोगकर्ता',
    colRole: 'भूमिका',
    colStatus: 'स्थिति',
    colActions: 'कार्रवाई',
    loadingUsers: 'उपयोगकर्ता लोड हो रहे हैं...',
    statusDeactivated: 'निष्क्रिय',
    statusLocked: 'लॉक',
    statusActive: 'सक्रिय',
    unlockBtn: 'अनलॉक करें',
    deactivateBtn: 'निष्क्रिय करें',
    activateBtn: 'सक्रिय करा',
  },
  faceCamera: {
    passwordTab: 'पासवर्ड',
    cameraTab: 'कैमरा फेस लॉगिन',
    cameraLoginSub: 'ओवल गाइड के अंदर चेहरा केंद्रित करें और अपने संग्रहीत फेस कैप्चर से सत्यापन के लिए कैप्चर टैप करें।',
    optionalUsernameLabel: 'उपयोगकर्ता नाम (1-टैप मिलान के लिए वैकल्पिक)',
    optionalUsernameHint: 'नामांकित खातों में स्वचालित मिलान के लिए खाली छोड़ें, या लक्षित सत्यापन के लिए उपयोगकर्ता नाम दर्ज करें।',
    startingCamera: 'फ्रंट कैमरा शुरू हो रहा है...',
    cameraUnavailable: 'लाइव कैमरा उपलब्ध नहीं है या अनुमति नहीं मिली। ब्राउज़र में कैमरा अनुमति दें और कैमरा पुनः प्रयास टैप करें।',
    cameraHint: 'सामने पर्याप्त रोशनी रखें और ओवल गाइड में स्थिर रहें।',
    retryCameraBtn: 'कैमरा पुनः प्रयास',
    shutterBtn: 'चेहरा कैप्चर करें',
    retakeBtn: 'दोबारा लें',
    confirmLoginBtn: 'सत्यापित करें और लॉगिन करें',
    confirmEnrollBtn: 'फेस कैप्चर सहेजें',
    processingBtn: 'प्रक्रिया जारी...',
    labelPrompt: 'कैप्चर लेबल (वैकल्पिक)',
    qualityGood: 'रोशनी और फ्रेमिंग उपयुक्त है',
    qualityLowLight: 'बहुत अंधेरा — सामने रोशनी में आएं',
    qualityTooBright: 'बहुत अधिक चमक — सीधी रोशनी से बचें',
    qualityLowDetail: 'स्पष्ट विवरण के लिए चेहरा थोड़ा पास लाएं',
    capturedPreviewAlt: 'कैप्चर किया गया चेहरा प्रीव्यू',
    liveFeedAlt: 'लाइव कैमरा चेहरा प्रीव्यू',
    livenessLabel: 'लाइवनेस व फ्रेमिंग स्कोर',
    regToggleAddFace: 'कैमरा लॉगिन के लिए अभी चेहरा कैप्चर करें',
    regToggleRemoveFace: 'अभी फेस कैप्चर छोड़ें',
    regFaceReady: 'नए खाते के साथ सहेजने के लिए फेस कैप्चर तैयार है।',
    settingsMenuLabel: 'कैमरा फेस लॉक',
    settingsHeading: 'कैमरा फेस लॉक व संग्रहीत कैप्चर',
    settingsSub: 'विश्वसनीय टच-फ्रेंडली कैमरा लॉगिन के लिए विभिन्न रोशनी कोणों से अधिकतम 5 संदर्भ फेस कैप्चर सहेजें।',
    settingsDemoDisabled: 'नियंत्रित डेमो खातों के लिए कैमरा फेस लॉक नामांकन अक्षम है। फेस कैप्चर सहेजने के लिए मानक खाते से लॉगिन या पंजीकरण करें।',
    settingsStorageNote: 'कैप्चर की गई छवियां और बायोमेट्रिक विवरण इस सर्वर पर आपके खाता वॉल्ट में सुरक्षित रूप से संग्रहीत हैं और कभी भी हटाए जा सकते हैं।',
    storedCapturesHeading: 'संग्रहीत फेस कैप्चर',
    noCapturesYet: 'अभी कोई फेस कैप्चर सहेजा नहीं गया है। पहला कैप्चर जोड़ने के लिए नीचे कैमरा पैनल का उपयोग करें।',
    addCaptureHeading: 'नया फेस कैप्चर जोड़ें',
    maxCapturesNote: 'प्रति खाते अधिकतम 5 कैप्चर रखे जाते हैं; 6वां जोड़ने पर सबसे पुराना कैप्चर स्वतः हट जाता है।',
    deleteCaptureBtn: 'हटाएं',
    disableAllBtn: 'फेस लॉक बंद करें व सभी कैप्चर हटाएं',
    capturedOnPrefix: 'कैप्चर:',
    enrollSuccess: 'फेस कैप्चर सहेजा गया और कैमरा फेस लॉगिन सक्रिय हुआ।',
    deleteCaptureSuccess: 'चयनित फेस कैप्चर हटा दिया गया।',
    disableSuccess: 'कैमरा फेस लॉक बंद किया गया और सभी संग्रहीत कैप्चर हटा दिए गए।',
    regWithFaceTab: 'फेस कैम (बिना पासवर्ड)',
    regWithPasswordTab: 'पासवर्ड सेटअप',
    regFaceNoPasswordNote: 'पासवर्ड की आवश्यकता नहीं — कैमरा फेस लॉगिन से प्रवेश करने के लिए अपना लाइव चेहरा कैप्चर करें।',
    cameraCaptureRequired: 'खाता बनाने से पहले कृपया लाइव कैमरे से अपना चेहरा कैप्चर करें।',
  },
};

const MR_BUNDLE: SiteTranslationBundle = {
  localeCode: 'mr-IN',
  brand: {
    name: 'सूक्ष्मवेध (SukshmaVedh)',
    publicSubtitle: 'hVISA PAP-AUC संशोधन आणि PHC नमुना मागोवा',
    sidebarSubtitle: 'PAP-AUC आणि क्षेत्रीय पोर्टल',
    emblemAlt: 'सूक्ष्मवेध संशोधन मंच बोधचिन्ह',
  },
  common: {
    demoBadge: 'डेमो',
    syntheticDemoTag: 'कृत्रिम डेमो',
    registeredFacilityTag: 'नोंदणीकृत केंद्र',
    registeredTag: 'नोंदणीकृत',
    demoOnlyTag: 'केवळ डेमो',
    refresh: 'ताजे करा',
    loading: 'लोड होत आहे...',
    close: 'बंद करा',
    showDetails: 'तपशील पहा',
    hideDetails: 'तपशील लपवा',
    inspect: 'तपासा',
    openRun: 'चाचणी उघडा',
    review: 'तपासणी',
    remove: 'काढून टाका',
    yes: 'होय',
    no: 'नाही',
    runsUnit: 'चाचण्या',
    itemsUnit: 'नोंदी',
    termsUnit: 'संज्ञा',
  },
  roles: {
    ADMIN: {
      label: 'प्रणाली प्रशासक (Admin)',
      shortLabel: 'प्रशासक',
      description: 'मूळ प्रयोग नोंदींमध्ये बदल न करता वापरकर्ता खाती, भूमिका नेमणूक व प्रशासनिक देखरेख करतात.',
      demoDescription: 'प्रणाली सेटिंग्ज, भूमिका व्यवस्थापन आणि ऑडिट आढावा',
    },
    ANALYST: {
      label: 'संशोधन विश्लेषक (Analyst)',
      shortLabel: 'विश्लेषक',
      description: 'नवीन प्रयोग तयार करतात, कॉलनी मोजणी भरतात/आयात करतात, QA त्रुटी सोडवतात आणि PAP-AUC गणना चालवतात.',
      demoDescription: 'प्लेट मोजणी, CSV अपलोड, PAP-AUC गणना',
    },
    REVIEWER: {
      label: 'सूक्ष्मजीवशास्त्र समीक्षक (Reviewer)',
      shortLabel: 'समीक्षक',
      description: 'गणना झालेल्या चाचण्यांची स्वतंत्र तपासणी करतात, QA इशाऱ्यांना मंजुरी देतात आणि अहवाल स्वाक्षरी करतात.',
      demoDescription: 'QA तपासणी, स्वतंत्र मंजुरी, प्रोटोकॉल मर्यादा',
    },
    AUDITOR: {
      label: 'गुणवत्ता ऑडिटर (केवळ पाहण्यासाठी)',
      shortLabel: 'ऑडिटर',
      description: 'प्रयोगशाळा गणना, प्रोटोकॉल इतिहास, नमुना प्रवास आणि ऑडिट नोंदींची केवळ-पाहणी तपासणी करतात.',
      demoDescription: 'केवळ पाहण्यासाठी ऑडिट नोंदी व अनुपालन पडताळणी',
    },
    PHC_COORDINATOR: {
      label: 'PHC समन्वयक',
      shortLabel: 'PHC समन्वयक',
      description: 'नोंदणीकृत प्राथमिक आरोग्य केंद्र नमुने, कोल्ड-चेन पुरावे, रवानगी व रेफरल लॅब सुपूर्दगीवर लक्ष ठेवतात.',
      demoDescription: 'PHC नमुना यादी, रवानगी, कोल्ड-चेन इशारे',
    },
    ASHA_CHW: {
      label: 'आशा / समुदाय आरोग्य सेविका',
      shortLabel: 'आशा / CHW',
      description: 'ऑफलाइन/ऑनलाइन निनावी नमुना नोंदणी, QR लेबल, PHC सुपूर्दगी आणि ऑडिओ आरोग्य कार्डसाठी सोपे क्षेत्रीय व्यासपीठ.',
      demoDescription: 'सोपी क्षेत्रीय नोंदणी, PHC सुपूर्दगी व ऑफलाइन रांग',
    },
    LABORATORY_USER: {
      label: 'प्रयोगशाळा वापरकर्ता (केवळ पाहण्यासाठी)',
      shortLabel: 'लॅब वापरकर्ता',
      description: 'प्रयोग, वक्र आणि निर्यात केलेले अहवाल पाहण्यासाठी मानक केवळ-पाहणी प्रयोगशाळा प्रवेश.',
      demoDescription: 'मानक केवळ-पाहणी प्रयोगशाळा दर्शक',
    },
  },
  header: {
    openMenuAria: 'नेव्हिगेशन मेनू उघडा',
    publicNavAria: 'मुख्यपृष्ठ विभाग',
    publicNavLinks: [
      { id: 'home', label: 'आढावा' },
      { id: 'pap-auc-explained', label: 'PAP-AUC पद्धत' },
      { id: 'sample-journey', label: 'नमुना प्रवास' },
      { id: 'who-uses', label: 'वापरकर्ते व भूमिका' },
      { id: 'scope-limits', label: 'कार्यक्षेत्र व मर्यादा' },
    ],
    screenTitles: {
      home: 'आढावा',
      overview: 'मंच आढावा',
      dashboard: 'डॅशबोर्ड',
      samples: 'नमुने व कोल्ड-चेन मागोवा',
      experiments: 'प्रयोगशाळा चाचण्या',
      analysis: 'PAP-AUC विश्लेषण',
      qa: 'प्रयोगशाळा गुणवत्ता व तपासणी',
      phc_network: 'PHC व रेफरल लॅब नेटवर्क',
      field_ops: 'क्षेत्रीय कार्य व समुदाय आरोग्य',
      reports: 'अहवाल व निर्यात',
      audit_logs: 'अपरिवर्तनीय ऑडिट नोंदी',
      help: 'मदत केंद्र व वैज्ञानिक शब्दकोश',
      outreach: 'क्षेत्रीय कार्य व नमुने',
      settings: 'खाते व प्रणाली सेटिंग्ज',
    },
    ashaFieldHome: 'आशा / CHW क्षेत्रीय मुख्यपृष्ठ',
    phcCoordDashboard: 'PHC समन्वयक डॅशबोर्ड',
    tourBtn: 'मार्गदर्शक',
    tourBtnTitle: 'संवादात्मक मार्गदर्शक टूर सुरू करा',
    openWorkspaceBtn: 'कार्यक्षेत्र उघडा',
    publicLandingItem: 'सार्वजनिक माहिती पृष्ठ',
    syntheticDemoSuffix: ' (कृत्रिम डेमो)',
  },
  footer: {
    sectionLinks: [
      { id: 'home', label: 'आढावा' },
      { id: 'pap-auc-explained', label: 'PAP-AUC पद्धत' },
      { id: 'sample-journey', label: 'नमुना प्रवास' },
      { id: 'who-uses', label: 'वापरकर्ते व भूमिका' },
      { id: 'scope-limits', label: 'कार्यक्षेत्र व मर्यादा' },
    ],
    tagline: 'सूक्ष्मवेध संशोधन मंच · नियतात्मक PAP-AUC प्रणाली व निनावी नमुना मागोवा',
    disclaimer: 'संशोधन प्रोटोटाइप — कृत्रिम डेमो नोंदी स्पष्टपणे दर्शवलेल्या आहेत; हे स्वतंत्र वैद्यकीय निदान साधन नाही.',
  },
  sidebar: {
    groups: {
      core: 'मुख्य',
      laboratory: 'प्रयोगशाळा',
      fieldPhc: 'क्षेत्रीय व PHC',
      governance: 'प्रशासन व मदत',
    },
    items: {
      fieldHome: 'क्षेत्रीय मुख्यपृष्ठ',
      samplesQr: 'नमुने व QR',
      audioHealthCards: 'ऑडिओ आरोग्य कार्ड',
      overview: 'आढावा',
      helpCentre: 'मदत केंद्र',
      settings: 'सेटिंग्ज',
      phcDashboard: 'PHC डॅशबोर्ड',
      dashboard: 'डॅशबोर्ड',
      samples: 'नमुने',
      phcNetwork: 'PHC नेटवर्क',
      fieldOps: 'क्षेत्रीय कार्य',
      experiments: 'प्रयोग',
      papAucAnalysis: 'PAP-AUC विश्लेषण',
      laboratory: 'प्रयोगशाळा QA',
      reports: 'अहवाल',
      auditLogs: 'ऑडिट नोंदी',
    },
    expandSidebar: 'साइडबार मोठा करा',
    collapseSidebar: 'साइडबार लहान करा',
    closeNavMenu: 'नेव्हिगेशन मेनू बंद करा',
    workspaceNavAria: 'कार्यक्षेत्र नेव्हिगेशन',
    guidedTour: 'मार्गदर्शक टूर',
    restartGuidedTour: 'मार्गदर्शक टूर पुन्हा सुरू करा',
    researchDisclaimer: 'संशोधन साधन — निदान यंत्र नाही',
    signOut: 'बाहेर पडा',
  },
  app: {
    loadingApp: 'सूक्ष्मवेध (SukshmaVedh) लोड होत आहे...',
    demoModeBannerPrefix: 'नियंत्रित डेमो मोड',
    demoModeBannerSuffix: 'केवळ वेगळा कृत्रिम प्रदर्शन डेटा. वास्तविक कार्यक्षेत्र नोंदी आणि सामायिक सेटिंग्ज उपलब्ध नाहीत.',
    exitDemoBtn: 'डेमो बंद करा',
  },
  login: {
    accessHeading: 'सूक्ष्मवेध मध्ये प्रवेश करा',
    accessIntro: 'तुमच्या खात्याने लॉगिन करा किंवा प्रयोगशाळा PAP-AUC कार्यपद्धती व PHC नमुना मागोवा पाहण्यासाठी खाली एक-क्लिक कृत्रिम डेमो भूमिका सुरू करा.',
    loadingDemoRoles: 'नियंत्रित डेमो भूमिका लोड होत आहेत...',
    demoBoxTitle: 'डेमो प्रवेश — एक-क्लिक कृत्रिम भूमिका',
    demoBoxDesc: 'केवळ सँडबॉक्स प्रदर्शन डेटा. वास्तविक लॅब व PHC नोंदींपासून पूर्णपणे वेगळे; यातून प्रशासक अधिकार मिळत नाहीत.',
    demoRolePrefix: 'डेमो:',
    launching: 'उघडत आहे...',
    launchArrow: 'सुरू करा →',
    figureCaption: 'संशोधन प्रयोगशाळा कार्यपद्धती — कृत्रिम डेमो नोंदी स्पष्टपणे दर्शवलेल्या आहेत.',
    passwordLoginSub: 'तुमच्या प्रमाणित पासवर्डद्वारे लॉगिन करा. भूमिका व अधिकार पूर्णपणे सर्व्हर सत्रावरून लागू केले जातात.',
    registerRoleNoticePrefix: 'नवीन सार्वजनिक खाती मानक',
    registerRoleNoticeSuffix: 'भूमिकेसह (केवळ पाहण्यासाठी) तयार केली जातात. विश्लेषक, समीक्षक, ऑडिटर, PHC समन्वयक किंवा आशा/CHW या भूमिका प्रणाली प्रशासक देतात.',
  },
  home: {
    chartAria: 'Mu3 संदर्भ स्ट्रेनच्या तुलनेत चाचणी नमुन्याचा संवादात्मक कृत्रिम PAP-AUC उत्तरजीविता वक्र',
    chartTestIsolateLegend: 'चाचणी नमुना (कृत्रिम)',
    chartMu3Legend: 'Mu3 संदर्भ (ATCC 700698)',
    chartVancomycinTooltip: 'व्हॅन्कोमायसिन',
    chartTestTooltip: 'चाचणी',
    chartMu3Tooltip: 'Mu3',
    chartXAxisCaption: 'व्हॅन्कोमायसिन सांद्रता (mg/L) · तपशील पाहण्यासाठी बिंदूंवर क्लिक किंवा होवर करा',
    heroBadge: 'प्रतिजैविक देखरेख आणि PAP-AUC संशोधन मंच',
    heroTitle: 'मागोवा ठेवणाऱ्या PHC नमुना कार्यप्रवाहाशी जोडलेले पुनरुत्पादनीय PAP-AUC विश्लेषण.',
    heroDescPart1: 'सूक्ष्मवेध सूक्ष्मजीवशास्त्र प्रयोगशाळांना',
    heroDescPart2: 'संशोधनासाठी पारदर्शक',
    heroDescPart3: 'गणना करण्यास मदत करते, तसेच प्राथमिक आरोग्य केंद्रे आणि आशा/CHW कर्मचाऱ्यांना संकलनापासून लॅब प्राप्तीपर्यंत निनावी नमुन्यांचा मागोवा ठेवण्याचा सोपा ऑफलाइन-सक्षम मार्ग देते.',
    btnGoDashboard: 'माझ्या डॅशबोर्डवर जा',
    btnOpenWorkspace: 'कार्यक्षेत्र उघडा',
    btnSignInDemo: 'लॉगिन / डेमो प्रवेश',
    btnCreateAccount: 'नवीन खाते तयार करा',
    btnHowPapWorks: 'PAP-AUC कसे कार्य करते',
    btnGuidedTour: 'मार्गदर्शक टूर',
    figTitle: 'प्रातिनिधिक PAP-AUC वक्र',
    figBadge: 'कृत्रिम डेमो',
    figCaption: 'विविध व्हॅन्कोमायसिन सांद्रतांवर त्याच चाचणीतील Mu3 (ATCC 700698) च्या तुलनेत जिवंत जिवाणूंची संख्या (log10 CFU/mL).',
    prototypeNoticeTitle: 'संशोधन प्रोटोटाइप सूचना:',
    prototypeNoticeBody1: 'प्रदर्शनासाठी नमुना प्रयोग व PHC गटांमध्ये',
    prototypeNoticeBody2: 'डेटा वापरलेला आहे. सूक्ष्मवेध हे एक संरचित संशोधन आणि कार्यप्रवाह साधन आहे — ते',
    prototypeNoticeStrong: 'स्वतंत्र वैद्यकीय निदान यंत्र नाही',
    prototypeNoticeBody3: 'आणि रुग्ण उपचाराचे निर्णय घेण्यासाठी एकट्याने वापरू नये.',
    papSectionTitle: 'PAP-AUC विश्लेषणाचा अर्थ काय',
    papSectionIntro1: 'काही Staphylococcus aureus जिवाणू नियमित चाचणीत उपचारास प्रतिसाद देणारे दिसतात, तरीही त्यातील काही सूक्ष्म घटक जास्त व्हॅन्कोमायसिन मात्रेत जिवंत राहतात (',
    papSectionIntro2: ')।',
    papSectionIntro3: 'वाढत्या व्हॅन्कोमायसिन सांद्रतांवर जिवाणूंची जगण्याची क्षमता मोजते आणि वक्राचे क्षेत्रफळ थेट त्याच प्रयोगातील मानक',
    papSectionIntro4: 'नियंत्रण स्ट्रेनशी तुलना करते.',
    bandBelowTitle: 'मर्यादेखाली (VSSA-सदृश)',
    bandBelowDesc: 'त्याच चाचणीतील Mu3 च्या तुलनेत चाचणी नमुन्याचा वक्र प्रोटोकॉलच्या hVISA मर्यादेपेक्षा कमी आहे.',
    bandHvisaTitle: 'hVISA शी सुसंगत',
    bandHvisaDesc: 'उत्तरजीविता प्रोफाइल Mu3 संदर्भ मर्यादेजवळ किंवा आत (0.90 आणि 1.30 सह) आहे, ज्यासाठी सूक्ष्मजीवशास्त्रज्ञ तपासणी आवश्यक आहे.',
    bandVisaTitle: 'VISA / तज्ञ तपासणी श्रेणी',
    bandVisaDesc: 'Mu3 पेक्षा जास्त उत्तरजीविता; स्वतंत्र सूक्ष्मजीवशास्त्र पडताळणी व गुणवत्ता तपासणीसाठी चिन्हांकित.',
    methodPanelTitle: 'वैज्ञानिक कार्यपद्धती, समीकरणे व गुणवत्ता नियंत्रणे पहा',
    methodPanelSummary: 'नियतात्मक CFU/mL रूपांतरण, log10 शून्य-कॉलनी धोरण, ट्रेपेझॉइडल एकीकरण आणि आवृत्ती-नियंत्रित प्रोटोकॉल मर्यादा पहा.',
    methodPipelineTitle: 'नियतात्मक गणना प्रक्रिया',
    methodStep1Label: 'कॉलनी / (डायल्यूशन × प्लेटेड आकारमान mL)',
    methodStep2Text: 'स्पष्ट प्रोटोकॉल शून्य-कॉलनी धोरणासह (Detection Limit, Floor Zero किंवा Exclude Point) रूपांतरण.',
    methodStep3Text: 'प्रत्येक व्हॅन्कोमायसिन सांद्रतेवर (सरासरी किंवा मध्यगा log10 CFU/mL) एकत्रीकरण.',
    methodStep4Text: 'सामायिक सांद्रता ग्रिडवर मोजलेले क्षेत्रफळ आणि त्याच चाचणीतील Mu3 (ATCC 700698) AUC ने भागाकार.',
    methodQaTitle: 'गुणवत्ता आश्वासन व मागोवा',
    methodQaBullet1: 'अडथळा आणणारी QA पडताळणी गणना आधी गहाळ Mu3 संदर्भ, ऋण संख्या, दुहेरी प्रतिकृती व चुकीचे डायल्यूशन पकडते.',
    methodQaBullet2: 'मर्यादा आवृत्ती-नियंत्रित आहेत: बदलासाठी समीक्षक/प्रशासक अधिकार व लिखित कारण लागते, आणि लॉक केलेल्या जुन्या चाचण्या सुरक्षित राहतात.',
    methodQaBullet3Suffix: 'विश्लेषकाला स्वतः गणना केलेल्या परिणामांना स्वतः मंजुरी देण्यापासून रोखते.',
    journeySectionTitle: 'प्रणालीतून नमुने कसे प्रवास करतात',
    journeySectionSub: 'प्रत्येक निनावी नमुना ग्रामीण संकलनापासून प्रयोगशाळा मंजुरीपर्यंत ९-टप्प्यांच्या अभिरक्षा वेळापत्रकाचे पालन करतो.',
    journeySteps: [
      {
        step: '01',
        title: 'क्षेत्रीय संकलन व QR',
        detail: 'आशा/CHW निनावी नमुना (ऑफलाइन किंवा ऑनलाइन) नोंदवतात आणि नाव नसलेले QR लेबल तयार करतात.',
      },
      {
        step: '02',
        title: 'PHC रवानगी व कोल्ड-चेन',
        detail: 'PHC समन्वयक सुपूर्दगी तपासतात आणि मानवी पुष्टी किंवा लॉगर तापमान पुरावा नोंदवतात.',
      },
      {
        step: '03',
        title: 'लॅब प्राप्ती व स्वीकृती',
        detail: 'रेफरल लॅब नमुना प्राप्ती नोंदवते, गुणवत्ता तपासते आणि नमुना स्वीकारते किंवा नाकारते.',
      },
      {
        step: '04',
        title: 'प्लेट मोजणी व PAP-AUC',
        detail: 'विश्लेषक मोजणी भरतात/आयात करतात, QA तपासणी पूर्ण करतात आणि Mu3-आधारित AUC चालवतात.',
      },
      {
        step: '05',
        title: 'तपासणी, अहवाल व ऑडिट',
        detail: 'स्वतंत्र समीक्षक स्वाक्षरी करतात; संरचित अहवाल आणि अपरिवर्तनीय ऑडिट नोंदी जतन राहतात.',
      },
    ],
    whoUsesTitle: 'सूक्ष्मवेध कोण वापरते',
    whoUsesSub: 'प्रत्येक भूमिकेला केवळ तिच्या अधिकारातील माहिती आणि कृतीच दिसतात.',
    userGroups: [
      {
        title: 'क्षेत्रीय व PHC पथके',
        roles: 'आशा / CHW · PHC समन्वयक',
        detail: 'मोठ्या बटणांची सोपी नमुना नोंदणी, ऑफलाइन IndexedDB सिंक, एक-टॅप PHC सुपूर्दगी, QR स्थिती शोध, कोल्ड-चेन मागोवा आणि बहुभाषी ऑडिओ आरोग्य कार्ड.',
      },
      {
        title: 'सूक्ष्मजीवशास्त्र प्रयोगशाळा',
        roles: 'लॅब विश्लेषक · समीक्षक · लॅब वापरकर्ता',
        detail: 'पडताळलेली प्लेट मोजणी व CSV आयात पूर्वावलोकन, नियतात्मक PAP-AUC वक्र, QA तपासणी, तुलनात्मक आढावा आणि स्वतंत्र समीक्षक मंजुरी.',
      },
      {
        title: 'प्रशासन व देखरेख',
        roles: 'गुणवत्ता ऑडिटर · प्रणाली प्रशासक',
        detail: 'भूमिका-आधारित वापरकर्ता प्रशासन, लिखित कारणासह आवृत्ती-नियंत्रित प्रोटोकॉल मर्यादा, केवळ-पाहणी अनुपालन पडताळणी आणि अपरिवर्तनीय ऑडिट नोंदी.',
      },
    ],
    scopeTitle: 'सूक्ष्मवेध काय सिद्ध करू शकते आणि काय नाही',
    scopeSub: 'स्पष्ट वैज्ञानिक व कार्यप्रणाली मर्यादांमुळे संशोधन परिणामांचा चुकीचा अर्थ लावला जात नाही.',
    establishesTitle: 'हा मंच काय सिद्ध करतो',
    establishesPoints: [
      'स्पष्ट, आवृत्ती-नियंत्रित प्रोटोकॉल अंतर्गत नियतात्मक CFU/mL, log10, ट्रेपेझॉइडल AUC आणि Test/Mu3 गुणोत्तर.',
      'गहाळ Mu3 नियंत्रण, प्रतिकृती तफावत, दुहेरी आयडी व अपूर्ण माहितीसाठी पारदर्शक गुणवत्ता तपासणी (QA).',
      'वेळ-नोंदवलेले ९-टप्प्यांचे निनावी नमुना हस्तांतरण, प्रमाणित गैर-PII QR मागोवा आणि मानवी विरुद्ध सेन्सर कोल्ड-चेन लेबलिंग.',
      'सर्व्हर-नियंत्रित RBAC, कर्तव्य विभाजन आणि कृत्रिम डेमो सत्रांचे वास्तविक नोंदींपासून पूर्ण वेगळेपण.',
    ],
    cannotEstablishTitle: 'हा मंच काय सिद्ध करू शकत नाही',
    cannotEstablishPoints: [
      'स्वतंत्रपणे वैद्यकीय संसर्गाचे निदान करू शकत नाही, प्रतिजैविक सुचवू शकत नाही किंवा उपचार बदलू शकत नाही.',
      'मान्यताप्राप्त रेफरल प्रयोगशाळा पडताळणी, बाह्य गुणवत्ता मूल्यांकन (EQA) किंवा डॉक्टरांच्या निर्णयाची जागा घेत नाही.',
      'नमुना डेमो नोंदी वास्तविक रुग्णालय भागीदारी, राज्यस्तरीय आकडेवारी किंवा बाह्य LIS जोडणी दर्शवत नाहीत.',
      'हाताने तपासलेली कोल्ड-चेन पुष्टी म्हणजे स्वयंचलित IoT तापमान सेन्सर टेलिमेट्री नव्हे.',
    ],
    faqTitle: 'नेहमी विचारले जाणारे प्रश्न',
    faqs: [
      {
        q: 'PAP-AUC मध्ये त्याच प्रयोगात Mu3 नियंत्रण स्ट्रेन का चालवावा लागतो?',
        a: 'एगर तयारी, जिवाणू घनता आणि इनक्यूबेटर स्थितीत दिवसेंदिवस थोडा फरक पडतो. चाचणी नमुन्यासोबत Mu3 (ATCC 700698) चालवल्यास समान आधार मिळतो आणि Test / Mu3 गुणोत्तर अचूक राहते.',
      },
      {
        q: 'सूक्ष्मवेध रुग्णांची नावे किंवा वैद्यकीय कागदपत्रे साठवते का?',
        a: 'नाही. क्षेत्रीय नमुन्यांसाठी निनावी नमुना कोड आणि गैर-PII QR ओळखपत्रे (SVQR-...) वापरली जातात जी केवळ लॉगिननंतर दिसतात. रुग्णांची नावे व फोन नंबर कधीही लिहू नयेत.',
      },
      {
        q: 'कमी मोबाइल नेटवर्क असलेल्या भागात आशा / CHW कर्मचारी हे वापरू शकतात का?',
        a: 'होय, क्षेत्रीय नमुना नोंदणीसाठी. ऑफलाइन नोंदी डिव्हाइसच्या IndexedDB मध्ये सुरक्षित राहतात आणि नेटवर्क येताच दुहेरी तपासणीसह आपोआप सिंक होतात.',
      },
      {
        q: 'आधीपासून भरलेल्या चाचण्या आणि PHC गट वास्तविक रुग्णालयाचा डेटा आहेत का?',
        a: 'नाही. आधीपासून असलेल्या नोंदी प्रशिक्षण आणि मूल्यांकनासाठी स्पष्टपणे कृत्रिम डेमो (SYNTHETIC DEMO) म्हणून चिन्हांकित आहेत व वास्तविक नोंदींपासून वेगळ्या ठेवल्या जातात.',
      },
    ],
  },
  guidedTour: {
    dialogAria: 'संवादात्मक सूक्ष्मवेध मार्गदर्शक टूर',
    stepHeader: (s, t) => `मार्गदर्शक टूर · टप्पा ${s} / ${t}`,
    skipAria: 'मार्गदर्शक टूर वगळा',
    goToStepAria: (s, title) => `टप्पा ${s} वर जा: ${title}`,
    skipBtn: 'वगळा',
    restartBtn: 'पुन्हा सुरू करा',
    restartTitle: 'टप्पा 1 पासून पुन्हा सुरू करा',
    prevBtn: 'मागील',
    nextBtn: 'पुढील',
    finishBtn: 'टूर पूर्ण करा',
    publicSteps: [
      {
        id: 'pub-welcome',
        title: 'सूक्ष्मवेध मध्ये आपले स्वागत आहे',
        body: 'हा मंच निनावी गाव-ते-लॅब नमुना मागोव्यासह पुनरुत्पादनीय PAP-AUC प्रयोगशाळा विश्लेषणास मदत करतो. हे संशोधन साधन आहे, स्वतंत्र वैद्यकीय निदान यंत्र नाही.',
        tip: 'तुम्ही हा मार्गदर्शक कधीही वगळू शकता किंवा वरील पट्टीवरून पुन्हा सुरू करू शकता.',
        publicAction: 'home',
        publicSectionId: 'home',
      },
      {
        id: 'pub-pap-auc',
        title: 'सोप्या भाषेत PAP-AUC',
        body: 'PAP-AUC वाढत्या व्हॅन्कोमायसिन मात्रांवर जिवाणू कसे टिकतात हे मोजते आणि त्याच चाचणीतील Mu3 (ATCC 700698) नियंत्रणाशी तुलना करते. व्याख्येसाठी ठिपके असलेल्या शब्दांवर क्लिक करा.',
        publicAction: 'home',
        publicSectionId: 'pap-auc-explained',
      },
      {
        id: 'pub-login',
        title: 'पासवर्ड लॉगिन आणि नियंत्रित डेमो प्रवेश',
        body: 'तुमच्या खात्याने लॉगिन करा, किंवा वास्तविक नोंदी न बदलता विश्लेषक, समीक्षक, ऑडिटर, PHC समन्वयक किंवा आशा/CHW भूमिका पाहण्यासाठी नियंत्रित डेमो प्रवेश वापरा.',
        tip: 'लॉगिन केल्यावर तुमच्या भूमिकेनुसार कार्यक्षेत्र टूर सुरू होईल.',
        publicAction: 'login',
      },
    ],
    workspace: {
      signedInAsPrefix: 'लॉगिन भूमिका:',
      demoBody: 'तुम्ही नियंत्रित डेमो मोडमध्ये आहात. सर्व नोंदी कृत्रिम डेमो सँडबॉक्समध्ये वेगळ्या राहतात — वास्तविक नोंदी पाहता किंवा बदलता येत नाहीत.',
      authBody: 'तुमचे अधिकार सर्व्हर सत्रावरून पडताळलेले आहेत. तुम्हाला फक्त तुमच्या भूमिकेस अनुमत स्क्रीन व कृती दिसतात.',
      sessionTip: 'वरच्या उजव्या मेनूमधून कधीही भाषा (English / हिन्दी / मराठी), अक्षर आकार (A-/A/A+) बदला किंवा बाहेर पडा.',
      fieldHomeTitle: 'तुमचे क्षेत्रीय मुख्यपृष्ठ',
      roleDashboardTitle: 'तुमचा भूमिका डॅशबोर्ड',
      dashboardDescByRole: {
        ADMIN: 'प्रशासक डॅशबोर्ड वापरकर्ता खाती, लॉक खाती उघडणे, प्रोटोकॉल आवृत्त्या आणि ऑडिट नोंदींवर लक्ष केंद्रित करतो.',
        ANALYST: 'विश्लेषक कार्यक्षेत्र मसुदा चाचण्या, QA अडथळे आणि नवीन प्रयोग सुरू करण्याच्या त्वरित कृती दाखवते.',
        REVIEWER: 'समीक्षक डेस्क स्वतंत्र मंजुरीसाठी प्रतीक्षित गणना झालेल्या चाचण्या, QA इशारे आणि मर्यादा प्रशासन दाखवते.',
        AUDITOR: 'ऑडिटर दृश्य पूर्णपणे केवळ-पाहणी आहे, जे ऑडिट नोंदी आणि अनुपालन संकेत दर्शवते.',
        LABORATORY_USER: 'लॅब वापरकर्ता डॅशबोर्ड गणना केलेल्या PAP-AUC चाचण्या, वक्र व अहवाल केवळ-पाहणी मोडमध्ये दाखवतो.',
        PHC_COORDINATOR: 'PHC डॅशबोर्ड नोंदणीकृत, रवानगी-प्रतीक्षित, मार्गस्थ, प्राप्त व नाकारलेले नमुने आणि कोल्ड-चेन इशारे दाखवतो.',
        ASHA_CHW: 'सोप्या क्षेत्रीय मुख्यपृष्ठावर नमुना नोंदणी, एक-टॅप PHC सुपूर्दगी, प्रगती तपासणी व ऑफलाइन जतन करण्यासाठी मोठी बटणे आहेत.',
      },
      sidebarTitle: 'डावे साइडबार नेव्हिगेशन',
      sidebarBody: 'अनुमत विभागांमध्ये जाण्यासाठी डाव्या साइडबारचा वापर करा. डेस्कटॉपवर लहान करण्यासाठी बाणावर क्लिक करा; फोनवर हेडरमधील मेनू बटण दाबा.',
      experimentsTitle: 'प्रयोग आणि CSV अपलोड',
      experimentsEditBody: 'कॉलनी मोजणी थेट भरा किंवा पूर्वावलोकन व त्रुटी तपासणीसह CSV फाइल अपलोड करा.',
      experimentsViewBody: 'विश्लेषकाने नोंदवलेला प्रयोग तपशील, नमुना स्रोत आणि प्लेट मोजणी तपासा.',
      analysisTitle: 'PAP-AUC विश्लेषण आणि तुलना',
      analysisBody: 'झूमसह उत्तरजीविता वक्र पहा, आवृत्ती-नियंत्रित मर्यादांशी Test/Mu3 गुणोत्तर तपासा किंवा दोन चाचण्यांची समोरासमोर तुलना करा.',
      samplesTitleAsha: 'नमुना मागोवा व QR लेबल',
      samplesTitleOther: 'नमुना मागोवा व कोल्ड-चेन',
      samplesBody: 'गाव संकलनापासून लॅब पूर्णतेपर्यंत ९ टप्प्यांत प्रत्येक नमुन्याचा मागोवा घ्या. कोणताही Sample ID / QR कोड स्कॅन किंवा टाइप करा.',
      reportsTitleAudit: 'अहवाल आणि अपरिवर्तनीय ऑडिट नोंदी',
      reportsTitleStd: 'संरचित प्रयोगशाळा अहवाल',
      reportsBodyAudit: 'अहवालमधून प्रिंट करण्यायोग्य PAP-AUC व QA सारांश निर्यात करा, आणि ऑडिट नोंदीमध्ये वेळ-नोंदवलेले काम पहा.',
      reportsBodyStd: 'संरचित PAP-AUC सारांश, CSV डेटासेट किंवा प्रिंट करण्यायोग्य प्रयोगशाळा अहवाल निर्यात करा.',
      helpTitle: 'मदत केंद्र, शब्दकोश व मराठी ऑडिओ तपासणी',
      helpBody: 'तांत्रिक संज्ञांचे सोपे अर्थ, थेट मराठी/हिन्दी/इंग्रजी ऑडिओ चाचणी व मार्गदर्शक टूर पुन्हा सुरू करण्यासाठी मदत केंद्र उघडा.',
    },
  },
  glossary: {
    categories: {
      'PAP-AUC': 'PAP-AUC',
      Microbiology: 'सूक्ष्मजीवशास्त्र',
      'Quality & Governance': 'गुणवत्ता व प्रशासन',
      'Field & Cold Chain': 'क्षेत्रीय व कोल्ड-चेन',
    },
    entries: [
      {
        key: 'PAP-AUC',
        term: 'PAP-AUC (पॉपुलेशन अ‍ॅनालिसिस प्रोफाइल – एरिया अंडर द कर्व)',
        plainSummary: 'एक संदर्भ प्रयोगशाळा पद्धत जी मानक नियंत्रण स्ट्रेनच्या तुलनेत वाढत्या व्हॅन्कोमायसिन मात्रेमध्ये जिवाणू किती टिकतात हे मोजते.',
        technicalDetail: 'जिवंत संख्या (log10 CFU/mL) विविध व्हॅन्कोमायसिन सांद्रतांवर (उदा. 0.5 ते 4.0 mg/L) प्लॉट केली जाते, ट्रेपेझॉइडल नियमाने क्षेत्रफळ काढून त्याच चाचणीतील Mu3 AUC ने भागले जाते.',
        category: 'PAP-AUC',
      },
      {
        key: 'hVISA',
        term: 'hVISA (हेटेरोजिनस व्हॅन्कोमायसिन-इंटरमीडिएट S. aureus)',
        plainSummary: 'स्टॅफ जिवाणू जे नियमित चाचणीत प्रतिसाद देणारे दिसतात, पण त्यातील एक छोटा उप-गट जास्त व्हॅन्कोमायसिन मात्रेत जिवंत राहतो.',
        technicalDetail: 'नेहमीच्या MIC तपासणीत अनेकदा निसटते. Wootton et al. (2001) / ICMR प्रोटोकॉलनुसार 0.90 ते 1.30 (सहित) Test/Mu3 गुणोत्तर hVISA शी सुसंगत मानले जाते.',
        category: 'Microbiology',
      },
      {
        key: 'VISA',
        term: 'VISA (व्हॅन्कोमायसिन-इंटरमीडिएट S. aureus)',
        plainSummary: 'स्टॅफ जिवाणू जे व्यापक प्रमाणात व्हॅन्कोमायसिनला कमी प्रतिसाद देतात.',
        technicalDetail: '1.30 पेक्षा जास्त (> 1.30) PAP-AUC गुणोत्तर VISA / तज्ञ-तपासणी श्रेणीत येते आणि स्वतंत्र सूक्ष्मजीवशास्त्र पडताळणी आवश्यक असते.',
        category: 'Microbiology',
      },
      {
        key: 'VSSA',
        term: 'VSSA (व्हॅन्कोमायसिन-ससेप्टिबल S. aureus)',
        plainSummary: 'स्टॅफ जिवाणू जे hVISA मर्यादेखाली व्हॅन्कोमायसिनला सामान्य प्रतिसाद देतात.',
        technicalDetail: 'खालच्या मर्यादेपेक्षा कमी (उदा. < 0.90) PAP-AUC गुणोत्तर hVISA मर्यादेखाली (VSSA-सदृश) वर्गीकृत केले जाते.',
        category: 'Microbiology',
      },
      {
        key: 'Mu3',
        term: 'Mu3 संदर्भ स्ट्रेन (ATCC 700698)',
        plainSummary: 'आंतरराष्ट्रीय स्तरावर मान्य नियंत्रण स्ट्रेन जो प्रत्येक प्रयोगात चाचणी नमुन्यासोबत चालवला जातो जेणेकरून अचूक तुलना करता येईल.',
        technicalDetail: 'प्लेट माध्यम आणि उबवण्याच्या स्थितीतील रोजच्या सूक्ष्म फरकांमुळे प्रत्येक PAP-AUC गणनेत त्याच चाचणीचा वैध Mu3 (ATCC 700698) छेद (denominator) आवश्यक असतो.',
        category: 'PAP-AUC',
      },
      {
        key: 'CFU/mL',
        term: 'CFU/mL (कॉलनी-फॉर्मिंग युनिट्स प्रति मिलीलीटर)',
        plainSummary: 'एगर प्लेटवरील दृश्य कॉलनीवरून मोजलेली प्रति मिलीलीटर द्रव नमुन्यातील जिवंत जिवाणूंची अंदाजे संख्या.',
        technicalDetail: 'log10 रूपांतरणापूर्वी colonyCount / (dilutionFraction * platedVolumeMl) या सूत्राने नियतात्मकपणे मोजले जाते.',
        category: 'PAP-AUC',
      },
      {
        key: 'Log10',
        term: 'Log10 रूपांतरण',
        plainSummary: 'एक गणितीय प्रमाण ज्यामध्ये +1 ची प्रत्येक पायरी दहापट अधिक जिवाणू दर्शवते (उदा. 1,000 = 3.0; 1,000,000 = 6.0).',
        technicalDetail: 'ट्रेपेझॉइडल एकीकरणासाठी मोठ्या संख्यांना रेषीय अक्षावर आणते. शून्य-कॉलनी प्लेट्स निवडलेल्या शून्य-कॉलनी धोरणानुसार हाताळल्या जातात.',
        category: 'PAP-AUC',
      },
      {
        key: 'Trapezoidal AUC',
        term: 'ट्रेपेझॉइडल नियम एकीकरण',
        plainSummary: 'मोजलेल्या प्रतिजैविक सांद्रतांदरम्यानचे छोटे भाग जोडून वक्राखालील एकूण क्षेत्रफळ काढण्याची मानक भूमितीय पद्धत.',
        technicalDetail: 'प्रत्येक लगतच्या जोडीसाठी (x_i, x_{i+1}), भाग क्षेत्रफळ = ((y_i + y_{i+1}) / 2) * (x_{i+1} - x_i) यांची सामायिक सांद्रता ग्रिडवर बेरीज केली जाते.',
        category: 'PAP-AUC',
      },
      {
        key: 'AUC Ratio',
        term: 'PAP-AUC गुणोत्तर (Test / Mu3)',
        plainSummary: 'चाचणी नमुन्याच्या उत्तरजीविता गुणाला त्याच चाचणीतील Mu3 नियंत्रण गुणाने भागणे.',
        technicalDetail: 'गुणोत्तर = AUC(Test) / AUC(Mu3). राउंडिंग त्रुटीशिवाय आवृत्ती-नियंत्रित मर्यादांशी (डिफ़ॉल्ट 0.90 व 1.30) तुलना केली जाते.',
        category: 'PAP-AUC',
      },
      {
        key: 'Replicate',
        term: 'प्रायोगिक प्रतिकृती (Replicate: R1, R2, R3)',
        plainSummary: 'मोजणी किंवा डायल्यूशनमधील चूक पकडण्यासाठी व अचूकता तपासण्यासाठी एकच प्लेट मोजणी एकापेक्षा जास्त वेळा करणे.',
        technicalDetail: 'एकाच स्ट्रेन व सांद्रतेच्या प्रतिकृती प्रोटोकॉल पद्धतीनुसार (सरासरी किंवा मध्यगा log10 CFU/mL) एकत्र केल्या जातात. जास्त फरक QA इशारा देतो.',
        category: 'Quality & Governance',
      },
      {
        key: 'Cold-Chain Excursion',
        term: 'कोल्ड-चेन तापमान बिघाड (Excursion)',
        plainSummary: 'वाहतुकीदरम्यान नमुना पेटी खूप गरम किंवा खूप थंड होणे, ज्यामुळे लॅब तपासणीपूर्वी जिवाणूंवर परिणाम होऊ शकतो.',
        technicalDetail: 'तापमान वाहक मर्यादेबाहेर असल्यास (आइस बॉक्स 2–8°C, पोर्टेबल इनक्यूबेटर 20–40°C, अ‍ॅम्बिएंट >30°C) किंवा हाताने बिघाड नोंदवल्यास आपोआप चिन्हांकित होते.',
        category: 'Field & Cold Chain',
      },
      {
        key: 'Separation of Duties',
        term: 'कर्तव्य विभाजन (स्वतंत्र तपासणी)',
        plainSummary: 'जी व्यक्ती प्रयोगाची माहिती भरते आणि गणना करते, तीच व्यक्ती त्यास औपचारिक मंजुरी देऊ शकत नाही.',
        technicalDetail: 'सर्व्हरवर लागू: समीक्षक स्वतः गणना केलेल्या चाचण्यांना मंजुरी देऊ शकत नाहीत, आणि प्रशासक मूळ प्लेट मोजणी न बदलता वापरकर्त्यांचे व्यवस्थापन करतात.',
        category: 'Quality & Governance',
      },
    ],
  },
  help: {
    badge: 'सोप्या भाषेतील मार्गदर्शिका व संदर्भ',
    title: 'मदत केंद्र',
    subtitle: 'तुमच्या भूमिकेसाठी संक्षिप्त मार्गदर्शिका, थेट मराठी/हिन्दी/इंग्रजी ऑडिओ चाचणी आणि प्रयोगशाळा संज्ञांचे सोपे अर्थ.',
    restartTourBtn: 'मार्गदर्शक टूर पुन्हा सुरू करा',
    quickGuidePrefix: 'त्वरित मार्गदर्शिका:',
    activeRolePill: 'तुमची सक्रिय भूमिका',
    roleGuides: {
      ADMIN: [
        'वापरकर्ता खाती व्यवस्थापित करण्यासाठी, भूमिका देण्यासाठी, लॉक खाती उघडण्यासाठी आणि खाती बंद करण्यासाठी सेटिंग्ज वापरा.',
        'प्रशासन व अनुपालन तपासण्यासाठी ऑडिट नोंदी आणि प्रोटोकॉल मर्यादा आवृत्त्या पहा.',
        'मूळ प्लेट मोजणी आणि वैद्यकीय तपासण्या रचनेनुसार प्रशासक खात्यांपासून वेगळ्या ठेवल्या आहेत.',
      ],
      ANALYST: [
        'डॅशबोर्डवरून नवीन प्रयोग तयार करा, प्रयोग स्क्रीनमध्ये कॉलनी मोजणी भरा किंवा CSV अपलोड करा आणि PAP-AUC विश्लेषण चालवा.',
        'गुणोत्तर गणनेपूर्वी प्रत्येक चाचणीत त्याच चाचणीचा वैध Mu3 (ATCC 700698) संदर्भ असणे आवश्यक आहे.',
        'स्वतंत्र समीक्षकाकडे पाठवण्यापूर्वी सर्व गंभीर (Blocking) QA त्रुटी दुरुस्त करा.',
      ],
      REVIEWER: [
        'स्वतंत्र मंजुरीसाठी प्रतीक्षित गणना झालेल्या चाचण्या पाहण्यासाठी डॅशबोर्डवरील प्राधान्य रांग तपासा.',
        'चाचणी Reviewed किंवा Returned करण्यापूर्वी प्रयोगशाळा QA मध्ये वक्र, QA चिन्हे आणि स्रोत तपासा.',
        'PAP-AUC विश्लेषणात मर्यादा बदलण्यासाठी लिखित वैज्ञानिक कारण आवश्यक असते आणि लॉक केलेल्या जुन्या चाचण्या कधीही बदलत नाहीत.',
      ],
      AUDITOR: [
        'प्रयोगशाळा चाचण्या, PHC नमुना प्रवास आणि प्रणाली ऑडिट नोंदींमध्ये तुमचे कार्यक्षेत्र पूर्णपणे केवळ-पाहणी (Read-Only) आहे.',
        'मागोव्यासाठी प्रयोग स्रोत, प्रोटोकॉल मर्यादा बदल नोंदी आणि क्षेत्रीय कोल्ड-चेन पुरावे तपासा.',
      ],
      LABORATORY_USER: [
        'केवळ-पाहणी मोडमध्ये प्रयोगशाळा चाचण्या, संवादात्मक PAP-AUC वक्र, QA तपासण्या आणि प्रिंट अहवाल पहा.',
        'विश्लेषक किंवा समीक्षक अधिकारांसाठी तुमच्या प्रणाली प्रशासकांशी संपर्क साधा.',
      ],
      PHC_COORDINATOR: [
        'तुमच्या PHC डॅशबोर्डवर नोंदणीकृत, रवानगी-प्रतीक्षित, मार्गस्थ, प्राप्त आणि नाकारलेल्या नमुन्यांवर लक्ष ठेवा.',
        'रेफरल लॅबकडे जाणारे नमुने पाहण्यासाठी PHC नेटवर्क वापरा (नोंदणीकृत व डेमो केंद्रे स्पष्ट वेगळी दिसतात).',
        'नमुना कोड किंवा क्षेत्रीय टीपमध्ये रुग्णाचे नाव किंवा फोन नंबर कधीही लिहू नका.',
      ],
      ASHA_CHW: [
        'क्षेत्रीय मुख्यपृष्ठावरून सुरुवात करा: गोळा केलेला स्वैब नोंदवण्यासाठी व QR कोड पाहण्यासाठी नवीन नमुना दाबा.',
        'PHC मध्ये नमुना जमा करताना एक-टॅप अपडेटसाठी PHC सुपूर्दगी दाबा.',
        'मोबाईल नेटवर्क नसल्यास नमुने डिव्हाइसवर सुरक्षित ऑफलाइन जतन होतात आणि ऑनलाइन होताच आपोआप सिंक होतात.',
      ],
    },
    methodTitle: 'PAP-AUC कसे कार्य करते (टप्प्याटप्प्याने)',
    methodSummary: 'थोडक्यात सारांश: त्याच दिवशी चालवलेल्या Mu3 नियंत्रण स्ट्रेनच्या तुलनेत चाचणी जिवाणू वाढत्या व्हॅन्कोमायसिन मात्रेत किती टिकतात याची आम्ही तुलना करतो.',
    methodBadge: 'संदर्भ कार्यपद्धती',
    methodIntro1: 'नियमित प्रतिजैविक चाचण्या',
    methodIntro2: 'चुकवू शकतात कारण केवळ काही पेशीच जास्त व्हॅन्कोमायसिन सांद्रतेत जिवंत राहतात.',
    methodIntro3: 'विविध व्हॅन्कोमायसिन एगर प्लेट्सवर जिवंत संख्या प्लॉट करून आणि वक्राचे क्षेत्रफळ मोजून हे सोडवते:',
    methodStep1Title: 'कॉलनी मोजणी ते CFU/mL:',
    methodStep2Title: 'Log10 आणि प्रतिकृती एकत्रीकरण:',
    methodStep2Text: 'प्रत्येक मोजणीचे (प्रोटोकॉलच्या शून्य-कॉलनी धोरणानुसार) log10 मध्ये रूपांतरण केले जाते व प्रतिकृतींची सरासरी किंवा मध्यगा काढली जाते.',
    methodStep3Title: 'त्याच चाचणीतील Mu3 शी तुलना:',
    methodStep3Part1: 'चाचणी नमुन्याच्या ट्रेपेझॉइडल AUC ला त्याच चाचणीतील',
    methodStep3Part2: 'AUC ने भागून',
    methodStep3Part3: 'काढला जातो.',
    methodStep4Title: 'आवृत्ती-नियंत्रित वर्गीकरण मर्यादा (Wootton et al., 2001 / ICMR):',
    methodStep4Text: 'गुणोत्तर < 0.90 = hVISA मर्यादेखाली; 0.90 ते 1.30 (सहित) = hVISA शी सुसंगत; > 1.30 = VISA / तज्ञ तपासणी श्रेणी.',
    safetyTitle: 'महत्त्वाची सुरक्षा व कार्यक्षेत्र मर्यादा',
    safetySummary: 'सूक्ष्मवेध हा संशोधन व प्रयोगशाळा कार्यप्रवाह मंच आहे — तो स्वतंत्र वैद्यकीय निदान यंत्र नाही.',
    safetyBadge: 'अनिवार्य खुलासा',
    safetyPoint1: 'PAP-AUC गुणोत्तरांसाठी पात्र सूक्ष्मजीवशास्त्रज्ञ देखरेख आवश्यक आहे; हा मंच एकट्याने प्रतिजैविक उपचार सुरू, बंद किंवा बदलू शकत नाही.',
    safetyPoint2Part1: 'ज्या नोंदीवर',
    safetyPoint2Part2: 'लिहिले आहे ती केवळ प्रातिनिधिक उदाहरणे आहेत. ज्या कोल्ड-चेन चिन्हांवर',
    safetyPoint2Part3: 'लिहिले आहे ती मानवी पुष्टी आहे, थेट IoT सेन्सर वाचन नाही.',
    glossaryTitle: 'वैज्ञानिक व क्षेत्रीय संज्ञा शब्दकोश',
    searchPlaceholder: 'संज्ञा शोधा (उदा. hVISA, Mu3, CFU/mL, कोल्ड-चेन)...',
    filterAll: 'सर्व',
  },
  audioTester: {
    title: 'मराठी, हिन्दी व इंग्रजी ऑडिओ तपासणी',
    subtitle: 'प्रत्येक भाषेचे ध्वनी वाचन स्वतंत्रपणे तपासा. मराठी (mr-IN) कधीही न कळवता हिन्दी किंवा इंग्रजीत बदलत नाही.',
    rescanBtn: (n) => `आवाज पुन्हा तपासा (${n})`,
    recordedPlayingTitle: (loc) => `रेकॉर्ड केलेला मराठी ऑडिओ सुरू आहे (${loc})`,
    nativePlayingTitle: (loc) => `ब्राउझरचा स्थानिक आवाज सुरू आहे (${loc})`,
    recordedDetail: (p) => `स्रोत: प्रमाणित रेकॉर्ड केलेली ऑडिओ फाइल ${p}`,
    nativeDetail: (v) => `स्रोत: Web SpeechSynthesis — ${v}`,
    unavailableTitle: (l) => `${l} ध्वनी उपलब्ध नाही`,
    notAvailableTitle: (l) => `या डिव्हाइसवर ${l} ऑडिओ उपलब्ध नाही`,
    recordedReady: 'रेकॉर्ड केलेला ऑडिओ तयार',
    nativeVoicePrefix: 'स्थानिक आवाज:',
    noVoiceInstalled: (loc) => `${loc} आवाज उपलब्ध नाही`,
    stopPlayback: 'ध्वनी थांबवा',
    testBtn: (l) => `${l} तपासा`,
    testVerifyErrBtn: (l) => `${l} तपासा (त्रुटी पडताळा)`,
    fallbackTitle: (n) => `आवश्यक रेकॉर्ड केलेल्या मराठी ऑडिओ फाइल्स (${n}/5 उपलब्ध)`,
    verifiedHint: 'HTTP Content-Type: audio/* द्वारे पडताळलेले',
    colAssetPath: 'अपेक्षित फाइल पथ',
    colPurpose: 'सूचनेचा उद्देश',
    colStatus: 'स्थिती',
    verifiedBadge: 'पडताळलेला ऑडिओ',
    missingBadge: 'फाइल गहाळ',
    langLabels: {
      mr: 'मराठी (Marathi)',
      hi: 'हिन्दी (Hindi)',
      en: 'इंग्रजी (English)',
    },
    assetDescriptions: {
      asha_sample_registration: 'आशा नमुना नोंदणीसाठी टप्प्याटप्प्याने मराठी ध्वनी सूचना',
      asha_phc_handover: 'PHC नमुना सुपूर्दगी व कुरिअर रवानगीसाठी मराठी ध्वनी सूचना',
      antibiotic_completion: 'मराठी समुदाय जनजागृती कार्ड: प्रतिजैविक कोर्स पूर्ण करा',
      cold_chain_storage: 'मराठी समुदाय जनजागृती कार्ड: नमुना आइस बॉक्समध्ये थंड ठेवा',
      sample_privacy: 'मराठी समुदाय जनजागृती कार्ड: निनावी नमुना गोपनीयता सूचना',
    },
  },
  auditLogs: {
    badge: 'अपरिवर्तनीय अनुपालन नोंदवही',
    title: 'प्रणाली ऑडिट नोंदी',
    subtitle: 'लॉगिन घटना, PAP-AUC गणना, प्रोटोकॉल मर्यादा बदल, स्वतंत्र तपासण्या व क्षेत्रीय नमुना सुपूर्दगीची सर्व्हर-बाजूची अपरिवर्तनीय नोंद.',
    demoScopeNotice: 'केवळ वेगळ्या कृत्रिम प्रदर्शन ऑडिट घटना दाखवल्या जात आहेत. वास्तविक वापरकर्ता नोंदी पूर्णपणे वेगळ्या आहेत.',
    workspaceScopeNotice: 'कार्यक्षेत्र ऑडिट इतिहास दाखवला जात आहे. वेब इंटरफेसवरून ऑडिट नोंदी संपादित किंवा हटवता येत नाहीत.',
    searchPlaceholder: 'कर्ता, चाचणी आयडी, कृती किंवा सारांशाने शोधा...',
    allActionsOption: (n) => `सर्व कृती (${n})`,
    matchingCount: (n) => `${n} जुळणाऱ्या नोंदी`,
    loadingText: 'ऑडिट नोंदी लोड होत आहेत...',
    emptyText: 'निवडलेल्या फिल्टरशी जुळणारी कोणतीही ऑडिट नोंद नाही.',
    colTimestamp: 'वेळ-नोंद',
    colActorRole: 'कर्ता व भूमिका',
    colRun: 'चाचणी आयडी',
    colActor: 'कर्ता',
    colRole: 'भूमिका',
    colAction: 'कृती',
    colSummary: 'सारांश',
    colDetails: 'तपशील',
    colSnapshotDiff: 'स्नॅपशॉट फरक',
    globalScope: 'जागतिक',
    runPrefix: 'चाचणी:',
    hidePayload: 'डेटा लपवा',
    hideDiff: 'फरक लपवा',
    inspectPayload: 'तपासा',
    snapshotHeading: 'ऑडिट स्नॅपशॉट तपशील',
    filterAria: 'कृती प्रकारानुसार फिल्टर करा',
  },
  phcDashboard: {
    badge: 'PHC समन्वयक डॅशबोर्ड',
    welcomePrefix: 'स्वागत आहे,',
    subtitle: 'नोंदणीकृत PHC नमुने, प्रलंबित रवानगी, कोल्ड-चेन इशारे आणि लॅब सुपूर्दगीचा मागोवा घ्या.',
    btnManageSamples: 'नमुने नोंदवा / व्यवस्थापित करा',
    btnClustersCamps: 'गट आणि शिबिरे',
    kpiRegistered: 'नोंदणीकृत नमुने',
    kpiPendingDispatch: 'रवानगी प्रलंबित',
    kpiInTransit: 'प्रवासात (In Transit)',
    kpiReceivedLab: 'लॅबमध्ये प्राप्त',
    kpiRejected: 'नाकारलेले नमुने',
    kpiColdAlerts: 'कोल्ड-चेन इशारे',
    lookupPlaceholder: 'अधिकृत नमुना प्रवास पाहण्यासाठी QR टोकन स्कैन करा किंवा Sample ID भरा...',
    searchingBtn: 'शोधत आहे...',
    trackSampleBtn: 'नमुना शोधा',
    pendingActionsTitle: 'प्रलंबित PHC कामे',
    pendingActionsSub: 'रवानगीच्या प्रतीक्षेत असलेले नमुने, कोल्ड-चेन पाठपुरावा, नाकारलेले नमुने आणि आगामी शिबिरे.',
    awaitingDispatchHeading: (n) => `PHC मधून रवानगी प्रतीक्षेत (${n})`,
    noPendingDispatch: 'रवानगीसाठी PHC मध्ये कोणताही नमुना प्रलंबित नाही.',
    stageLabel: 'टप्पा:',
    chwLabel: 'CHW:',
    updatingBtn: 'अद्यतनित होत आहे...',
    markDispatchedBtn: 'रवाना चिन्हांकित करा',
    qrJourneyBtn: 'QR व प्रवास',
    coldAlertsHeading: (n) => `कोल्ड-चेन इशारे, गहाळ पुरावे व नकार (${n})`,
    noColdAlerts: 'कोणतेही कोल्ड-चेन इशारे, गहाळ तापमान पुरावे किंवा नाकारलेले नमुने नाहीत.',
    rejectedTag: 'नाकारलेला',
    campsHeading: (n) => `नियोजित / सक्रिय फिरती शिबिरे (${n})`,
    manageCampsBtn: 'शिबिरे व्यवस्थापित करा',
    noUpcomingCamps: 'कोणतेही आगामी फिरते शिबिर नियोजित नाही.',
    leadLabel: 'प्रमुख:',
    estHouseholds: (n) => `अंदाजे ${n} कुटुंबे`,
    recentActivityTitle: 'अलीकडील नमुना हालचाल',
    recentActivitySub: 'तुमच्या PHC मधील ताजी वेळ-नोंदवलेली सुपूर्दगी आणि प्रयोगशाळा स्थिती अद्यतने.',
    loadingActivity: 'हालचाल लोड होत आहे...',
    noActivityYet: 'अद्याप कोणतीही नमुना प्रवास नोंद नाही.',
    byLabel: 'द्वारे',
    dispatchedNotice: (c) => `नमुना ${c} रवाना म्हणून नोंदवला गेला.`,
  },
  ashaField: {
    taskListAria: 'आशा क्षेत्रीय कामे',
    onlineBtn: 'ऑनलाइन (ऑफलाइन तपासण्यासाठी दाबा)',
    offlineBtn: 'ऑफलाइन मोड सुरू',
    activeAudioSource: 'सक्रिय ऑडिओ स्रोत:',
    recordedAudioSource: 'रेकॉर्ड केलेला ऑडिओ',
    nativeVoiceSource: 'ब्राउझर आवाज',
    tabRegisterTitle: '1. नवीन नमुना',
    tabRegisterSub: 'नोंदवा व QR कोड मिळवा',
    tabHandoverTitle: (n) => `2. PHC सुपूर्दगी (${n})`,
    tabHandoverSub: 'PHC मध्ये जमा पुष्टी करा',
    tabTrackTitle: (n) => `3. स्थिती पहा (${n})`,
    tabTrackSub: 'QR स्कैन किंवा प्रगती पहा',
    tabOfflineTitle: (n) => `4. ऑफलाइन रांग (${n})`,
    tabOfflineSub: (b) => `डिव्हाइसवर जतन (${b})`,
    formTitle: 'गोळा केलेला नमुना नोंदवा',
    formSub: 'फक्त सांकेतिक नमुना कोड आणि गावाचे नाव लिहा — रुग्णाचे नाव किंवा मोबाईल नंबर कधीही लिहू नका.',
    sampleIdLabel: 'नमुना आयडी (लेबल कोड)',
    newIdBtn: 'नवीन कोड',
    newIdTitle: 'नवीन कोड तयार करा',
    phcLabel: 'प्राथमिक आरोग्य केंद्र (PHC)',
    villageLabel: 'गाव / पाड्याचे नाव',
    villagePlaceholder: 'उदाहरण: लाहेरी पाडा',
    sampleTypeLabel: 'नमुन्याचा प्रकार कोणता? (एक निवडा)',
    sampleTypes: [
      { value: 'Wound swab', label: 'जखमेचा स्वैब (Wound swab)' },
      { value: 'Pus / abscess', label: 'पू / गळू (Pus)' },
      { value: 'Sputum', label: 'थुंकी / कफ (Sputum)' },
      { value: 'Blood sample', label: 'रक्त नमुना (Blood)' },
    ],
    coldBoxTitle: 'कोल्ड-बॉक्स तपासणी (हाताने नोंद — थेट सेन्सर नाही)',
    coldBoxOptions: {
      MANUAL_CONFIRMATION: 'आइस पॅक थंड व सीलबंद (हाताने ठीक)',
      MISSING_EVIDENCE: 'थर्मामीटर नाही / तापमान अज्ञात',
      TEMPERATURE_EXCURSION: 'बर्फ वितळला / पेटी गरम (इशारा)',
    },
    carrierBoxLabel: 'वाहक पेटी',
    carrierOptions: {
      ICE_BOX_2_8C: 'लस / आइस बॉक्स (2–8 °C)',
      PORTABLE_INCUBATOR: 'पोर्टेबल वाहक',
      AMBIENT_CARRIER: 'सामान्य तापमान वाहक',
    },
    tempInputLabel: 'थर्मामीटर नोंद (°C, ऐच्छिक)',
    tempPlaceholder: 'उपलब्ध नसल्यास रिकामे ठेवा',
    noteLabel: 'थोडक्यात क्षेत्रीय टीप (ऐच्छिक — रुग्णाचे नाव नको)',
    notePlaceholder: 'उदाहरण: सकाळच्या गृहभेटीत संकलन, दोन आइस पॅकसह सीलबंद',
    submitOfflineBtn: 'या डिव्हाइसवर ऑफलाइन जतन करा',
    submitSavingBtn: 'नमुना जतन होत आहे...',
    submitOnlineBtn: 'नमुना जतन करा व QR लेबल पहा',
    handoverTitle: 'PHC सुपूर्दगी यादी',
    handoverSub: 'तुम्ही नमुना प्राथमिक आरोग्य केंद्रात किंवा कुरिअरकडे देताना खालील बटण दाबा.',
    handoverEmptyTitle: 'सर्व गोळा केलेले नमुने सुपूर्द केले गेले!',
    handoverEmptySub: 'नवीन नमुना नोंदवा किंवा प्रयोगशाळेकडे गेलेले नमुने पाहण्यासाठी स्थिती पहा वापरा.',
    handedOverPhcBtn: 'PHC ला सुपूर्द केले',
    sentToCourierBtn: 'लॅब कुरिअरकडे पाठवले',
    showQrBtn: 'QR पहा',
    trackPlaceholder: 'Sample ID लिहा किंवा QR कोड स्कॅन करा...',
    findingBtn: 'शोधत आहे...',
    findSampleBtn: 'नमुना शोधा',
    qrStepsBtn: 'QR व टप्पे',
    progressSteps: ['गोळा केले', 'PHC मध्ये', 'प्रवासात', 'लॅबमध्ये', 'पूर्ण'],
    plainStatus: {
      collected: 'गोळा केले — PHC साठी तयार',
      atPhc: 'PHC मध्ये — पाठवण्यासाठी तयार',
      inTransit: 'लॅबच्या वाटेवर',
      receivedLab: 'लॅबमध्ये प्राप्त',
      completed: 'तपासणी पूर्ण',
      rejected: 'नाकारले — PHC शी संपर्क साधा',
    },
    offlineTitle: (n) => `या डिव्हाइसवर ऑफलाइन जतन (${n})`,
    offlineSub: (b) => `ब्राउझर ${b} मध्ये साठवलेले. नेटवर्क येताच नमुने आपोआप सिंक होतील.`,
    syncingBtn: 'सिंक होत आहे...',
    syncNowBtn: 'आता सिंक करा',
    offlineEmpty: 'कोणताही प्रलंबित ऑफलाइन नमुना नाही — डिव्हाइसवरील सर्व नोंदी सिंक झाल्या आहेत.',
    keepServerBtn: 'सर्व्हर नोंद ठेवा',
    renameRetryBtn: 'नाव बदलून पुन्हा प्रयत्न करा',
    missingRequiredError: 'कृपया Sample ID, गाव / पाड्याचे नाव आणि PHC केंद्र भरा.',
    savedOfflineNotice: (c) => `${c} या डिव्हाइसवर ऑफलाइन जतन झाले. ऑनलाइन होताच आपोआप सिंक होईल.`,
    registeredOnlineNotice: (c, qr) => `नमुना ${c} नोंदवला गेला! QR कोड ${qr} तयार आहे.`,
    markedPhcNotice: (c) => `${c} PHC ला सुपूर्द केल्याचे नोंदवले.`,
    markedDispatchedNotice: (c) => `${c} लॅबकडे पाठवल्याचे नोंदवले.`,
  },
  dashboard: {
    roleSubtitleMap: {
      ADMIN: {
        badge: 'प्रशासक कन्सोल',
        desc: 'वापरकर्ता खाती, भूमिका नेमणूक, प्रोटोकॉल आवृत्त्या आणि ऑडिट नोंदी व्यवस्थापित करा. लॅब प्लेट मोजणी व तपासण्या वेगळ्या राहतात.',
      },
      ANALYST: {
        badge: 'संशोधन विश्लेषक कार्यक्षेत्र',
        desc: 'चाचण्या तयार करा, प्लेट मोजणी भरा किंवा आयात करा, QA त्रुटी सोडवा आणि PAP-AUC गणना चालवा.',
      },
      REVIEWER: {
        badge: 'समीक्षक मंजुरी कक्ष',
        desc: 'गणना झालेल्या चाचण्यांची स्वतंत्र तपासणी करा, QA इशाऱ्यांना पुष्टी द्या आणि आवृत्ती-नियंत्रित मर्यादा व्यवस्थापित करा.',
      },
      AUDITOR: {
        badge: 'ऑडिटर अनुपालन दृश्य (केवळ पाहण्यासाठी)',
        desc: 'संपादन अधिकारांशिवाय ऑडिट इतिहास, प्रोटोकॉल बदल, प्रयोग स्रोत व क्षेत्रीय कोल्ड-चेन नोंदी पडताळा.',
      },
      LABORATORY_USER: {
        badge: 'प्रयोगशाळा दर्शक (केवळ पाहण्यासाठी)',
        desc: 'PAP-AUC वक्र, QA स्थिती व निर्यात केलेले अहवाल पहा. विश्लेषक किंवा समीक्षक अधिकारासाठी प्रशासकाशी संपर्क साधा.',
      },
      PHC_COORDINATOR: {
        badge: 'PHC समन्वयक डॅशबोर्ड',
        desc: 'प्राथमिक आरोग्य केंद्र नमुने, रवानगी व कोल्ड-चेन इशाऱ्यांचा मागोवा घ्या.',
      },
      ASHA_CHW: {
        badge: 'आशा / CHW क्षेत्रीय मुख्यपृष्ठ',
        desc: 'गावातील नमुने नोंदवा, PHC सुपूर्दगी नोंदवा आणि नेटवर्क नसताना ऑफलाइन जतन करा.',
      },
    },
    workspaceSuffix: 'कार्यक्षेत्र',
    adminKpis: [
      'सक्रिय गैर-डेमो खाती',
      'लॉक / निष्क्रिय खाती',
      'प्रोटोकॉल मर्यादा सुधारणा',
      'एकूण नोंदवलेल्या ऑडिट घटना',
    ],
    reviewerKpis: [
      'तपासणीसाठी प्रतीक्षित चाचण्या',
      'अमंजूर QA इशारे',
      'तपासलेल्या व लॉक चाचण्या',
      'आवृत्ती-नियंत्रित प्रोटोकॉल',
    ],
    auditorKpis: [
      'कार्यक्षेत्रातील ऑडिट घटना',
      'मर्यादा प्रशासन बदल',
      'तपासलेल्या / एकूण चाचण्या',
      'क्षेत्रीय कोल्ड-चेन अनुपालन इशारे',
    ],
    labUserKpis: [
      'दृश्य प्रयोगशाळा चाचण्या',
      'गणना झालेल्या PAP-AUC चाचण्या',
      'समीक्षक-मंजूर चाचण्या',
      'अवरोधक QA असलेल्या चाचण्या',
    ],
    analystDraftKpi: 'मसुदा / गणना आवश्यक',
    rbacDistTitle: 'RBAC वापरकर्ता वितरण (गैर-डेमो खाती)',
    openUserAdminLink: 'वापरकर्ता व भूमिका प्रशासन उघडा →',
    readOnlyLabPrefix: 'केवळ-पाहणी प्रयोगशाळा प्रवेश:',
    readOnlyLabBody: 'तुम्ही PAP-AUC प्रयोग, उत्तरजीविता वक्र, QA स्थिती व अहवाल पाहू शकता. चाचण्या तयार करणे, मोजणी बदलणे, तपासणी, ऑडिट नोंदी व क्षेत्रीय PHC विभाग अधिकृत भूमिकांपुरते मर्यादित आहेत.',
    networkSnapTitle: 'PHC व लॅब नेटवर्क आढावा:',
    registeredFacilitiesChip: 'नोंदणीकृत केंद्रे',
    syntheticDemoChip: 'कृत्रिम डेमो',
    inTransitChip: 'प्रवासात',
    receivedLabChip: 'लॅबमध्ये प्राप्त',
    rejectedChip: 'नाकारलेले',
    openOperationalNetworkLink: 'परिचालन नेटवर्क उघडा →',
    recentAuditTitle: 'अलीकडील अपरिवर्तनीय ऑडिट घटना',
    recentAuditSub: 'ताज्या प्रमाणित सुरक्षा, प्रोटोकॉल मर्यादा, तपासणी व क्षेत्रीय मागोवा कृती.',
    fullAuditTrailLink: 'संपूर्ण ऑडिट नोंदवही',
    noAuditEvents: 'अद्याप कोणतीही ऑडिट घटना नोंदलेली नाही.',
    colTimestamp: 'वेळ-नोंद',
    colActorRole: 'कर्ता व भूमिका',
    colAction: 'कृती',
    colSummary: 'सारांश',
    reviewQueueTitle: (n) => `स्वतंत्र तपासणी रांग (${n})`,
    reviewQueueSub: 'मंजुरीच्या प्रतीक्षेत असलेल्या गणना झालेल्या चाचण्या. तुम्ही स्वतः गणना केलेल्या चाचण्यांना मंजुरी देऊ शकत नाही.',
    noReviewQueue: 'सध्या तपासणीसाठी कोणतीही चाचणी प्रतीक्षारत नाही.',
    anotherReviewerBadge: 'इतर समीक्षक आवश्यक',
    readySignOffBadge: 'मंजुरीसाठी तयार',
    analystPrefix: 'विश्लेषक:',
    datePrefix: 'दिनांक:',
    isolatesUnit: 'चाचणी नमुने',
    inspectQaBtn: 'QA तपासा',
    reviewApproveBtn: 'तपासा व मंजूर करा',
    curvesBtn: 'वक्र',
    activeProtocolsTitle: (n) => `सक्रिय प्रोटोकॉल मर्यादा (${n})`,
    activeProtocolsSub: 'मर्यादा बदलासाठी लिखित कारण आवश्यक असते व लॉक केलेल्या जुन्या चाचण्या कधीही बदलत नाहीत.',
    configureLink: 'बदल करा →',
    zeroPolicyPrefix: 'शून्य धोरण:',
    gridPrefix: 'ग्रिड:',
    benchWorkTitle: (n) => `कृती आवश्यक असलेले काम (${n})`,
    benchWorkSub: 'मसुदा/अवैध स्थितीत किंवा QA त्रुटींमुळे अडकलेल्या चाचण्या.',
    criticalQaTag: 'गंभीर QA',
    fixQaBtn: 'QA त्रुटी सोडवा',
    enterCountsBtn: 'मोजणी भरा',
    adminRegisterTitle: (n) => `प्रयोगशाळा चाचणी नोंदवही (${n} चाचण्या)`,
    adminRegisterSummary: 'प्रशासक मूळ मोजणी न बदलता खाती, प्रोटोकॉल व ऑडिट नोंदी व्यवस्थापित करतात. केवळ-पाहणी मोडमध्ये पाहण्यासाठी उघडा.',
    readOnlyBadge: 'केवळ पाहणी',
    colInspect: 'तपासा',
    viewReportBtn: 'अहवाल पहा',
    auditorRegisterTitle: 'प्रयोग स्रोत व अनुपालन नोंदवही (केवळ पाहणी)',
    labUserRegisterTitle: 'प्रयोगशाळा PAP-AUC चाचण्या (केवळ पाहणी)',
    noExperimentsYet: 'अद्याप कोणताही प्रयोग नोंदलेला नाही.',
    samplePrefix: 'नमुना:',
    quickActionsPermittedPrefix: 'यासाठी अनुमत कृती:',
    manageUsersBtn: 'वापरकर्ते व भूमिका व्यवस्थापित करा',
    openQaApprovalBtn: 'QA व मंजुरी रांग उघडा',
    papProtocolsBtn: 'PAP-AUC व प्रोटोकॉल मर्यादा',
    reportsAuditBtn: 'अहवाल व ऑडिट इतिहास',
    phcLabNetworkBtn: 'PHC व लॅब परिचालन नेटवर्क',
    codedSampleLabel: 'सांकेतिक नमुना आयडी (अद्वितीय, निनावी)',
    codedSamplePlaceholder: 'उदा. SMP-WARDHA-2026-014',
    sampleTypeLabel: 'नमुना प्रकार',
    sampleTypePlaceholder: 'उदा. रक्त कल्चर / जखम स्वैब',
    collectionLocationLabel: 'संकलन ठिकाण',
    collectionLocationPlaceholder: 'उदा. गडचिरोली तालुका / वर्धा जिल्हा',
    facilityLabel: 'संबद्ध PHC किंवा प्रयोगशाळा',
    facilityPlaceholder: 'उदा. जिल्हा रेफरल सूक्ष्मजीवशास्त्र लॅब',
    responsiblePersonLabel: 'जबाबदार व्यक्ती',
    responsiblePersonPlaceholder: 'मुख्य विश्लेषक किंवा सूक्ष्मजीवशास्त्रज्ञ',
    demoIsolationNote: 'नियंत्रित डेमो मोड: तयार केलेल्या सर्व चाचण्या कृत्रिम डेमो डेटा म्हणून वेगळ्या ठेवल्या जातात',
    markDemoNote: 'ही चाचणी कृत्रिम / प्रात्यक्षिक डेटा म्हणून चिन्हांकित करा',
  },
  charts: {
    loadingAnalytics: 'दृश्य विश्लेषण लोड होत आहे...',
    labWorkflowTitle: 'प्रयोग कार्यप्रवाह व QA वितरण',
    labWorkflowSub: (n) => `सध्याच्या कार्यक्षेत्रातील ${n} चाचण्यांची वास्तविक स्थिती.`,
    labEmptyState: 'अद्याप कोणताही प्रयोग नोंदलेला नाही. तक्ते पाहण्यासाठी नवीन प्रयोग तयार करा किंवा डेमो लोड करा.',
    processingPipeline: 'प्रक्रिया व तपासणी टप्पे',
    qaValidationStatus: 'चाचण्यांमधील QA पडताळणी स्थिती',
    workflowLabels: {
      reviewed: 'तपासलेले',
      calculated: 'तपासणी प्रलंबित',
      validated: 'पडताळलेले',
      draft: 'मसुदा',
      invalidated: 'अवैध',
    },
    qaLabels: {
      clear: 'QA स्पष्ट',
      warningOnly: 'फक्त इशारे',
      critical: 'गंभीर अडथळे',
    },
    labActivityTitle: 'प्रयोग दिनांकाप्रमाणे लॅब कामकाज',
    labActivitySub: 'प्रत्यक्ष दिनांकांनुसार नोंदवलेल्या चाचण्या (एकूण विरुद्ध मंजूर).',
    labActivityEmpty: 'प्रयोगशाळा कामकाजाचा आलेख काढण्यासाठी पुरेसा डेटा नाही.',
    legendTotalRuns: 'एकूण चाचण्या',
    legendReviewed: 'तपासलेल्या',
    singleDateNote: (d) => `एकच सक्रिय दिनांक (${d}) दर्शवला आहे`,
    phcDistTitle: 'नमुना स्थिती व प्रवास वितरण',
    phcDistSub: (n) => `${n} नोंदणीकृत क्षेत्रीय नमुन्यांची थेट टप्पा गणना.`,
    phcNoSamples: 'अद्याप कोणताही क्षेत्रीय नमुना नोंदलेला नाही.',
    phcColdTitle: 'कोल्ड-चेन पुरावा तपशील',
    phcColdSub: 'हाताने केलेली पुष्टी लॉगर नोंदी आणि तापमान बिघाडापासून वेगळी दाखवते.',
    phcNoCold: 'अद्याप कोणताही कोल्ड-चेन पुरावा नोंदलेला नाही.',
    phcStages: {
      pending: 'रवानगी प्रलंबित (PHC)',
      inTransit: 'लॅबकडे प्रवासात',
      received: 'लॅबमध्ये प्राप्त / स्वीकृत',
      processing: 'प्रक्रिया सुरू',
      completed: 'विश्लेषण पूर्ण',
      rejected: 'नाकारलेले नमुने',
    },
    coldEvidence: {
      manual: 'हाताने पुष्टी (सेन्सर नाही)',
      sensor: 'सेन्सर / लॉगर नोंदवलेले',
      missing: 'तापमान पुरावा गहाळ',
      excursion: 'तापमान बिघाड (Excursion)',
    },
  },
  network: {
    title: 'PHC व रेफरल प्रयोगशाळा परिचालन नेटवर्क',
    subtitle: 'नोंदणीकृत प्राथमिक आरोग्य केंद्रांपासून रेफरल लॅबपर्यंत थेट नमुना हालचाल — वापरकर्ता-नोंदणीकृत केंद्रे कृत्रिम डेमोपासून वेगळी दर्शवत आहे.',
    filterAll: (n) => `सर्व (${n})`,
    filterRegistered: (n) => `नोंदणीकृत (${n})`,
    filterDemo: (n) => `कृत्रिम डेमो (${n})`,
    scopeTitle: 'निर्देशिका व्याप्ती:',
    scopePart1: 'केवळ या सूक्ष्मवेध डेटाबेसमध्ये जतन केलेली केंद्रे दर्शवली जातात. चिन्हांकित नोंदी',
    scopePart2: 'केवळ प्रातिनिधिक उदाहरणे आहेत — थेट सरकारी किंवा भागीदार लॅब जोडणी नाही.',
    emptyRegisteredTitle: 'अद्याप कोणतेही वापरकर्ता-नोंदणीकृत PHC किंवा प्रयोगशाळा केंद्र नोंदलेले नाही.',
    emptyRegisteredSub: 'PHC समन्वयक किंवा प्रशासक क्षेत्रीय कार्य → गट व शिबिरे मध्ये वास्तविक PHC गट नोंदवू शकतात.',
    emptyAll: 'सध्याच्या कार्यक्षेत्रात कोणतेही नेटवर्क केंद्र उपलब्ध नाही.',
    colPhcUnit: 'PHC / क्षेत्रीय संकलन केंद्र',
    colSampleMovement: 'नमुना हालचाल व प्रलंबित रांग',
    colReferralLab: 'रेफरल लॅब लक्ष्य व प्रक्रिया',
    pendingDispatchLabel: 'रवानगी प्रलंबित:',
    inTransitLabel: 'प्रवासात:',
    coldAlertSuffix: 'कोल्ड इशारा',
    atLabLabel: 'लॅबमध्ये:',
    processingLabel: 'प्रक्रियेत:',
    doneLabel: 'पूर्ण:',
    rejectedLabel: 'नाकारलेले:',
    drilldownTitle: (name, n) => `${name} चे नमुने (${n})`,
    drilldownSub: (lab) => `रेफरल लक्ष्य: ${lab} · संपूर्ण QR व ९-टप्प्यांचा प्रवास पाहण्यासाठी नमुन्यावर क्लिक करा.`,
    closeDrilldown: 'तपशील बंद करा',
    drilldownEmpty: 'या PHC गटासाठी अद्याप कोणताही नमुना नोंदलेला नाही.',
    colSampleVillage: 'नमुना आयडी व गाव',
    colCurrentStage: 'सध्याचा टप्पा',
    colColdEvidence: 'कोल्ड-चेन पुरावा',
    colJourney: 'प्रवास',
    labSummaryHeading: (n) => `स्थानिक नोंदींमध्ये संदर्भित रेफरल प्रयोगशाळा (${n})`,
    linkedPhcs: 'जोडलेले PHC:',
    labReferenceStatus: 'स्थिती: पोर्टल संदर्भ केंद्र (बाह्य HL7/LIS जोडणी सक्रिय नाही)',
  },
  sampleJourney: {
    stages: {
      SAMPLE_COLLECTED: { label: '1. नमुना संकलित', shortLabel: 'संकलित' },
      REGISTERED_AT_PHC: { label: '2. PHC मध्ये नोंदणी', shortLabel: 'PHC नोंद' },
      PREPARED_FOR_DISPATCH: { label: '3. रवानगीसाठी तयार', shortLabel: 'तयार' },
      DISPATCHED: { label: '4. नमुना रवाना', shortLabel: 'रवाना' },
      IN_TRANSIT: { label: '5. नमुना प्रवासात', shortLabel: 'प्रवासात' },
      RECEIVED_AT_LAB: { label: '6. प्रयोगशाळेत प्राप्त', shortLabel: 'लॅबमध्ये' },
      SAMPLE_ACCEPTED: { label: '7a. नमुना स्वीकृत', shortLabel: 'स्वीकृत' },
      SAMPLE_REJECTED: { label: '7b. नमुना नाकारला', shortLabel: 'नाकारला' },
      PROCESSING_STARTED: { label: '8. प्रक्रिया सुरू', shortLabel: 'प्रक्रियेत' },
      ANALYSIS_COMPLETED: { label: '9. विश्लेषण पूर्ण', shortLabel: 'पूर्ण' },
    },
    evidenceBadges: {
      excursion: 'तापमान बिघाड / उल्लंघन',
      sensor: 'सेन्सर नोंदवलेले',
      missing: 'तापमान पुरावा गहाळ',
      manual: 'फक्त हाताने पुष्टी',
      noSensor: '(सेन्सर नाही)',
      typedSuffix: 'नोंदवलेले',
      loggerFallback: 'लॉगर',
    },
    modalTitle: 'नमुना प्रवास व QR मागोवा',
    currentStageLabel: 'सध्याचा टप्पा:',
    closeAria: 'नमुना प्रवास बंद करा',
    nonPiiQrTitle: 'गैर-PII QR नमुना ओळखपत्र',
    nonPiiQrDesc: 'यात फक्त निनावी नमुना कोड असतो. प्रवास पाहण्यासाठी लॉगिन आवश्यक आहे; रुग्णाची वैयक्तिक माहिती उघड होत नाही.',
    copiedBtn: 'कॉपी झाले',
    copyCodeBtn: 'कोड कॉपी करा',
    printLabelBtn: 'लेबल प्रिंट करा',
    coldChainStatusTitle: 'कोल्ड-चेन पुरावा स्थिती',
    carrierMethodLabel: 'वाहक पद्धत',
    transitDurationLabel: 'प्रवास कालावधी',
    linkedRunLabel: 'संबद्ध लॅब चाचणी',
    notLinkedYet: 'अद्याप जोडलेले नाही',
    monitoringTransparencyTitle: 'देखरेख पारदर्शकता:',
    monitoringTransparencyBody: 'हाताने केलेली पुष्टी कधीही थेट सेन्सर वाचन मानली जात नाही. सेन्सर-प्रमाणित स्थितीसाठी तापमान (°C) आणि लॉगर/सेन्सर आयडी दोन्ही आवश्यक आहेत.',
    progressTitle: 'नमुना प्रवास प्रगती',
    recordNextTitle: 'पुढील नमुना प्रवास टप्पा नोंदवा',
    stageFieldLabel: 'प्रवास टप्पा',
    locationFieldLabel: 'ठिकाण / केंद्र',
    locationPlaceholder: 'PHC / प्रवास ठिकाण / लॅब बेंच',
    coldEvidenceFieldLabel: 'कोल्ड-चेन पुरावा',
    coldEvidenceOptions: {
      MANUAL_CONFIRMATION: 'हाताने पुष्टी (सेन्सर नाही)',
      SENSOR_RECORDED: 'सेन्सर / डेटा-लॉगर वाचन',
      MISSING_EVIDENCE: 'तापमान पुरावा गहाळ',
      TEMPERATURE_EXCURSION: 'तापमान बिघाड / उल्लंघन',
    },
    tempFieldLabel: 'नोंदवलेले तापमान (°C, ऐच्छिक)',
    sensorIdFieldLabel: 'सेन्सर / लॉगर आयडी (फक्त खरा सेन्सर असल्यास)',
    sensorIdPlaceholder: 'हाताने असल्यास रिकामे ठेवा',
    notesFieldLabel: 'घटना टीप',
    notesPlaceholder: 'सील तपासणी, नमुना गुणवत्ता, सुपूर्दगी तपशील',
    recordingBtn: 'नोंद होत आहे...',
    recordEventBtn: 'प्रवास टप्पा नोंदवा',
    timelineHeading: (n) => `नोंदवलेली नमुना प्रवास वेळापत्रक (${n} घटना)`,
    byPrefix: 'द्वारे:',
  },
  scientificQuality: {
    title: 'वैज्ञानिक गुणवत्ता आणि पुनरुत्पादनीयता मूल्यांकन',
    subtitle: 'चाचणी नोंदी, QA चिन्हे, संदर्भ ओळख, प्रोटोकॉल रचना आणि स्रोतावर आधारित पाच नियतात्मक ऑडिट स्तंभ.',
    pillarsPassing: (p, f) => `${p}/5 स्तंभ उत्तीर्ण${f > 0 ? ` · ${f} अनुत्तीर्ण` : ''}`,
    statusLabels: { PASS: 'उत्तीर्ण', FAIL: 'अनुत्तीर्ण', ATTENTION: 'तपासा' },
    footerNote: 'केवळ नियतात्मक गुणवत्ता निकष — कोणतीही कृत्रिम वैद्यकीय टक्केवारी तयार केली जात नाही.',
    pillars: {
      completeness: 'डेटा पूर्णता',
      qa: 'QA पडताळणी',
      reference: 'संदर्भ वैधता',
      protocol: 'प्रोटोकॉल वैधता',
      reproducibility: 'पुनरुत्पादनीयता',
    },
    reviewedLocked: 'तपासलेले व लॉक',
    notCalculated: 'गणना झालेली नाही',
    noObsYet: 'अद्याप कोणतीही प्लेट-मोजणी नोंदलेली नाही.',
    qaClearMsg: 'सर्व नियतात्मक QA तपासण्या स्पष्ट आहेत.',
    zeroUnspecifiedMsg: 'शून्य-कॉलनी धोरण अनिर्दिष्ट (UNSPECIFIED) आहे — स्पष्ट नियम निवडा.',
    reproMissingMsg: 'गणना गहाळ किंवा बदलानंतर अवैध; स्नॅपशॉट लॉक करण्यासाठी पुन्हा गणना करा.',
  },
  sideBySide: {
    title: 'समोरासमोर प्रयोग तुलना',
    subtitle: 'कोणत्याही दोन निवडलेल्या चाचण्यांमधील PAP-AUC वक्र, Mu3 आधार, मर्यादा, QA इशारे आणि वर्गीकरणाची तुलना करा.',
    minTwoRequired: (n) => `समोरासमोर तुलनेसाठी किमान दोन चाचण्या आवश्यक आहेत. सध्या ${n} चाचणी उपलब्ध आहे.`,
    runALabel: 'चाचणी A:',
    runBLabel: 'चाचणी B:',
    expALabel: 'प्रयोग A',
    expBLabel: 'प्रयोग B',
    compatWarningTitle: (n) => `पद्धती सुसंगतता इशारा (${n} फरक आढळले)`,
    compatOkTitle: 'प्रोटोकॉल सुसंगत:',
    compatOkBody: 'दोन्ही प्रयोगांमध्ये समान प्रोटोकॉल आवृत्ती, सांद्रता ग्रिड, मर्यादा, शून्य-कॉलनी नियम, संदर्भ स्ट्रेन आणि वैध गणना स्थिती आहे.',
    noCalcYet: 'या प्रयोगासाठी अद्याप PAP-AUC गणना केलेली नाही.',
    protoVersionLabel: 'प्रोटोकॉल व आवृत्ती',
    refStrainLabel: 'संदर्भ स्ट्रेन',
    thresholdsLabel: 'मर्यादा (hVISA / VISA)',
    sameRunMu3Label: 'त्याच चाचणीतील Mu3 AUC',
    zeroPolicyLabel: 'शून्य धोरण',
    qaWarnCritLabel: 'QA इशारे / गंभीर',
    colTestIsolate: 'चाचणी नमुना',
    colAuc: 'AUC',
    colRatio: 'गुणोत्तर',
    colClassification: 'वर्गीकरण',
  },
  thresholdChart: {
    noIsolates: 'प्रोटोकॉल मर्यादांशी PAP-AUC गुणोत्तर प्लॉट करण्यासाठी अद्याप कोणताही गणना केलेला चाचणी नमुना उपलब्ध नाही.',
    title: 'PAP-AUC गुणोत्तर विरुद्ध प्रोटोकॉल मर्यादा',
    subtitle: (ref, atcc, v) =>
      `प्रोटोकॉल v${v} वर्गीकरण मर्यादांविरुद्ध त्याच चाचणीतील Test / ${ref} (${atcc}) AUC गुणोत्तर. वक्र ठळक करण्यासाठी नमुन्यावर क्लिक करा.`,
    belowPrefix: 'खाली <',
    hvisaPrefix: 'hVISA',
    inclSuffix: '(सहित)',
    visaPrefix: 'VISA >',
    incompleteLabel: 'अपूर्ण / गणना अशक्य',
    xAxisLabel: 'PAP-AUC गुणोत्तर (Test नमुना AUC ÷ त्याच चाचणीतील Mu3 AUC)',
    testAucPrefix: 'Test AUC:',
    mu3AucPrefix: 'Mu3 AUC:',
    ratioPrefix: 'गुणोत्तर:',
  },
  settingsExtra: {
    adminMenuLabel: 'प्रशासक: वापरकर्ते व भूमिका',
    demoPasswordDisabled: 'नियंत्रित डेमो खात्यांसाठी पासवर्ड बदलणे बंद आहे. पासवर्ड बदलण्यासाठी नोंदणीकृत संस्थागत खात्याने लॉगिन करा.',
    controlledDemoSession: 'नियंत्रित डेमो सत्र',
    adminTitle: 'प्रणाली प्रशासक: वापरकर्ता व भूमिका व्यवस्थापन',
    adminSub: 'कर्मचारी खाती तयार करा, RBAC भूमिका द्या, खाती बंद करा किंवा चुकीच्या पासवर्डनंतर लॉक झालेली खाती उघडा. भूमिका बदलल्यास सक्रिय सत्रे आपोआप बंद होतात.',
    provisionTitle: 'नवीन कर्मचारी खाते तयार करा',
    usernamePlaceholder: 'वापरकर्ता नाव (उदा. dr.kulkarni)',
    fullNamePlaceholder: 'पूर्ण नाव',
    emailPlaceholder: 'संस्थागत ईमेल',
    passwordPlaceholder: 'प्रारंभिक पासवर्ड (८+ अक्षरे, अक्षर+अंक)',
    createAccountBtn: 'खाते तयार करा',
    colUser: 'वापरकर्ता',
    colRole: 'भूमिका',
    colStatus: 'स्थिती',
    colActions: 'कृती',
    loadingUsers: 'वापरकर्ते लोड होत आहेत...',
    statusDeactivated: 'बंद',
    statusLocked: 'लॉक',
    statusActive: 'सक्रिय',
    unlockBtn: 'अनलॉक करा',
    deactivateBtn: 'बंद करा',
    activateBtn: 'सक्रिय करा',
  },
  faceCamera: {
    passwordTab: 'पासवर्ड',
    cameraTab: 'कॅमेरा फेस लॉगिन',
    cameraLoginSub: 'ओव्हल मार्गदर्शकामध्ये चेहरा मध्यभागी ठेवा आणि जतन केलेल्या फेस कॅप्चरशी पडताळणीसाठी कॅप्चर दाबा.',
    optionalUsernameLabel: 'वापरकर्ता नाव (१-टॅप जुळणीसाठी ऐच्छिक)',
    optionalUsernameHint: 'नोंदणीकृत खात्यांमधून स्वयंचलित जुळणीसाठी रिक्त ठेवा किंवा थेट पडताळणीसाठी वापरकर्ता नाव द्या.',
    startingCamera: 'फ्रंट कॅमेरा सुरू होत आहे...',
    cameraUnavailable: 'थेट कॅमेरा उपलब्ध नाही किंवा परवानगी नाकारली आहे. ब्राउझरमध्ये कॅमेरा परवानगी द्या आणि कॅमेरा पुन्हा सुरू करा.',
    cameraHint: 'समोरील प्रकाश व्यवस्थित ठेवा आणि ओव्हल फ्रेममध्ये स्थिर राहा.',
    retryCameraBtn: 'कॅमेरा पुन्हा सुरू करा',
    shutterBtn: 'चेहरा कॅप्चर करा',
    retakeBtn: 'पुन्हा घ्या',
    confirmLoginBtn: 'पडताळा आणि लॉगिन करा',
    confirmEnrollBtn: 'फेस कॅप्चर जतन करा',
    processingBtn: 'प्रक्रिया सुरू...',
    labelPrompt: 'कॅप्चर नाव (ऐच्छिक)',
    qualityGood: 'प्रकाश आणि फ्रेमिंग योग्य आहे',
    qualityLowLight: 'खूप अंधार आहे — समोरच्या प्रकाशात या',
    qualityTooBright: 'खूप जास्त प्रकाश — थेट चमक टाळा',
    qualityLowDetail: 'स्पष्ट तपशिलासाठी चेहरा थोडा जवळ ठेवा',
    capturedPreviewAlt: 'कॅप्चर केलेल्या चेहऱ्याचे पूर्वावलोकन',
    liveFeedAlt: 'थेट कॅमेरा चेहरा पूर्वावलोकन',
    livenessLabel: 'लाइव्हनेस आणि फ्रेमिंग गुण',
    regToggleAddFace: 'कॅमेरा लॉगिनसाठी आता चेहरा कॅप्चर करा',
    regToggleRemoveFace: 'सध्या फेस कॅप्चर वगळा',
    regFaceReady: 'नवीन खात्यासोबत जतन करण्यासाठी फेस कॅप्चर तयार आहे.',
    settingsMenuLabel: 'कॅमेरा फेस लॉक',
    settingsHeading: 'कॅमेरा फेस लॉक आणि जतन केलेले कॅप्चर',
    settingsSub: 'विश्वासार्ह टच-फ्रेंडली कॅमेरा फेस लॉगिनसाठी वेगवेगळ्या प्रकाशात कमाल ५ संदर्भ फेस कॅप्चर जतन करा.',
    settingsDemoDisabled: 'नियंत्रित डेमो सत्रांसाठी कॅमेरा फेस लॉक नोंदणी बंद आहे. फेस कॅप्चर जतन करण्यासाठी मानक खात्याने लॉगिन किंवा नोंदणी करा.',
    settingsStorageNote: 'कॅप्चर केलेले फोटो आणि बायोमेट्रिक वर्णक या सर्व्हरवर तुमच्या खाते वॉल्टमध्ये सुरक्षितपणे जतन केले जातात आणि कधीही हटवता येतात.',
    storedCapturesHeading: 'जतन केलेले फेस कॅप्चर',
    noCapturesYet: 'अद्याप कोणतेही फेस कॅप्चर जतन केलेले नाही. पहिला कॅप्चर जोडण्यासाठी खालील कॅमेरा पॅनेल वापरा.',
    addCaptureHeading: 'नवीन फेस कॅप्चर जोडा',
    maxCapturesNote: 'प्रत्येक खात्यात कमाल ५ कॅप्चर ठेवले जातात; ६वा जोडल्यास सर्वात जुना कॅप्चर आपोआप बदलला जातो.',
    deleteCaptureBtn: 'हटवा',
    disableAllBtn: 'फेस लॉक बंद करा व सर्व कॅप्चर हटवा',
    capturedOnPrefix: 'कॅप्चर:',
    enrollSuccess: 'फेस कॅप्चर जतन झाला आणि कॅमेरा फेस लॉगिन सुरू झाले.',
    deleteCaptureSuccess: 'निवडलेला फेस कॅप्चर हटवला.',
    disableSuccess: 'कॅमेरा फेस लॉक बंद झाले आणि सर्व जतन केलेले कॅप्चर हटवले गेले.',
    regWithFaceTab: 'फेस कॅम (पासवर्डशिवाय)',
    regWithPasswordTab: 'पासवर्ड सेटअप',
    regFaceNoPasswordNote: 'पासवर्डची गरज नाही — कॅमेरा फेस लॉगिनसाठी थेट कॅमेऱ्यातून तुमचा चेहरा कॅप्चर करा.',
    cameraCaptureRequired: 'खाते तयार करण्यापूर्वी कृपया थेट कॅमेऱ्यातून तुमचा चेहरा कॅप्चर करा.',
  },
};

const BUNDLES: Record<TribalLanguageCode, SiteTranslationBundle> = {
  en: EN_BUNDLE,
  hi: HI_BUNDLE,
  mr: MR_BUNDLE,
};

export function getSiteText(lang: TribalLanguageCode): SiteTranslationBundle {
  return BUNDLES[lang] ?? EN_BUNDLE;
}

export function getGlossaryMap(lang: TribalLanguageCode) {
  const entries = getSiteText(lang).glossary.entries;
  return new Map(entries.map((item) => [item.key.toLowerCase(), item]));
}

export function formatZeroPolicyLabel(policy: string, lang: TribalLanguageCode): string {
  if (lang === 'hi') {
    switch (policy) {
      case 'DETECTION_LIMIT':
        return 'डिटेक्शन सीमा';
      case 'FLOOR_ZERO':
        return 'शून्य आधार (0.000 log10)';
      case 'EXCLUDE_POINT':
        return 'शून्य-कॉलोनी बिंदु छोड़ें';
      case 'UNSPECIFIED':
        return 'अनिर्दिष्ट';
      default:
        return policy.replace(/_/g, ' ');
    }
  }
  if (lang === 'mr') {
    switch (policy) {
      case 'DETECTION_LIMIT':
        return 'तपासणी मर्यादा';
      case 'FLOOR_ZERO':
        return 'शून्य आधार (0.000 log10)';
      case 'EXCLUDE_POINT':
        return 'शून्य-कॉलनी बिंदू वगळा';
      case 'UNSPECIFIED':
        return 'अनिर्दिष्ट';
      default:
        return policy.replace(/_/g, ' ');
    }
  }
  return policy.replace(/_/g, ' ');
}

export function formatColdMethodLabel(method: ColdChainMethod, lang: TribalLanguageCode): string {
  const map = getSiteText(lang).ashaField.carrierOptions;
  return map[method] ?? String(method).replace(/_/g, ' ');
}

export function formatLocalizedStageLabel(stage: SampleJourneyStage, lang: TribalLanguageCode): string {
  return getSiteText(lang).sampleJourney.stages[stage]?.label ?? stage.replace(/_/g, ' ');
}
