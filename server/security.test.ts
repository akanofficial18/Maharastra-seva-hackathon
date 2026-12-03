import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp, CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from '../server.ts';
import { HvisaDatabase } from './db.ts';
import type { UserRole } from '../src/types/hvisa.ts';

interface AuthJar {
  cookieHeader: string;
  sessionCookie: string;
  csrfToken: string;
  rawSetCookies: string[];
  userId: string;
  username: string;
  role: UserRole;
  isDemo: boolean;
}

function extractCookies(res: Response): {
  rawSetCookies: string[];
  sessionCookie: string;
  csrfCookie: string;
  cookieHeader: string;
} {
  const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const rawSetCookies = typeof getSetCookie === 'function'
    ? getSetCookie.call(res.headers)
    : res.headers.get('set-cookie')
    ? [res.headers.get('set-cookie')!]
    : [];

  let sessionCookie = '';
  let csrfCookie = '';
  for (const line of rawSetCookies) {
    const firstPart = line.split(';')[0] ?? '';
    const eqIdx = firstPart.indexOf('=');
    if (eqIdx <= 0) continue;
    const name = firstPart.slice(0, eqIdx).trim();
    const val = firstPart.slice(eqIdx + 1).trim();
    if (name === SESSION_COOKIE_NAME) sessionCookie = `${name}=${val}`;
    if (name === CSRF_COOKIE_NAME) csrfCookie = `${name}=${val}`;
  }
  const cookieHeader = [sessionCookie, csrfCookie].filter(Boolean).join('; ');
  return { rawSetCookies, sessionCookie, csrfCookie, cookieHeader };
}

describe('SukshmaVedh Security, RBAC, CSRF, and Demo Isolation Suite', () => {
  let tmpDir: string;
  let db: HvisaDatabase;
  let server: ReturnType<ReturnType<typeof createApp>['listen']>;
  let baseUrl: string;
  let lastDispatchedOtp: { username: string; email: string; otpCode: string } | null = null;

  const prevEnv = {
    BOOTSTRAP_ADMIN_USERNAME: process.env.BOOTSTRAP_ADMIN_USERNAME,
    BOOTSTRAP_ADMIN_PASSWORD: process.env.BOOTSTRAP_ADMIN_PASSWORD,
    BOOTSTRAP_ADMIN_EMAIL: process.env.BOOTSTRAP_ADMIN_EMAIL,
  };

  let adminJar: AuthJar;
  let analystJar: AuthJar;
  let reviewerJar: AuthJar;
  let auditorJar: AuthJar;
  let phcJar: AuthJar;
  let ashaJar: AuthJar;
  let labUserJar: AuthJar;

  let realExperimentId = '';
  let realClusterId = '';
  let realDispatchId = '';
  let realCampId = '';

  async function apiFetch(
    pathname: string,
    options: {
      method?: string;
      jar?: AuthJar;
      body?: unknown;
      headers?: Record<string, string>;
      omitCsrf?: boolean;
      overrideCsrf?: string;
    } = {}
  ): Promise<{ status: number; data: Record<string, unknown>; res: Response }> {
    const method = (options.method ?? 'GET').toUpperCase();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    };
    if (options.jar) {
      headers['Cookie'] = options.jar.cookieHeader;
      if (!options.omitCsrf && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        headers['X-CSRF-Token'] = options.overrideCsrf ?? options.jar.csrfToken;
      }
    }
    const res = await fetch(`${baseUrl}${pathname}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, data, res };
  }

  async function loginPassword(username: string, password: string): Promise<AuthJar> {
    const { status, data, res } = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    assert.equal(status, 200, `Expected login 200 for ${username}, got ${status}: ${JSON.stringify(data)}`);
    const cookies = extractCookies(res);
    assert.ok(cookies.sessionCookie.startsWith(`${SESSION_COOKIE_NAME}=`));
    assert.ok(typeof data.csrfToken === 'string' && data.csrfToken.length >= 32);
    const user = data.user as { id: string; username: string; role: UserRole; isDemo: boolean };
    return {
      cookieHeader: cookies.cookieHeader,
      sessionCookie: cookies.sessionCookie,
      csrfToken: String(data.csrfToken),
      rawSetCookies: cookies.rawSetCookies,
      userId: user.id,
      username: user.username,
      role: user.role,
      isDemo: user.isDemo,
    };
  }

  async function loginDemo(role: string): Promise<AuthJar> {
    const { status, data, res } = await apiFetch('/api/auth/demo-login', {
      method: 'POST',
      body: { role },
    });
    assert.equal(status, 200, `Expected demo-login 200 for ${role}, got ${status}: ${JSON.stringify(data)}`);
    const cookies = extractCookies(res);
    const user = data.user as { id: string; username: string; role: UserRole; isDemo: boolean };
    return {
      cookieHeader: cookies.cookieHeader,
      sessionCookie: cookies.sessionCookie,
      csrfToken: String(data.csrfToken),
      rawSetCookies: cookies.rawSetCookies,
      userId: user.id,
      username: user.username,
      role: user.role,
      isDemo: user.isDemo,
    };
  }

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sukshmavedh-sec-'));
    const dbPath = path.join(tmpDir, 'test_security.db');

    process.env.BOOTSTRAP_ADMIN_USERNAME = 'sec_admin';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'AdminStrong99';
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@sukshmavedh.test';

    db = new HvisaDatabase(dbPath);
    const app = createApp(db, {
      enableVite: false,
      authRateLimitMax: 200,
      onOtpGenerated: (payload) => {
        lastDispatchedOtp = {
          username: payload.username,
          email: payload.email,
          otpCode: payload.otpCode,
        };
      },
    });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // Sign in as bootstrapped real ADMIN and provision real test users for all other 6 roles
    adminJar = await loginPassword('sec_admin', 'AdminStrong99');

    const staffToCreate: Array<{ username: string; role: UserRole; email: string }> = [
      { username: 'sec_analyst', role: 'ANALYST', email: 'analyst@sukshmavedh.test' },
      { username: 'sec_reviewer', role: 'REVIEWER', email: 'reviewer@sukshmavedh.test' },
      { username: 'sec_auditor', role: 'AUDITOR', email: 'auditor@sukshmavedh.test' },
      { username: 'sec_phc', role: 'PHC_COORDINATOR', email: 'phc@sukshmavedh.test' },
      { username: 'sec_asha', role: 'ASHA_CHW', email: 'asha@sukshmavedh.test' },
      { username: 'sec_labuser', role: 'LABORATORY_USER', email: 'labuser@sukshmavedh.test' },
    ];

    for (const s of staffToCreate) {
      const created = await apiFetch('/api/admin/users', {
        method: 'POST',
        jar: adminJar,
        body: {
          username: s.username,
          displayName: `Test ${s.role}`,
          email: s.email,
          role: s.role,
          password: 'StaffPassword123',
        },
      });
      assert.equal(created.status, 201, `Failed to provision ${s.username}: ${JSON.stringify(created.data)}`);
    }

    analystJar = await loginPassword('sec_analyst', 'StaffPassword123');
    reviewerJar = await loginPassword('sec_reviewer', 'StaffPassword123');
    auditorJar = await loginPassword('sec_auditor', 'StaffPassword123');
    phcJar = await loginPassword('sec_phc', 'StaffPassword123');
    ashaJar = await loginPassword('sec_asha', 'StaffPassword123');
    labUserJar = await loginPassword('sec_labuser', 'StaffPassword123');
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    process.env.BOOTSTRAP_ADMIN_USERNAME = prevEnv.BOOTSTRAP_ADMIN_USERNAME;
    process.env.BOOTSTRAP_ADMIN_PASSWORD = prevEnv.BOOTSTRAP_ADMIN_PASSWORD;
    process.env.BOOTSTRAP_ADMIN_EMAIL = prevEnv.BOOTSTRAP_ADMIN_EMAIL;
  });

  it('1. Blocks all private API endpoints for unauthenticated direct requests (401)', async () => {
    const privateGets = [
      '/api/dashboard',
      '/api/comparative',
      '/api/experiments',
      '/api/experiments/exp-001',
      '/api/protocols',
      '/api/audit',
      '/api/demo/sample-csv',
      '/api/tribal/overview',
      '/api/tribal/clusters',
      '/api/tribal/dispatches',
      '/api/tribal/camps',
      '/api/admin/users',
    ];
    for (const endpoint of privateGets) {
      const r = await apiFetch(endpoint);
      assert.equal(r.status, 401, `Expected 401 on unauthenticated GET ${endpoint}, got ${r.status}`);
    }

    const privatePosts = [
      '/api/experiments',
      '/api/protocols',
      '/api/demo/load-sample',
      '/api/qa/explain',
      '/api/tribal/clusters',
      '/api/tribal/dispatches',
      '/api/tribal/camps',
      '/api/tribal/community-summary',
      '/api/admin/users',
    ];
    for (const endpoint of privatePosts) {
      const r = await apiFetch(endpoint, { method: 'POST', body: {} });
      assert.equal(r.status, 401, `Expected 401 on unauthenticated POST ${endpoint}, got ${r.status}`);
    }
  });

  it('2. Sets HttpOnly + SameSite=Lax cookies and never leaks raw session tokens in JSON', async () => {
    const sessionLine = adminJar.rawSetCookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
    assert.ok(sessionLine, 'Session cookie must be set');
    assert.match(sessionLine!, /HttpOnly/i);
    assert.match(sessionLine!, /SameSite=Lax/i);

    const sessionRes = await apiFetch('/api/auth/session', { jar: adminJar });
    assert.equal(sessionRes.status, 200);
    assert.equal('token' in sessionRes.data, false, 'Raw session token must never be echoed in JSON');
  });

  it('3. Prevents privilege escalation via X-Demo-Role header, public registration, demo-login, and removed camera endpoints', async () => {
    // 3a. Forged X-Demo-Role while unauthenticated -> 401
    const unauthHeader = await apiFetch('/api/admin/users', {
      headers: { 'X-Demo-Role': 'ADMIN' },
    });
    assert.equal(unauthHeader.status, 401);

    // 3b. Forged X-Demo-Role while authenticated as standard LABORATORY_USER -> still 403
    const forgeAdmin = await apiFetch('/api/admin/users', {
      jar: labUserJar,
      headers: { 'X-Demo-Role': 'ADMIN' },
    });
    assert.equal(forgeAdmin.status, 403);

    const forgeAnalyst = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: labUserJar,
      headers: { 'X-Demo-Role': 'ANALYST' },
      body: {
        runId: 'FORGE-001',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'attacker',
      },
    });
    assert.equal(forgeAnalyst.status, 403);

    // 3c. Public registration rejects every privileged role (403)
    for (const privRole of ['ADMIN', 'ANALYST', 'REVIEWER', 'AUDITOR', 'PHC_COORDINATOR', 'ASHA_CHW']) {
      const regAttempt = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          username: `escalate_${privRole.toLowerCase()}`,
          displayName: 'Privilege Escalation Attempt',
          email: `esc_${privRole.toLowerCase()}@test.local`,
          role: privRole,
          password: 'ValidPassword123',
        },
      });
      assert.equal(regAttempt.status, 403, `Public registration must reject role=${privRole}`);
    }

    // 3d. Public registration without privileged role creates standard LABORATORY_USER only
    const validReg = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'public_std_user',
        displayName: 'Public Standard User',
        email: 'public_std@test.local',
        password: 'ValidPassword123',
      },
    });
    assert.equal(validReg.status, 201);
    const createdUser = validReg.data.user as { role: string; isDemo: boolean };
    assert.equal(createdUser.role, 'LABORATORY_USER');
    assert.equal(createdUser.isDemo, false);

    // 3e. Demo login NEVER allows ADMIN role
    const demoAdmin = await apiFetch('/api/auth/demo-login', {
      method: 'POST',
      body: { role: 'ADMIN' },
    });
    assert.equal(demoAdmin.status, 403);

    // 3f. Face Lock endpoints enforce authentication, CSRF, and input validation
    const unauthCaptures = await apiFetch('/api/auth/face/captures');
    assert.equal(unauthCaptures.status, 401);

    const unauthEnroll = await apiFetch('/api/auth/face/enroll', {
      method: 'POST',
      body: {},
    });
    assert.equal(unauthEnroll.status, 401);

    const invalidFaceLogin = await apiFetch('/api/auth/face-login', { method: 'POST', body: {} });
    assert.equal(invalidFaceLogin.status, 401);

    const invalidEnroll = await apiFetch('/api/auth/face/enroll', {
      method: 'POST',
      jar: analystJar,
      body: { descriptor: [0.1, 0.2] },
    });
    assert.equal(invalidEnroll.status, 400);
  });

  it('4. Enforces CSRF tokens and same-origin checks on authenticated mutations', async () => {
    const missingCsrf = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      omitCsrf: true,
      body: {
        runId: 'CSRF-TEST-1',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
      },
    });
    assert.equal(missingCsrf.status, 403);

    const wrongCsrf = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      overrideCsrf: '0'.repeat(64),
      body: {
        runId: 'CSRF-TEST-2',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
      },
    });
    assert.equal(wrongCsrf.status, 403);

    const evilOrigin = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      headers: { Origin: 'https://evil-attacker.example' },
      body: {
        runId: 'CSRF-TEST-3',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
      },
    });
    assert.equal(evilOrigin.status, 403);
  });

  it('5. Enforces 7-role RBAC matrix across laboratory, outreach, protocol, audit, and admin APIs', async () => {
    // ANALYST creates a REAL (non-synthetic) experiment and populates valid observations + calculates
    const createExp = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      body: {
        runId: 'REAL-LAB-RUN-001',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
        notes: 'Real confidential lab run for RBAC & isolation test',
        isSyntheticDemo: false,
      },
    });
    assert.equal(createExp.status, 201);
    const expObj = createExp.data.experiment as { id: string; isSyntheticDemo: boolean };
    assert.equal(expObj.isSyntheticDemo, false);
    realExperimentId = expObj.id;

    // ANALYST blocked from reviews, protocol threshold edits, global audit, admin users, clusters
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/reviews`, {
        method: 'POST',
        jar: analystJar,
        body: { decision: 'COMMENT', comment: 'unauthorized' },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch('/api/protocols/proto-icmr-2019', {
        method: 'PUT',
        jar: analystJar,
        body: { hvisaLowerThreshold: 0.91 },
      })).status,
      403
    );
    assert.equal((await apiFetch('/api/audit', { jar: analystJar })).status, 403);
    assert.equal((await apiFetch('/api/admin/users', { jar: analystJar })).status, 403);
    assert.equal(
      (await apiFetch('/api/tribal/clusters', {
        method: 'POST',
        jar: analystJar,
        body: { clusterCode: 'X', name: 'X', district: 'X' },
      })).status,
      403
    );

    // ADMIN blocked from creating/editing raw experiments or submitting reviews (scientific separation of duties)
    assert.equal(
      (await apiFetch('/api/experiments', {
        method: 'POST',
        jar: adminJar,
        body: { runId: 'ADMIN-EXP', experimentDate: '2026-12-01', protocolProfileId: 'proto-icmr-2019', referenceStrainId: 'ref-mu3-atcc700698', analystId: 'sec_admin' },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/observations`, {
        method: 'PUT',
        jar: adminJar,
        body: { observations: [] },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/reviews`, {
        method: 'POST',
        jar: adminJar,
        body: { decision: 'COMMENT', comment: 'admin cannot review' },
      })).status,
      403
    );
    assert.equal((await apiFetch('/api/audit', { jar: adminJar })).status, 200);

    // REVIEWER allowed to submit COMMENT review & view audit, blocked from raw observation edits & admin
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/reviews`, {
        method: 'POST',
        jar: reviewerJar,
        body: { decision: 'COMMENT', comment: 'Verified setup' },
      })).status,
      200
    );
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/observations`, {
        method: 'PUT',
        jar: reviewerJar,
        body: { observations: [] },
      })).status,
      403
    );
    assert.equal((await apiFetch('/api/admin/users', { jar: reviewerJar })).status, 403);

    // AUDITOR can view dashboard, audit, outreach; blocked from all mutations
    assert.equal((await apiFetch('/api/dashboard', { jar: auditorJar })).status, 200);
    assert.equal((await apiFetch('/api/audit', { jar: auditorJar })).status, 200);
    assert.equal((await apiFetch('/api/tribal/overview', { jar: auditorJar })).status, 200);
    assert.equal(
      (await apiFetch('/api/experiments', { method: 'POST', jar: auditorJar, body: {} })).status,
      403
    );
    assert.equal(
      (await apiFetch('/api/tribal/dispatches', { method: 'POST', jar: auditorJar, body: {} })).status,
      403
    );

    // PHC_COORDINATOR creates real cluster, real dispatch, and real camp; blocked from lab dashboard & experiment detail
    assert.equal((await apiFetch('/api/dashboard', { jar: phcJar })).status, 403);
    assert.equal((await apiFetch(`/api/experiments/${realExperimentId}`, { jar: phcJar })).status, 403);
    assert.equal((await apiFetch('/api/audit', { jar: phcJar })).status, 403);

    const clusterRes = await apiFetch('/api/tribal/clusters', {
      method: 'POST',
      jar: phcJar,
      body: {
        clusterCode: 'REAL-PHC-01',
        name: 'Real District PHC',
        district: 'Wardha',
        stateName: 'Maharashtra',
        primaryLanguage: 'mr',
        connectivityProfile: 'INTERMITTENT',
        referralLabName: 'District Ref Lab',
        activeChwCount: 6,
      },
    });
    assert.equal(clusterRes.status, 201);
    realClusterId = String(clusterRes.data.id);

    const campRes = await apiFetch('/api/tribal/camps', {
      method: 'POST',
      jar: phcJar,
      body: {
        campCode: 'REAL-CAMP-01',
        clusterId: realClusterId,
        villageName: 'Real Village',
        campDate: '2026-12-10',
        servicesSummary: 'Hygiene outreach',
        leadChwId: 'CHW-01',
        expectedHouseholds: 30,
      },
    });
    assert.equal(campRes.status, 201);
    realCampId = String(campRes.data.id);

    // ASHA_CHW can log field dispatch; blocked from creating clusters/camps, updating status, and lab views
    const ashaDispatch = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'REAL-SMP-001',
        clusterId: realClusterId,
        villageName: 'Real Hamlet',
        chwId: 'ASHA-01',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 8,
        coldChainIntact: true,
      },
    });
    assert.equal(ashaDispatch.status, 201);
    realDispatchId = String(ashaDispatch.data.id);

    assert.equal(
      (await apiFetch('/api/tribal/clusters', {
        method: 'POST',
        jar: ashaJar,
        body: { clusterCode: 'ASHA-NO', name: 'No', district: 'No' },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/tribal/dispatches/${realDispatchId}/status`, {
        method: 'PATCH',
        jar: ashaJar,
        body: { status: 'RECEIVED_AT_LAB' },
      })).status,
      403
    );
    assert.equal((await apiFetch('/api/dashboard', { jar: ashaJar })).status, 403);

    // LABORATORY_USER can read lab records, blocked from writes, outreach, audit, admin
    assert.equal((await apiFetch('/api/dashboard', { jar: labUserJar })).status, 200);
    assert.equal((await apiFetch(`/api/experiments/${realExperimentId}`, { jar: labUserJar })).status, 200);
    assert.equal((await apiFetch('/api/tribal/overview', { jar: labUserJar })).status, 403);
    assert.equal((await apiFetch('/api/audit', { jar: labUserJar })).status, 403);
  });

  it('6. Strictly isolates Controlled Demo Access accounts from all real user data and shared protocols', async () => {
    // Demo accounts cannot log in via password endpoint
    const demoPwAttempt = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { username: 'demo_analyst', password: 'AnyPassword123' },
    });
    assert.equal(demoPwAttempt.status, 401);

    const demoAnalyst = await loginDemo('ANALYST');
    const demoReviewer = await loginDemo('REVIEWER');
    const demoAuditor = await loginDemo('AUDITOR');
    const demoPhc = await loginDemo('PHC_COORDINATOR');

    assert.equal(demoAnalyst.isDemo, true);

    // Demo Analyst CANNOT see realExperimentId in dashboard, experiments list, or comparative
    const demoDash = await apiFetch('/api/dashboard', { jar: demoAnalyst });
    assert.equal(demoDash.status, 200);
    const demoExps = (demoDash.data.recentExperiments ?? []) as Array<{ id: string; isSyntheticDemo: boolean }>;
    assert.ok(demoExps.every((e) => e.isSyntheticDemo === true), 'Demo dashboard must only contain synthetic runs');
    assert.equal(demoExps.some((e) => e.id === realExperimentId), false);

    // Direct GET on real experiment returns 404; mutations return 403
    assert.equal((await apiFetch(`/api/experiments/${realExperimentId}`, { jar: demoAnalyst })).status, 404);
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}`, {
        method: 'PATCH',
        jar: demoAnalyst,
        body: { notes: 'tampered by demo' },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/experiments/${realExperimentId}/observations`, {
        method: 'PUT',
        jar: demoAnalyst,
        body: { observations: [] },
      })).status,
      403
    );

    // Demo Analyst attempting to create isSyntheticDemo: false is forced to true
    const demoCreateExp = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: demoAnalyst,
      body: {
        runId: 'DEMO-FORCED-SYNTH-1',
        experimentDate: '2026-12-01',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'demo_analyst',
        isSyntheticDemo: false,
      },
    });
    assert.equal(demoCreateExp.status, 201);
    assert.equal((demoCreateExp.data.experiment as { isSyntheticDemo: boolean }).isSyntheticDemo, true);

    // Demo accounts CANNOT alter shared protocols, change demo password, or access admin APIs
    assert.equal(
      (await apiFetch('/api/protocols/proto-icmr-2019', {
        method: 'PUT',
        jar: demoReviewer,
        body: { hvisaLowerThreshold: 0.95 },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch('/api/auth/change-password', {
        method: 'POST',
        jar: demoAnalyst,
        body: { currentPassword: 'x', newPassword: 'NewPassword123' },
      })).status,
      403
    );
    assert.equal((await apiFetch('/api/admin/users', { jar: demoAuditor })).status, 403);

    // Demo Auditor sees ZERO real-user audit events
    const demoAudit = await apiFetch('/api/audit', { jar: demoAuditor });
    assert.equal(demoAudit.status, 200);
    const demoEvents = (demoAudit.data.events ?? []) as Array<{ actorId: string }>;
    assert.equal(demoEvents.some((ev) => ev.actorId === 'sec_admin' || ev.actorId === 'sec_analyst'), false);

    // Demo PHC Coordinator sees ZERO real clusters/dispatches/camps and cannot tamper with real records
    const demoOutreach = await apiFetch('/api/tribal/overview', { jar: demoPhc });
    assert.equal(demoOutreach.status, 200);
    const clusters = (demoOutreach.data.clusters ?? []) as Array<{ id: string }>;
    const dispatches = (demoOutreach.data.dispatches ?? []) as Array<{ id: string }>;
    const camps = (demoOutreach.data.camps ?? []) as Array<{ id: string }>;
    assert.equal(clusters.some((c) => c.id === realClusterId), false);
    assert.equal(dispatches.some((d) => d.id === realDispatchId), false);
    assert.equal(camps.some((c) => c.id === realCampId), false);

    assert.equal(
      (await apiFetch('/api/tribal/dispatches', {
        method: 'POST',
        jar: demoPhc,
        body: {
          sampleCode: 'DEMO-CROSS-01',
          clusterId: realClusterId,
          villageName: 'Attempt',
          chwId: 'demo_phc',
          coldChainMethod: 'ICE_BOX_2_8C',
          transitHours: 4,
          coldChainIntact: true,
        },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/tribal/dispatches/${realDispatchId}/status`, {
        method: 'PATCH',
        jar: demoPhc,
        body: { status: 'RECEIVED_AT_LAB' },
      })).status,
      403
    );
    assert.equal(
      (await apiFetch(`/api/tribal/camps/${realCampId}/status`, {
        method: 'PATCH',
        jar: demoPhc,
        body: { status: 'COMPLETED' },
      })).status,
      403
    );
  });

  it('7. Protects password reset OTPs (never exposed in API), revokes sessions on reset/logout/deactivation, and enforces lockout + rate limiting', async () => {
    // 7a. Invalid / forged session cookie rejected
    const badCookie = await apiFetch('/api/dashboard', {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=forged-invalid-token` },
    });
    assert.equal(badCookie.status, 401);

    // 7b. Forgot password never exposes OTP in HTTP response
    lastDispatchedOtp = null;
    const forgotRes = await apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: { username: 'sec_labuser', email: 'labuser@sukshmavedh.test' },
    });
    assert.equal(forgotRes.status, 200);
    assert.equal('demoOtp' in forgotRes.data, false);
    assert.equal('otp' in forgotRes.data, false);
    const dispatchedOtp = lastDispatchedOtp as { username: string; email: string; otpCode: string } | null;
    assert.ok(dispatchedOtp && /^\d{6}$/.test(dispatchedOtp.otpCode));
    assert.equal(
      JSON.stringify(forgotRes.data).includes(dispatchedOtp.otpCode),
      false,
      'OTP code must never appear in HTTP response body'
    );

    // 7c. Reset password with verified OTP revokes old sessions
    const resetRes = await apiFetch('/api/auth/reset-password', {
      method: 'POST',
      body: {
        username: 'sec_labuser',
        email: 'labuser@sukshmavedh.test',
        otp: dispatchedOtp.otpCode,
        newPassword: 'ResetPassword456',
      },
    });
    assert.equal(resetRes.status, 200);
    assert.equal((await apiFetch('/api/dashboard', { jar: labUserJar })).status, 401);

    // Sign in with new password and test logout revocation (requires CSRF)
    const freshLabJar = await loginPassword('sec_labuser', 'ResetPassword456');
    assert.equal(
      (await apiFetch('/api/auth/logout', { method: 'POST', jar: freshLabJar, omitCsrf: true })).status,
      403
    );
    assert.equal(
      (await apiFetch('/api/auth/logout', { method: 'POST', jar: freshLabJar })).status,
      200
    );
    assert.equal((await apiFetch('/api/dashboard', { jar: freshLabJar })).status, 401);

    // 7d. Login abuse: 5 wrong passwords lock the account; Admin unlock restores access
    for (let i = 0; i < 5; i++) {
      const fail = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { username: 'sec_labuser', password: `WrongPass${i}` },
      });
      assert.equal(fail.status, 401);
    }
    const lockedAttempt = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: { username: 'sec_labuser', password: 'ResetPassword456' },
    });
    assert.equal(lockedAttempt.status, 401);
    assert.match(String(lockedAttempt.data.error), /locked/i);

    const unlockRes = await apiFetch(`/api/admin/users/${labUserJar.userId}/unlock`, {
      method: 'POST',
      jar: adminJar,
    });
    assert.equal(unlockRes.status, 200);

    const unlockedLogin = await loginPassword('sec_labuser', 'ResetPassword456');
    assert.equal(unlockedLogin.username, 'sec_labuser');

    // 7e. Admin deactivation immediately revokes session and blocks login
    const deactivate = await apiFetch(`/api/admin/users/${labUserJar.userId}/status`, {
      method: 'PATCH',
      jar: adminJar,
      body: { isActive: false },
    });
    assert.equal(deactivate.status, 200);
    assert.equal((await apiFetch('/api/dashboard', { jar: unlockedLogin })).status, 401);
    assert.equal(
      (await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { username: 'sec_labuser', password: 'ResetPassword456' },
      })).status,
      401
    );

    // 7f. Rate limiting enforces HTTP 429 on rapid auth bursts
    const tightApp = createApp(db, { enableVite: false, authRateLimitMax: 3 });
    const tightServer = await new Promise<ReturnType<typeof tightApp.listen>>((resolve) => {
      const s = tightApp.listen(0, '127.0.0.1', () => resolve(s));
    });
    try {
      const tightPort = (tightServer.address() as AddressInfo).port;
      const tightUrl = `http://127.0.0.1:${tightPort}/api/auth/login`;
      for (let i = 0; i < 3; i++) {
        await fetch(tightUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'nobody', password: 'WrongPassword1' }),
        });
      }
      const fourth = await fetch(tightUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'nobody', password: 'WrongPassword1' }),
      });
      assert.equal(fourth.status, 429, 'Expected 429 Too Many Requests on auth rate limit');
      assert.ok(fourth.headers.get('retry-after'), 'Expected Retry-After header on 429');
    } finally {
      await new Promise<void>((resolve) => tightServer.close(() => resolve()));
    }
  });

  it('8. Enforces version-controlled protocol thresholds (reason required, actor/diff logged, analyst blocked, historical reviewed runs preserved)', async () => {
    // 8a. Analyst cannot create a custom protocol to silently alter thresholds (403)
    const analystCreateProto = await apiFetch('/api/protocols', {
      method: 'POST',
      jar: analystJar,
      body: {
        name: 'Rogue Analyst Thresholds',
        version: '1.0',
        sourceCitation: 'None',
        concentrationGrid: [0.5, 1.0, 2.0],
        expectedReplicates: 1,
        defaultPlatedVolumeMl: 0.1,
        defaultDilutionFraction: 0.001,
        incubationConditions: 'BHI',
        zeroColonyPolicy: 'DETECTION_LIMIT',
        aggregationMethod: 'ARITHMETIC_MEAN_LOG10',
        hvisaLowerThreshold: 0.5,
        visaUpperThreshold: 2.0,
        interpretationBelowLabel: 'Low',
        interpretationHvisaLabel: 'Mid',
        interpretationAboveLabel: 'High',
        disclaimerText: 'Test',
      },
    });
    assert.equal(analystCreateProto.status, 403);

    // 8b. Populate valid observations on realExperimentId, calculate as ANALYST, and approve as REVIEWER
    const obsSave = await apiFetch(`/api/experiments/${realExperimentId}/observations`, {
      method: 'PUT',
      jar: analystJar,
      body: {
        observations: [
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 180 },
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 145 },
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 92 },
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 48 },
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 4.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 12 },
          { strainId: 'REAL-ISO-1', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 170 },
          { strainId: 'REAL-ISO-1', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 132 },
          { strainId: 'REAL-ISO-1', strainRole: 'TEST', vancomycinConcentrationMgL: 2.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 82 },
          { strainId: 'REAL-ISO-1', strainRole: 'TEST', vancomycinConcentrationMgL: 2.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 41 },
          { strainId: 'REAL-ISO-1', strainRole: 'TEST', vancomycinConcentrationMgL: 4.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 9 },
        ],
      },
    });
    assert.equal(obsSave.status, 200);

    const calcRes = await apiFetch(`/api/experiments/${realExperimentId}/calculate`, {
      method: 'POST',
      jar: analystJar,
    });
    assert.equal(calcRes.status, 200);
    const calcPayload = (calcRes.data.detail as { latestCalculation: { protocolVersion: string; results: { referenceAtccNumber: string; referenceIdentityVerified: boolean } } }).latestCalculation;
    assert.equal(calcPayload.results.referenceAtccNumber, 'ATCC 700698');
    assert.equal(calcPayload.results.referenceIdentityVerified, true);
    const originalProtoVersion = calcPayload.protocolVersion;

    const approveRes = await apiFetch(`/api/experiments/${realExperimentId}/reviews`, {
      method: 'POST',
      jar: reviewerJar,
      body: { decision: 'MARKED_REVIEWED', comment: 'Independent review complete' },
    });
    assert.equal(approveRes.status, 200);

    // 8c. Reviewer updating thresholds WITHOUT a documented changeReason is rejected (400)
    const noReasonUpdate = await apiFetch('/api/protocols/proto-icmr-2019', {
      method: 'PUT',
      jar: reviewerJar,
      body: { hvisaLowerThreshold: 0.92, visaUpperThreshold: 1.35 },
    });
    assert.equal(noReasonUpdate.status, 400);

    // 8d. Reviewer updating thresholds WITH changeReason succeeds, bumps version, logs history, and preserves historical REVIEWED experiment snapshot
    const validUpdate = await apiFetch('/api/protocols/proto-icmr-2019', {
      method: 'PUT',
      jar: reviewerJar,
      body: {
        hvisaLowerThreshold: 0.92,
        visaUpperThreshold: 1.35,
        changeReason: 'SOP committee calibration update for inter-lab study',
      },
    });
    assert.equal(validUpdate.status, 200);
    assert.notEqual(validUpdate.data.version, originalProtoVersion);

    const histRes = await apiFetch('/api/protocols/proto-icmr-2019/history', { jar: reviewerJar });
    assert.equal(histRes.status, 200);
    const history = (histRes.data.history ?? []) as Array<{
      previousVersion: string;
      newVersion: string;
      previousHvisaLower: number;
      newHvisaLower: number;
      previousVisaUpper: number;
      newVisaUpper: number;
      changeReason: string;
      changedBy: string;
      changedByRole: string;
    }>;
    assert.ok(history.length >= 1);
    assert.equal(history[0].previousVersion, originalProtoVersion);
    assert.equal(history[0].previousHvisaLower, 0.9);
    assert.equal(history[0].newHvisaLower, 0.92);
    assert.equal(history[0].previousVisaUpper, 1.3);
    assert.equal(history[0].newVisaUpper, 1.35);
    assert.equal(history[0].changeReason, 'SOP committee calibration update for inter-lab study');
    assert.equal(history[0].changedBy, 'sec_reviewer');
    assert.equal(history[0].changedByRole, 'REVIEWER');

    // Verify historical REVIEWED experiment preserved its original protocol snapshot & status
    const expAfterUpdate = await apiFetch(`/api/experiments/${realExperimentId}`, { jar: reviewerJar });
    assert.equal(expAfterUpdate.status, 200);
    const expState = expAfterUpdate.data as {
      experiment: { status: string };
      latestCalculation: { isValid: boolean; protocolVersion: string; results: { hvisaLowerThreshold: number; visaUpperThreshold: number } };
    };
    assert.equal(expState.experiment.status, 'REVIEWED');
    assert.equal(expState.latestCalculation.isValid, true);
    assert.equal(expState.latestCalculation.protocolVersion, originalProtoVersion);
    assert.equal(expState.latestCalculation.results.hvisaLowerThreshold, 0.9);
    assert.equal(expState.latestCalculation.results.visaUpperThreshold, 1.3);
  });

  it('9. Prevents duplicate sample identifiers and tracks complete experiment data provenance', async () => {
    const firstExp = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      body: {
        runId: 'PROV-RUN-001',
        sampleId: 'SMP-UNIQUE-2026-001',
        collectionLocation: 'Wardha Block PHC',
        sampleType: 'Wound swab isolate',
        associatedFacility: 'Wardha District Referral Lab',
        responsiblePerson: 'Dr. S. Kulkarni',
        experimentDate: '2026-12-02',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
        notes: 'Provenance test run',
        isSyntheticDemo: false,
      },
    });
    assert.equal(firstExp.status, 201);
    const firstId = String((firstExp.data.experiment as { id: string }).id);

    // Duplicate sampleId (case-insensitive) must be rejected with 400
    const dupSample = await apiFetch('/api/experiments', {
      method: 'POST',
      jar: analystJar,
      body: {
        runId: 'PROV-RUN-002',
        sampleId: 'smp-unique-2026-001',
        experimentDate: '2026-12-02',
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: 'sec_analyst',
        isSyntheticDemo: false,
      },
    });
    assert.equal(dupSample.status, 400);
    assert.match(String(dupSample.data.error), /Duplicate sample identifier/i);

    // Upload observations via CSV_UPLOAD and verify provenance fields
    const csvUpload = await apiFetch(`/api/experiments/${firstId}/observations`, {
      method: 'PUT',
      jar: analystJar,
      body: {
        uploadSource: 'CSV_UPLOAD',
        observations: [
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 180 },
          { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 145 },
          { strainId: 'ISO-PROV-1', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 160 },
          { strainId: 'ISO-PROV-1', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 120 },
        ],
      },
    });
    assert.equal(csvUpload.status, 200);
    const prov = csvUpload.data.provenance as {
      createdBy: string;
      lastUploadedBy: string | null;
      lastUploadedAt: string | null;
      lastModifiedBy: string;
      hasOriginalObservationSnapshot: boolean;
    };
    assert.equal(prov.createdBy, 'sec_analyst');
    assert.equal(prov.lastUploadedBy, 'sec_analyst');
    assert.ok(prov.lastUploadedAt);
    assert.equal(prov.lastModifiedBy, 'sec_analyst');
    assert.equal(prov.hasOriginalObservationSnapshot, true);
  });

  it('10. Enforces QR lookup auth/isolation, honest cold-chain evidence classification, 9-stage journey RBAC, and conflict-aware offline sync', async () => {
    // 10a. Unauthenticated QR lookup must return 401 (no public exposure of sample/patient info)
    const publicLookup = await apiFetch('/api/tribal/lookup?code=REAL-SMP-001');
    assert.equal(publicLookup.status, 401);

    // 10b. Manual cold-chain confirmation without sensor ID is NEVER marked SENSOR_RECORDED
    const manualDispatch = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'CC-MANUAL-001',
        clusterId: realClusterId,
        villageName: 'Manual Check Hamlet',
        chwId: 'ASHA-02',
        sampleType: 'Wound swab',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 4,
        coldChainIntact: true,
        coldChainEvidenceType: 'SENSOR_RECORDED', // attempts to claim sensor without device/temp
        initialStage: 'PREPARED_FOR_DISPATCH',
      },
    });
    assert.equal(manualDispatch.status, 201);
    const manualRec = manualDispatch.data as {
      id: string;
      qrToken: string;
      coldChainEvidenceType: string;
      coldChainIntact: boolean;
      currentStage: string;
    };
    assert.match(manualRec.qrToken, /^SVQR-CC-MANUAL-001-[0-9A-F]{6}$/);
    assert.equal(manualRec.coldChainEvidenceType, 'MANUAL_CONFIRMATION');
    assert.equal(manualRec.coldChainIntact, true);
    assert.equal(manualRec.currentStage, 'PREPARED_FOR_DISPATCH');

    // 10c. Sensor-recorded reading with real logger ID & in-range temp classifies as SENSOR_RECORDED
    const sensorDispatch = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'CC-SENSOR-001',
        clusterId: realClusterId,
        villageName: 'Sensor Hamlet',
        chwId: 'ASHA-02',
        sampleType: 'Blood culture',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 5,
        coldChainIntact: true,
        coldChainEvidenceType: 'SENSOR_RECORDED',
        recordedTemperatureC: 4.6,
        sensorDeviceId: 'DL-WARDHA-09',
      },
    });
    assert.equal(sensorDispatch.status, 201);
    assert.equal(sensorDispatch.data.coldChainEvidenceType, 'SENSOR_RECORDED');
    assert.equal(sensorDispatch.data.recordedTemperatureC, 4.6);
    assert.equal(sensorDispatch.data.sensorDeviceId, 'DL-WARDHA-09');
    assert.equal(sensorDispatch.data.coldChainIntact, true);

    // 10d. Out-of-range temperature automatically triggers TEMPERATURE_EXCURSION & COLD_CHAIN_BREACH
    const excursionDispatch = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'CC-EXCUR-001',
        clusterId: realClusterId,
        villageName: 'Excursion Hamlet',
        chwId: 'ASHA-02',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 7,
        coldChainEvidenceType: 'MANUAL_CONFIRMATION',
        coldChainIntact: true,
        recordedTemperatureC: 14.2, // outside 2-8C
      },
    });
    assert.equal(excursionDispatch.status, 201);
    assert.equal(excursionDispatch.data.coldChainEvidenceType, 'TEMPERATURE_EXCURSION');
    assert.equal(excursionDispatch.data.coldChainIntact, false);
    assert.equal(excursionDispatch.data.viabilityAlert, 'COLD_CHAIN_BREACH');

    // 10e. Missing temperature evidence stays MISSING_EVIDENCE
    const missingDispatch = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'CC-MISSING-001',
        clusterId: realClusterId,
        villageName: 'No-Temp Hamlet',
        chwId: 'ASHA-02',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 3,
        coldChainIntact: true,
        coldChainEvidenceType: 'MISSING_EVIDENCE',
      },
    });
    assert.equal(missingDispatch.status, 201);
    assert.equal(missingDispatch.data.coldChainEvidenceType, 'MISSING_EVIDENCE');

    // 10f. Authenticated QR lookup works for authorized user, returns events, and stays demo-isolated
    const authLookup = await apiFetch(
      `/api/tribal/lookup?code=${encodeURIComponent(manualRec.qrToken)}`,
      { jar: phcJar }
    );
    assert.equal(authLookup.status, 200);
    const lookupDetail = authLookup.data as {
      dispatch: { id: string; sampleCode: string; qrToken: string };
      events: Array<{ stage: string; responsibleUser: string; occurredAt: string }>;
    };
    assert.equal(lookupDetail.dispatch.id, manualRec.id);
    assert.equal(lookupDetail.dispatch.qrToken, manualRec.qrToken);
    assert.ok(lookupDetail.events.some((e) => e.stage === 'SAMPLE_COLLECTED'));
    assert.ok(lookupDetail.events.some((e) => e.stage === 'REGISTERED_AT_PHC'));
    assert.ok(lookupDetail.events.some((e) => e.stage === 'PREPARED_FOR_DISPATCH'));

    // Demo user looking up real QR token must get 404 (strict demo isolation)
    const demoPhc = await loginDemo('PHC_COORDINATOR');
    const demoLookup = await apiFetch(
      `/api/tribal/lookup?code=${encodeURIComponent(manualRec.qrToken)}`,
      { jar: demoPhc }
    );
    assert.equal(demoLookup.status, 404);

    // 10g. Journey stage RBAC: ASHA_CHW can record DISPATCHED/IN_TRANSIT but NOT RECEIVED_AT_LAB (403)
    const ashaFieldEv = await apiFetch(`/api/tribal/dispatches/${manualRec.id}/events`, {
      method: 'POST',
      jar: ashaJar,
      body: {
        stage: 'DISPATCHED',
        location: 'Wardha Block PHC Gate',
        notes: 'Handed to cold-chain courier',
      },
    });
    assert.equal(ashaFieldEv.status, 201);

    const ashaLabBlocked = await apiFetch(`/api/tribal/dispatches/${manualRec.id}/events`, {
      method: 'POST',
      jar: ashaJar,
      body: { stage: 'RECEIVED_AT_LAB', location: 'Ref Lab' },
    });
    assert.equal(ashaLabBlocked.status, 403);

    // Analyst records lab receipt, acceptance, processing started, and analysis completed
    for (const stage of [
      'RECEIVED_AT_LAB',
      'SAMPLE_ACCEPTED',
      'PROCESSING_STARTED',
      'ANALYSIS_COMPLETED',
    ]) {
      const evRes = await apiFetch(`/api/tribal/dispatches/${manualRec.id}/events`, {
        method: 'POST',
        jar: analystJar,
        body: {
          stage,
          location: 'District Reference Lab',
          notes: `Verified stage ${stage}`,
        },
      });
      assert.equal(evRes.status, 201, `Expected 201 recording stage ${stage}`);
    }

    const finalJourney = await apiFetch(`/api/tribal/dispatches/${manualRec.id}/journey`, {
      jar: reviewerJar,
    });
    assert.equal(finalJourney.status, 200);
    const finalDetail = finalJourney.data as {
      dispatch: { currentStage: string; status: string };
      events: Array<{ stage: string; responsibleUser: string; location: string }>;
    };
    assert.equal(finalDetail.dispatch.currentStage, 'ANALYSIS_COMPLETED');
    assert.equal(finalDetail.dispatch.status, 'REPORT_RETURNED');
    assert.ok(finalDetail.events.some((e) => e.stage === 'SAMPLE_ACCEPTED'));
    assert.ok(finalDetail.events.some((e) => e.stage === 'PROCESSING_STARTED'));
    assert.ok(finalDetail.events.some((e) => e.stage === 'ANALYSIS_COMPLETED'));

    // 10h. Conflict-aware offline bulk-sync: idempotent duplicate -> skippedCodes, differing duplicate -> conflicts (no silent overwrite!), new record -> syncedCount
    const bulkRes = await apiFetch('/api/tribal/dispatches/bulk-sync', {
      method: 'POST',
      jar: ashaJar,
      body: {
        items: [
          // Identical duplicate of CC-MANUAL-001 -> skippedCodes
          {
            sampleCode: 'CC-MANUAL-001',
            clusterId: realClusterId,
            villageName: 'Manual Check Hamlet',
            chwId: 'ASHA-02',
            coldChainMethod: 'ICE_BOX_2_8C',
            transitHours: 4,
            coldChainEvidenceType: 'MANUAL_CONFIRMATION',
          },
          // Conflicting duplicate of CC-MANUAL-001 (different villageName) -> conflicts, MUST NOT overwrite server
          {
            sampleCode: 'CC-MANUAL-001',
            clusterId: realClusterId,
            villageName: 'Conflicting Different Village',
            chwId: 'ASHA-02',
            coldChainMethod: 'ICE_BOX_2_8C',
            transitHours: 9,
            coldChainEvidenceType: 'MANUAL_CONFIRMATION',
          },
          // Brand new offline record -> syncedCount = 1
          {
            sampleCode: 'OFFLINE-SYNC-001',
            clusterId: realClusterId,
            villageName: 'Offline Hamlet',
            chwId: 'ASHA-03',
            sampleType: 'Sputum',
            coldChainMethod: 'ICE_BOX_2_8C',
            transitHours: 6,
            coldChainEvidenceType: 'MANUAL_CONFIRMATION',
          },
        ],
      },
    });
    assert.equal(bulkRes.status, 201);
    const bulkData = bulkRes.data as {
      syncedCount: number;
      skippedCodes: string[];
      conflicts: Array<{
        sampleCode: string;
        reason: string;
        serverRecord: { villageName: string };
      }>;
      failedItems: Array<{ sampleCode: string; error: string }>;
    };
    assert.equal(bulkData.syncedCount, 1);
    assert.ok(bulkData.skippedCodes.includes('CC-MANUAL-001'));
    assert.equal(bulkData.conflicts.length, 1);
    assert.equal(bulkData.conflicts[0].sampleCode, 'CC-MANUAL-001');
    assert.equal(bulkData.conflicts[0].serverRecord.villageName, 'Manual Check Hamlet');
    assert.equal(bulkData.failedItems.length, 0);

    // Confirm server record was NOT silently overwritten by the conflicting offline item
    const checkUnchanged = await apiFetch('/api/tribal/lookup?code=CC-MANUAL-001', { jar: phcJar });
    assert.equal(checkUnchanged.status, 200);
    assert.equal(
      (checkUnchanged.data.dispatch as { villageName: string }).villageName,
      'Manual Check Hamlet'
    );
  });

  it('11. Enforces role-scoped dashboard payloads, PHC operational metrics/activity, and demo vs registered network distinction', async () => {
    // 11a. Register a fresh standard LABORATORY_USER to verify strict least-privilege dashboard payload
    const regStd = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'sec_std_dash',
        displayName: 'Standard Lab Monitor',
        email: 'stddash@sukshmavedh.test',
        password: 'StdDashPassword123',
      },
    });
    assert.equal(regStd.status, 201);
    const stdLabJar = await loginPassword('sec_std_dash', 'StdDashPassword123');

    // ADMIN dashboard includes adminOverview, auditOverview, and outreachSnapshot
    const adminDash = await apiFetch('/api/dashboard', { jar: adminJar });
    assert.equal(adminDash.status, 200);
    assert.ok(adminDash.data.adminOverview, 'ADMIN should receive adminOverview');
    assert.ok(adminDash.data.auditOverview, 'ADMIN should receive auditOverview');
    assert.ok(adminDash.data.outreachSnapshot, 'ADMIN should receive outreachSnapshot');
    assert.ok(adminDash.data.workflowBreakdown, 'ADMIN should receive workflowBreakdown');

    // ANALYST dashboard must NOT leak adminOverview or auditOverview
    const analystDash = await apiFetch('/api/dashboard', { jar: analystJar });
    assert.equal(analystDash.status, 200);
    assert.equal('adminOverview' in analystDash.data, false);
    assert.equal('auditOverview' in analystDash.data, false);
    assert.ok(analystDash.data.outreachSnapshot);
    assert.ok(analystDash.data.workflowBreakdown);

    // REVIEWER & AUDITOR dashboards include auditOverview + outreachSnapshot but NEVER adminOverview
    const reviewerDash = await apiFetch('/api/dashboard', { jar: reviewerJar });
    assert.equal(reviewerDash.status, 200);
    assert.equal('adminOverview' in reviewerDash.data, false);
    assert.ok(reviewerDash.data.auditOverview);
    assert.ok(reviewerDash.data.outreachSnapshot);

    const auditorDash = await apiFetch('/api/dashboard', { jar: auditorJar });
    assert.equal(auditorDash.status, 200);
    assert.equal('adminOverview' in auditorDash.data, false);
    assert.ok(auditorDash.data.auditOverview);
    assert.ok(auditorDash.data.outreachSnapshot);

    // LABORATORY_USER dashboard must NOT leak adminOverview, auditOverview, OR outreachSnapshot
    const stdDash = await apiFetch('/api/dashboard', { jar: stdLabJar });
    assert.equal(stdDash.status, 200);
    assert.equal('adminOverview' in stdDash.data, false);
    assert.equal('auditOverview' in stdDash.data, false);
    assert.equal('outreachSnapshot' in stdDash.data, false);
    assert.ok(stdDash.data.workflowBreakdown);

    // 11b. Create and reject a sample to verify PHC operational metrics, recentActivity, and networkNodes
    const rejectSample = await apiFetch('/api/tribal/dispatches', {
      method: 'POST',
      jar: ashaJar,
      body: {
        sampleCode: 'PHC-REJ-001',
        clusterId: realClusterId,
        villageName: 'Rejection Test Hamlet',
        chwId: 'ASHA-04',
        sampleType: 'Wound swab',
        coldChainMethod: 'ICE_BOX_2_8C',
        transitHours: 6,
        coldChainIntact: true,
        coldChainEvidenceType: 'MANUAL_CONFIRMATION',
        initialStage: 'SAMPLE_COLLECTED',
      },
    });
    assert.equal(rejectSample.status, 201);
    const rejectId = String(rejectSample.data.id);

    const rejectEv = await apiFetch(`/api/tribal/dispatches/${rejectId}/events`, {
      method: 'POST',
      jar: analystJar,
      body: {
        stage: 'SAMPLE_REJECTED',
        location: 'District Ref Lab',
        notes: 'Cracked container upon receipt',
      },
    });
    assert.equal(rejectEv.status, 201);

    const phcOverview = await apiFetch('/api/tribal/overview', { jar: phcJar });
    assert.equal(phcOverview.status, 200);
    const phcMetrics = phcOverview.data.phcMetrics as {
      registeredSamples: number;
      pendingDispatches: number;
      inTransit: number;
      receivedAtLab: number;
      rejectedSamples: number;
      coldChainAlerts: number;
      upcomingCamps: number;
    };
    assert.ok(phcMetrics.registeredSamples >= 1);
    assert.ok(phcMetrics.rejectedSamples >= 1);
    assert.ok(phcMetrics.coldChainAlerts >= 1);

    const recentActivity = (phcOverview.data.recentActivity ?? []) as Array<{
      sampleCode: string;
      stage: string;
    }>;
    assert.ok(
      recentActivity.some((a) => a.sampleCode === 'PHC-REJ-001' && a.stage === 'SAMPLE_REJECTED')
    );

    const networkNodes = (phcOverview.data.networkNodes ?? []) as Array<{
      clusterId: string;
      isSyntheticDemo: boolean;
      rejectedCount: number;
    }>;
    const realNode = networkNodes.find((n) => n.clusterId === realClusterId);
    assert.ok(realNode, 'Real registered PHC cluster should appear in networkNodes');
    assert.equal(realNode!.isSyntheticDemo, false);
    assert.ok(realNode!.rejectedCount >= 1);

    // Demo PHC overview must show ONLY synthetic demo nodes in networkNodes
    const demoPhc = await loginDemo('PHC_COORDINATOR');
    const demoOverview = await apiFetch('/api/tribal/overview', { jar: demoPhc });
    assert.equal(demoOverview.status, 200);
    const demoNodes = (demoOverview.data.networkNodes ?? []) as Array<{ isSyntheticDemo: boolean }>;
    assert.ok(demoNodes.every((n) => n.isSyntheticDemo === true));
  });

  it('12. Verifies /api/health DB diagnostics, production error handling, and database persistence across restart', async () => {
    // 12a. Health endpoint checks live DB & schema migrations
    const health = await apiFetch('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    const dbHealth = health.data.database as {
      healthy: boolean;
      engine: string;
      migrationCount: number;
    };
    assert.equal(dbHealth.healthy, true);
    assert.equal(dbHealth.engine, 'SQLITE_WAL');
    assert.ok(dbHealth.migrationCount >= 5);

    // 12b. Unknown API endpoint returns clean JSON 404
    const notFound = await apiFetch('/api/unknown-endpoint-check');
    assert.equal(notFound.status, 404);
    assert.match(String(notFound.data.error), /not found/i);

    // 12c. Malformed JSON returns clean HTTP 400 JSON (never HTML stack trace)
    const malformed = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"username": "broken_json"',
    });
    assert.equal(malformed.status, 400);
    const malformedBody = (await malformed.json()) as { error?: string };
    assert.match(String(malformedBody.error), /Malformed JSON/i);

    // 12d. Persistence across simulated server restart: open a second HvisaDatabase instance on the same file
    const reopened = new HvisaDatabase(path.join(tmpDir, 'test_security.db'));
    try {
      const persistedExp = reopened.getExperimentDetail(realExperimentId, false);
      assert.ok(persistedExp, 'Real experiment must survive database reopen');
      assert.equal(persistedExp!.experiment.status, 'REVIEWED');

      const persistedDispatch = reopened.lookupDispatchByCodeOrQr('CC-MANUAL-001', false);
      assert.ok(persistedDispatch, 'Field sample dispatch must survive database reopen');
      assert.equal(persistedDispatch!.dispatch.currentStage, 'ANALYSIS_COMPLETED');
      assert.ok(persistedDispatch!.events.length >= 4);
    } finally {
      reopened.close();
    }
  });

  it('13. Stores face captures securely and enforces Camera Face Login authentication invariants', async () => {
    const sampleCaptureUrl = `data:image/jpeg;base64,${'A'.repeat(1000)}`;
    const makeDescriptor = (seed: number): number[] =>
      Array.from({ length: 144 }, (_, i) => Number(Math.sin((i + 1) * seed).toFixed(5)));

    const aliceVec = makeDescriptor(0.37);
    const bobVec = makeDescriptor(1.91);

    // 13a. Demo persona accounts are blocked from enrolling face captures (403)
    const demoJar = await loginDemo('ANALYST');
    const demoEnroll = await apiFetch('/api/auth/face/enroll', {
      method: 'POST',
      jar: demoJar,
      body: {
        captureDataUrl: sampleCaptureUrl,
        descriptor: aliceVec,
        livenessScore: 0.92,
      },
    });
    assert.equal(demoEnroll.status, 403);

    // 13b. Public registration supports passwordless real-time Face Cam registration, and rejects empty password + no face capture
    const emptyReg = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'empty_reg_user',
        displayName: 'Missing Auth Method',
        email: 'empty_reg@test.local',
      },
    });
    assert.equal(emptyReg.status, 400);

    const regWithFace = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'face_reg_user',
        displayName: 'Camera Registered Analyst',
        email: 'face_reg@test.local',
        faceCapture: {
          captureDataUrl: sampleCaptureUrl,
          descriptor: aliceVec,
          livenessScore: 0.91,
          label: 'Registration Desk',
        },
      },
    });
    assert.equal(regWithFace.status, 201);
    const regUser = regWithFace.data.user as {
      faceLockEnabled: boolean;
      faceCaptureCount: number;
    };
    assert.equal(regUser.faceLockEnabled, true);
    assert.equal(regUser.faceCaptureCount, 1);

    // 13c. Cross-origin face-login rejected (403)
    const crossOriginFace = await apiFetch('/api/auth/face-login', {
      method: 'POST',
      headers: { Origin: 'https://attacker.example' },
      body: {
        username: 'face_reg_user',
        descriptor: aliceVec,
      },
    });
    assert.equal(crossOriginFace.status, 403);

    // 13d. Valid Camera Face Login (both 1-tap auto-match and targeted username) succeeds & sets HttpOnly cookie
    const autoFaceRes = await apiFetch('/api/auth/face-login', {
      method: 'POST',
      body: {
        descriptor: aliceVec,
        captureDataUrl: sampleCaptureUrl,
        livenessScore: 0.9,
      },
    });
    assert.equal(autoFaceRes.status, 200);
    assert.equal(autoFaceRes.data.authMethod, 'FACE_BIOMETRIC');
    assert.equal('token' in autoFaceRes.data, false, 'Must not leak token outside iframe');
    const faceCookies = extractCookies(autoFaceRes.res);
    assert.ok(
      faceCookies.rawSetCookies.some((c: string) => c.startsWith(`${SESSION_COOKIE_NAME}=`)),
      'Face login must set HttpOnly session cookie'
    );
    const faceUser = autoFaceRes.data.user as {
      id: string;
      username: string;
      role: UserRole;
      isDemo: boolean;
    };
    const autoJar: AuthJar = {
      cookieHeader: faceCookies.cookieHeader,
      sessionCookie: faceCookies.sessionCookie,
      csrfToken: String(autoFaceRes.data.csrfToken),
      rawSetCookies: faceCookies.rawSetCookies,
      userId: faceUser.id,
      username: faceUser.username,
      role: faceUser.role,
      isDemo: faceUser.isDemo,
    };

    // 13e. Authenticated user sees stored face capture, can enroll another, delete one, and CSRF is enforced
    const missingCsrfEnroll = await apiFetch('/api/auth/face/enroll', {
      method: 'POST',
      jar: autoJar,
      omitCsrf: true,
      body: {
        captureDataUrl: sampleCaptureUrl,
        descriptor: aliceVec,
        livenessScore: 0.93,
        label: 'Second Angle',
      },
    });
    assert.equal(missingCsrfEnroll.status, 403);

    const enrollSecond = await apiFetch('/api/auth/face/enroll', {
      method: 'POST',
      jar: autoJar,
      body: {
        captureDataUrl: sampleCaptureUrl,
        descriptor: aliceVec,
        livenessScore: 0.94,
        label: 'Lab Tablet',
      },
    });
    assert.equal(enrollSecond.status, 201);
    const secondCaptures = enrollSecond.data.captures as Array<{ id: string; label: string }>;
    assert.equal(secondCaptures.length, 2);

    const listCaptures = await apiFetch('/api/auth/face/captures', { jar: autoJar });
    assert.equal(listCaptures.status, 200);
    assert.equal((listCaptures.data.captures as unknown[]).length, 2);

    // Delete the newly added capture; user remains enrolled with 1 capture left
    const delFirst = await apiFetch(`/api/auth/face/captures/${secondCaptures[0].id}`, {
      method: 'DELETE',
      jar: autoJar,
    });
    assert.equal(delFirst.status, 200);
    assert.equal((delFirst.data.captures as unknown[]).length, 1);

    // 13f. Mismatched descriptor rejected (401) and locks account after 5 failed targeted attempts
    for (let attempt = 1; attempt <= 5; attempt++) {
      const badFace = await apiFetch('/api/auth/face-login', {
        method: 'POST',
        body: {
          username: 'face_reg_user',
          descriptor: bobVec,
        },
      });
      assert.equal(badFace.status, 401);
      if (attempt === 5) {
        assert.match(String(badFace.data.error), /locked/i);
      }
    }

    // Even matching vector cannot sign in while locked
    const lockedAttempt = await apiFetch('/api/auth/face-login', {
      method: 'POST',
      body: {
        username: 'face_reg_user',
        descriptor: aliceVec,
      },
    });
    assert.equal(lockedAttempt.status, 401);
    assert.match(String(lockedAttempt.data.error), /locked/i);

    // 13g. Disabling Face Lock clears all stored captures from SQLite
    const disableRes = await apiFetch('/api/auth/face/enroll', {
      method: 'DELETE',
      jar: autoJar,
    });
    assert.equal(disableRes.status, 200);
    assert.equal((disableRes.data.user as { faceLockEnabled: boolean }).faceLockEnabled, false);

    const afterDisable = await apiFetch('/api/auth/face/captures', { jar: autoJar });
    assert.equal(afterDisable.status, 200);
    assert.equal((afterDisable.data.captures as unknown[]).length, 0);
  });
});
