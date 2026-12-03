import type {
  AdminUserRecord,
  AuditEvent,
  AuthConfigResponse,
  AuthSessionResponse,
  AuthUser,
  BulkSyncResponse,
  CampStatus,
  ColdChainEvidenceType,
  ColdChainMethod,
  ComparativeDataset,
  ConnectivityProfile,
  DashboardSummary,
  DemoPersonaRole,
  DispatchJourneyDetail,
  DispatchStatus,
  ExperimentDetail,
  ExperimentSummaryItem,
  FaceCaptureRecord,
  FieldSampleDispatch,
  ForgotPasswordResponse,
  MobileClinicCamp,
  ProtocolProfile,
  ProtocolThresholdChange,
  ReferenceStrain,
  RegisterUserResponse,
  ReviewDecision,
  SampleJourneyStage,
  StrainRole,
  TribalCluster,
  TribalLanguageCode,
  TribalOutreachOverview,
  UserRole,
} from '../types/hvisa.ts';

export const AUTH_TOKEN_STORAGE_KEY = 'hvisa_auth_token_v1';
const CSRF_COOKIE_NAME = 'sukshmavedh_csrf';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let inMemoryCsrfToken: string | null = null;
let inMemorySessionToken: string | null = null;

function isEmbeddedIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token ? token.trim() : null;
}

export function setInMemorySessionToken(token: string | null): void {
  inMemorySessionToken = token ? token.trim() : null;
}

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  for (const part of document.cookie.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    if (key !== CSRF_COOKIE_NAME) continue;
    const raw = part.slice(idx + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken || readCsrfCookie();
}

export function clearLegacyAuthToken(): void {
  inMemorySessionToken = null;
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (isEmbeddedIframe()) {
    headers.set('X-Iframe-Context', '1');
  }
  if (inMemorySessionToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
  }

  const method = String(options.method || 'GET').toUpperCase();
  if (STATE_CHANGING_METHODS.has(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
  }

  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (data && (data.error || data.message)) ||
      `Request failed (${response.status})`;
    const error = new Error(message) as Error & { status?: number; data?: unknown };
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data as T;
}

export const api = {
  getAuthConfig() {
    return apiRequest<AuthConfigResponse>('/api/auth/config');
  },

  async getAuthSession() {
    const res = await apiRequest<AuthSessionResponse>('/api/auth/session');
    if (res.csrfToken) {
      setCsrfToken(res.csrfToken);
    }
    return res;
  },

  registerUser(input: {
    username: string;
    displayName: string;
    email: string;
    password?: string;
    preferredLanguage?: TribalLanguageCode;
    faceCapture?: {
      captureDataUrl: string;
      descriptor: number[];
      livenessScore: number;
      label?: string;
    };
  }) {
    return apiRequest<RegisterUserResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async loginWithPassword(username: string, password: string) {
    const res = await apiRequest<AuthSessionResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (res.csrfToken) {
      setCsrfToken(res.csrfToken);
    }
    setInMemorySessionToken(res.token ?? null);
    return res;
  },

  async loginWithFace(input: {
    username?: string;
    descriptor: number[];
    captureDataUrl?: string;
    livenessScore?: number;
  }) {
    const res = await apiRequest<AuthSessionResponse & { similarity?: number }>(
      '/api/auth/face-login',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    if (res.csrfToken) {
      setCsrfToken(res.csrfToken);
    }
    setInMemorySessionToken(res.token ?? null);
    return res;
  },

  listFaceCaptures() {
    return apiRequest<{ captures: FaceCaptureRecord[] }>('/api/auth/face/captures');
  },

  enrollFaceCapture(input: {
    captureDataUrl: string;
    descriptor: number[];
    livenessScore: number;
    label?: string;
  }) {
    return apiRequest<{
      user: AuthUser;
      capture: FaceCaptureRecord;
      captures: FaceCaptureRecord[];
    }>('/api/auth/face/enroll', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  deleteFaceCapture(captureId: string) {
    return apiRequest<{ user: AuthUser; captures: FaceCaptureRecord[] }>(
      `/api/auth/face/captures/${encodeURIComponent(captureId)}`,
      {
        method: 'DELETE',
      }
    );
  },

  disableFaceLock() {
    return apiRequest<{ user: AuthUser }>('/api/auth/face/enroll', {
      method: 'DELETE',
    });
  },

  async loginAsDemo(role: DemoPersonaRole) {
    const res = await apiRequest<AuthSessionResponse>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    if (res.csrfToken) {
      setCsrfToken(res.csrfToken);
    }
    setInMemorySessionToken(res.token ?? null);
    return res;
  },

  requestPasswordResetOtp(username: string, email: string) {
    return apiRequest<ForgotPasswordResponse>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ username, email }),
    });
  },

  async resetPasswordWithOtp(input: {
    username: string;
    email: string;
    otp: string;
    newPassword: string;
  }) {
    const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setCsrfToken(null);
    return res;
  },

  changePassword(_role: UserRole | undefined, currentPassword: string, newPassword: string) {
    return apiRequest<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  updateUserPreferences(
    _role: UserRole | undefined,
    patch: { preferredLanguage?: TribalLanguageCode; highContrast?: boolean }
  ) {
    return apiRequest<{ user: AuthUser }>('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  async logout(allDevices = false) {
    try {
      return await apiRequest<{ ok: boolean }>('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ allDevices }),
      });
    } finally {
      setCsrfToken(null);
      setInMemorySessionToken(null);
    }
  },

  // ==================== Admin User Management ====================

  adminListUsers() {
    return apiRequest<{ users: AdminUserRecord[] }>('/api/admin/users');
  },

  adminCreateUser(input: {
    username: string;
    displayName: string;
    email: string;
    role: UserRole;
    password: string;
  }) {
    return apiRequest<{ user: AdminUserRecord }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  adminUpdateUserRole(userId: string, role: UserRole) {
    return apiRequest<{ user: AdminUserRecord }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  adminSetUserActive(userId: string, isActive: boolean) {
    return apiRequest<{ user: AdminUserRecord }>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  adminUnlockUser(userId: string) {
    return apiRequest<{ user: AdminUserRecord }>(`/api/admin/users/${userId}/unlock`, {
      method: 'POST',
    });
  },

  // ==================== Laboratory & Analysis APIs ====================

  getDashboard(_role?: UserRole) {
    return apiRequest<DashboardSummary>('/api/dashboard');
  },

  getComparativeData(_role?: UserRole) {
    return apiRequest<ComparativeDataset>('/api/comparative');
  },

  getAuditHistory(_role?: UserRole) {
    return apiRequest<{ events: AuditEvent[] }>('/api/audit');
  },

  getProtocols(_role?: UserRole) {
    return apiRequest<{ protocols: ProtocolProfile[]; referenceStrains: ReferenceStrain[] }>(
      '/api/protocols'
    );
  },

  getProtocolHistory(protocolId: string) {
    return apiRequest<{ history: ProtocolThresholdChange[] }>(`/api/protocols/${protocolId}/history`);
  },

  createProtocol(
    _role: UserRole | undefined,
    input: Omit<ProtocolProfile, 'id' | 'updatedAt' | 'updatedBy'>
  ) {
    return apiRequest<ProtocolProfile>('/api/protocols', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateProtocol(
    _role: UserRole | undefined,
    protocolId: string,
    patch: Partial<ProtocolProfile> & { changeReason?: string }
  ) {
    return apiRequest<ProtocolProfile>(`/api/protocols/${protocolId}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  listExperiments(_role?: UserRole) {
    return apiRequest<ExperimentSummaryItem[]>('/api/experiments');
  },

  getExperiment(_role: UserRole | undefined, id: string) {
    return apiRequest<ExperimentDetail>(`/api/experiments/${id}`);
  },

  createExperiment(
    _role: UserRole | undefined,
    input: {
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
    }
  ) {
    return apiRequest<ExperimentDetail>('/api/experiments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateExperimentMetadata(
    _role: UserRole | undefined,
    id: string,
    patch: Partial<{
      runId: string;
      sampleId: string;
      collectionLocation: string;
      sampleType: string;
      associatedFacility: string;
      responsiblePerson: string;
      experimentDate: string;
      protocolProfileId: string;
      referenceStrainId: string;
      analystId: string;
      notes: string;
    }>
  ) {
    return apiRequest<ExperimentDetail>(`/api/experiments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  saveObservations(
    _role: UserRole | undefined,
    experimentId: string,
    observations: Array<{
      id?: string;
      strainId: string;
      strainRole: StrainRole;
      vancomycinConcentrationMgL: number;
      replicateId: string;
      dilutionFraction: number;
      platedVolumeMl: number;
      colonyCount: number;
      dataOrigin?: string;
    }>,
    uploadSource: 'MANUAL' | 'CSV_UPLOAD' = 'MANUAL'
  ) {
    return apiRequest<ExperimentDetail>(`/api/experiments/${experimentId}/observations`, {
      method: 'PUT',
      body: JSON.stringify({ observations, uploadSource }),
    });
  },

  validateExperiment(_role: UserRole | undefined, experimentId: string) {
    return apiRequest<ExperimentDetail>(`/api/experiments/${experimentId}/validate`, {
      method: 'POST',
    });
  },

  calculateExperiment(_role: UserRole | undefined, experimentId: string) {
    return apiRequest<{ ok: boolean; error?: string; detail: ExperimentDetail }>(
      `/api/experiments/${experimentId}/calculate`,
      { method: 'POST' }
    );
  },

  acknowledgeQaFlag(_role: UserRole | undefined, experimentId: string, flagId: string) {
    return apiRequest<ExperimentDetail>(
      `/api/experiments/${experimentId}/qa-flags/${flagId}/acknowledge`,
      { method: 'POST' }
    );
  },

  submitReview(
    _role: UserRole | undefined,
    experimentId: string,
    decision: ReviewDecision,
    comment: string
  ) {
    return apiRequest<ExperimentDetail>(`/api/experiments/${experimentId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ decision, comment }),
    });
  },

  loadSampleDemo(_role?: UserRole) {
    return apiRequest<ExperimentDetail>('/api/demo/load-sample', {
      method: 'POST',
    });
  },

  getSampleCsv(_role?: UserRole) {
    return apiRequest<{ csv: string }>('/api/demo/sample-csv');
  },

  explainQaFlag(
    _role: UserRole | undefined,
    flag: { code: string; message: string; resolutionHint: string }
  ) {
    return apiRequest<{ source: string; explanation: string }>('/api/qa/explain', {
      method: 'POST',
      body: JSON.stringify(flag),
    });
  },

  // ==================== Tribal / PHC Outreach APIs ====================

  getTribalOverview(_role?: UserRole) {
    return apiRequest<TribalOutreachOverview>('/api/tribal/overview');
  },

  createTribalCluster(
    _role: UserRole | undefined,
    input: {
      clusterCode: string;
      name: string;
      district: string;
      stateName: string;
      primaryLanguage: TribalLanguageCode;
      connectivityProfile: ConnectivityProfile;
      referralLabName: string;
      activeChwCount: number;
    }
  ) {
    return apiRequest<TribalCluster>('/api/tribal/clusters', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  createFieldDispatch(
    _role: UserRole | undefined,
    input: {
      sampleCode: string;
      sampleType?: string;
      clusterId: string;
      experimentId?: string | null;
      villageName: string;
      chwId: string;
      collectedAt?: string;
      coldChainMethod: ColdChainMethod;
      transitHours: number;
      coldChainIntact: boolean;
      coldChainEvidenceType?: ColdChainEvidenceType;
      recordedTemperatureC?: number | null;
      sensorDeviceId?: string;
      initialStage?: SampleJourneyStage;
      notes?: string;
    }
  ) {
    return apiRequest<FieldSampleDispatch>('/api/tribal/dispatches', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  bulkSyncFieldDispatches(
    _role: UserRole | undefined,
    items: Array<{
      sampleCode: string;
      sampleType?: string;
      clusterId: string;
      experimentId?: string | null;
      villageName: string;
      chwId: string;
      collectedAt?: string;
      coldChainMethod: ColdChainMethod;
      transitHours: number;
      coldChainIntact: boolean;
      coldChainEvidenceType?: ColdChainEvidenceType;
      recordedTemperatureC?: number | null;
      sensorDeviceId?: string;
      initialStage?: SampleJourneyStage;
      notes?: string;
    }>
  ) {
    return apiRequest<BulkSyncResponse>('/api/tribal/dispatches/bulk-sync', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  lookupDispatchByCode(code: string) {
    return apiRequest<DispatchJourneyDetail>(
      `/api/tribal/lookup?code=${encodeURIComponent(code.trim())}`
    );
  },

  getDispatchJourney(dispatchId: string) {
    return apiRequest<DispatchJourneyDetail>(`/api/tribal/dispatches/${dispatchId}/journey`);
  },

  recordJourneyEvent(
    dispatchId: string,
    input: {
      stage: SampleJourneyStage;
      occurredAt?: string;
      location?: string;
      notes?: string;
      recordedTemperatureC?: number | null;
      coldChainEvidenceType?: ColdChainEvidenceType;
      sensorDeviceId?: string;
      coldChainIntact?: boolean;
      transitHours?: number;
    }
  ) {
    return apiRequest<DispatchJourneyDetail>(`/api/tribal/dispatches/${dispatchId}/events`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateDispatchStatus(
    _role: UserRole | undefined,
    dispatchId: string,
    patch: {
      status?: DispatchStatus;
      experimentId?: string | null;
      transitHours?: number;
      coldChainIntact?: boolean;
    }
  ) {
    return apiRequest<FieldSampleDispatch>(`/api/tribal/dispatches/${dispatchId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  createMobileCamp(
    _role: UserRole | undefined,
    input: {
      campCode: string;
      clusterId: string;
      villageName: string;
      campDate: string;
      servicesSummary: string;
      leadChwId: string;
      expectedHouseholds: number;
    }
  ) {
    return apiRequest<MobileClinicCamp>('/api/tribal/camps', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  updateCampStatus(_role: UserRole | undefined, campId: string, status: CampStatus) {
    return apiRequest<MobileClinicCamp>(`/api/tribal/camps/${campId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getCommunitySummary(
    _role: UserRole | undefined,
    experimentId: string | null,
    language: TribalLanguageCode
  ) {
    return apiRequest<{ source: string; language: TribalLanguageCode; summary: string }>(
      '/api/tribal/community-summary',
      {
        method: 'POST',
        body: JSON.stringify({ experimentId, language }),
      }
    );
  },
};
