import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from '../src/db/schema.ts';
import {
  parseObservationsCsv,
  runPapAucAnalysis,
  validateExperimentObservations,
} from '../src/lib/papAucEngine.ts';
import {
  ALL_USER_ROLES,
  DEMO_PERSONA_ROLES,
  PUBLIC_REGISTRATION_ROLE,
  ROLE_DEFINITIONS,
  getRolePermissions,
  normalizeUserRole,
} from '../src/lib/permissions.ts';
import type {
  AdminUserRecord,
  AggregationMethod,
  AuditEvent,
  AuthConfigResponse,
  AuthSessionResponse,
  AuthUser,
  BulkSyncConflict,
  BulkSyncResponse,
  CalculationRecord,
  CalculationResultPayload,
  CampStatus,
  ClusterSurveillanceStat,
  ColdChainEvidenceType,
  ColdChainMethod,
  ComparativeDataset,
  ComparativeRunItem,
  ConnectivityProfile,
  DashboardAdminOverview,
  DashboardAuditOverview,
  DashboardOutreachSnapshot,
  DashboardSummary,
  DemoPersonaRole,
  DispatchJourneyDetail,
  DispatchStatus,
  Experiment,
  ExperimentDetail,
  ExperimentProvenance,
  ExperimentStatus,
  ExperimentSummaryItem,
  FaceCaptureRecord,
  FieldSampleDispatch,
  ForgotPasswordResponse,
  Isolate,
  MobileClinicCamp,
  Observation,
  OperationalNetworkNode,
  PhcDashboardMetrics,
  ProtocolProfile,
  ProtocolThresholdChange,
  QaFlag,
  RecentJourneyActivityItem,
  ReferenceStrain,
  RegisterUserResponse,
  ReviewDecision,
  ReviewRecord,
  SampleJourneyEvent,
  SampleJourneyStage,
  StrainRole,
  TribalCluster,
  TribalLanguageCode,
  TribalOutreachOverview,
  UserRole,
  ZeroColonyPolicy,
} from '../src/types/hvisa.ts';

export class ForbiddenError extends Error {
  status = 403;
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export interface ActorContext {
  actorId: string;
  actorRole: UserRole;
  isDemo?: boolean;
  userId?: string;
}

export const DEMO_ACCESS_ENABLED = process.env.DEMO_ACCESS_ENABLED !== 'false';
export const SEED_DEMO_DATA = DEMO_ACCESS_ENABLED;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(DATA_DIR, 'hvisa_insight.db');
const SAMPLE_CSV_PATHS = [
  path.resolve(process.cwd(), 'public/assets/sample_data.csv'),
  path.resolve(process.cwd(), 'public/assets/aistudio/sample_data_0c69188b.csv'),
];

const VALID_ZERO_POLICIES = new Set<ZeroColonyPolicy>([
  'UNSPECIFIED',
  'EXCLUDE_POINT',
  'DETECTION_LIMIT',
  'FLOOR_ZERO',
]);
const VALID_AGG_METHODS = new Set<AggregationMethod>([
  'ARITHMETIC_MEAN_LOG10',
  'MEDIAN_LOG10',
]);
const VALID_REVIEW_DECISIONS = new Set<ReviewDecision>([
  'COMMENT',
  'MARKED_REVIEWED',
  'RETURNED_FOR_CORRECTION',
]);
const VALID_DISPATCH_STATUSES = new Set<DispatchStatus>([
  'IN_TRANSIT',
  'RECEIVED_AT_LAB',
  'REPORT_RETURNED',
]);
const VALID_JOURNEY_STAGES = new Set<SampleJourneyStage>([
  'SAMPLE_COLLECTED',
  'REGISTERED_AT_PHC',
  'PREPARED_FOR_DISPATCH',
  'DISPATCHED',
  'IN_TRANSIT',
  'RECEIVED_AT_LAB',
  'SAMPLE_ACCEPTED',
  'SAMPLE_REJECTED',
  'PROCESSING_STARTED',
  'ANALYSIS_COMPLETED',
]);
const VALID_COLD_CHAIN_EVIDENCE = new Set<ColdChainEvidenceType>([
  'MANUAL_CONFIRMATION',
  'SENSOR_RECORDED',
  'MISSING_EVIDENCE',
  'TEMPERATURE_EXCURSION',
]);
const VALID_CAMP_STATUSES = new Set<CampStatus>(['SCHEDULED', 'ACTIVE', 'COMPLETED']);
const VALID_COLD_CHAIN_METHODS = new Set<ColdChainMethod>([
  'ICE_BOX_2_8C',
  'PORTABLE_INCUBATOR',
  'AMBIENT_CARRIER',
]);
const VALID_CONNECTIVITY = new Set<ConnectivityProfile>([
  'OFFLINE_FIRST',
  'INTERMITTENT',
  'ONLINE',
]);
const VALID_LANGS = new Set<TribalLanguageCode>(['en', 'hi', 'mr']);

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const FALLBACK_SAMPLE_CSV = `run_id,strain_id,strain_role,vancomycin_concentration_mg_L,replicate_id,dilution_fraction,plated_volume_ml,colony_count,data_origin
DEMO-RUN-001,MU3-REF,REFERENCE_MU3,0.5,R1,0.001,0.1,180,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,MU3-REF,REFERENCE_MU3,1.0,R1,0.001,0.1,145,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,MU3-REF,REFERENCE_MU3,2.0,R1,0.001,0.1,92,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,MU3-REF,REFERENCE_MU3,2.5,R1,0.001,0.1,48,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,MU3-REF,REFERENCE_MU3,4.0,R1,0.001,0.1,12,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-01,TEST,0.5,R1,0.001,0.1,170,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-01,TEST,1.0,R1,0.001,0.1,132,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-01,TEST,2.0,R1,0.001,0.1,82,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-01,TEST,2.5,R1,0.001,0.1,41,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-01,TEST,4.0,R1,0.001,0.1,9,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-02,TEST,0.5,R1,0.001,0.1,120,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-02,TEST,1.0,R1,0.001,0.1,72,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-02,TEST,2.0,R1,0.001,0.1,28,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-02,TEST,2.5,R1,0.001,0.1,8,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA
DEMO-RUN-001,DEMO-ISO-02,TEST,4.0,R1,0.001,0.1,0,SYNTHETIC_DEMO_NOT_REAL_LAB_DATA`;

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

const MAX_FACE_CAPTURES_PER_USER = 5;
const MAX_FACE_DATA_URL_BYTES = 450_000;
const FACE_SIMILARITY_USERNAME_THRESHOLD = 0.86;
const FACE_SIMILARITY_AUTO_THRESHOLD = 0.88;
const FACE_SIMILARITY_MARGIN = 0.04;

function normalizeFaceDescriptor(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length < 32 || raw.length > 512) {
    throw new Error('Face biometric descriptor must be a numeric feature vector.');
  }
  const vec: number[] = [];
  let sumSq = 0;
  for (const val of raw) {
    const num = Number(val);
    if (!Number.isFinite(num) || Math.abs(num) > 100) {
      throw new Error('Face descriptor contains invalid numeric entries.');
    }
    vec.push(num);
    sumSq += num * num;
  }
  const norm = Math.sqrt(sumSq);
  if (!Number.isFinite(norm) || norm < 1e-6) {
    throw new Error('Captured face image lacked sufficient visual detail. Please try again in brighter lighting.');
  }
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

function validateFaceCaptureDataUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!match) {
    throw new Error('Face capture must be a valid JPEG, PNG, or WebP image.');
  }
  const base64Len = match[2].length;
  const approxBytes = Math.floor((base64Len * 3) / 4);
  if (approxBytes < 500 || approxBytes > MAX_FACE_DATA_URL_BYTES) {
    throw new Error('Face capture image size is outside permitted bounds (max 450 KB).');
  }
  return s;
}

function computeCosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return -1;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom < 1e-9) return -1;
  return dot / denom;
}

export function readSampleCsvText(): string {
  for (const candidate of SAMPLE_CSV_PATHS) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  return FALLBACK_SAMPLE_CSV;
}

export class HvisaDatabase {
  private db: DatabaseSync;
  private txDepth = 0;
  private dbPath: string;

  constructor(customDbPath?: string) {
    const resolvedPath = customDbPath ? path.resolve(customDbPath) : DB_PATH;
    this.dbPath = resolvedPath;
    const dbDir = path.dirname(resolvedPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    this.db = new DatabaseSync(resolvedPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA synchronous = NORMAL;');
    this.db.exec('PRAGMA busy_timeout = 5000;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(SCHEMA_SQL);
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
    );
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL
      )`
    );
    this.ensureProtocolColumns();
    this.ensureAuthColumns();
    this.ensureIsolationColumns();
    this.ensureExperimentMetadataColumns();
    this.ensureFieldTraceabilityColumns();
    this.recordSchemaMigrations();
    this.seedIfEmpty();
    this.ensureFieldTraceabilityBackfilled();
    this.ensureAuthSeeded();
  }

  private recordSchemaMigrations(): void {
    const migrations = [
      '001_initial_schema',
      '002_protocol_threshold_history',
      '003_auth_rbac_isolation',
      '004_experiment_provenance_metadata',
      '005_field_qr_coldchain_journey',
    ];
    const ts = nowIso();
    const stmt = this.db.prepare(
      `INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)`
    );
    for (const v of migrations) {
      stmt.run(v, ts);
    }
  }

  checkHealth(): {
    healthy: boolean;
    engine: 'SQLITE_WAL';
    schemaVersion: string;
    migrationCount: number;
    ephemeralStorageRisk: boolean;
    persistenceNote: string;
  } {
    try {
      const ping = this.db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
      const migs = this.db
        .prepare('SELECT version FROM schema_migrations ORDER BY version DESC')
        .all() as Array<{ version: string }>;

      const isProd = process.env.NODE_ENV === 'production';
      const normalizedPath = this.dbPath.replace(/\\/g, '/');
      const onMountedDisk =
        normalizedPath.startsWith('/data/') ||
        normalizedPath.startsWith('/var/data/') ||
        Boolean(process.env.PERSISTENT_DISK_MOUNTED === 'true');
      const ephemeralStorageRisk = isProd && !onMountedDisk;

      return {
        healthy: ping?.ok === 1,
        engine: 'SQLITE_WAL',
        schemaVersion: migs[0]?.version ?? '001_initial_schema',
        migrationCount: migs.length,
        ephemeralStorageRisk,
        persistenceNote: ephemeralStorageRisk
          ? 'WARNING: Running SQLite in production outside a mounted persistent disk (/data). Mount a Render Persistent Disk or migrate runtime queries to PostgreSQL (DATABASE_URL) to avoid data loss on restarts.'
          : 'SQLite WAL mode active with foreign keys enabled.',
      };
    } catch {
      return {
        healthy: false,
        engine: 'SQLITE_WAL',
        schemaVersion: 'UNKNOWN',
        migrationCount: 0,
        ephemeralStorageRisk: true,
        persistenceNote: 'Database connectivity check failed.',
      };
    }
  }

  close(): void {
    try {
      this.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch {
      // ignore if already closed or read-only
    }
    this.db.close();
  }

  private withTransaction<T>(fn: () => T): T {
    if (this.txDepth > 0) {
      return fn();
    }
    this.txDepth += 1;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // ignore rollback error if transaction already aborted
      }
      throw err;
    } finally {
      this.txDepth -= 1;
    }
  }

  private ensureAuthColumns(): void {
    const cols = this.db.prepare(`PRAGMA table_info(auth_users)`).all();
    const names = new Set(cols.map((c) => String(c.name)));
    if (!names.has('email')) {
      this.db.exec(`ALTER TABLE auth_users ADD COLUMN email TEXT NOT NULL DEFAULT ''`);
    }
    if (!names.has('is_demo')) {
      this.db.exec(`ALTER TABLE auth_users ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0`);
    }
    if (!names.has('is_active')) {
      this.db.exec(`ALTER TABLE auth_users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1`);
    }
    if (!names.has('preferred_language')) {
      this.db.exec(
        `ALTER TABLE auth_users ADD COLUMN preferred_language TEXT NOT NULL DEFAULT 'en'`
      );
    }
    if (!names.has('high_contrast')) {
      this.db.exec(
        `ALTER TABLE auth_users ADD COLUMN high_contrast INTEGER NOT NULL DEFAULT 0`
      );
    }
    if (!names.has('failed_login_attempts')) {
      this.db.exec(
        `ALTER TABLE auth_users ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0`
      );
    }
    if (!names.has('locked_until')) {
      this.db.exec(`ALTER TABLE auth_users ADD COLUMN locked_until TEXT`);
    }

    const sessCols = this.db.prepare(`PRAGMA table_info(auth_sessions)`).all();
    const sessNames = new Set(sessCols.map((c) => String(c.name)));
    if (!sessNames.has('csrf_token')) {
      this.db.exec(`ALTER TABLE auth_sessions ADD COLUMN csrf_token TEXT NOT NULL DEFAULT ''`);
    }
    if (!sessNames.has('is_demo_session')) {
      this.db.exec(
        `ALTER TABLE auth_sessions ADD COLUMN is_demo_session INTEGER NOT NULL DEFAULT 0`
      );
    }

    // Upgrade legacy role strings cleanly
    this.db.prepare(`UPDATE auth_users SET role = 'ANALYST' WHERE role = 'LAB_ANALYST'`).run();
    this.db
      .prepare(`UPDATE auth_users SET role = 'REVIEWER' WHERE role = 'REVIEWER_MICROBIOLOGIST'`)
      .run();

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS face_captures (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT 'Primary Face Capture',
        capture_data_url TEXT NOT NULL,
        descriptor_json TEXT NOT NULL,
        liveness_score REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES auth_users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_face_captures_user ON face_captures(user_id, created_at DESC);
    `);
  }

  private ensureIsolationColumns(): void {
    const tables = [
      'audit_history',
      'tribal_clusters',
      'field_sample_dispatches',
      'mobile_clinic_camps',
    ];
    for (const tbl of tables) {
      const cols = this.db.prepare(`PRAGMA table_info(${tbl})`).all();
      const names = new Set(cols.map((c) => String(c.name)));
      if (!names.has('is_synthetic_demo')) {
        this.db.exec(
          `ALTER TABLE ${tbl} ADD COLUMN is_synthetic_demo INTEGER NOT NULL DEFAULT 0`
        );
      }
    }
  }

  private ensureExperimentMetadataColumns(): void {
    const cols = this.db.prepare(`PRAGMA table_info(experiments)`).all();
    const names = new Set(cols.map((c) => String(c.name)));
    const additions: Array<[string, string]> = [
      ['sample_id', `TEXT NOT NULL DEFAULT ''`],
      ['collection_location', `TEXT NOT NULL DEFAULT ''`],
      ['sample_type', `TEXT NOT NULL DEFAULT ''`],
      ['associated_facility', `TEXT NOT NULL DEFAULT ''`],
      ['responsible_person', `TEXT NOT NULL DEFAULT ''`],
      ['created_by', `TEXT NOT NULL DEFAULT ''`],
      ['last_uploaded_by', `TEXT`],
      ['last_uploaded_at', `TEXT`],
      ['last_modified_by', `TEXT NOT NULL DEFAULT ''`],
    ];
    for (const [colName, colDef] of additions) {
      if (!names.has(colName)) {
        this.db.exec(`ALTER TABLE experiments ADD COLUMN ${colName} ${colDef}`);
      }
    }
    this.db.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_experiments_sample_id_unique ON experiments(LOWER(TRIM(sample_id))) WHERE TRIM(sample_id) != ''`
    );
  }

  private ensureFieldTraceabilityColumns(): void {
    const cols = this.db.prepare(`PRAGMA table_info(field_sample_dispatches)`).all();
    const names = new Set(cols.map((c) => String(c.name)));
    const additions: Array<[string, string]> = [
      ['qr_token', `TEXT NOT NULL DEFAULT ''`],
      ['sample_type', `TEXT NOT NULL DEFAULT ''`],
      ['cold_chain_evidence_type', `TEXT NOT NULL DEFAULT 'MANUAL_CONFIRMATION'`],
      ['recorded_temperature_c', `REAL`],
      ['sensor_device_id', `TEXT NOT NULL DEFAULT ''`],
      ['current_stage', `TEXT NOT NULL DEFAULT 'IN_TRANSIT'`],
    ];
    for (const [colName, colDef] of additions) {
      if (!names.has(colName)) {
        this.db.exec(`ALTER TABLE field_sample_dispatches ADD COLUMN ${colName} ${colDef}`);
      }
    }
  }

  private generateQrToken(sampleCode: string): string {
    const clean = sampleCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `SVQR-${clean}-${suffix}`;
  }

  private classifyColdChainEvidence(input: {
    coldChainMethod: ColdChainMethod;
    coldChainIntact: boolean;
    transitHours: number;
    recordedTemperatureC?: number | null;
    sensorDeviceId?: string;
    requestedEvidenceType?: ColdChainEvidenceType;
  }): {
    evidenceType: ColdChainEvidenceType;
    viabilityAlert: 'OK' | 'DELAY_WARNING' | 'COLD_CHAIN_BREACH';
    coldChainIntact: boolean;
  } {
    const temp =
      input.recordedTemperatureC !== null &&
      input.recordedTemperatureC !== undefined &&
      Number.isFinite(Number(input.recordedTemperatureC))
        ? Number(input.recordedTemperatureC)
        : null;
    const sensorId = String(input.sensorDeviceId ?? '').trim();

    let isTempExcursion = false;
    if (temp !== null) {
      if (input.coldChainMethod === 'ICE_BOX_2_8C' && (temp < 2 || temp > 8)) {
        isTempExcursion = true;
      } else if (input.coldChainMethod === 'PORTABLE_INCUBATOR' && (temp < 20 || temp > 40)) {
        isTempExcursion = true;
      } else if (input.coldChainMethod === 'AMBIENT_CARRIER' && temp > 30) {
        isTempExcursion = true;
      }
    }

    const effectiveIntact = isTempExcursion ? false : Boolean(input.coldChainIntact);

    let evidenceType: ColdChainEvidenceType;
    if (isTempExcursion || !effectiveIntact || input.requestedEvidenceType === 'TEMPERATURE_EXCURSION') {
      evidenceType = 'TEMPERATURE_EXCURSION';
    } else if (temp !== null && sensorId.length > 0) {
      // Only classify as SENSOR_RECORDED when an actual logger/sensor device ID and numeric temperature are provided
      evidenceType = 'SENSOR_RECORDED';
    } else if (input.requestedEvidenceType === 'MISSING_EVIDENCE') {
      evidenceType = 'MISSING_EVIDENCE';
    } else {
      // Never represent a manually toggled checkbox or untagged entry as sensor-verified
      evidenceType = 'MANUAL_CONFIRMATION';
    }

    let viabilityAlert = this.computeViabilityAlert(
      input.transitHours,
      effectiveIntact,
      input.coldChainMethod
    );
    if (evidenceType === 'TEMPERATURE_EXCURSION') {
      viabilityAlert = 'COLD_CHAIN_BREACH';
    }

    return { evidenceType, viabilityAlert, coldChainIntact: effectiveIntact };
  }

  private ensureFieldTraceabilityBackfilled(): void {
    const rows = this.db.prepare(`SELECT * FROM field_sample_dispatches`).all();
    const updateQr = this.db.prepare(
      `UPDATE field_sample_dispatches SET qr_token = ?, current_stage = ?, cold_chain_evidence_type = ? WHERE id = ?`
    );
    const checkEvents = this.db.prepare(
      `SELECT COUNT(*) AS c FROM sample_journey_events WHERE dispatch_id = ?`
    );
    const insertEvent = this.db.prepare(
      `INSERT INTO sample_journey_events (
        id, dispatch_id, stage, occurred_at, responsible_user, responsible_role,
        location, notes, recorded_temperature_c, cold_chain_evidence_type, sensor_device_id,
        is_synthetic_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const row of rows) {
      const id = String(row.id);
      const sampleCode = String(row.sample_code);
      const qrToken = String(row.qr_token || '').trim() || this.generateQrToken(sampleCode);
      const status = String(row.status) as DispatchStatus;
      const stage: SampleJourneyStage =
        String(row.current_stage || '').trim() &&
        VALID_JOURNEY_STAGES.has(String(row.current_stage) as SampleJourneyStage)
          ? (String(row.current_stage) as SampleJourneyStage)
          : status === 'REPORT_RETURNED'
          ? 'ANALYSIS_COMPLETED'
          : status === 'RECEIVED_AT_LAB'
          ? 'RECEIVED_AT_LAB'
          : 'IN_TRANSIT';
      const evidence: ColdChainEvidenceType =
        String(row.viability_alert) === 'COLD_CHAIN_BREACH'
          ? 'TEMPERATURE_EXCURSION'
          : VALID_COLD_CHAIN_EVIDENCE.has(String(row.cold_chain_evidence_type) as ColdChainEvidenceType)
          ? (String(row.cold_chain_evidence_type) as ColdChainEvidenceType)
          : 'MANUAL_CONFIRMATION';

      if (!String(row.qr_token || '').trim() || !String(row.current_stage || '').trim()) {
        updateQr.run(qrToken, stage, evidence, id);
      }

      const evCount = Number(checkEvents.get(id)?.c ?? 0);
      if (evCount === 0) {
        const collectedAt = String(row.collected_at || row.created_at || nowIso());
        const village = String(row.village_name || '');
        const chw = String(row.chw_id || 'ASHA-FIELD');
        const isSynth = Boolean(row.is_synthetic_demo) ? 1 : 0;
        const ts = String(row.created_at || nowIso());

        insertEvent.run(
          uid('jev'),
          id,
          'SAMPLE_COLLECTED',
          collectedAt,
          chw,
          'ASHA_CHW',
          village,
          'Anonymized swab/sample collected in field (manual cold-chain monitoring).',
          null,
          evidence,
          '',
          isSynth,
          ts
        );
        insertEvent.run(
          uid('jev'),
          id,
          'REGISTERED_AT_PHC',
          ts,
          chw,
          'PHC_COORDINATOR',
          village,
          `Registered under QR code ${qrToken}.`,
          null,
          evidence,
          '',
          isSynth,
          ts
        );
        if (stage !== 'SAMPLE_COLLECTED' && stage !== 'REGISTERED_AT_PHC') {
          insertEvent.run(
            uid('jev'),
            id,
            stage,
            String(row.updated_at || ts),
            chw,
            stage === 'RECEIVED_AT_LAB' || stage === 'ANALYSIS_COMPLETED' ? 'ANALYST' : 'PHC_COORDINATOR',
            stage === 'RECEIVED_AT_LAB' || stage === 'ANALYSIS_COMPLETED' ? 'Referral Microbiology Lab' : village,
            String(row.notes || `Status recorded as ${stage}.`),
            row.recorded_temperature_c !== null && row.recorded_temperature_c !== undefined
              ? Number(row.recorded_temperature_c)
              : null,
            evidence,
            String(row.sensor_device_id || ''),
            isSynth,
            String(row.updated_at || ts)
          );
        }
      }
    }
  }

  private ensureProtocolColumns(): void {
    const cols = this.db.prepare(`PRAGMA table_info(protocol_profiles)`).all();
    const names = new Set(cols.map((c) => String(c.name)));
    if (!names.has('default_plated_volume_ml')) {
      this.db.exec(
        `ALTER TABLE protocol_profiles ADD COLUMN default_plated_volume_ml REAL NOT NULL DEFAULT 0.1`
      );
    }
    if (!names.has('default_dilution_fraction')) {
      this.db.exec(
        `ALTER TABLE protocol_profiles ADD COLUMN default_dilution_fraction REAL NOT NULL DEFAULT 0.001`
      );
    }
    if (!names.has('incubation_conditions')) {
      this.db.exec(
        `ALTER TABLE protocol_profiles ADD COLUMN incubation_conditions TEXT NOT NULL DEFAULT 'BHI agar, 37 C for 48 hours'`
      );
    }
  }

  private mapProtocol(row: Record<string, unknown>): ProtocolProfile {
    return {
      id: String(row.id),
      name: String(row.name),
      version: String(row.version),
      sourceCitation: String(row.source_citation),
      concentrationGrid: JSON.parse(String(row.concentration_grid_json)) as number[],
      expectedReplicates: Number(row.expected_replicates),
      defaultPlatedVolumeMl: Number(row.default_plated_volume_ml ?? 0.1),
      defaultDilutionFraction: Number(row.default_dilution_fraction ?? 0.001),
      incubationConditions: String(
        row.incubation_conditions ?? 'BHI agar, 37 C for 48 hours'
      ),
      zeroColonyPolicy: String(row.zero_colony_policy) as ZeroColonyPolicy,
      aggregationMethod: String(row.aggregation_method) as AggregationMethod,
      hvisaLowerThreshold: Number(row.hvisa_lower_threshold),
      visaUpperThreshold: Number(row.visa_upper_threshold),
      interpretationBelowLabel: String(row.interpretation_below_label),
      interpretationHvisaLabel: String(row.interpretation_hvisa_label),
      interpretationAboveLabel: String(row.interpretation_above_label),
      disclaimerText: String(row.disclaimer_text),
      updatedAt: String(row.updated_at),
      updatedBy: String(row.updated_by),
    };
  }

  private mapReferenceStrain(row: Record<string, unknown>): ReferenceStrain {
    return {
      id: String(row.id),
      strainCode: String(row.strain_code),
      atccNumber: String(row.atcc_number),
      species: String(row.species),
      description: String(row.description),
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
    };
  }

  private mapExperiment(row: Record<string, unknown>): Experiment {
    return {
      id: String(row.id),
      runId: String(row.run_id),
      sampleId: String(row.sample_id ?? ''),
      collectionLocation: String(row.collection_location ?? ''),
      sampleType: String(row.sample_type ?? ''),
      associatedFacility: String(row.associated_facility ?? ''),
      responsiblePerson: String(row.responsible_person ?? ''),
      experimentDate: String(row.experiment_date),
      protocolProfileId: String(row.protocol_profile_id),
      referenceStrainId: String(row.reference_strain_id),
      analystId: String(row.analyst_id),
      notes: String(row.notes),
      status: String(row.status) as ExperimentStatus,
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
      createdBy: String(row.created_by || row.analyst_id || ''),
      lastUploadedBy: row.last_uploaded_by ? String(row.last_uploaded_by) : null,
      lastUploadedAt: row.last_uploaded_at ? String(row.last_uploaded_at) : null,
      lastModifiedBy: String(row.last_modified_by || row.created_by || row.analyst_id || ''),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  private mapIsolate(row: Record<string, unknown>): Isolate {
    return {
      id: String(row.id),
      experimentId: String(row.experiment_id),
      strainId: String(row.strain_id),
      strainRole: String(row.strain_role) as StrainRole,
      displayLabel: String(row.display_label),
      notes: String(row.notes),
    };
  }

  private mapObservation(row: Record<string, unknown>): Observation {
    return {
      id: String(row.id),
      experimentId: String(row.experiment_id),
      isolateId: String(row.isolate_id),
      strainId: String(row.strain_id),
      strainRole: String(row.strain_role) as StrainRole,
      vancomycinConcentrationMgL: Number(row.vancomycin_concentration_mg_L),
      replicateId: String(row.replicate_id),
      dilutionFraction: Number(row.dilution_fraction),
      platedVolumeMl: Number(row.plated_volume_ml),
      colonyCount: Number(row.colony_count),
      dataOrigin: String(row.data_origin),
      rowOrder: Number(row.row_order),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  private mapCalculation(row: Record<string, unknown>): CalculationRecord {
    return {
      id: String(row.id),
      experimentId: String(row.experiment_id),
      calculationVersion: String(row.calculation_version),
      protocolProfileId: String(row.protocol_profile_id),
      protocolVersion: String(row.protocol_version),
      protocolSnapshot: JSON.parse(String(row.protocol_snapshot_json)) as ProtocolProfile,
      mu3Auc: row.mu3_auc === null ? null : Number(row.mu3_auc),
      isValid: Boolean(row.is_valid),
      results: JSON.parse(String(row.results_json)) as CalculationResultPayload,
      calculatedBy: String(row.calculated_by),
      calculatedAt: String(row.calculated_at),
    };
  }

  private mapQaFlag(row: Record<string, unknown>): QaFlag {
    return {
      id: String(row.id),
      experimentId: String(row.experiment_id),
      calculationId: row.calculation_id ? String(row.calculation_id) : null,
      severity: String(row.severity) as QaFlag['severity'],
      code: String(row.code),
      message: String(row.message),
      resolutionHint: String(row.resolution_hint),
      observationId: row.observation_id ? String(row.observation_id) : null,
      rowReference: row.row_reference ? String(row.row_reference) : null,
      fieldName: row.field_name ? String(row.field_name) : null,
      acknowledged: Boolean(row.acknowledged),
      acknowledgedBy: row.acknowledged_by ? String(row.acknowledged_by) : null,
      acknowledgedAt: row.acknowledged_at ? String(row.acknowledged_at) : null,
      createdAt: String(row.created_at),
    };
  }

  private mapReview(row: Record<string, unknown>): ReviewRecord {
    return {
      id: String(row.id),
      experimentId: String(row.experiment_id),
      calculationId: row.calculation_id ? String(row.calculation_id) : null,
      reviewerId: String(row.reviewer_id),
      reviewerRole: normalizeUserRole(row.reviewer_role),
      decision: String(row.decision) as ReviewDecision,
      comment: String(row.comment),
      createdAt: String(row.created_at),
    };
  }

  private mapAudit(row: Record<string, unknown>): AuditEvent {
    return {
      id: String(row.id),
      experimentId: row.experiment_id ? String(row.experiment_id) : null,
      runId: row.run_id ? String(row.run_id) : null,
      actorId: String(row.actor_id),
      actorRole: normalizeUserRole(row.actor_role),
      actionType: String(row.action_type),
      entityType: String(row.entity_type),
      entityId: String(row.entity_id),
      summary: String(row.summary),
      diffJson: row.diff_json ? String(row.diff_json) : null,
      createdAt: String(row.created_at),
    };
  }

  private logAudit(
    experimentId: string | null,
    actor: ActorContext,
    actionType: string,
    entityType: string,
    entityId: string,
    summary: string,
    diff?: unknown,
    isSyntheticDemoOverride?: boolean
  ): void {
    let isDemoAudit = Boolean(actor.isDemo || isSyntheticDemoOverride);
    if (!isDemoAudit && experimentId) {
      const expRow = this.db
        .prepare(`SELECT is_synthetic_demo FROM experiments WHERE id = ?`)
        .get(experimentId);
      if (expRow && Boolean(expRow.is_synthetic_demo)) {
        isDemoAudit = true;
      }
    }
    this.db
      .prepare(
        `INSERT INTO audit_history (id, experiment_id, actor_id, actor_role, action_type, entity_type, entity_id, summary, diff_json, is_synthetic_demo, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        uid('aud'),
        experimentId,
        actor.actorId,
        actor.actorRole,
        actionType,
        entityType,
        entityId,
        summary,
        diff !== undefined ? JSON.stringify(diff) : null,
        isDemoAudit ? 1 : 0,
        nowIso()
      );
  }

  private seedIfEmpty(): void {
    const protoCount = this.db.prepare(`SELECT COUNT(*) AS c FROM protocol_profiles`).get();
    if (Number(protoCount?.c ?? 0) === 0) {
      const ts = nowIso();
      const insertProto = this.db.prepare(
        `INSERT INTO protocol_profiles (
          id, name, version, source_citation, concentration_grid_json, expected_replicates,
          default_plated_volume_ml, default_dilution_fraction, incubation_conditions,
          zero_colony_policy, aggregation_method, hvisa_lower_threshold, visa_upper_threshold,
          interpretation_below_label, interpretation_hvisa_label, interpretation_above_label,
          disclaimer_text, updated_at, updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      insertProto.run(
        'proto-icmr-2019',
        'ICMR SOP profile (editable)',
        '2019.2-demo',
        'ICMR Bacteriology SOP (2nd ed., 2019) — Test AUC / Mu3 AUC scheme (editable laboratory profile)',
        JSON.stringify([0.5, 1.0, 2.0, 2.5, 4.0]),
        1,
        0.1,
        0.001,
        'BHI agar with vancomycin gradient, 37 C aerobic incubation for 48 hours',
        'DETECTION_LIMIT',
        'ARITHMETIC_MEAN_LOG10',
        0.9,
        1.3,
        'Below commonly used hVISA PAP-AUC threshold (< 0.90)',
        'Compatible with hVISA range in configured PAP-AUC scheme (0.90–1.30)',
        'Flagged for expert review: potentially within VISA-associated range (> 1.30)',
        'Laboratory QA & population-analysis research prototype only. Not a clinical diagnostic device; does not recommend antimicrobial therapy or patient management.',
        ts,
        'SYSTEM_SEED'
      );

      insertProto.run(
        'proto-strict-exclude',
        'Strict Censored Exclusion SOP',
        '1.0-demo',
        'Conservative PAP-AUC profile omitting below-detection zero-colony points from trapezoidal integration',
        JSON.stringify([0.5, 1.0, 2.0, 2.5, 4.0]),
        2,
        0.1,
        0.001,
        'BHI agar, duplicate plates per concentration, 37 C for 48 hours',
        'EXCLUDE_POINT',
        'ARITHMETIC_MEAN_LOG10',
        0.9,
        1.3,
        'Below configured hVISA PAP-AUC threshold (< 0.90)',
        'Compatible with hVISA range in configured PAP-AUC scheme (0.90–1.30)',
        'Flagged for expert review: potentially within VISA-associated range (> 1.30)',
        'Laboratory QA & population-analysis research prototype only. Not a clinical diagnostic device; does not recommend antimicrobial therapy or patient management.',
        ts,
        'SYSTEM_SEED'
      );
    }

    const refCount = this.db.prepare(`SELECT COUNT(*) AS c FROM reference_strains`).get();
    if (Number(refCount?.c ?? 0) === 0) {
      this.db
        .prepare(
          `INSERT INTO reference_strains (id, strain_code, atcc_number, species, description, is_synthetic_demo)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          'ref-mu3-atcc700698',
          'Mu3',
          'ATCC 700698',
          'Staphylococcus aureus',
          'Standard reference hVISA control strain included in same-run PAP-AUC assays (synthetic demo records).',
          1
        );
    }

    const expCount = this.db.prepare(`SELECT COUNT(*) AS c FROM experiments`).get();
    if (SEED_DEMO_DATA && Number(expCount?.c ?? 0) === 0) {
      const systemActor: ActorContext = {
        actorId: 'DEMO-ANALYST-01',
        actorRole: 'ANALYST',
        isDemo: true,
      };

      // 1. Seed DEMO-RUN-001 from sample_data.csv
      const sampleText = readSampleCsvText();
      const parsed = parseObservationsCsv(sampleText);
      const exp1 = this.createExperiment(
        {
          runId: 'DEMO-RUN-001',
          sampleId: 'DEMO-SMP-001',
          collectionLocation: 'Gadchiroli Block PHC (Synthetic)',
          sampleType: 'Blood culture isolate (Synthetic)',
          associatedFacility: 'District Referral Microbiology Lab (Demo)',
          responsiblePerson: 'DEMO-ANALYST-01',
          experimentDate: '2026-11-12',
          protocolProfileId: 'proto-icmr-2019',
          referenceStrainId: 'ref-mu3-atcc700698',
          analystId: 'DEMO-ANALYST-01',
          notes:
            'SYNTHETIC DEMONSTRATION RUN loaded from sample_data.csv. Demonstrates Mu3 reference comparison, Test isolate 01 (compatible hVISA range), and Test isolate 02 (zero-colony point at 4.0 mg/L).',
          isSyntheticDemo: true,
        },
        systemActor
      );

      this.replaceObservations(
        exp1.experiment.id,
        parsed.rows.map((r) => ({
          strainId: r.strainId,
          strainRole: r.strainRole,
          vancomycinConcentrationMgL: r.vancomycinConcentrationMgL,
          replicateId: r.replicateId,
          dilutionFraction: r.dilutionFraction,
          platedVolumeMl: r.platedVolumeMl,
          colonyCount: r.colonyCount,
          dataOrigin: r.dataOrigin,
        })),
        systemActor
      );

      this.calculateExperiment(exp1.experiment.id, systemActor);

      // 2. Seed DEMO-RUN-002-QA (intentionally incomplete/invalid run for QA demonstration)
      const exp2 = this.createExperiment(
        {
          runId: 'DEMO-RUN-002-QA',
          experimentDate: '2026-11-14',
          protocolProfileId: 'proto-icmr-2019',
          referenceStrainId: 'ref-mu3-atcc700698',
          analystId: 'DEMO-ANALYST-02',
          notes:
            'SYNTHETIC QA DEMONSTRATION RUN with intentional validation defects (duplicate replicate key, non-integer count, mismatched concentration grid) to demonstrate blocking and warning QA flags.',
          isSyntheticDemo: true,
        },
        systemActor
      );

      this.replaceObservations(
        exp2.experiment.id,
        [
          {
            strainId: 'MU3-REF',
            strainRole: 'REFERENCE_MU3',
            vancomycinConcentrationMgL: 0.5,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 175,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'MU3-REF',
            strainRole: 'REFERENCE_MU3',
            vancomycinConcentrationMgL: 1.0,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 138,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'MU3-REF',
            strainRole: 'REFERENCE_MU3',
            vancomycinConcentrationMgL: 2.0,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 88,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'DEMO-ISO-QA1',
            strainRole: 'TEST',
            vancomycinConcentrationMgL: 0.5,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 162,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'DEMO-ISO-QA1',
            strainRole: 'TEST',
            vancomycinConcentrationMgL: 1.0,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 118.5,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'DEMO-ISO-QA1',
            strainRole: 'TEST',
            vancomycinConcentrationMgL: 1.0,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 114,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
          {
            strainId: 'DEMO-ISO-QA1',
            strainRole: 'TEST',
            vancomycinConcentrationMgL: 4.0,
            replicateId: 'R1',
            dilutionFraction: 0.001,
            platedVolumeMl: 0.1,
            colonyCount: 0,
            dataOrigin: 'SYNTHETIC_DEMO_QA_INCOMPLETE',
          },
        ],
        systemActor
      );

      this.validateExperiment(exp2.experiment.id, systemActor);
    }

    // One-time idempotent seed for DEMO-RUN-003-COMP (multi-run, duplicate-replicate comparative demo)
    const compSeeded = this.db
      .prepare(`SELECT value FROM app_meta WHERE key = 'seeded_comp_run_v1'`)
      .get();
    if (SEED_DEMO_DATA && !compSeeded) {
      const existingComp = this.db
        .prepare(`SELECT id FROM experiments WHERE run_id = 'DEMO-RUN-003-COMP'`)
        .get();
      if (!existingComp) {
        const compActor: ActorContext = {
          actorId: 'DEMO-ANALYST-03',
          actorRole: 'ANALYST',
          isDemo: true,
        };
        const strictProto = this.getProtocol('proto-strict-exclude');
        const protoId = strictProto ? strictProto.id : 'proto-icmr-2019';
        const exp3 = this.createExperiment(
          {
            runId: 'DEMO-RUN-003-COMP',
            experimentDate: '2026-11-15',
            protocolProfileId: protoId,
            referenceStrainId: 'ref-mu3-atcc700698',
            analystId: 'DEMO-ANALYST-03',
            notes:
              'SYNTHETIC COMPARATIVE DEMONSTRATION RUN using Strict Censored Exclusion SOP (2 replicates). Contains DEMO-ISO-01 (cross-run replicate variance) and DEMO-ISO-03 (> 1.30 ratio flagged for expert review).',
            isSyntheticDemo: true,
          },
          compActor
        );

        this.replaceObservations(
          exp3.experiment.id,
          [
            // MU3-REF (duplicate replicates R1, R2)
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 182, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 0.5, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 174, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 142, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 1.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 138, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 90, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 86, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 46, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 2.5, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 42, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 4.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 10, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'MU3-REF', strainRole: 'REFERENCE_MU3', vancomycinConcentrationMgL: 4.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 12, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },

            // DEMO-ISO-01 (repeated across runs for cross-run variance view)
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 188, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 180, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 146, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 140, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 2.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 94, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 2.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 90, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 2.5, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 49, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 2.5, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 45, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 4.0, replicateId: 'R1', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 14, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-01', strainRole: 'TEST', vancomycinConcentrationMgL: 4.0, replicateId: 'R2', dilutionFraction: 0.001, platedVolumeMl: 0.1, colonyCount: 11, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },

            // DEMO-ISO-03 (> 1.30 ratio flagged for expert review under 10^-5 dilution)
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R1', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 185, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 0.5, replicateId: 'R2', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 175, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R1', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 152, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 1.0, replicateId: 'R2', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 148, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 2.0, replicateId: 'R1', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 112, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 2.0, replicateId: 'R2', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 108, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 2.5, replicateId: 'R1', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 86, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 2.5, replicateId: 'R2', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 82, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 4.0, replicateId: 'R1', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 46, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
            { strainId: 'DEMO-ISO-03', strainRole: 'TEST', vancomycinConcentrationMgL: 4.0, replicateId: 'R2', dilutionFraction: 0.00001, platedVolumeMl: 0.1, colonyCount: 42, dataOrigin: 'SYNTHETIC_DEMO_COMPARATIVE' },
          ],
          compActor
        );

        this.calculateExperiment(exp3.experiment.id, compActor);
      }
      this.db
        .prepare(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_comp_run_v1', ?)`)
        .run(nowIso());
    }

    // One-time idempotent seed for Tribal Outreach clusters, dispatches & camps
    const tribalSeeded = this.db
      .prepare(`SELECT value FROM app_meta WHERE key = 'seeded_tribal_outreach_v1'`)
      .get();
    if (SEED_DEMO_DATA && !tribalSeeded) {
      this.seedTribalOutreachData();
      this.db
        .prepare(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('seeded_tribal_outreach_v1', ?)`)
        .run(nowIso());
    }
  }

  private computeViabilityAlert(
    transitHours: number,
    coldChainIntact: boolean,
    coldChainMethod: ColdChainMethod
  ): 'OK' | 'DELAY_WARNING' | 'COLD_CHAIN_BREACH' {
    if (!coldChainIntact || (coldChainMethod === 'AMBIENT_CARRIER' && transitHours > 12)) {
      return 'COLD_CHAIN_BREACH';
    }
    if (transitHours > 24) {
      return 'DELAY_WARNING';
    }
    return 'OK';
  }

  private seedTribalOutreachData(): void {
    const clusterCount = this.db.prepare(`SELECT COUNT(*) AS c FROM tribal_clusters`).get();
    if (Number(clusterCount?.c ?? 0) > 0) return;

    const ts = nowIso();
    const insertCluster = this.db.prepare(
      `INSERT INTO tribal_clusters (
        id, cluster_code, name, district, state_name, primary_language,
        connectivity_profile, referral_lab_name, active_chw_count, is_synthetic_demo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );

    insertCluster.run(
      'cl-gadchiroli',
      'PHC-GAD-01',
      'Bhamragad Forest PHC & Mobile Unit',
      'Gadchiroli',
      'Maharashtra',
      'mr',
      'OFFLINE_FIRST',
      'District Civil Hospital Microbiology Lab, Gadchiroli',
      14,
      ts
    );
    insertCluster.run(
      'cl-nandurbar',
      'PHC-NAN-02',
      'Dhadgaon Satpura Tribal Block',
      'Nandurbar',
      'Maharashtra',
      'mr',
      'INTERMITTENT',
      'Sub-District Referral Lab, Nandurbar',
      19,
      ts
    );
    insertCluster.run(
      'cl-koraput',
      'PHC-KOR-03',
      'Mandla Rural Outreach Clinic',
      'Mandla',
      'Madhya Pradesh',
      'hi',
      'OFFLINE_FIRST',
      'District Microbiology Referral Unit, Mandla',
      11,
      ts
    );
    insertCluster.run(
      'cl-mayurbhanj',
      'PHC-MAY-04',
      'Surguja Foothill Health Cluster',
      'Surguja',
      'Chhattisgarh',
      'hi',
      'INTERMITTENT',
      'District Public Health Lab, Ambikapur',
      16,
      ts
    );

    const run1 = this.db
      .prepare(`SELECT id FROM experiments WHERE run_id = 'DEMO-RUN-001' LIMIT 1`)
      .get();
    const run3 = this.db
      .prepare(`SELECT id FROM experiments WHERE run_id = 'DEMO-RUN-003-COMP' LIMIT 1`)
      .get();

    const insertDispatch = this.db.prepare(
      `INSERT INTO field_sample_dispatches (
        id, sample_code, cluster_id, experiment_id, village_name, chw_id,
        collected_at, cold_chain_method, transit_hours, cold_chain_intact,
        viability_alert, status, notes, synced_from_offline, is_synthetic_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );

    insertDispatch.run(
      'dsp-001',
      'TRB-GAD-041',
      'cl-gadchiroli',
      run1?.id ? String(run1.id) : null,
      'Laheri Hamlet',
      'ASHA-GAD-03',
      '2026-11-11T08:30:00Z',
      'ICE_BOX_2_8C',
      14.5,
      1,
      'OK',
      'REPORT_RETURNED',
      'Synthetic demo dispatch: ice-pack carrier verified on arrival; linked to DEMO-RUN-001.',
      1,
      ts,
      ts
    );

    insertDispatch.run(
      'dsp-002',
      'TRB-NAN-018',
      'cl-nandurbar',
      run3?.id ? String(run3.id) : null,
      'Toranmal Pada',
      'ASHA-NAN-07',
      '2026-11-14T06:15:00Z',
      'ICE_BOX_2_8C',
      18.0,
      1,
      'OK',
      'RECEIVED_AT_LAB',
      'Synthetic demo dispatch: linked to comparative run DEMO-RUN-003-COMP.',
      0,
      ts,
      ts
    );

    insertDispatch.run(
      'dsp-003',
      'TRB-KOR-009',
      'cl-koraput',
      null,
      'Machhkund Ridge',
      'CHW-KOR-02',
      '2026-11-14T11:00:00Z',
      'ICE_BOX_2_8C',
      29.5,
      1,
      'DELAY_WARNING',
      'IN_TRANSIT',
      'Monsoon road detour delayed jeep handoff (>24h transit threshold). Inspect colony viability on receipt.',
      1,
      ts,
      ts
    );

    insertDispatch.run(
      'dsp-004',
      'TRB-MAY-012',
      'cl-mayurbhanj',
      null,
      'Jashipur Tola',
      'ASHA-MAY-05',
      '2026-11-15T04:20:00Z',
      'PORTABLE_INCUBATOR',
      6.5,
      1,
      'OK',
      'IN_TRANSIT',
      'Collected during mobile wound-care camp; expected at Baripada lab today.',
      0,
      ts,
      ts
    );

    const insertCamp = this.db.prepare(
      `INSERT INTO mobile_clinic_camps (
        id, camp_code, cluster_id, village_name, camp_date,
        services_summary, lead_chw_id, expected_households, status, is_synthetic_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );

    insertCamp.run(
      'cmp-001',
      'CAMP-GAD-11',
      'cl-gadchiroli',
      'Kuwakodi & Laheri',
      '2026-11-18',
      'Wound dressing hygiene kits, Gondi audio antibiotic counseling, anonymized swab collection',
      'ASHA-GAD-03',
      45,
      'SCHEDULED',
      ts,
      ts
    );

    insertCamp.run(
      'cmp-002',
      'CAMP-NAN-08',
      'cl-nandurbar',
      'Toranmal & Chinchpada',
      '2026-11-16',
      'Mobile PHC screening, clean-water storage check, Marathi health card distribution',
      'ASHA-NAN-07',
      60,
      'ACTIVE',
      ts,
      ts
    );

    insertCamp.run(
      'cmp-003',
      'CAMP-MAY-04',
      'cl-mayurbhanj',
      'Jashipur Tola',
      '2026-11-13',
      'Community handwashing workshop & Santali antibiotic completion follow-up',
      'ASHA-MAY-05',
      38,
      'COMPLETED',
      ts,
      ts
    );
  }

  listProtocols(): ProtocolProfile[] {
    const rows = this.db
      .prepare(`SELECT * FROM protocol_profiles ORDER BY id ASC`)
      .all();
    return rows.map((r) => this.mapProtocol(r));
  }

  getProtocol(id: string): ProtocolProfile | null {
    const row = this.db
      .prepare(`SELECT * FROM protocol_profiles WHERE id = ?`)
      .get(id);
    return row ? this.mapProtocol(row) : null;
  }

  createProtocol(
    input: {
      name: string;
      version: string;
      sourceCitation: string;
      concentrationGrid: number[];
      expectedReplicates: number;
      defaultPlatedVolumeMl: number;
      defaultDilutionFraction: number;
      incubationConditions: string;
      zeroColonyPolicy: ZeroColonyPolicy;
      aggregationMethod: AggregationMethod;
      hvisaLowerThreshold: number;
      visaUpperThreshold: number;
      interpretationBelowLabel: string;
      interpretationHvisaLabel: string;
      interpretationAboveLabel: string;
      disclaimerText: string;
    },
    actor: ActorContext
  ): ProtocolProfile {
    if (actor.isDemo) {
      throw new ForbiddenError('Demo accounts cannot create or modify shared laboratory protocols.');
    }
    if (actor.actorRole !== 'REVIEWER' && actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError(
        'Only Reviewer / Microbiologist or System Administrator roles can create scientific protocol profiles.'
      );
    }
    if (!input.name || !input.name.trim()) {
      throw new Error('Protocol name is required.');
    }
    if (!Array.isArray(input.concentrationGrid) || input.concentrationGrid.length < 2) {
      throw new Error('Concentration series must contain at least 2 numeric concentrations.');
    }
    if (input.concentrationGrid.some((c) => !Number.isFinite(Number(c)) || Number(c) < 0)) {
      throw new Error('All concentrations must be finite non-negative numbers.');
    }
    if (!VALID_ZERO_POLICIES.has(input.zeroColonyPolicy)) {
      throw new Error('Invalid zero-colony policy.');
    }
    if (!VALID_AGG_METHODS.has(input.aggregationMethod)) {
      throw new Error('Invalid replicate aggregation method.');
    }
    if (input.hvisaLowerThreshold <= 0 || input.visaUpperThreshold <= input.hvisaLowerThreshold) {
      throw new Error('Upper threshold must be greater than lower threshold, and both must be positive.');
    }
    if (input.defaultPlatedVolumeMl <= 0 || input.defaultDilutionFraction <= 0 || input.defaultDilutionFraction > 1) {
      throw new Error('Default plated volume must be > 0 and dilution fraction must be in (0, 1].');
    }

    const id = uid('proto');
    const ts = nowIso();
    const sortedGrid = Array.from(new Set(input.concentrationGrid)).sort((a, b) => a - b);

    this.db
      .prepare(
        `INSERT INTO protocol_profiles (
          id, name, version, source_citation, concentration_grid_json, expected_replicates,
          default_plated_volume_ml, default_dilution_fraction, incubation_conditions,
          zero_colony_policy, aggregation_method, hvisa_lower_threshold, visa_upper_threshold,
          interpretation_below_label, interpretation_hvisa_label, interpretation_above_label,
          disclaimer_text, updated_at, updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.name.trim(),
        input.version.trim() || '1.0-custom',
        input.sourceCitation.trim() || 'Custom laboratory PAP-AUC protocol profile',
        JSON.stringify(sortedGrid),
        Math.max(1, Math.round(input.expectedReplicates || 1)),
        input.defaultPlatedVolumeMl,
        input.defaultDilutionFraction,
        input.incubationConditions.trim() || 'BHI agar, 37 C for 48 hours',
        input.zeroColonyPolicy,
        input.aggregationMethod,
        input.hvisaLowerThreshold,
        input.visaUpperThreshold,
        input.interpretationBelowLabel.trim(),
        input.interpretationHvisaLabel.trim(),
        input.interpretationAboveLabel.trim(),
        input.disclaimerText.trim() || 'Laboratory QA prototype only. Not a clinical diagnostic device.',
        ts,
        actor.actorId
      );

    this.logAudit(
      null,
      actor,
      'PROTOCOL_CREATED',
      'protocol_profile',
      id,
      `Created protocol profile "${input.name.trim()}" (v${input.version || '1.0-custom'}) with grid [${sortedGrid.join(', ')}] mg/L.`,
      input
    );

    return this.getProtocol(id)!;
  }

  private bumpProtocolVersion(currentVersion: string): string {
    const clean = currentVersion.trim() || '1.0';
    const revMatch = clean.match(/^(.*?)\.r(\d+)$/);
    if (revMatch) {
      return `${revMatch[1]}.r${Number(revMatch[2]) + 1}`;
    }
    return `${clean}.r2`;
  }

  listProtocolHistory(protocolId: string): ProtocolThresholdChange[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM protocol_threshold_history
         WHERE protocol_profile_id = ?
         ORDER BY changed_at DESC`
      )
      .all(protocolId);
    return rows.map((row) => ({
      id: String(row.id),
      protocolProfileId: String(row.protocol_profile_id),
      previousVersion: String(row.previous_version),
      newVersion: String(row.new_version),
      changeReason: String(row.change_reason),
      previousHvisaLower: Number(row.previous_hvisa_lower),
      newHvisaLower: Number(row.new_hvisa_lower),
      previousVisaUpper: Number(row.previous_visa_upper),
      newVisaUpper: Number(row.new_visa_upper),
      previousZeroPolicy: String(row.previous_zero_policy) as ZeroColonyPolicy,
      newZeroPolicy: String(row.new_zero_policy) as ZeroColonyPolicy,
      previousAggregationMethod: String(row.previous_aggregation_method) as AggregationMethod,
      newAggregationMethod: String(row.new_aggregation_method) as AggregationMethod,
      changedBy: String(row.changed_by),
      changedByRole: normalizeUserRole(row.changed_by_role),
      changedAt: String(row.changed_at),
    }));
  }

  updateProtocol(
    id: string,
    patch: Partial<{
      name: string;
      version: string;
      sourceCitation: string;
      concentrationGrid: number[];
      expectedReplicates: number;
      defaultPlatedVolumeMl: number;
      defaultDilutionFraction: number;
      incubationConditions: string;
      zeroColonyPolicy: ZeroColonyPolicy;
      aggregationMethod: AggregationMethod;
      hvisaLowerThreshold: number;
      visaUpperThreshold: number;
      interpretationBelowLabel: string;
      interpretationHvisaLabel: string;
      interpretationAboveLabel: string;
      disclaimerText: string;
      changeReason: string;
    }>,
    actor: ActorContext
  ): ProtocolProfile {
    if (actor.isDemo) {
      throw new ForbiddenError('Demo accounts cannot modify shared laboratory protocols.');
    }
    if (actor.actorRole !== 'REVIEWER' && actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError(
        'Only Reviewer / Microbiologist or System Administrator roles can modify protocol thresholds or rules.'
      );
    }
    const existing = this.getProtocol(id);
    if (!existing) {
      throw new Error(`Protocol profile ${id} not found.`);
    }

    const changeReason = String(patch.changeReason ?? '').trim();
    if (changeReason.length < 5) {
      throw new Error(
        'A documented change reason (minimum 5 characters) is required to modify scientific protocol thresholds or rules.'
      );
    }

    const nextGrid = patch.concentrationGrid
      ? Array.from(new Set(patch.concentrationGrid)).sort((a, b) => a - b)
      : existing.concentrationGrid;

    if (nextGrid.length < 2) {
      throw new Error('Concentration series must contain at least 2 concentrations.');
    }

    const requestedVersion = patch.version !== undefined ? patch.version.trim() : '';
    const nextVersion =
      requestedVersion && requestedVersion !== existing.version
        ? requestedVersion
        : this.bumpProtocolVersion(existing.version);

    const ts = nowIso();
    const next: ProtocolProfile = {
      ...existing,
      ...patch,
      version: nextVersion,
      concentrationGrid: nextGrid,
      expectedReplicates: Math.max(
        1,
        Math.round(patch.expectedReplicates ?? existing.expectedReplicates)
      ),
      updatedAt: ts,
      updatedBy: actor.actorId,
    };

    if (next.hvisaLowerThreshold <= 0 || next.visaUpperThreshold <= next.hvisaLowerThreshold) {
      throw new Error('Upper threshold must be greater than lower threshold, and both must be positive.');
    }
    if (!VALID_ZERO_POLICIES.has(next.zeroColonyPolicy)) {
      throw new Error('Invalid zero-colony policy.');
    }
    if (!VALID_AGG_METHODS.has(next.aggregationMethod)) {
      throw new Error('Invalid replicate aggregation method.');
    }
    if (next.defaultPlatedVolumeMl <= 0 || next.defaultDilutionFraction <= 0 || next.defaultDilutionFraction > 1) {
      throw new Error('Default plated volume must be > 0 and dilution fraction must be in (0, 1].');
    }

    const diffRecord = {
      changeReason,
      previousVersion: existing.version,
      newVersion: next.version,
      previousValues: {
        hvisaLowerThreshold: existing.hvisaLowerThreshold,
        visaUpperThreshold: existing.visaUpperThreshold,
        zeroColonyPolicy: existing.zeroColonyPolicy,
        aggregationMethod: existing.aggregationMethod,
        concentrationGrid: existing.concentrationGrid,
        expectedReplicates: existing.expectedReplicates,
      },
      newValues: {
        hvisaLowerThreshold: next.hvisaLowerThreshold,
        visaUpperThreshold: next.visaUpperThreshold,
        zeroColonyPolicy: next.zeroColonyPolicy,
        aggregationMethod: next.aggregationMethod,
        concentrationGrid: next.concentrationGrid,
        expectedReplicates: next.expectedReplicates,
      },
      changedBy: actor.actorId,
      changedByRole: actor.actorRole,
    };

    return this.withTransaction(() => {
      this.db
        .prepare(
          `UPDATE protocol_profiles
           SET name = ?, version = ?, source_citation = ?, concentration_grid_json = ?,
               expected_replicates = ?, default_plated_volume_ml = ?, default_dilution_fraction = ?,
               incubation_conditions = ?, zero_colony_policy = ?, aggregation_method = ?,
               hvisa_lower_threshold = ?, visa_upper_threshold = ?,
               interpretation_below_label = ?, interpretation_hvisa_label = ?, interpretation_above_label = ?,
               disclaimer_text = ?, updated_at = ?, updated_by = ?
           WHERE id = ?`
        )
        .run(
          next.name,
          next.version,
          next.sourceCitation,
          JSON.stringify(next.concentrationGrid),
          next.expectedReplicates,
          next.defaultPlatedVolumeMl,
          next.defaultDilutionFraction,
          next.incubationConditions,
          next.zeroColonyPolicy,
          next.aggregationMethod,
          next.hvisaLowerThreshold,
          next.visaUpperThreshold,
          next.interpretationBelowLabel,
          next.interpretationHvisaLabel,
          next.interpretationAboveLabel,
          next.disclaimerText,
          next.updatedAt,
          next.updatedBy,
          id
        );

      // Persist immutable threshold/protocol version history entry
      this.db
        .prepare(
          `INSERT INTO protocol_threshold_history (
            id, protocol_profile_id, previous_version, new_version, change_reason,
            previous_hvisa_lower, new_hvisa_lower, previous_visa_upper, new_visa_upper,
            previous_zero_policy, new_zero_policy, previous_aggregation_method, new_aggregation_method,
            previous_snapshot_json, new_snapshot_json, changed_by, changed_by_role, changed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          uid('pth'),
          id,
          existing.version,
          next.version,
          changeReason,
          existing.hvisaLowerThreshold,
          next.hvisaLowerThreshold,
          existing.visaUpperThreshold,
          next.visaUpperThreshold,
          existing.zeroColonyPolicy,
          next.zeroColonyPolicy,
          existing.aggregationMethod,
          next.aggregationMethod,
          JSON.stringify(existing),
          JSON.stringify(next),
          actor.actorId,
          actor.actorRole,
          ts
        );

      // Global audit event for the threshold/protocol version change
      this.logAudit(
        null,
        actor,
        'PROTOCOL_THRESHOLD_UPDATED',
        'protocol_profile',
        id,
        `Protocol "${next.name}" revised v${existing.version} → v${next.version} (thresholds ${existing.hvisaLowerThreshold.toFixed(2)}–${existing.visaUpperThreshold.toFixed(2)} → ${next.hvisaLowerThreshold.toFixed(2)}–${next.visaUpperThreshold.toFixed(2)}). Reason: ${changeReason}`,
        diffRecord
      );

      // Preserve REVIEWED historical experiments' snapshots intact; only mark active unreviewed CALCULATED runs for recalculation
      const affectedExps = this.db
        .prepare(`SELECT id, status FROM experiments WHERE protocol_profile_id = ?`)
        .all(id);
      for (const expRow of affectedExps) {
        const expId = String(expRow.id);
        const status = String(expRow.status);
        if (status === 'CALCULATED') {
          this.db
            .prepare(`UPDATE calculations SET is_valid = 0 WHERE experiment_id = ?`)
            .run(expId);
          this.db
            .prepare(`UPDATE experiments SET status = 'CALCULATION_INVALIDATED', updated_at = ? WHERE id = ?`)
            .run(ts, expId);
          this.logAudit(
            expId,
            actor,
            'PROTOCOL_UPDATED',
            'protocol_profile',
            id,
            `Protocol "${next.name}" updated to v${next.version} (${next.hvisaLowerThreshold.toFixed(2)}–${next.visaUpperThreshold.toFixed(2)}); unreviewed calculation marked for recalculation. Reason: ${changeReason}`,
            diffRecord
          );
        } else if (status === 'REVIEWED') {
          this.logAudit(
            expId,
            actor,
            'PROTOCOL_REVISED_HISTORICAL_PRESERVED',
            'protocol_profile',
            id,
            `Protocol "${next.name}" revised to v${next.version}; this REVIEWED experiment preserves its historical v${existing.version} threshold snapshot.`,
            diffRecord
          );
        }
      }

      return next;
    });
  }

  listReferenceStrains(): ReferenceStrain[] {
    return this.db
      .prepare(`SELECT * FROM reference_strains ORDER BY strain_code ASC`)
      .all()
      .map((r) => this.mapReferenceStrain(r));
  }

  listExperiments(isDemoScope = false): ExperimentSummaryItem[] {
    const whereClause = isDemoScope ? 'WHERE e.is_synthetic_demo = 1' : '';
    const rows = this.db
      .prepare(
        `SELECT
           e.*,
           p.name AS protocol_name,
           p.version AS protocol_version,
           (SELECT COUNT(DISTINCT strain_id) FROM isolates i WHERE i.experiment_id = e.id AND i.strain_role = 'TEST') AS test_isolate_count,
           (SELECT COUNT(*) FROM observations o WHERE o.experiment_id = e.id) AS observation_count,
           (SELECT COUNT(*) FROM qa_flags q WHERE q.experiment_id = e.id AND q.severity = 'BLOCKING') AS blocking_flag_count,
           (SELECT COUNT(*) FROM qa_flags q WHERE q.experiment_id = e.id AND q.severity = 'WARNING') AS warning_flag_count,
           (SELECT c.calculated_at FROM calculations c WHERE c.experiment_id = e.id ORDER BY c.calculated_at DESC LIMIT 1) AS latest_calc_at,
           (SELECT c.mu3_auc FROM calculations c WHERE c.experiment_id = e.id ORDER BY c.calculated_at DESC LIMIT 1) AS latest_mu3_auc
         FROM experiments e
         JOIN protocol_profiles p ON p.id = e.protocol_profile_id
         ${whereClause}
         ORDER BY e.updated_at DESC`
      )
      .all();

    return rows.map((row) => ({
      id: String(row.id),
      runId: String(row.run_id),
      sampleId: String(row.sample_id ?? ''),
      collectionLocation: String(row.collection_location ?? ''),
      sampleType: String(row.sample_type ?? ''),
      associatedFacility: String(row.associated_facility ?? ''),
      responsiblePerson: String(row.responsible_person ?? ''),
      experimentDate: String(row.experiment_date),
      protocolProfileId: String(row.protocol_profile_id),
      protocolName: String(row.protocol_name),
      protocolVersion: String(row.protocol_version),
      analystId: String(row.analyst_id),
      status: String(row.status) as ExperimentStatus,
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
      testIsolateCount: Number(row.test_isolate_count ?? 0),
      observationCount: Number(row.observation_count ?? 0),
      blockingFlagCount: Number(row.blocking_flag_count ?? 0),
      warningFlagCount: Number(row.warning_flag_count ?? 0),
      latestCalculationAt: row.latest_calc_at ? String(row.latest_calc_at) : null,
      latestMu3Auc:
        row.latest_mu3_auc !== null && row.latest_mu3_auc !== undefined
          ? Number(row.latest_mu3_auc)
          : null,
      updatedAt: String(row.updated_at),
    }));
  }

  getDashboardSummary(actorOrDemo: ActorContext | boolean = false): DashboardSummary {
    const actor: ActorContext | null =
      typeof actorOrDemo === 'boolean' ? null : actorOrDemo;
    const isDemoScope = typeof actorOrDemo === 'boolean' ? actorOrDemo : Boolean(actorOrDemo.isDemo);
    const perms = actor ? getRolePermissions(actor.actorRole) : null;

    const recentExperiments = this.listExperiments(isDemoScope);
    const totalExperiments = recentExperiments.length;
    const calculatedExperiments = recentExperiments.filter(
      (e) => e.status === 'CALCULATED' || e.status === 'REVIEWED'
    ).length;
    const pendingReviewCount = recentExperiments.filter(
      (e) => e.status === 'CALCULATED'
    ).length;
    const reviewedCount = recentExperiments.filter((e) => e.status === 'REVIEWED').length;
    const blockingQaExperimentsCount = recentExperiments.filter(
      (e) => e.blockingFlagCount > 0
    ).length;

    const draftCount = recentExperiments.filter((e) => e.status === 'DRAFT').length;
    const validatedCount = recentExperiments.filter((e) => e.status === 'VALIDATED').length;
    const invalidatedCount = recentExperiments.filter(
      (e) => e.status === 'CALCULATION_INVALIDATED'
    ).length;

    const unackRow = isDemoScope
      ? (this.db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM qa_flags q
             JOIN experiments e ON e.id = q.experiment_id
             WHERE q.acknowledged = 0 AND e.is_synthetic_demo = 1`
          )
          .get() as { cnt: number })
      : (this.db
          .prepare(`SELECT COUNT(*) AS cnt FROM qa_flags WHERE acknowledged = 0`)
          .get() as { cnt: number });

    let adminOverview: DashboardAdminOverview | undefined;
    if (perms?.canManageUsers && !isDemoScope) {
      const users = this.listAllUsersForAdmin();
      const nowMs = Date.now();
      const roleBreakdown = ALL_USER_ROLES.reduce(
        (acc, r) => {
          acc[r] = 0;
          return acc;
        },
        {} as Record<UserRole, number>
      );
      let activeUsers = 0;
      let inactiveUsers = 0;
      let lockedUsers = 0;
      for (const u of users) {
        if (u.isDemo) continue;
        roleBreakdown[u.role] = (roleBreakdown[u.role] ?? 0) + 1;
        if (u.isActive) activeUsers += 1;
        else inactiveUsers += 1;
        if (u.lockedUntil && Date.parse(u.lockedUntil) > nowMs) lockedUsers += 1;
      }
      adminOverview = {
        totalUsers: activeUsers + inactiveUsers,
        activeUsers,
        inactiveUsers,
        lockedUsers,
        roleBreakdown,
      };
    }

    let auditOverview: DashboardAuditOverview | undefined;
    if (perms?.canViewAuditHistory) {
      const recentAuditEvents = this.getGlobalAuditHistory(10, isDemoScope);
      const totalRow = isDemoScope
        ? (this.db
            .prepare(
              `SELECT COUNT(*) AS cnt FROM audit_history
               WHERE is_synthetic_demo = 1`
            )
            .get() as { cnt: number })
        : (this.db.prepare(`SELECT COUNT(*) AS cnt FROM audit_history`).get() as { cnt: number });
      const threshRow = this.db
        .prepare(`SELECT COUNT(*) AS cnt FROM protocol_threshold_history`)
        .get() as { cnt: number };
      auditOverview = {
        totalAuditEvents: Number(totalRow?.cnt ?? 0),
        protocolThresholdChangesCount: Number(threshRow?.cnt ?? 0),
        recentAuditEvents,
      };
    }

    let outreachSnapshot: DashboardOutreachSnapshot | undefined;
    if (perms?.canViewOutreachRecords) {
      const outreach = this.getTribalOutreachOverview(isDemoScope);
      outreachSnapshot = {
        registeredSamples: outreach.phcMetrics.registeredSamples,
        pendingDispatches: outreach.phcMetrics.pendingDispatches,
        inTransit: outreach.phcMetrics.inTransit,
        receivedAtLab: outreach.phcMetrics.receivedAtLab,
        rejectedSamples: outreach.phcMetrics.rejectedSamples,
        coldChainAlerts: outreach.phcMetrics.coldChainAlerts,
        syntheticFacilitiesCount: outreach.clusters.filter((c) => c.isSyntheticDemo).length,
        registeredFacilitiesCount: outreach.clusters.filter((c) => !c.isSyntheticDemo).length,
      };
    }

    return {
      totalExperiments,
      calculatedExperiments,
      pendingReviewCount,
      reviewedCount,
      blockingQaExperimentsCount,
      recentExperiments,
      workflowBreakdown: {
        draftCount,
        validatedCount,
        calculatedCount: pendingReviewCount,
        reviewedCount,
        invalidatedCount,
        unacknowledgedQaFlags: Number(unackRow?.cnt ?? 0),
      },
      ...(adminOverview ? { adminOverview } : {}),
      ...(auditOverview ? { auditOverview } : {}),
      ...(outreachSnapshot ? { outreachSnapshot } : {}),
    };
  }

  getExperimentDetail(id: string, isDemoScope = false): ExperimentDetail | null {
    const expRow = this.db.prepare(`SELECT * FROM experiments WHERE id = ?`).get(id);
    if (!expRow) return null;
    const experiment = this.mapExperiment(expRow);
    if (isDemoScope && !experiment.isSyntheticDemo) {
      return null;
    }
    const protocol = this.getProtocol(experiment.protocolProfileId);
    const refRow = this.db
      .prepare(`SELECT * FROM reference_strains WHERE id = ?`)
      .get(experiment.referenceStrainId);
    if (!protocol || !refRow) return null;

    const isolates = this.db
      .prepare(`SELECT * FROM isolates WHERE experiment_id = ? ORDER BY strain_role ASC, strain_id ASC`)
      .all(id)
      .map((r) => this.mapIsolate(r));

    const observations = this.db
      .prepare(`SELECT * FROM observations WHERE experiment_id = ? ORDER BY row_order ASC, created_at ASC`)
      .all(id)
      .map((r) => this.mapObservation(r));

    const calcRow = this.db
      .prepare(`SELECT * FROM calculations WHERE experiment_id = ? ORDER BY calculated_at DESC LIMIT 1`)
      .get(id);

    const qaFlags = this.db
      .prepare(`SELECT * FROM qa_flags WHERE experiment_id = ? ORDER BY CASE severity WHEN 'BLOCKING' THEN 1 WHEN 'WARNING' THEN 2 ELSE 3 END, created_at ASC`)
      .all(id)
      .map((r) => this.mapQaFlag(r));

    const reviews = this.db
      .prepare(`SELECT * FROM reviews WHERE experiment_id = ? ORDER BY created_at DESC`)
      .all(id)
      .map((r) => this.mapReview(r));

    const auditHistory = this.db
      .prepare(`SELECT * FROM audit_history WHERE experiment_id = ? ORDER BY created_at DESC LIMIT 100`)
      .all(id)
      .map((r) => this.mapAudit(r));

    const latestCalculation = calcRow ? this.mapCalculation(calcRow) : null;
    const calcCountRow = this.db
      .prepare(`SELECT COUNT(*) AS c FROM calculations WHERE experiment_id = ?`)
      .get(id);
    const hasOriginalObservationSnapshot = Boolean(
      this.db
        .prepare(
          `SELECT id FROM audit_history WHERE experiment_id = ? AND action_type = 'ORIGINAL_OBSERVATIONS_CAPTURED' LIMIT 1`
        )
        .get(id)
    );
    const modCountRow = this.db
      .prepare(
        `SELECT COUNT(*) AS c FROM audit_history
         WHERE experiment_id = ?
           AND action_type IN ('EXPERIMENT_METADATA_UPDATED', 'OBSERVATIONS_SAVED', 'CSV_OBSERVATIONS_UPLOADED')`
      )
      .get(id);
    const latestReview = reviews[0] ?? null;

    const provenance: ExperimentProvenance = {
      createdBy: experiment.createdBy || experiment.analystId,
      createdAt: experiment.createdAt,
      lastUploadedBy: experiment.lastUploadedBy,
      lastUploadedAt: experiment.lastUploadedAt,
      lastModifiedBy: experiment.lastModifiedBy || experiment.createdBy || experiment.analystId,
      lastModifiedAt: experiment.updatedAt,
      modificationCount: Number(modCountRow?.c ?? 0),
      protocolName: latestCalculation ? latestCalculation.results.protocolName : protocol.name,
      protocolVersion: latestCalculation ? latestCalculation.protocolVersion : protocol.version,
      calculationVersion: latestCalculation ? latestCalculation.calculationVersion : null,
      calculatedBy: latestCalculation ? latestCalculation.calculatedBy : null,
      calculatedAt: latestCalculation ? latestCalculation.calculatedAt : null,
      reviewedBy: latestReview ? latestReview.reviewerId : null,
      reviewedRole: latestReview ? latestReview.reviewerRole : null,
      reviewedAt: latestReview ? latestReview.createdAt : null,
      reviewDecision: latestReview ? latestReview.decision : null,
      preservedCalculationCount: Number(calcCountRow?.c ?? 0),
      hasOriginalObservationSnapshot,
    };

    return {
      experiment,
      protocol,
      referenceStrain: this.mapReferenceStrain(refRow),
      isolates,
      observations,
      latestCalculation,
      qaFlags,
      reviews,
      auditHistory,
      provenance,
    };
  }

  createExperiment(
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
      notes?: string;
      isSyntheticDemo?: boolean;
    },
    actor: ActorContext
  ): ExperimentDetail {
    const id = uid('exp');
    const ts = nowIso();
    const cleanRunId = input.runId.trim();
    if (!cleanRunId) {
      throw new Error('Run ID is required.');
    }

    const runClash = this.db
      .prepare(`SELECT id FROM experiments WHERE LOWER(TRIM(run_id)) = LOWER(?)`)
      .get(cleanRunId);
    if (runClash) {
      throw new Error(`Experiment Run ID "${cleanRunId}" already exists.`);
    }

    const cleanSampleId = String(input.sampleId ?? '').trim();
    if (cleanSampleId) {
      const sampleClash = this.db
        .prepare(`SELECT id, run_id FROM experiments WHERE LOWER(TRIM(sample_id)) = LOWER(?)`)
        .get(cleanSampleId);
      if (sampleClash) {
        throw new Error(
          `Sample ID "${cleanSampleId}" is already assigned to experiment "${String(sampleClash.run_id)}". Duplicate sample identifiers are not permitted.`
        );
      }
    }

    const cleanLocation = String(input.collectionLocation ?? '').trim();
    const cleanSampleType = String(input.sampleType ?? '').trim();
    const cleanFacility = String(input.associatedFacility ?? '').trim();
    const cleanResponsible =
      String(input.responsiblePerson ?? '').trim() || input.analystId?.trim() || actor.actorId;

    // Demo accounts are strictly restricted to creating synthetic demo records
    const isSyntheticFlag = actor.isDemo ? 1 : input.isSyntheticDemo === true ? 1 : 0;

    this.db
      .prepare(
        `INSERT INTO experiments (
          id, run_id, sample_id, collection_location, sample_type, associated_facility, responsible_person,
          experiment_date, protocol_profile_id, reference_strain_id,
          analyst_id, notes, status, is_synthetic_demo, created_by, last_uploaded_by, last_uploaded_at, last_modified_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, NULL, NULL, ?, ?, ?)`
      )
      .run(
        id,
        cleanRunId,
        cleanSampleId,
        cleanLocation,
        cleanSampleType,
        cleanFacility,
        cleanResponsible,
        input.experimentDate || ts.slice(0, 10),
        input.protocolProfileId,
        input.referenceStrainId,
        input.analystId || actor.actorId,
        input.notes ?? '',
        isSyntheticFlag,
        actor.actorId,
        actor.actorId,
        ts,
        ts
      );

    this.logAudit(
      id,
      actor,
      'EXPERIMENT_CREATED',
      'experiment',
      id,
      `Created experiment ${cleanRunId}${cleanSampleId ? ` (Sample ID: ${cleanSampleId})` : ''} using protocol ${input.protocolProfileId}.`,
      input
    );

    return this.getExperimentDetail(id)!;
  }

  private assertExperimentAccess(id: string, actor: ActorContext): ExperimentDetail {
    const existing = this.getExperimentDetail(id);
    if (!existing) throw new Error('Experiment not found.');
    if (actor.isDemo && !existing.experiment.isSyntheticDemo) {
      throw new ForbiddenError('Demo accounts cannot access or modify real laboratory records.');
    }
    return existing;
  }

  updateExperimentMetadata(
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
    }>,
    actor: ActorContext
  ): ExperimentDetail {
    const existing = this.assertExperimentAccess(id, actor);
    const exp = existing.experiment;

    const protocolChanged =
      patch.protocolProfileId !== undefined &&
      patch.protocolProfileId !== exp.protocolProfileId;
    const referenceChanged =
      patch.referenceStrainId !== undefined &&
      patch.referenceStrainId !== exp.referenceStrainId;

    const nextRunId = patch.runId !== undefined ? patch.runId.trim() : exp.runId;
    if (!nextRunId) {
      throw new Error('Run ID cannot be empty.');
    }
    if (nextRunId.toLowerCase() !== exp.runId.toLowerCase()) {
      const clash = this.db
        .prepare(`SELECT id FROM experiments WHERE LOWER(TRIM(run_id)) = LOWER(?) AND id != ?`)
        .get(nextRunId, id);
      if (clash) {
        throw new Error(`Run ID "${nextRunId}" already exists.`);
      }
    }

    const nextSampleId =
      patch.sampleId !== undefined ? patch.sampleId.trim() : exp.sampleId;
    if (nextSampleId && nextSampleId.toLowerCase() !== exp.sampleId.toLowerCase()) {
      const sampleClash = this.db
        .prepare(
          `SELECT id, run_id FROM experiments WHERE LOWER(TRIM(sample_id)) = LOWER(?) AND id != ?`
        )
        .get(nextSampleId, id);
      if (sampleClash) {
        throw new Error(
          `Sample ID "${nextSampleId}" is already assigned to experiment "${String(sampleClash.run_id)}". Duplicate sample identifiers are not permitted.`
        );
      }
    }

    const nextLocation =
      patch.collectionLocation !== undefined
        ? patch.collectionLocation.trim()
        : exp.collectionLocation;
    const nextSampleType =
      patch.sampleType !== undefined ? patch.sampleType.trim() : exp.sampleType;
    const nextFacility =
      patch.associatedFacility !== undefined
        ? patch.associatedFacility.trim()
        : exp.associatedFacility;
    const nextResponsible =
      patch.responsiblePerson !== undefined
        ? patch.responsiblePerson.trim()
        : exp.responsiblePerson;

    const nextDate = patch.experimentDate ?? exp.experimentDate;
    const nextProto = patch.protocolProfileId ?? exp.protocolProfileId;
    const nextRef = patch.referenceStrainId ?? exp.referenceStrainId;
    if (!this.getProtocol(nextProto)) {
      throw new Error('Selected protocol profile does not exist.');
    }
    const refExists = this.db
      .prepare(`SELECT id FROM reference_strains WHERE id = ?`)
      .get(nextRef);
    if (!refExists) {
      throw new Error('Selected reference strain does not exist.');
    }
    const nextAnalyst = patch.analystId ?? exp.analystId;
    const nextNotes = patch.notes ?? exp.notes;

    let nextStatus = exp.status;
    if ((protocolChanged || referenceChanged) && (exp.status === 'CALCULATED' || exp.status === 'REVIEWED')) {
      nextStatus = 'CALCULATION_INVALIDATED';
      this.db.prepare(`UPDATE calculations SET is_valid = 0 WHERE experiment_id = ?`).run(id);
    }

    this.db
      .prepare(
        `UPDATE experiments
         SET run_id = ?, sample_id = ?, collection_location = ?, sample_type = ?,
             associated_facility = ?, responsible_person = ?, experiment_date = ?,
             protocol_profile_id = ?, reference_strain_id = ?, analyst_id = ?,
             notes = ?, status = ?, last_modified_by = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        nextRunId,
        nextSampleId,
        nextLocation,
        nextSampleType,
        nextFacility,
        nextResponsible,
        nextDate,
        nextProto,
        nextRef,
        nextAnalyst,
        nextNotes,
        nextStatus,
        actor.actorId,
        nowIso(),
        id
      );

    this.logAudit(
      id,
      actor,
      'EXPERIMENT_METADATA_UPDATED',
      'experiment',
      id,
      protocolChanged
        ? `Updated experiment metadata & switched protocol to ${nextProto}; prior calculation invalidated.`
        : `Updated experiment metadata for ${nextRunId}.`,
      {
        previous: {
          runId: exp.runId,
          sampleId: exp.sampleId,
          collectionLocation: exp.collectionLocation,
          sampleType: exp.sampleType,
          associatedFacility: exp.associatedFacility,
          responsiblePerson: exp.responsiblePerson,
          protocolProfileId: exp.protocolProfileId,
          referenceStrainId: exp.referenceStrainId,
          notes: exp.notes,
        },
        updated: {
          runId: nextRunId,
          sampleId: nextSampleId,
          collectionLocation: nextLocation,
          sampleType: nextSampleType,
          associatedFacility: nextFacility,
          responsiblePerson: nextResponsible,
          protocolProfileId: nextProto,
          referenceStrainId: nextRef,
          notes: nextNotes,
        },
      }
    );

    this.validateExperiment(id, actor, true);
    return this.getExperimentDetail(id)!;
  }

  replaceObservations(
    experimentId: string,
    rows: Array<{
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
    actor: ActorContext,
    uploadSource: 'MANUAL' | 'CSV_UPLOAD' = 'MANUAL'
  ): ExperimentDetail {
    const detail = this.assertExperimentAccess(experimentId, actor);

    const ts = nowIso();
    const hadPriorCalculation =
      detail.experiment.status === 'CALCULATED' ||
      detail.experiment.status === 'REVIEWED' ||
      detail.latestCalculation !== null;

    const previousSnapshot = detail.observations.map((o) => ({
      strainId: o.strainId,
      strainRole: o.strainRole,
      vancomycinConcentrationMgL: o.vancomycinConcentrationMgL,
      replicateId: o.replicateId,
      dilutionFraction: o.dilutionFraction,
      platedVolumeMl: o.platedVolumeMl,
      colonyCount: o.colonyCount,
      dataOrigin: o.dataOrigin,
    }));

    const hasOriginalSnapshot = Boolean(
      this.db
        .prepare(
          `SELECT id FROM audit_history WHERE experiment_id = ? AND action_type = 'ORIGINAL_OBSERVATIONS_CAPTURED' LIMIT 1`
        )
        .get(experimentId)
    );

    this.withTransaction(() => {
      this.db.prepare(`DELETE FROM observations WHERE experiment_id = ?`).run(experimentId);
      this.db.prepare(`DELETE FROM isolates WHERE experiment_id = ?`).run(experimentId);

      // Build distinct isolates
      const isolateIdMap = new Map<string, string>();
      const insertIsolate = this.db.prepare(
        `INSERT INTO isolates (id, experiment_id, strain_id, strain_role, display_label, notes)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      const insertObs = this.db.prepare(
        `INSERT INTO observations (
          id, experiment_id, isolate_id, strain_id, strain_role,
          vancomycin_concentration_mg_L, replicate_id, dilution_fraction,
          plated_volume_ml, colony_count, data_origin, row_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      rows.forEach((row, index) => {
        const cleanStrain = row.strainId.trim() || 'UNNAMED';
        const strainRole: StrainRole =
          row.strainRole === 'REFERENCE_MU3' ? 'REFERENCE_MU3' : 'TEST';
        const isoKey = `${strainRole}::${cleanStrain}`;
        let isolateId = isolateIdMap.get(isoKey);
        if (!isolateId) {
          isolateId = uid('iso');
          isolateIdMap.set(isoKey, isolateId);
          insertIsolate.run(
            isolateId,
            experimentId,
            cleanStrain,
            strainRole,
            strainRole === 'REFERENCE_MU3' ? `${cleanStrain} (Mu3 Reference)` : cleanStrain,
            ''
          );
        }

        const obsId = row.id && row.id.startsWith('obs-') ? row.id : uid('obs');
        insertObs.run(
          obsId,
          experimentId,
          isolateId,
          cleanStrain,
          strainRole,
          Number(row.vancomycinConcentrationMgL),
          row.replicateId.trim() || 'R1',
          Number(row.dilutionFraction),
          Number(row.platedVolumeMl),
          Number(row.colonyCount),
          row.dataOrigin?.trim() || 'SYNTHETIC_DEMO_MANUAL_ENTRY',
          index + 1,
          ts,
          ts
        );
      });

      const nextStatus: ExperimentStatus = hadPriorCalculation
        ? 'CALCULATION_INVALIDATED'
        : 'DRAFT';

      if (hadPriorCalculation) {
        this.db
          .prepare(`UPDATE calculations SET is_valid = 0 WHERE experiment_id = ?`)
          .run(experimentId);
      }

      if (uploadSource === 'CSV_UPLOAD') {
        this.db
          .prepare(
            `UPDATE experiments
             SET status = ?, last_uploaded_by = ?, last_uploaded_at = ?, last_modified_by = ?, updated_at = ?
             WHERE id = ?`
          )
          .run(nextStatus, actor.actorId, ts, actor.actorId, ts, experimentId);
      } else {
        this.db
          .prepare(
            `UPDATE experiments
             SET status = ?, last_modified_by = ?, updated_at = ?
             WHERE id = ?`
          )
          .run(nextStatus, actor.actorId, ts, experimentId);
      }
    });

    const newSnapshot = rows.map((r) => ({
      strainId: r.strainId.trim() || 'UNNAMED',
      strainRole: r.strainRole,
      vancomycinConcentrationMgL: Number(r.vancomycinConcentrationMgL),
      replicateId: r.replicateId.trim() || 'R1',
      dilutionFraction: Number(r.dilutionFraction),
      platedVolumeMl: Number(r.platedVolumeMl),
      colonyCount: Number(r.colonyCount),
      dataOrigin: r.dataOrigin?.trim() || 'SYNTHETIC_DEMO_MANUAL_ENTRY',
    }));

    if (!hasOriginalSnapshot && newSnapshot.length > 0) {
      this.logAudit(
        experimentId,
        actor,
        'ORIGINAL_OBSERVATIONS_CAPTURED',
        'observation_batch',
        experimentId,
        `Preserved immutable baseline snapshot of ${newSnapshot.length} original observation row(s).`,
        { originalObservations: newSnapshot }
      );
    }

    this.logAudit(
      experimentId,
      actor,
      uploadSource === 'CSV_UPLOAD' ? 'CSV_OBSERVATIONS_UPLOADED' : 'OBSERVATIONS_SAVED',
      'observation_batch',
      experimentId,
      `${uploadSource === 'CSV_UPLOAD' ? 'Uploaded CSV with' : 'Saved'} ${rows.length} observation row(s)${hadPriorCalculation ? ' — prior calculation invalidated; recalculation required' : ''}.`,
      {
        uploadSource,
        rowCount: rows.length,
        previousRowCount: previousSnapshot.length,
        invalidatedPriorCalculation: hadPriorCalculation,
        previousObservations: previousSnapshot,
        newObservations: newSnapshot,
      }
    );

    // Re-run validation flags automatically after saving observations
    this.validateExperiment(experimentId, actor, true);
    return this.getExperimentDetail(experimentId)!;
  }

  validateExperiment(
    experimentId: string,
    actor: ActorContext,
    silentAudit = false
  ): ExperimentDetail {
    const detail = this.assertExperimentAccess(experimentId, actor);

    const flags = validateExperimentObservations(detail.observations, detail.protocol, {
      experimentStatus: detail.experiment.status,
      expectedRunId: detail.experiment.runId,
      referenceStrain: detail.referenceStrain,
      experimentMetadata: {
        sampleId: detail.experiment.sampleId,
        collectionLocation: detail.experiment.collectionLocation,
        sampleType: detail.experiment.sampleType,
        associatedFacility: detail.experiment.associatedFacility,
        responsiblePerson: detail.experiment.responsiblePerson,
      },
    });
    const hasBlocking = flags.some((f) => f.severity === 'BLOCKING');
    const ts = nowIso();

    this.withTransaction(() => {
      this.db.prepare(`DELETE FROM qa_flags WHERE experiment_id = ?`).run(experimentId);
      const insertFlag = this.db.prepare(
        `INSERT INTO qa_flags (
          id, experiment_id, calculation_id, severity, code, message, resolution_hint,
          observation_id, row_reference, field_name, acknowledged, acknowledged_by, acknowledged_at, created_at
        ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?)`
      );

      for (const f of flags) {
        insertFlag.run(
          uid('qa'),
          experimentId,
          f.severity,
          f.code,
          f.message,
          f.resolutionHint,
          f.observationId,
          f.rowReference,
          f.fieldName,
          ts
        );
      }

      if (!hasBlocking && detail.experiment.status === 'DRAFT') {
        this.db
          .prepare(`UPDATE experiments SET status = 'VALIDATED', updated_at = ? WHERE id = ?`)
          .run(ts, experimentId);
      }

      if (!silentAudit) {
        this.logAudit(
          experimentId,
          actor,
          'INPUTS_VALIDATED',
          'experiment',
          experimentId,
          `Validated ${detail.observations.length} observations: ${flags.filter((f) => f.severity === 'BLOCKING').length} blocking, ${flags.filter((f) => f.severity === 'WARNING').length} warning(s).`
        );
      }
    });

    return this.getExperimentDetail(experimentId)!;
  }

  calculateExperiment(experimentId: string, actor: ActorContext): {
    ok: boolean;
    error?: string;
    detail: ExperimentDetail;
  } {
    const detail = this.assertExperimentAccess(experimentId, actor);

    // Run deterministic calculation + QA validation (pass VALIDATED so stale warning clears upon fresh run)
    const analysis = runPapAucAnalysis(detail.observations, detail.protocol, {
      experimentStatus: 'VALIDATED',
      expectedRunId: detail.experiment.runId,
      referenceStrain: detail.referenceStrain,
      experimentMetadata: {
        sampleId: detail.experiment.sampleId,
        collectionLocation: detail.experiment.collectionLocation,
        sampleType: detail.experiment.sampleType,
        associatedFacility: detail.experiment.associatedFacility,
        responsiblePerson: detail.experiment.responsiblePerson,
      },
    });
    const ts = nowIso();

    const insertFlagSql = `INSERT INTO qa_flags (
      id, experiment_id, calculation_id, severity, code, message, resolution_hint,
      observation_id, row_reference, field_name, acknowledged, acknowledged_by, acknowledged_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, NULL, ?)`;

    if (!analysis.canCalculate || !analysis.payload) {
      this.withTransaction(() => {
        this.db.prepare(`DELETE FROM qa_flags WHERE experiment_id = ?`).run(experimentId);
        const insertFlag = this.db.prepare(insertFlagSql);
        for (const f of analysis.flags) {
          insertFlag.run(
            uid('qa'),
            experimentId,
            null,
            f.severity,
            f.code,
            f.message,
            f.resolutionHint,
            f.observationId,
            f.rowReference,
            f.fieldName,
            ts
          );
        }

        this.logAudit(
          experimentId,
          actor,
          'CALCULATION_BLOCKED',
          'experiment',
          experimentId,
          `PAP-AUC calculation blocked by ${analysis.flags.filter((f) => f.severity === 'BLOCKING').length} blocking QA error(s).`
        );
      });

      return {
        ok: false,
        error: 'Calculation blocked due to unresolved blocking QA errors.',
        detail: this.getExperimentDetail(experimentId)!,
      };
    }

    const payload = analysis.payload;
    const calcId = uid('calc');
    this.withTransaction(() => {
      this.db.prepare(`DELETE FROM qa_flags WHERE experiment_id = ?`).run(experimentId);
      const insertFlag = this.db.prepare(insertFlagSql);

      this.db
        .prepare(`UPDATE calculations SET is_valid = 0 WHERE experiment_id = ?`)
        .run(experimentId);

      this.db
        .prepare(
          `INSERT INTO calculations (
            id, experiment_id, calculation_version, protocol_profile_id, protocol_version,
            protocol_snapshot_json, mu3_auc, is_valid, results_json, calculated_by, calculated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`
        )
        .run(
          calcId,
          experimentId,
          payload.calculationVersion,
          detail.protocol.id,
          detail.protocol.version,
          JSON.stringify(detail.protocol),
          payload.mu3Auc,
          JSON.stringify(payload),
          actor.actorId,
          ts
        );

      for (const f of analysis.flags) {
        insertFlag.run(
          uid('qa'),
          experimentId,
          calcId,
          f.severity,
          f.code,
          f.message,
          f.resolutionHint,
          f.observationId,
          f.rowReference,
          f.fieldName,
          ts
        );
      }

      this.db
        .prepare(`UPDATE experiments SET status = 'CALCULATED', updated_at = ? WHERE id = ?`)
        .run(ts, experimentId);

      this.logAudit(
        experimentId,
        actor,
        'PAP_AUC_CALCULATED',
        'calculation',
        calcId,
        `Calculated trapezoidal PAP-AUC (${payload.calculationVersion}): Mu3 AUC = ${payload.mu3Auc?.toFixed(3)}, ${payload.testProfiles.length} test isolate(s).`
      );
    });

    return {
      ok: true,
      detail: this.getExperimentDetail(experimentId)!,
    };
  }

  acknowledgeQaFlag(experimentId: string, flagId: string, actor: ActorContext): ExperimentDetail {
    this.assertExperimentAccess(experimentId, actor);
    const ts = nowIso();
    this.db
      .prepare(
        `UPDATE qa_flags SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = ?
         WHERE id = ? AND experiment_id = ?`
      )
      .run(actor.actorId, ts, flagId, experimentId);

    this.logAudit(
      experimentId,
      actor,
      'QA_FLAG_ACKNOWLEDGED',
      'qa_flag',
      flagId,
      `Acknowledged QA flag ${flagId}.`
    );

    return this.getExperimentDetail(experimentId)!;
  }

  addReview(
    experimentId: string,
    decision: ReviewDecision,
    comment: string,
    actor: ActorContext
  ): ExperimentDetail {
    const detail = this.assertExperimentAccess(experimentId, actor);
    if (!VALID_REVIEW_DECISIONS.has(decision)) {
      throw new Error('Invalid review decision.');
    }

    if (decision === 'MARKED_REVIEWED') {
      if (!detail.latestCalculation || !detail.latestCalculation.isValid) {
        throw new Error('Cannot mark run reviewed without a valid, up-to-date PAP-AUC calculation.');
      }
      if (detail.qaFlags.some((f) => f.severity === 'BLOCKING')) {
        throw new Error('Cannot mark run reviewed while blocking QA flags remain.');
      }
      if (!actor.isDemo && detail.latestCalculation.calculatedBy === actor.actorId) {
        throw new ForbiddenError(
          'Separation of duties: a reviewer cannot approve a PAP-AUC run they personally calculated.'
        );
      }
    }

    const ts = nowIso();
    const reviewId = uid('rev');
    this.db
      .prepare(
        `INSERT INTO reviews (id, experiment_id, calculation_id, reviewer_id, reviewer_role, decision, comment, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        reviewId,
        experimentId,
        detail.latestCalculation?.id ?? null,
        actor.actorId,
        actor.actorRole,
        decision,
        comment.trim(),
        ts
      );

    if (decision === 'MARKED_REVIEWED') {
      this.db
        .prepare(`UPDATE experiments SET status = 'REVIEWED', updated_at = ? WHERE id = ?`)
        .run(ts, experimentId);
    } else if (decision === 'RETURNED_FOR_CORRECTION') {
      this.db
        .prepare(`UPDATE experiments SET status = 'CALCULATION_INVALIDATED', updated_at = ? WHERE id = ?`)
        .run(ts, experimentId);
    }

    this.logAudit(
      experimentId,
      actor,
      `REVIEW_${decision}`,
      'review',
      reviewId,
      `Reviewer decision: ${decision}${comment.trim() ? ` — "${comment.trim()}"` : ''}.`
    );

    return this.getExperimentDetail(experimentId)!;
  }

  loadSampleDemoRun(actor: ActorContext): ExperimentDetail {
    let nextNum = 1;
    let runId = `DEMO-RUN-SAMPLE-${String(nextNum).padStart(2, '0')}`;
    const checkStmt = this.db.prepare(`SELECT id FROM experiments WHERE run_id = ?`);
    while (checkStmt.get(runId)) {
      nextNum += 1;
      runId = `DEMO-RUN-SAMPLE-${String(nextNum).padStart(2, '0')}`;
    }

    const sampleText = readSampleCsvText();
    const parsed = parseObservationsCsv(sampleText);

    const created = this.createExperiment(
      {
        runId,
        experimentDate: nowIso().slice(0, 10),
        protocolProfileId: 'proto-icmr-2019',
        referenceStrainId: 'ref-mu3-atcc700698',
        analystId: actor.actorId,
        notes:
          'SYNTHETIC DEMONSTRATION RUN imported from sample_data.csv. Fictional values only — not for clinical or research conclusions.',
        isSyntheticDemo: true,
      },
      actor
    );

    this.replaceObservations(
      created.experiment.id,
      parsed.rows.map((r) => ({
        strainId: r.strainId,
        strainRole: r.strainRole,
        vancomycinConcentrationMgL: r.vancomycinConcentrationMgL,
        replicateId: r.replicateId,
        dilutionFraction: r.dilutionFraction,
        platedVolumeMl: r.platedVolumeMl,
        colonyCount: r.colonyCount,
        dataOrigin: r.dataOrigin,
      })),
      actor
    );

    const calc = this.calculateExperiment(created.experiment.id, actor);
    return calc.detail;
  }

  getComparativeData(isDemoScope = false): ComparativeDataset {
    const whereClause = isDemoScope ? 'WHERE is_synthetic_demo = 1' : '';
    const expRows = this.db
      .prepare(`SELECT * FROM experiments ${whereClause} ORDER BY experiment_date DESC, updated_at DESC`)
      .all();

    const runs: ComparativeRunItem[] = [];
    for (const row of expRows) {
      const experiment = this.mapExperiment(row);
      const protocol = this.getProtocol(experiment.protocolProfileId);
      const refRow = this.db
        .prepare(`SELECT * FROM reference_strains WHERE id = ?`)
        .get(experiment.referenceStrainId);
      if (!protocol || !refRow) continue;

      const isolates = this.db
        .prepare(`SELECT * FROM isolates WHERE experiment_id = ? ORDER BY strain_role ASC, strain_id ASC`)
        .all(experiment.id)
        .map((r) => this.mapIsolate(r));

      const obsCountRow = this.db
        .prepare(`SELECT COUNT(*) AS c FROM observations WHERE experiment_id = ?`)
        .get(experiment.id);

      const calcRow = this.db
        .prepare(`SELECT * FROM calculations WHERE experiment_id = ? ORDER BY calculated_at DESC LIMIT 1`)
        .get(experiment.id);

      const qaFlags = this.db
        .prepare(
          `SELECT * FROM qa_flags WHERE experiment_id = ? ORDER BY CASE severity WHEN 'BLOCKING' THEN 1 WHEN 'WARNING' THEN 2 ELSE 3 END, created_at ASC`
        )
        .all(experiment.id)
        .map((r) => this.mapQaFlag(r));

      runs.push({
        experiment,
        protocol,
        referenceStrain: this.mapReferenceStrain(refRow),
        latestCalculation: calcRow ? this.mapCalculation(calcRow) : null,
        qaFlags,
        isolates,
        observationCount: Number(obsCountRow?.c ?? 0),
      });
    }

    return {
      runs,
      protocols: this.listProtocols(),
    };
  }

  getGlobalAuditHistory(limit = 150, isDemoScope = false): AuditEvent[] {
    const whereClause = isDemoScope ? 'WHERE a.is_synthetic_demo = 1' : '';
    const rows = this.db
      .prepare(
        `SELECT a.*, e.run_id AS run_id
         FROM audit_history a
         LEFT JOIN experiments e ON e.id = a.experiment_id
         ${whereClause}
         ORDER BY a.created_at DESC
         LIMIT ?`
      )
      .all(limit);
    return rows.map((r) => this.mapAudit(r));
  }

  private mapTribalCluster(row: Record<string, unknown>): TribalCluster {
    const rawLang = String(row.primary_language);
    const normalizedLang: TribalLanguageCode =
      rawLang === 'mr' || rawLang === 'gon'
        ? 'mr'
        : rawLang === 'hi' || rawLang === 'sat' || rawLang === 'or'
        ? 'hi'
        : rawLang === 'en'
        ? 'en'
        : 'hi';
    return {
      id: String(row.id),
      clusterCode: String(row.cluster_code),
      name: String(row.name),
      district: String(row.district),
      stateName: String(row.state_name),
      primaryLanguage: normalizedLang,
      connectivityProfile: String(row.connectivity_profile) as ConnectivityProfile,
      referralLabName: String(row.referral_lab_name),
      activeChwCount: Number(row.active_chw_count),
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
      createdAt: String(row.created_at),
    };
  }

  private mapFieldDispatch(row: Record<string, unknown>): FieldSampleDispatch {
    const status = String(row.status) as DispatchStatus;
    const rawStage = String(row.current_stage ?? '');
    const currentStage: SampleJourneyStage = VALID_JOURNEY_STAGES.has(
      rawStage as SampleJourneyStage
    )
      ? (rawStage as SampleJourneyStage)
      : status === 'REPORT_RETURNED'
      ? 'ANALYSIS_COMPLETED'
      : status === 'RECEIVED_AT_LAB'
      ? 'RECEIVED_AT_LAB'
      : 'IN_TRANSIT';

    const rawEvidence = String(row.cold_chain_evidence_type ?? '');
    const coldChainEvidenceType: ColdChainEvidenceType = VALID_COLD_CHAIN_EVIDENCE.has(
      rawEvidence as ColdChainEvidenceType
    )
      ? (rawEvidence as ColdChainEvidenceType)
      : String(row.viability_alert) === 'COLD_CHAIN_BREACH'
      ? 'TEMPERATURE_EXCURSION'
      : 'MANUAL_CONFIRMATION';

    return {
      id: String(row.id),
      sampleCode: String(row.sample_code),
      qrToken: String(row.qr_token || `SVQR-${String(row.sample_code)}`),
      sampleType: String(row.sample_type ?? ''),
      clusterId: String(row.cluster_id),
      clusterName: row.cluster_name ? String(row.cluster_name) : undefined,
      experimentId: row.experiment_id ? String(row.experiment_id) : null,
      runId: row.run_id ? String(row.run_id) : null,
      villageName: String(row.village_name),
      chwId: String(row.chw_id),
      collectedAt: String(row.collected_at),
      coldChainMethod: String(row.cold_chain_method) as ColdChainMethod,
      transitHours: Number(row.transit_hours),
      coldChainIntact: Boolean(row.cold_chain_intact),
      coldChainEvidenceType,
      recordedTemperatureC:
        row.recorded_temperature_c !== null && row.recorded_temperature_c !== undefined
          ? Number(row.recorded_temperature_c)
          : null,
      sensorDeviceId: String(row.sensor_device_id ?? ''),
      viabilityAlert: String(row.viability_alert) as FieldSampleDispatch['viabilityAlert'],
      status,
      currentStage,
      notes: String(row.notes ?? ''),
      syncedFromOffline: Boolean(row.synced_from_offline),
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  private mapJourneyEvent(row: Record<string, unknown>): SampleJourneyEvent {
    const rawEvidence = row.cold_chain_evidence_type ? String(row.cold_chain_evidence_type) : null;
    return {
      id: String(row.id),
      dispatchId: String(row.dispatch_id),
      stage: String(row.stage) as SampleJourneyStage,
      occurredAt: String(row.occurred_at),
      responsibleUser: String(row.responsible_user),
      responsibleRole: normalizeUserRole(row.responsible_role),
      location: String(row.location ?? ''),
      notes: String(row.notes ?? ''),
      recordedTemperatureC:
        row.recorded_temperature_c !== null && row.recorded_temperature_c !== undefined
          ? Number(row.recorded_temperature_c)
          : null,
      coldChainEvidenceType:
        rawEvidence && VALID_COLD_CHAIN_EVIDENCE.has(rawEvidence as ColdChainEvidenceType)
          ? (rawEvidence as ColdChainEvidenceType)
          : null,
      sensorDeviceId: String(row.sensor_device_id ?? ''),
      createdAt: String(row.created_at),
    };
  }

  private mapMobileCamp(row: Record<string, unknown>): MobileClinicCamp {
    return {
      id: String(row.id),
      campCode: String(row.camp_code),
      clusterId: String(row.cluster_id),
      clusterName: row.cluster_name ? String(row.cluster_name) : undefined,
      villageName: String(row.village_name),
      campDate: String(row.camp_date),
      servicesSummary: String(row.services_summary),
      leadChwId: String(row.lead_chw_id),
      expectedHouseholds: Number(row.expected_households),
      status: String(row.status) as CampStatus,
      isSyntheticDemo: Boolean(row.is_synthetic_demo),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  }

  listTribalClusters(isDemoScope = false): TribalCluster[] {
    const whereClause = isDemoScope ? 'WHERE is_synthetic_demo = 1' : '';
    return this.db
      .prepare(`SELECT * FROM tribal_clusters ${whereClause} ORDER BY name ASC`)
      .all()
      .map((r) => this.mapTribalCluster(r));
  }

  createTribalCluster(
    input: {
      clusterCode: string;
      name: string;
      district: string;
      stateName: string;
      primaryLanguage: TribalLanguageCode;
      connectivityProfile: ConnectivityProfile;
      referralLabName: string;
      activeChwCount: number;
    },
    actor: ActorContext
  ): TribalCluster {
    const code = input.clusterCode.trim().toUpperCase();
    const name = input.name.trim();
    if (!code || !name || !input.district.trim()) {
      throw new Error('Cluster code, PHC/unit name, and district are required.');
    }
    const primaryLanguage: TribalLanguageCode = VALID_LANGS.has(input.primaryLanguage)
      ? input.primaryLanguage
      : 'hi';
    const connectivityProfile: ConnectivityProfile = VALID_CONNECTIVITY.has(
      input.connectivityProfile
    )
      ? input.connectivityProfile
      : 'OFFLINE_FIRST';
    const id = uid('cl');
    const ts = nowIso();
    this.db
      .prepare(
        `INSERT INTO tribal_clusters (
          id, cluster_code, name, district, state_name, primary_language,
          connectivity_profile, referral_lab_name, active_chw_count, is_synthetic_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        code,
        name,
        input.district.trim(),
        input.stateName.trim() || 'Regional Tribal Belt',
        primaryLanguage,
        connectivityProfile,
        input.referralLabName.trim() || 'District Referral Microbiology Lab',
        Math.max(1, Math.round(input.activeChwCount || 1)),
        actor.isDemo ? 1 : 0,
        ts
      );

    this.logAudit(
      null,
      actor,
      'TRIBAL_CLUSTER_CREATED',
      'tribal_cluster',
      id,
      `Registered tribal outreach cluster ${code} (${name}, ${input.district.trim()}).`,
      input
    );

    const row = this.db.prepare(`SELECT * FROM tribal_clusters WHERE id = ?`).get(id)!;
    return this.mapTribalCluster(row);
  }

  listFieldDispatches(isDemoScope = false): FieldSampleDispatch[] {
    const whereClause = isDemoScope ? 'WHERE d.is_synthetic_demo = 1' : '';
    return this.db
      .prepare(
        `SELECT d.*, c.name AS cluster_name, e.run_id AS run_id
         FROM field_sample_dispatches d
         JOIN tribal_clusters c ON c.id = d.cluster_id
         LEFT JOIN experiments e ON e.id = d.experiment_id
         ${whereClause}
         ORDER BY d.updated_at DESC`
      )
      .all()
      .map((r) => this.mapFieldDispatch(r));
  }

  createFieldDispatch(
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
      syncedFromOffline?: boolean;
    },
    actor: ActorContext
  ): FieldSampleDispatch {
    const sampleCode = input.sampleCode.trim().toUpperCase();
    const villageName = input.villageName.trim();
    if (!sampleCode || !villageName || !input.clusterId) {
      throw new Error('Anonymous Sample Code, Cluster, and Village/Hamlet are required.');
    }
    const existingSample = this.db
      .prepare(`SELECT id FROM field_sample_dispatches WHERE LOWER(TRIM(sample_code)) = LOWER(?)`)
      .get(sampleCode);
    if (existingSample) {
      throw new Error(
        `Sample identifier "${sampleCode}" already exists. Duplicate sample identifiers are not permitted.`
      );
    }
    const cluster = this.db
      .prepare(`SELECT id, name, is_synthetic_demo FROM tribal_clusters WHERE id = ?`)
      .get(input.clusterId);
    if (!cluster) {
      throw new Error('Selected tribal cluster does not exist.');
    }
    if (actor.isDemo && !Boolean(cluster.is_synthetic_demo)) {
      throw new ForbiddenError('Demo accounts cannot log dispatches against real PHC clusters.');
    }
    if (input.experimentId) {
      const expExists = this.db
        .prepare(`SELECT id, is_synthetic_demo FROM experiments WHERE id = ?`)
        .get(input.experimentId);
      if (!expExists) {
        throw new Error('Linked experiment run does not exist.');
      }
      if (actor.isDemo && !Boolean(expExists.is_synthetic_demo)) {
        throw new ForbiddenError('Demo accounts cannot link dispatches to real laboratory runs.');
      }
    }

    const transitHours = Math.max(0, Number(input.transitHours ?? 0));
    const coldChainMethod: ColdChainMethod = VALID_COLD_CHAIN_METHODS.has(input.coldChainMethod)
      ? input.coldChainMethod
      : 'ICE_BOX_2_8C';
    const recordedTemp =
      input.recordedTemperatureC !== null &&
      input.recordedTemperatureC !== undefined &&
      String(input.recordedTemperatureC).trim() !== '' &&
      Number.isFinite(Number(input.recordedTemperatureC))
        ? Number(input.recordedTemperatureC)
        : null;
    const sensorDeviceId = String(input.sensorDeviceId ?? '').trim();

    const cc = this.classifyColdChainEvidence({
      coldChainMethod,
      coldChainIntact:
        input.coldChainIntact !== undefined
          ? Boolean(input.coldChainIntact)
          : input.coldChainEvidenceType !== 'TEMPERATURE_EXCURSION',
      transitHours,
      recordedTemperatureC: recordedTemp,
      sensorDeviceId,
      requestedEvidenceType: input.coldChainEvidenceType,
    });

    const initialStage: SampleJourneyStage =
      input.initialStage && VALID_JOURNEY_STAGES.has(input.initialStage)
        ? input.initialStage
        : 'IN_TRANSIT';
    const initialStatus: DispatchStatus =
      initialStage === 'ANALYSIS_COMPLETED'
        ? 'REPORT_RETURNED'
        : initialStage === 'RECEIVED_AT_LAB' ||
          initialStage === 'SAMPLE_ACCEPTED' ||
          initialStage === 'SAMPLE_REJECTED' ||
          initialStage === 'PROCESSING_STARTED'
        ? 'RECEIVED_AT_LAB'
        : 'IN_TRANSIT';

    const id = uid('dsp');
    const qrToken = this.generateQrToken(sampleCode);
    const ts = nowIso();
    const collectedAt = input.collectedAt || ts;
    const sampleType = String(input.sampleType ?? '').trim() || 'Anonymized clinical swab';
    const chwId = input.chwId.trim() || actor.actorId;
    const isSynth = actor.isDemo ? 1 : 0;

    this.withTransaction(() => {
      this.db
        .prepare(
          `INSERT INTO field_sample_dispatches (
            id, sample_code, qr_token, sample_type, cluster_id, experiment_id, village_name, chw_id,
            collected_at, cold_chain_method, transit_hours, cold_chain_intact,
            cold_chain_evidence_type, recorded_temperature_c, sensor_device_id,
            viability_alert, status, current_stage, notes, synced_from_offline, is_synthetic_demo, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          sampleCode,
          qrToken,
          sampleType,
          input.clusterId,
          input.experimentId || null,
          villageName,
          chwId,
          collectedAt,
          coldChainMethod,
          transitHours,
          cc.coldChainIntact ? 1 : 0,
          cc.evidenceType,
          recordedTemp,
          sensorDeviceId,
          cc.viabilityAlert,
          initialStatus,
          initialStage,
          (input.notes ?? '').trim(),
          input.syncedFromOffline ? 1 : 0,
          isSynth,
          ts,
          ts
        );

      const insertEvent = this.db.prepare(
        `INSERT INTO sample_journey_events (
          id, dispatch_id, stage, occurred_at, responsible_user, responsible_role,
          location, notes, recorded_temperature_c, cold_chain_evidence_type, sensor_device_id,
          is_synthetic_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      insertEvent.run(
        uid('jev'),
        id,
        'SAMPLE_COLLECTED',
        collectedAt,
        chwId,
        actor.actorRole,
        villageName,
        `${sampleType} collected (QR: ${qrToken}; cold chain: ${cc.evidenceType}${recordedTemp !== null ? `, ${recordedTemp}°C` : ''}).`,
        recordedTemp,
        cc.evidenceType,
        sensorDeviceId,
        isSynth,
        ts
      );

      if (initialStage !== 'SAMPLE_COLLECTED') {
        insertEvent.run(
          uid('jev'),
          id,
          'REGISTERED_AT_PHC',
          ts,
          actor.actorId,
          actor.actorRole,
          String(cluster.name || villageName),
          `Registered at PHC cluster${input.syncedFromOffline ? ' via offline sync queue' : ''}.`,
          recordedTemp,
          cc.evidenceType,
          sensorDeviceId,
          isSynth,
          ts
        );
      }

      if (initialStage !== 'SAMPLE_COLLECTED' && initialStage !== 'REGISTERED_AT_PHC') {
        insertEvent.run(
          uid('jev'),
          id,
          initialStage,
          ts,
          actor.actorId,
          actor.actorRole,
          villageName,
          (input.notes ?? '').trim() || `Stage set to ${initialStage} (${transitHours}h transit).`,
          recordedTemp,
          cc.evidenceType,
          sensorDeviceId,
          isSynth,
          ts
        );
      }

      this.logAudit(
        input.experimentId || null,
        actor,
        'FIELD_DISPATCH_CREATED',
        'field_sample_dispatch',
        id,
        `Logged anonymized field sample ${sampleCode} (QR: ${qrToken}) from ${villageName} (${cc.evidenceType}, ${cc.viabilityAlert}, ${transitHours}h transit${input.syncedFromOffline ? ', synced from offline queue' : ''}).`,
        input
      );
    });

    const row = this.db
      .prepare(
        `SELECT d.*, c.name AS cluster_name, e.run_id AS run_id
         FROM field_sample_dispatches d
         JOIN tribal_clusters c ON c.id = d.cluster_id
         LEFT JOIN experiments e ON e.id = d.experiment_id
         WHERE d.id = ?`
      )
      .get(id)!;
    return this.mapFieldDispatch(row);
  }

  bulkSyncFieldDispatches(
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
    }>,
    actor: ActorContext
  ): BulkSyncResponse {
    const created: FieldSampleDispatch[] = [];
    const skippedCodes: string[] = [];
    const conflicts: BulkSyncConflict[] = [];
    const failedItems: Array<{ sampleCode: string; error: string }> = [];

    for (const item of items) {
      const code = String(item.sampleCode || '').trim().toUpperCase();
      if (!code) {
        failedItems.push({ sampleCode: '(blank)', error: 'Sample code is required.' });
        continue;
      }

      const existingRow = this.db
        .prepare(
          `SELECT d.*, c.name AS cluster_name, e.run_id AS run_id
           FROM field_sample_dispatches d
           JOIN tribal_clusters c ON c.id = d.cluster_id
           LEFT JOIN experiments e ON e.id = d.experiment_id
           WHERE LOWER(TRIM(d.sample_code)) = LOWER(?)`
        )
        .get(code);

      if (existingRow) {
        if (actor.isDemo && !Boolean(existingRow.is_synthetic_demo)) {
          conflicts.push({
            sampleCode: code,
            reason: 'Sample code is reserved in the non-demo workspace. Rename the demo sample code.',
            serverRecord: this.mapFieldDispatch({
              ...existingRow,
              village_name: '(Protected)',
              notes: '',
            }),
          });
          continue;
        }
        const serverRecord = this.mapFieldDispatch(existingRow);
        const sameCluster = serverRecord.clusterId === item.clusterId;
        const sameVillage =
          serverRecord.villageName.trim().toLowerCase() ===
          String(item.villageName || '').trim().toLowerCase();
        const sameChw =
          serverRecord.chwId.trim().toLowerCase() === String(item.chwId || '').trim().toLowerCase();

        if (sameCluster && sameVillage && sameChw) {
          skippedCodes.push(code);
        } else {
          conflicts.push({
            sampleCode: code,
            reason: `Server already holds "${code}" with different details (server village: "${serverRecord.villageName}", stage: ${serverRecord.currentStage}). Choose Keep Server or Rename & Resubmit.`,
            serverRecord,
          });
        }
        continue;
      }

      try {
        created.push(this.createFieldDispatch({ ...item, syncedFromOffline: true }, actor));
      } catch (err) {
        failedItems.push({
          sampleCode: code,
          error: err instanceof Error ? err.message : 'Failed to sync item.',
        });
      }
    }

    return {
      syncedCount: created.length,
      skippedCodes,
      conflicts,
      failedItems,
      dispatches: created,
    };
  }

  getDispatchJourney(dispatchId: string, isDemoScope = false): DispatchJourneyDetail | null {
    const row = this.db
      .prepare(
        `SELECT d.*, c.name AS cluster_name, e.run_id AS run_id
         FROM field_sample_dispatches d
         JOIN tribal_clusters c ON c.id = d.cluster_id
         LEFT JOIN experiments e ON e.id = d.experiment_id
         WHERE d.id = ?`
      )
      .get(dispatchId);
    if (!row) return null;
    if (isDemoScope && !Boolean(row.is_synthetic_demo)) return null;

    const events = this.db
      .prepare(
        `SELECT * FROM sample_journey_events
         WHERE dispatch_id = ?
         ORDER BY occurred_at ASC, created_at ASC`
      )
      .all(dispatchId)
      .map((r) => this.mapJourneyEvent(r));

    return {
      dispatch: this.mapFieldDispatch(row),
      events,
    };
  }

  lookupDispatchByCodeOrQr(codeRaw: string, isDemoScope = false): DispatchJourneyDetail | null {
    const clean = String(codeRaw || '').trim();
    if (!clean) return null;
    const row = this.db
      .prepare(
        `SELECT id, is_synthetic_demo FROM field_sample_dispatches
         WHERE LOWER(TRIM(sample_code)) = LOWER(?) OR LOWER(TRIM(qr_token)) = LOWER(?)
         LIMIT 1`
      )
      .get(clean, clean);
    if (!row) return null;
    if (isDemoScope && !Boolean(row.is_synthetic_demo)) return null;
    return this.getDispatchJourney(String(row.id), isDemoScope);
  }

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
    },
    actor: ActorContext
  ): DispatchJourneyDetail {
    if (!VALID_JOURNEY_STAGES.has(input.stage)) {
      throw new Error('Invalid sample journey stage.');
    }
    const existingRow = this.db
      .prepare(`SELECT * FROM field_sample_dispatches WHERE id = ?`)
      .get(dispatchId);
    if (!existingRow) {
      throw new Error('Field sample dispatch not found.');
    }
    if (actor.isDemo && !Boolean(existingRow.is_synthetic_demo)) {
      throw new ForbiddenError('Demo accounts cannot update real sample journeys.');
    }

    const existing = this.mapFieldDispatch(existingRow);
    const ts = nowIso();
    const occurredAt = input.occurredAt?.trim() || ts;
    const nextTransit =
      input.transitHours !== undefined
        ? Math.max(0, Number(input.transitHours))
        : existing.transitHours;
    const nextTemp =
      input.recordedTemperatureC !== undefined
        ? input.recordedTemperatureC !== null &&
          String(input.recordedTemperatureC).trim() !== '' &&
          Number.isFinite(Number(input.recordedTemperatureC))
          ? Number(input.recordedTemperatureC)
          : null
        : existing.recordedTemperatureC;
    const nextSensor =
      input.sensorDeviceId !== undefined
        ? input.sensorDeviceId.trim()
        : existing.sensorDeviceId;
    const nextIntactInput =
      input.coldChainIntact !== undefined ? Boolean(input.coldChainIntact) : existing.coldChainIntact;

    const cc = this.classifyColdChainEvidence({
      coldChainMethod: existing.coldChainMethod,
      coldChainIntact: nextIntactInput,
      transitHours: nextTransit,
      recordedTemperatureC: nextTemp,
      sensorDeviceId: nextSensor,
      requestedEvidenceType: input.coldChainEvidenceType ?? existing.coldChainEvidenceType,
    });

    const nextStatus: DispatchStatus =
      input.stage === 'ANALYSIS_COMPLETED'
        ? 'REPORT_RETURNED'
        : input.stage === 'RECEIVED_AT_LAB' ||
          input.stage === 'SAMPLE_ACCEPTED' ||
          input.stage === 'SAMPLE_REJECTED' ||
          input.stage === 'PROCESSING_STARTED'
        ? 'RECEIVED_AT_LAB'
        : existing.status;

    const location = input.location?.trim() || existing.villageName;
    const notes = input.notes?.trim() || '';

    this.withTransaction(() => {
      this.db
        .prepare(
          `INSERT INTO sample_journey_events (
            id, dispatch_id, stage, occurred_at, responsible_user, responsible_role,
            location, notes, recorded_temperature_c, cold_chain_evidence_type, sensor_device_id,
            is_synthetic_demo, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          uid('jev'),
          dispatchId,
          input.stage,
          occurredAt,
          actor.actorId,
          actor.actorRole,
          location,
          notes,
          nextTemp,
          cc.evidenceType,
          nextSensor,
          Boolean(existingRow.is_synthetic_demo) ? 1 : 0,
          ts
        );

      this.db
        .prepare(
          `UPDATE field_sample_dispatches
           SET current_stage = ?, status = ?, transit_hours = ?, cold_chain_intact = ?,
               cold_chain_evidence_type = ?, recorded_temperature_c = ?, sensor_device_id = ?,
               viability_alert = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          input.stage,
          nextStatus,
          nextTransit,
          cc.coldChainIntact ? 1 : 0,
          cc.evidenceType,
          nextTemp,
          nextSensor,
          cc.viabilityAlert,
          ts,
          dispatchId
        );

      this.logAudit(
        existing.experimentId,
        actor,
        'SAMPLE_JOURNEY_EVENT_RECORDED',
        'field_sample_dispatch',
        dispatchId,
        `Sample ${existing.sampleCode} reached stage ${input.stage} at ${location}${nextTemp !== null ? ` (${nextTemp}°C, ${cc.evidenceType})` : ''}.`,
        input
      );
    });

    return this.getDispatchJourney(dispatchId, Boolean(actor.isDemo))!;
  }

  updateDispatchStatus(
    dispatchId: string,
    patch: {
      status?: DispatchStatus;
      experimentId?: string | null;
      transitHours?: number;
      coldChainIntact?: boolean;
    },
    actor: ActorContext
  ): FieldSampleDispatch {
    const existingRow = this.db
      .prepare(`SELECT * FROM field_sample_dispatches WHERE id = ?`)
      .get(dispatchId);
    if (!existingRow) {
      throw new Error('Field sample dispatch not found.');
    }
    if (actor.isDemo && !Boolean(existingRow.is_synthetic_demo)) {
      throw new ForbiddenError('Demo accounts cannot modify real field sample dispatches.');
    }
    const existing = this.mapFieldDispatch(existingRow);

    const nextStatus = patch.status ?? existing.status;
    if (!VALID_DISPATCH_STATUSES.has(nextStatus)) {
      throw new Error('Invalid dispatch status.');
    }
    const nextExpId =
      patch.experimentId !== undefined ? patch.experimentId : existing.experimentId;
    if (nextExpId) {
      const expExists = this.db
        .prepare(`SELECT id, is_synthetic_demo FROM experiments WHERE id = ?`)
        .get(nextExpId);
      if (!expExists) {
        throw new Error('Linked experiment run does not exist.');
      }
      if (actor.isDemo && !Boolean(expExists.is_synthetic_demo)) {
        throw new ForbiddenError('Demo accounts cannot link dispatches to real laboratory runs.');
      }
    }
    const nextTransit =
      patch.transitHours !== undefined
        ? Math.max(0, Number(patch.transitHours))
        : existing.transitHours;
    const nextIntact =
      patch.coldChainIntact !== undefined
        ? Boolean(patch.coldChainIntact)
        : existing.coldChainIntact;
    const nextAlert = this.computeViabilityAlert(
      nextTransit,
      nextIntact,
      existing.coldChainMethod
    );
    const nextStage: SampleJourneyStage =
      patch.status && patch.status !== existing.status
        ? nextStatus === 'REPORT_RETURNED'
          ? 'ANALYSIS_COMPLETED'
          : nextStatus === 'RECEIVED_AT_LAB'
          ? 'RECEIVED_AT_LAB'
          : 'IN_TRANSIT'
        : existing.currentStage;
    const ts = nowIso();

    this.withTransaction(() => {
      this.db
        .prepare(
          `UPDATE field_sample_dispatches
           SET status = ?, current_stage = ?, experiment_id = ?, transit_hours = ?, cold_chain_intact = ?, viability_alert = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(nextStatus, nextStage, nextExpId, nextTransit, nextIntact ? 1 : 0, nextAlert, ts, dispatchId);

      if (patch.status && patch.status !== existing.status) {
        this.db
          .prepare(
            `INSERT INTO sample_journey_events (
              id, dispatch_id, stage, occurred_at, responsible_user, responsible_role,
              location, notes, recorded_temperature_c, cold_chain_evidence_type, sensor_device_id,
              is_synthetic_demo, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            uid('jev'),
            dispatchId,
            nextStage,
            ts,
            actor.actorId,
            actor.actorRole,
            nextStage === 'RECEIVED_AT_LAB' || nextStage === 'ANALYSIS_COMPLETED'
              ? 'Referral Microbiology Lab'
              : existing.villageName,
            `Status updated to ${nextStatus}${nextExpId ? ` (linked run ${nextExpId})` : ''}.`,
            existing.recordedTemperatureC,
            existing.coldChainEvidenceType,
            existing.sensorDeviceId,
            Boolean(existingRow.is_synthetic_demo) ? 1 : 0,
            ts
          );
      }

      this.logAudit(
        nextExpId,
        actor,
        'FIELD_DISPATCH_UPDATED',
        'field_sample_dispatch',
        dispatchId,
        `Updated field sample ${existing.sampleCode} status to ${nextStatus}${nextExpId ? ` (linked run ${nextExpId})` : ''}.`,
        patch
      );
    });

    const updatedRow = this.db
      .prepare(
        `SELECT d.*, c.name AS cluster_name, e.run_id AS run_id
         FROM field_sample_dispatches d
         JOIN tribal_clusters c ON c.id = d.cluster_id
         LEFT JOIN experiments e ON e.id = d.experiment_id
         WHERE d.id = ?`
      )
      .get(dispatchId)!;
    return this.mapFieldDispatch(updatedRow);
  }

  listMobileCamps(isDemoScope = false): MobileClinicCamp[] {
    const whereClause = isDemoScope ? 'WHERE m.is_synthetic_demo = 1' : '';
    return this.db
      .prepare(
        `SELECT m.*, c.name AS cluster_name
         FROM mobile_clinic_camps m
         JOIN tribal_clusters c ON c.id = m.cluster_id
         ${whereClause}
         ORDER BY m.camp_date ASC, m.created_at DESC`
      )
      .all()
      .map((r) => this.mapMobileCamp(r));
  }

  createMobileCamp(
    input: {
      campCode: string;
      clusterId: string;
      villageName: string;
      campDate: string;
      servicesSummary: string;
      leadChwId: string;
      expectedHouseholds: number;
    },
    actor: ActorContext
  ): MobileClinicCamp {
    const campCode = input.campCode.trim().toUpperCase();
    const villageName = input.villageName.trim();
    if (!campCode || !villageName || !input.clusterId || !input.campDate) {
      throw new Error('Camp code, cluster, village, and camp date are required.');
    }
    const cluster = this.db
      .prepare(`SELECT id, is_synthetic_demo FROM tribal_clusters WHERE id = ?`)
      .get(input.clusterId);
    if (!cluster) {
      throw new Error('Selected tribal cluster does not exist.');
    }
    if (actor.isDemo && !Boolean(cluster.is_synthetic_demo)) {
      throw new ForbiddenError('Demo accounts cannot schedule camps in real PHC clusters.');
    }
    const id = uid('cmp');
    const ts = nowIso();
    this.db
      .prepare(
        `INSERT INTO mobile_clinic_camps (
          id, camp_code, cluster_id, village_name, camp_date,
          services_summary, lead_chw_id, expected_households, status, is_synthetic_demo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, ?, ?)`
      )
      .run(
        id,
        campCode,
        input.clusterId,
        villageName,
        input.campDate,
        input.servicesSummary.trim() || 'Wound hygiene education & anonymized swab pickup',
        input.leadChwId.trim() || actor.actorId,
        Math.max(1, Math.round(input.expectedHouseholds || 25)),
        actor.isDemo ? 1 : 0,
        ts,
        ts
      );

    this.logAudit(
      null,
      actor,
      'MOBILE_CAMP_SCHEDULED',
      'mobile_clinic_camp',
      id,
      `Scheduled mobile outreach camp ${campCode} in ${villageName} on ${input.campDate}.`,
      input
    );

    const row = this.db
      .prepare(
        `SELECT m.*, c.name AS cluster_name
         FROM mobile_clinic_camps m
         JOIN tribal_clusters c ON c.id = m.cluster_id
         WHERE m.id = ?`
      )
      .get(id)!;
    return this.mapMobileCamp(row);
  }

  updateCampStatus(campId: string, status: CampStatus, actor: ActorContext): MobileClinicCamp {
    if (!VALID_CAMP_STATUSES.has(status)) {
      throw new Error('Invalid mobile camp status.');
    }
    const existing = this.db
      .prepare(`SELECT * FROM mobile_clinic_camps WHERE id = ?`)
      .get(campId);
    if (!existing) {
      throw new Error('Mobile camp not found.');
    }
    if (actor.isDemo && !Boolean(existing.is_synthetic_demo)) {
      throw new ForbiddenError('Demo accounts cannot modify real outreach camps.');
    }
    const ts = nowIso();
    this.db
      .prepare(`UPDATE mobile_clinic_camps SET status = ?, updated_at = ? WHERE id = ?`)
      .run(status, ts, campId);

    this.logAudit(
      null,
      actor,
      'MOBILE_CAMP_STATUS_UPDATED',
      'mobile_clinic_camp',
      campId,
      `Updated camp ${String(existing.camp_code)} status to ${status}.`
    );

    const row = this.db
      .prepare(
        `SELECT m.*, c.name AS cluster_name
         FROM mobile_clinic_camps m
         JOIN tribal_clusters c ON c.id = m.cluster_id
         WHERE m.id = ?`
      )
      .get(campId)!;
    return this.mapMobileCamp(row);
  }

  getTribalOutreachOverview(isDemoScope = false): TribalOutreachOverview {
    const clusters = this.listTribalClusters(isDemoScope);
    const dispatches = this.listFieldDispatches(isDemoScope);
    const camps = this.listMobileCamps(isDemoScope);

    const comparative = this.getComparativeData(isDemoScope);
    const calcByExpId = new Map(
      comparative.runs.map((r) => [r.experiment.id, r.latestCalculation])
    );

    const clusterStats: ClusterSurveillanceStat[] = clusters.map((cluster) => {
      const clusterDispatches = dispatches.filter((d) => d.clusterId === cluster.id);
      const linkedRunIds = Array.from(
        new Set(
          clusterDispatches
            .map((d) => d.experimentId)
            .filter((id): id is string => Boolean(id))
        )
      );

      let hvisaCompatibleCount = 0;
      let expertReviewCount = 0;
      for (const expId of linkedRunIds) {
        const calc = calcByExpId.get(expId);
        if (!calc || !calc.isValid) continue;
        for (const tp of calc.results.testProfiles) {
          if (tp.interpretationBand === 'COMPATIBLE_HVISA') hvisaCompatibleCount += 1;
          if (tp.interpretationBand === 'EXPERT_REVIEW_VISA_RANGE') expertReviewCount += 1;
        }
      }

      const coldChainAlertCount = clusterDispatches.filter(
        (d) => d.viabilityAlert !== 'OK'
      ).length;

      return {
        clusterId: cluster.id,
        clusterCode: cluster.clusterCode,
        clusterName: cluster.name,
        district: cluster.district,
        primaryLanguage: cluster.primaryLanguage,
        linkedDispatchesCount: clusterDispatches.length,
        linkedRunsCount: linkedRunIds.length,
        hvisaCompatibleCount,
        expertReviewCount,
        coldChainAlertCount,
      };
    });

    const PENDING_DISPATCH_STAGES = new Set<SampleJourneyStage>([
      'SAMPLE_COLLECTED',
      'REGISTERED_AT_PHC',
      'PREPARED_FOR_DISPATCH',
    ]);
    const IN_TRANSIT_STAGES = new Set<SampleJourneyStage>(['DISPATCHED', 'IN_TRANSIT']);
    const RECEIVED_STAGES = new Set<SampleJourneyStage>([
      'RECEIVED_AT_LAB',
      'SAMPLE_ACCEPTED',
      'PROCESSING_STARTED',
      'ANALYSIS_COMPLETED',
    ]);

    const phcMetrics: PhcDashboardMetrics = {
      registeredSamples: dispatches.length,
      pendingDispatches: dispatches.filter((d) => PENDING_DISPATCH_STAGES.has(d.currentStage)).length,
      inTransit: dispatches.filter((d) => IN_TRANSIT_STAGES.has(d.currentStage)).length,
      receivedAtLab: dispatches.filter((d) => RECEIVED_STAGES.has(d.currentStage)).length,
      acceptedCount: dispatches.filter(
        (d) =>
          d.currentStage === 'SAMPLE_ACCEPTED' ||
          d.currentStage === 'PROCESSING_STARTED' ||
          d.currentStage === 'ANALYSIS_COMPLETED'
      ).length,
      rejectedSamples: dispatches.filter((d) => d.currentStage === 'SAMPLE_REJECTED').length,
      processingCount: dispatches.filter((d) => d.currentStage === 'PROCESSING_STARTED').length,
      completedCount: dispatches.filter((d) => d.currentStage === 'ANALYSIS_COMPLETED').length,
      coldChainAlerts: dispatches.filter((d) => d.viabilityAlert !== 'OK').length,
      missingTempEvidenceCount: dispatches.filter(
        (d) => d.coldChainEvidenceType === 'MISSING_EVIDENCE'
      ).length,
      upcomingCamps: camps.filter((c) => c.status !== 'COMPLETED').length,
    };

    const recentActivityRows = (isDemoScope
      ? this.db
          .prepare(
            `SELECT e.*, d.sample_code, d.village_name, c.name AS cluster_name
             FROM sample_journey_events e
             JOIN field_sample_dispatches d ON d.id = e.dispatch_id
             JOIN tribal_clusters c ON c.id = d.cluster_id
             WHERE e.is_synthetic_demo = 1
             ORDER BY e.occurred_at DESC, e.created_at DESC
             LIMIT 15`
          )
          .all()
      : this.db
          .prepare(
            `SELECT e.*, d.sample_code, d.village_name, c.name AS cluster_name
             FROM sample_journey_events e
             JOIN field_sample_dispatches d ON d.id = e.dispatch_id
             JOIN tribal_clusters c ON c.id = d.cluster_id
             ORDER BY e.occurred_at DESC, e.created_at DESC
             LIMIT 15`
          )
          .all()) as Array<Record<string, unknown>>;

    const recentActivity: RecentJourneyActivityItem[] = recentActivityRows.map((r) => ({
      ...this.mapJourneyEvent(r),
      sampleCode: String(r.sample_code ?? ''),
      villageName: String(r.village_name ?? ''),
      clusterName: String(r.cluster_name ?? ''),
      isSyntheticDemo: Boolean(r.is_synthetic_demo),
    }));

    const networkNodes: OperationalNetworkNode[] = clusters.map((cluster) => {
      const cd = dispatches.filter((d) => d.clusterId === cluster.id);
      return {
        clusterId: cluster.id,
        clusterCode: cluster.clusterCode,
        phcName: cluster.name,
        district: cluster.district,
        stateName: cluster.stateName,
        referralLabName: cluster.referralLabName,
        connectivityProfile: cluster.connectivityProfile,
        activeChwCount: cluster.activeChwCount,
        isSyntheticDemo: cluster.isSyntheticDemo,
        totalSamples: cd.length,
        pendingDispatchCount: cd.filter((d) => PENDING_DISPATCH_STAGES.has(d.currentStage)).length,
        inTransitCount: cd.filter((d) => IN_TRANSIT_STAGES.has(d.currentStage)).length,
        receivedAtLabCount: cd.filter((d) => d.currentStage === 'RECEIVED_AT_LAB' || d.currentStage === 'SAMPLE_ACCEPTED').length,
        processingCount: cd.filter((d) => d.currentStage === 'PROCESSING_STARTED').length,
        completedCount: cd.filter((d) => d.currentStage === 'ANALYSIS_COMPLETED').length,
        rejectedCount: cd.filter((d) => d.currentStage === 'SAMPLE_REJECTED').length,
        coldChainAlertCount: cd.filter((d) => d.viabilityAlert !== 'OK').length,
      };
    });

    return {
      clusters,
      dispatches,
      camps,
      clusterStats,
      phcMetrics,
      recentActivity,
      networkNodes,
      totals: {
        activeClusters: clusters.length,
        pendingSamples: dispatches.filter((d) => d.status !== 'REPORT_RETURNED').length,
        coldChainAlerts: dispatches.filter((d) => d.viabilityAlert !== 'OK').length,
        upcomingCamps: camps.filter((c) => c.status !== 'COMPLETED').length,
      },
    };
  }

  // ==================== Authentication, Demo Access & Admin RBAC (SQLite) ====================

  private hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
    const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash: derived };
  }

  private verifyPassword(password: string, saltHex: string, storedHashHex: string): boolean {
    const derivedBuf = crypto.scryptSync(password, saltHex, 64);
    const storedBuf = Buffer.from(storedHashHex, 'hex');
    if (derivedBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, storedBuf);
  }

  private mapAuthUser(row: Record<string, unknown>): AuthUser {
    const rawLang = String(row.preferred_language ?? 'en');
    const preferredLanguage: TribalLanguageCode =
      rawLang === 'hi' || rawLang === 'mr' ? rawLang : 'en';
    const userId = String(row.id);
    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS c FROM face_captures WHERE user_id = ?`)
      .get(userId) as { c?: number } | undefined;
    const faceCaptureCount = Number(countRow?.c ?? 0);
    return {
      id: userId,
      username: String(row.username),
      displayName: String(row.display_name),
      email: String(row.email ?? ''),
      role: normalizeUserRole(row.role),
      isDemo: Boolean(row.is_demo),
      isActive: row.is_active === undefined ? true : Boolean(row.is_active),
      faceLockEnabled: Boolean(row.face_lock_enabled) && faceCaptureCount > 0,
      faceEnrolledAt: row.face_enrolled_at ? String(row.face_enrolled_at) : null,
      faceCaptureCount,
      preferredLanguage,
      highContrast: Boolean(row.high_contrast),
      lastLoginAt: row.last_login_at ? String(row.last_login_at) : null,
      createdAt: String(row.created_at),
    };
  }

  private mapAdminUser(row: Record<string, unknown>): AdminUserRecord {
    return {
      ...this.mapAuthUser(row),
      failedLoginAttempts: Number(row.failed_login_attempts ?? 0),
      lockedUntil: row.locked_until ? String(row.locked_until) : null,
    };
  }

  private validateStrongPassword(password: string): void {
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      throw new Error('Password must include at least one letter and one number.');
    }
  }

  private createAuthSession(
    userId: string,
    authMethod: 'PASSWORD' | 'DEMO_ACCESS' | 'FACE_BIOMETRIC'
  ): AuthSessionResponse {
    const ts = nowIso();
    const isDemoSession = authMethod === 'DEMO_ACCESS';
    const ttlMs = isDemoSession ? 8 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(token);
    const csrfToken = crypto.randomBytes(32).toString('hex');

    this.db
      .prepare(
        `UPDATE auth_users
         SET last_login_at = ?, failed_login_attempts = 0, locked_until = NULL
         WHERE id = ?`
      )
      .run(ts, userId);

    this.db
      .prepare(
        `INSERT INTO auth_sessions (token, user_id, auth_method, csrf_token, is_demo_session, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(tokenHash, userId, authMethod, csrfToken, isDemoSession ? 1 : 0, ts, expiresAt);

    const userRow = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId)!;
    const user = this.mapAuthUser(userRow);

    const actionType =
      authMethod === 'DEMO_ACCESS'
        ? 'AUTH_LOGIN_DEMO'
        : authMethod === 'FACE_BIOMETRIC'
        ? 'AUTH_LOGIN_FACE'
        : 'AUTH_LOGIN_PASSWORD';

    this.logAudit(
      null,
      { actorId: user.username, actorRole: user.role, isDemo: user.isDemo },
      actionType,
      'auth_user',
      user.id,
      `User "${user.username}" (${user.role}) signed in via ${authMethod}.`,
      undefined,
      user.isDemo
    );

    return {
      token,
      csrfToken,
      authMethod,
      user,
    };
  }

  private ensureAuthSeeded(): void {
    const ts = nowIso();

    // Optional real ADMIN bootstrap strictly from environment variables (never hardcoded weak defaults)
    const bootUser = String(process.env.BOOTSTRAP_ADMIN_USERNAME || '').trim().toLowerCase();
    const bootPass = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || '');
    const bootEmail = String(process.env.BOOTSTRAP_ADMIN_EMAIL || 'admin@sukshmavedh.local')
      .trim()
      .toLowerCase();
    if (bootUser && bootPass.length >= 8) {
      const existingBoot = this.db
        .prepare(`SELECT id FROM auth_users WHERE username = ?`)
        .get(bootUser);
      if (!existingBoot) {
        const { salt, hash } = this.hashPassword(bootPass);
        this.db
          .prepare(
            `INSERT INTO auth_users (
              id, username, display_name, email, role, is_demo, is_active,
              password_salt, password_hash, face_lock_enabled, face_descriptor_json, face_enrolled_at,
              preferred_language, high_contrast, failed_login_attempts, locked_until,
              last_login_at, created_at
            ) VALUES (?, ?, ?, ?, 'ADMIN', 0, 1, ?, ?, 0, NULL, NULL, 'en', 0, 0, NULL, NULL, ?)`
          )
          .run(uid('usr'), bootUser, 'System Administrator', bootEmail, salt, hash, ts);
      }
    }

    if (!DEMO_ACCESS_ENABLED) return;

    // Seed isolated controlled DEMO persona accounts (never ADMIN, unguessable random passwords — login ONLY via /api/auth/demo-login)
    const demoPersonas: Array<{
      id: string;
      username: string;
      displayName: string;
      email: string;
      role: DemoPersonaRole;
    }> = [
      {
        id: 'demo-usr-analyst',
        username: 'demo_analyst',
        displayName: 'Demo Lab Analyst (Synthetic)',
        email: 'demo-analyst@synthetic.local',
        role: 'ANALYST',
      },
      {
        id: 'demo-usr-reviewer',
        username: 'demo_reviewer',
        displayName: 'Demo Microbiologist Reviewer (Synthetic)',
        email: 'demo-reviewer@synthetic.local',
        role: 'REVIEWER',
      },
      {
        id: 'demo-usr-auditor',
        username: 'demo_auditor',
        displayName: 'Demo Quality Auditor (Synthetic)',
        email: 'demo-auditor@synthetic.local',
        role: 'AUDITOR',
      },
      {
        id: 'demo-usr-phc',
        username: 'demo_phc',
        displayName: 'Demo PHC Coordinator (Synthetic)',
        email: 'demo-phc@synthetic.local',
        role: 'PHC_COORDINATOR',
      },
      {
        id: 'demo-usr-asha',
        username: 'demo_asha',
        displayName: 'Demo ASHA / CHW (Synthetic)',
        email: 'demo-asha@synthetic.local',
        role: 'ASHA_CHW',
      },
    ];

    const checkStmt = this.db.prepare(`SELECT id FROM auth_users WHERE username = ?`);
    const insertStmt = this.db.prepare(
      `INSERT INTO auth_users (
        id, username, display_name, email, role, is_demo, is_active,
        password_salt, password_hash, face_lock_enabled, face_descriptor_json, face_enrolled_at,
        preferred_language, high_contrast, failed_login_attempts, locked_until,
        last_login_at, created_at
      ) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?, 0, NULL, NULL, 'en', 0, 0, NULL, NULL, ?)`
    );

    for (const p of demoPersonas) {
      if (!checkStmt.get(p.username)) {
        const randomSecret = crypto.randomBytes(32).toString('hex');
        const { salt, hash } = this.hashPassword(randomSecret);
        insertStmt.run(p.id, p.username, p.displayName, p.email, p.role, salt, hash, ts);
      }
    }
  }

  getAuthConfig(): AuthConfigResponse {
    return {
      demoAccessEnabled: DEMO_ACCESS_ENABLED,
      demoPersonas: DEMO_ACCESS_ENABLED
        ? DEMO_PERSONA_ROLES.map((role) => ({
            role,
            label: ROLE_DEFINITIONS[role].label,
            description: ROLE_DEFINITIONS[role].description,
          }))
        : [],
    };
  }

  loginAsDemoPersona(roleRaw: unknown): AuthSessionResponse {
    if (!DEMO_ACCESS_ENABLED) {
      throw new ForbiddenError('Demo access is disabled on this server.');
    }
    const requested = String(roleRaw ?? '').trim().toUpperCase();
    if (!(DEMO_PERSONA_ROLES as string[]).includes(requested)) {
      throw new ForbiddenError(
        'Invalid demo persona. Administrative privileges are never available in Demo Access.'
      );
    }
    const personaRole = requested as DemoPersonaRole;
    const row = this.db
      .prepare(`SELECT id FROM auth_users WHERE is_demo = 1 AND role = ? AND is_active = 1 LIMIT 1`)
      .get(personaRole);
    if (!row) {
      throw new Error('Demo persona account is unavailable.');
    }
    return this.createAuthSession(String(row.id), 'DEMO_ACCESS');
  }

  registerAuthUser(input: {
    username: string;
    displayName: string;
    email?: string;
    role?: string;
    password?: string;
    preferredLanguage?: TribalLanguageCode;
    faceCapture?: {
      captureDataUrl: string;
      descriptor: number[];
      livenessScore?: number;
      label?: string;
    };
  }): RegisterUserResponse {
    const username = String(input.username || '').trim().toLowerCase();
    const displayName = String(input.displayName || '').trim() || username;
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');

    // Reject any attempt to self-assign a privileged role via public registration
    if (input.role !== undefined && String(input.role).trim() !== '') {
      const requested = String(input.role).trim().toUpperCase();
      if (requested !== PUBLIC_REGISTRATION_ROLE) {
        throw new ForbiddenError(
          'Public registration only creates standard Laboratory User accounts. Privileged roles must be assigned by a System Administrator.'
        );
      }
    }

    const role: UserRole = PUBLIC_REGISTRATION_ROLE;
    const preferredLanguage: TribalLanguageCode =
      input.preferredLanguage === 'hi' || input.preferredLanguage === 'mr'
        ? input.preferredLanguage
        : 'en';

    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
      throw new Error(
        'Username must be 3-32 characters (letters, numbers, dot, underscore, or dash).'
      );
    }
    if (username.startsWith('demo_')) {
      throw new Error('Usernames starting with "demo_" are reserved for the controlled demo environment.');
    }
    let validatedCapture: {
      captureDataUrl: string;
      descriptor: number[];
      livenessScore: number;
      label: string;
    } | null = null;
    if (input.faceCapture) {
      validatedCapture = {
        captureDataUrl: validateFaceCaptureDataUrl(input.faceCapture.captureDataUrl),
        descriptor: normalizeFaceDescriptor(input.faceCapture.descriptor),
        livenessScore: Math.max(0, Math.min(1, Number(input.faceCapture.livenessScore ?? 0.8))),
        label: String(input.faceCapture.label || 'Registration Capture').trim().slice(0, 60) || 'Registration Capture',
      };
    }

    if (!password && !validatedCapture) {
      throw new Error(
        'Provide either a password or a real-time camera face capture to register.'
      );
    }
    if (password) {
      this.validateStrongPassword(password);
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid registered email address.');
    }

    const existing = this.db
      .prepare(`SELECT id FROM auth_users WHERE username = ?`)
      .get(username);
    if (existing) {
      throw new Error(`Username "${username}" is already registered.`);
    }

    const id = uid('usr');
    const ts = nowIso();
    const { salt, hash } = this.hashPassword(
      password || crypto.randomBytes(32).toString('hex')
    );

    this.withTransaction(() => {
      this.db
        .prepare(
          `INSERT INTO auth_users (
            id, username, display_name, email, role, is_demo, is_active,
            password_salt, password_hash, face_lock_enabled, face_descriptor_json, face_enrolled_at,
            preferred_language, high_contrast, failed_login_attempts, locked_until,
            last_login_at, created_at
          ) VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?, ?, ?, ?, ?, 0, 0, NULL, NULL, ?)`
        )
        .run(
          id,
          username,
          displayName,
          email,
          role,
          salt,
          hash,
          validatedCapture ? 1 : 0,
          validatedCapture ? JSON.stringify(validatedCapture.descriptor) : null,
          validatedCapture ? ts : null,
          preferredLanguage,
          ts
        );

      if (validatedCapture) {
        this.db
          .prepare(
            `INSERT INTO face_captures (
              id, user_id, label, capture_data_url, descriptor_json, liveness_score, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            uid('fc'),
            id,
            validatedCapture.label,
            validatedCapture.captureDataUrl,
            JSON.stringify(validatedCapture.descriptor),
            validatedCapture.livenessScore,
            ts
          );
      }

      this.logAudit(
        null,
        { actorId: username, actorRole: role, isDemo: false },
        'AUTH_USER_REGISTERED',
        'auth_user',
        id,
        `Registered standard user account "${username}" (${role})${validatedCapture ? ' with initial face capture.' : '.'}`
      );
    });

    const createdRow = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(id)!;
    return {
      ok: true,
      message:
        'Account created as Laboratory User. Sign in with your password or enrolled camera face capture; an Administrator can assign additional roles if required.',
      user: this.mapAuthUser(createdRow),
    };
  }

  loginWithPassword(usernameRaw: string, passwordRaw: string): AuthSessionResponse {
    const username = String(usernameRaw || '').trim().toLowerCase();
    const password = String(passwordRaw || '');
    if (!username || !password) {
      throw new Error('Username and password are required.');
    }

    const row = this.db
      .prepare(`SELECT * FROM auth_users WHERE username = ?`)
      .get(username);
    if (!row) {
      throw new Error('Invalid username or password.');
    }

    if (Boolean(row.is_demo)) {
      throw new Error('Demo accounts cannot use password login. Use the Demo Access button instead.');
    }

    if (row.is_active !== undefined && !Boolean(row.is_active)) {
      throw new Error('This account has been deactivated. Contact a System Administrator.');
    }

    const lockedUntilRaw = row.locked_until ? String(row.locked_until) : null;
    if (lockedUntilRaw && new Date(lockedUntilRaw).getTime() > Date.now()) {
      const minsLeft = Math.max(
        1,
        Math.ceil((new Date(lockedUntilRaw).getTime() - Date.now()) / 60000)
      );
      throw new Error(
        `Account temporarily locked after 5 failed password attempts. Try again in ${minsLeft} minute(s) or contact an Administrator.`
      );
    }

    const valid = this.verifyPassword(
      password,
      String(row.password_salt),
      String(row.password_hash)
    );
    if (!valid) {
      const prevAttempts = Number(row.failed_login_attempts ?? 0);
      const nextAttempts = prevAttempts + 1;
      if (nextAttempts >= 5) {
        const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        this.db
          .prepare(
            `UPDATE auth_users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?`
          )
          .run(nextAttempts, lockUntil, String(row.id));
        throw new Error('Account locked for 15 minutes after 5 failed login attempts.');
      } else {
        this.db
          .prepare(
            `UPDATE auth_users SET failed_login_attempts = ?, locked_until = NULL WHERE id = ?`
          )
          .run(nextAttempts, String(row.id));
        throw new Error('Invalid username or password.');
      }
    }

    return this.createAuthSession(String(row.id), 'PASSWORD');
  }

  requestPasswordResetOtp(
    usernameRaw: string,
    emailRaw: string,
    onOtpGenerated?: (payload: {
      username: string;
      email: string;
      otpCode: string;
      expiresInMinutes: number;
    }) => void
  ): ForgotPasswordResponse {
    const username = String(usernameRaw || '').trim().toLowerCase();
    const email = String(emailRaw || '').trim().toLowerCase();
    const neutralMessage =
      'If an active account matches those credentials, a 6-digit reset code has been dispatched to the registered email.';

    if (!username || !email) {
      throw new Error('Username and registered email are required.');
    }

    const userRow = this.db
      .prepare(
        `SELECT * FROM auth_users WHERE username = ? AND LOWER(email) = ? AND is_demo = 0 AND is_active = 1`
      )
      .get(username, email);

    if (!userRow) {
      return {
        ok: true,
        message: neutralMessage,
        expiresInMinutes: 10,
      };
    }

    const userId = String(userRow.id);
    const activeOtp = this.db
      .prepare(
        `SELECT * FROM password_reset_otps
         WHERE user_id = ? AND used_at IS NULL AND expires_at > ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(userId, nowIso());

    let nextResendCount = 0;
    if (activeOtp) {
      const currentResends = Number(activeOtp.resend_count ?? 0);
      if (currentResends >= 3) {
        // Still return neutral response to prevent enumeration via resend limits
        return {
          ok: true,
          message: neutralMessage,
          expiresInMinutes: 10,
        };
      }
      nextResendCount = currentResends + 1;
      this.db
        .prepare(`UPDATE password_reset_otps SET used_at = ? WHERE id = ?`)
        .run(nowIso(), String(activeOtp.id));
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    const { salt, hash } = this.hashPassword(otpCode);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    this.db
      .prepare(
        `INSERT INTO password_reset_otps (
          id, user_id, otp_salt, otp_hash, expires_at, attempts, resend_count, used_at, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?)`
      )
      .run(uid('otp'), userId, salt, hash, expiresAt, nextResendCount, nowIso());

    this.logAudit(
      null,
      { actorId: username, actorRole: normalizeUserRole(userRow.role), isDemo: false },
      'AUTH_OTP_REQUESTED',
      'auth_user',
      userId,
      `Password reset OTP issued for "${username}" (valid 10 minutes).`
    );

    if (onOtpGenerated) {
      onOtpGenerated({ username, email, otpCode, expiresInMinutes: 10 });
    }

    // NEVER expose OTP in API responses
    return {
      ok: true,
      message: neutralMessage,
      expiresInMinutes: 10,
    };
  }

  resetPasswordWithOtp(input: {
    username: string;
    email: string;
    otp: string;
    newPassword: string;
  }): { ok: boolean; message: string } {
    const username = String(input.username || '').trim().toLowerCase();
    const email = String(input.email || '').trim().toLowerCase();
    const otp = String(input.otp || '').trim();
    const newPassword = String(input.newPassword || '');

    if (!username || !email || !otp) {
      throw new Error('Username, email, and 6-digit OTP are required.');
    }
    this.validateStrongPassword(newPassword);

    const userRow = this.db
      .prepare(
        `SELECT * FROM auth_users WHERE username = ? AND LOWER(email) = ? AND is_demo = 0 AND is_active = 1`
      )
      .get(username, email);

    if (!userRow) {
      throw new Error('Invalid or expired OTP.');
    }

    const userId = String(userRow.id);
    const otpRow = this.db
      .prepare(
        `SELECT * FROM password_reset_otps
         WHERE user_id = ? AND used_at IS NULL
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(userId);

    if (!otpRow || String(otpRow.expires_at) < nowIso()) {
      throw new Error('Invalid or expired OTP.');
    }
    const attempts = Number(otpRow.attempts ?? 0);
    if (attempts >= 5) {
      throw new Error('Too many wrong OTP attempts. Please request a new reset code.');
    }

    const otpValid = this.verifyPassword(
      otp,
      String(otpRow.otp_salt),
      String(otpRow.otp_hash)
    );
    if (!otpValid) {
      this.db
        .prepare(`UPDATE password_reset_otps SET attempts = ? WHERE id = ?`)
        .run(attempts + 1, String(otpRow.id));
      throw new Error('Invalid or expired OTP.');
    }

    const { salt, hash } = this.hashPassword(newPassword);
    this.withTransaction(() => {
      this.db
        .prepare(
          `UPDATE auth_users
           SET password_salt = ?, password_hash = ?, failed_login_attempts = 0, locked_until = NULL
           WHERE id = ?`
        )
        .run(salt, hash, userId);

      this.db
        .prepare(`UPDATE password_reset_otps SET used_at = ? WHERE id = ?`)
        .run(nowIso(), String(otpRow.id));

      this.logoutAllUserSessions(userId);

      this.logAudit(
        null,
        { actorId: username, actorRole: normalizeUserRole(userRow.role), isDemo: false },
        'AUTH_PASSWORD_RESET',
        'auth_user',
        userId,
        `Password reset via verified OTP for "${username}"; all active sessions revoked.`
      );
    });

    return {
      ok: true,
      message: 'Password updated successfully. You can now log in with your new password.',
    };
  }

  changeUserPassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    currentToken?: string
  ): { ok: boolean; message: string } {
    const row = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId);
    if (!row) {
      throw new Error('User account not found.');
    }
    if (Boolean(row.is_demo)) {
      throw new ForbiddenError('Demo accounts cannot change passwords.');
    }
    const currentValid = this.verifyPassword(
      String(currentPassword || ''),
      String(row.password_salt),
      String(row.password_hash)
    );
    if (!currentValid) {
      throw new Error('Current password is incorrect.');
    }
    this.validateStrongPassword(String(newPassword || ''));

    const { salt, hash } = this.hashPassword(String(newPassword));
    this.withTransaction(() => {
      this.db
        .prepare(`UPDATE auth_users SET password_salt = ?, password_hash = ? WHERE id = ?`)
        .run(salt, hash, userId);

      if (currentToken) {
        this.logoutOtherUserSessions(userId, currentToken);
      } else {
        this.logoutAllUserSessions(userId);
      }

      this.logAudit(
        null,
        { actorId: String(row.username), actorRole: normalizeUserRole(row.role), isDemo: false },
        'AUTH_PASSWORD_CHANGED',
        'auth_user',
        userId,
        `Password changed from Settings by "${String(row.username)}"; other sessions revoked.`
      );
    });

    return { ok: true, message: 'Password changed successfully.' };
  }

  updateUserPreferences(
    userId: string,
    patch: { preferredLanguage?: TribalLanguageCode; highContrast?: boolean }
  ): AuthUser {
    const row = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId);
    if (!row) {
      throw new Error('User account not found.');
    }

    const nextLang: TribalLanguageCode =
      patch.preferredLanguage === 'hi' ||
      patch.preferredLanguage === 'mr' ||
      patch.preferredLanguage === 'en'
        ? patch.preferredLanguage
        : (String(row.preferred_language ?? 'en') as TribalLanguageCode) || 'en';

    const nextContrast =
      typeof patch.highContrast === 'boolean'
        ? patch.highContrast
        : Boolean(row.high_contrast);

    this.db
      .prepare(
        `UPDATE auth_users SET preferred_language = ?, high_contrast = ? WHERE id = ?`
      )
      .run(nextLang, nextContrast ? 1 : 0, userId);

    return this.mapAuthUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId)!
    );
  }

  // ==================== Face Biometric Capture Storage & Camera Login ====================

  listUserFaceCaptures(userId: string): FaceCaptureRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, label, capture_data_url, liveness_score, created_at
         FROM face_captures
         WHERE user_id = ?
         ORDER BY created_at DESC`
      )
      .all(userId);

    return rows.map((r) => ({
      id: String(r.id),
      label: String(r.label ?? 'Face Capture'),
      captureDataUrl: String(r.capture_data_url),
      livenessScore: Number(r.liveness_score ?? 0),
      createdAt: String(r.created_at),
    }));
  }

  enrollUserFaceCapture(
    userId: string,
    input: {
      captureDataUrl: unknown;
      descriptor: unknown;
      livenessScore?: unknown;
      label?: unknown;
    }
  ): { user: AuthUser; capture: FaceCaptureRecord; captures: FaceCaptureRecord[] } {
    const row = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId);
    if (!row) {
      throw new Error('User account not found.');
    }
    if (Boolean(row.is_demo)) {
      throw new ForbiddenError(
        'Controlled Demo persona accounts cannot enroll face captures. Register or sign in with a standard account.'
      );
    }
    if (row.is_active !== undefined && !Boolean(row.is_active)) {
      throw new ForbiddenError('Deactivated accounts cannot enroll face captures.');
    }

    const captureDataUrl = validateFaceCaptureDataUrl(input.captureDataUrl);
    const descriptor = normalizeFaceDescriptor(input.descriptor);
    const livenessScore = Math.max(0, Math.min(1, Number(input.livenessScore ?? 0.85)));
    const labelRaw = String(input.label ?? '').trim().slice(0, 60);
    const ts = nowIso();
    const captureId = uid('fc');

    this.withTransaction(() => {
      const existing = this.db
        .prepare(`SELECT id FROM face_captures WHERE user_id = ? ORDER BY created_at ASC`)
        .all(userId) as Array<{ id: string }>;

      if (existing.length >= MAX_FACE_CAPTURES_PER_USER) {
        const toDelete = existing.slice(0, existing.length - MAX_FACE_CAPTURES_PER_USER + 1);
        const delStmt = this.db.prepare(`DELETE FROM face_captures WHERE id = ? AND user_id = ?`);
        for (const old of toDelete) {
          delStmt.run(old.id, userId);
        }
      }

      const captureLabel =
        labelRaw || `Capture #${Math.min(MAX_FACE_CAPTURES_PER_USER, existing.length + 1)}`;

      this.db
        .prepare(
          `INSERT INTO face_captures (
            id, user_id, label, capture_data_url, descriptor_json, liveness_score, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          captureId,
          userId,
          captureLabel,
          captureDataUrl,
          JSON.stringify(descriptor),
          livenessScore,
          ts
        );

      this.db
        .prepare(
          `UPDATE auth_users
           SET face_lock_enabled = 1, face_descriptor_json = ?, face_enrolled_at = ?
           WHERE id = ?`
        )
        .run(JSON.stringify(descriptor), ts, userId);

      this.logAudit(
        null,
        {
          actorId: String(row.username),
          actorRole: normalizeUserRole(row.role),
          isDemo: false,
        },
        'AUTH_FACE_ENROLLED',
        'auth_user',
        userId,
        `Stored face biometric capture (${captureLabel}) for "${String(row.username)}".`
      );
    });

    const captures = this.listUserFaceCaptures(userId);
    const capture = captures.find((c) => c.id === captureId) ?? captures[0];
    const updatedUser = this.mapAuthUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId)!
    );
    return { user: updatedUser, capture, captures };
  }

  deleteUserFaceCapture(
    userId: string,
    captureId: string
  ): { user: AuthUser; captures: FaceCaptureRecord[] } {
    const row = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId);
    if (!row) {
      throw new Error('User account not found.');
    }
    const cleanCaptureId = String(captureId || '').trim();
    if (!cleanCaptureId) {
      throw new Error('Capture ID is required.');
    }

    const existing = this.db
      .prepare(`SELECT id FROM face_captures WHERE id = ? AND user_id = ?`)
      .get(cleanCaptureId, userId);
    if (!existing) {
      throw new Error('Face capture not found.');
    }

    this.withTransaction(() => {
      this.db
        .prepare(`DELETE FROM face_captures WHERE id = ? AND user_id = ?`)
        .run(cleanCaptureId, userId);

      const remaining = this.db
        .prepare(
          `SELECT descriptor_json, created_at FROM face_captures WHERE user_id = ? ORDER BY created_at DESC LIMIT 1`
        )
        .get(userId) as { descriptor_json?: string; created_at?: string } | undefined;

      if (remaining?.descriptor_json) {
        this.db
          .prepare(
            `UPDATE auth_users SET face_lock_enabled = 1, face_descriptor_json = ?, face_enrolled_at = ? WHERE id = ?`
          )
          .run(remaining.descriptor_json, remaining.created_at ?? nowIso(), userId);
      } else {
        this.db
          .prepare(
            `UPDATE auth_users SET face_lock_enabled = 0, face_descriptor_json = NULL, face_enrolled_at = NULL WHERE id = ?`
          )
          .run(userId);
      }

      this.logAudit(
        null,
        {
          actorId: String(row.username),
          actorRole: normalizeUserRole(row.role),
          isDemo: Boolean(row.is_demo),
        },
        'AUTH_FACE_CAPTURE_DELETED',
        'auth_user',
        userId,
        `Deleted face capture "${cleanCaptureId}" for "${String(row.username)}".`
      );
    });

    const captures = this.listUserFaceCaptures(userId);
    const updatedUser = this.mapAuthUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId)!
    );
    return { user: updatedUser, captures };
  }

  disableUserFaceLock(userId: string): { user: AuthUser } {
    const row = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId);
    if (!row) {
      throw new Error('User account not found.');
    }

    this.withTransaction(() => {
      this.db.prepare(`DELETE FROM face_captures WHERE user_id = ?`).run(userId);
      this.db
        .prepare(
          `UPDATE auth_users SET face_lock_enabled = 0, face_descriptor_json = NULL, face_enrolled_at = NULL WHERE id = ?`
        )
        .run(userId);

      this.logAudit(
        null,
        {
          actorId: String(row.username),
          actorRole: normalizeUserRole(row.role),
          isDemo: Boolean(row.is_demo),
        },
        'AUTH_FACE_DISABLED',
        'auth_user',
        userId,
        `Disabled Face Lock and cleared stored face captures for "${String(row.username)}".`
      );
    });

    const updatedUser = this.mapAuthUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(userId)!
    );
    return { user: updatedUser };
  }

  loginWithFace(input: {
    username?: unknown;
    descriptor: unknown;
    captureDataUrl?: unknown;
    livenessScore?: unknown;
  }): AuthSessionResponse & { similarity: number } {
    const probeDescriptor = normalizeFaceDescriptor(input.descriptor);
    if (input.captureDataUrl !== undefined && input.captureDataUrl !== null && String(input.captureDataUrl).trim() !== '') {
      validateFaceCaptureDataUrl(input.captureDataUrl);
    }

    const username = String(input.username ?? '').trim().toLowerCase();

    if (username) {
      const row = this.db
        .prepare(`SELECT * FROM auth_users WHERE username = ?`)
        .get(username);
      if (!row || Boolean(row.is_demo)) {
        throw new Error('Face biometric login is not enrolled for this username.');
      }
      if (row.is_active !== undefined && !Boolean(row.is_active)) {
        throw new Error('This account has been deactivated. Contact a System Administrator.');
      }
      const lockedUntilRaw = row.locked_until ? String(row.locked_until) : null;
      if (lockedUntilRaw && new Date(lockedUntilRaw).getTime() > Date.now()) {
        const minsLeft = Math.max(
          1,
          Math.ceil((new Date(lockedUntilRaw).getTime() - Date.now()) / 60000)
        );
        throw new Error(
          `Account temporarily locked after failed login attempts. Try again in ${minsLeft} minute(s).`
        );
      }

      const captureRows = this.db
        .prepare(`SELECT descriptor_json FROM face_captures WHERE user_id = ?`)
        .all(String(row.id)) as Array<{ descriptor_json: string }>;

      const candidateVectors: number[][] = [];
      for (const cr of captureRows) {
        try {
          candidateVectors.push(normalizeFaceDescriptor(JSON.parse(cr.descriptor_json)));
        } catch {
          // ignore corrupted entry
        }
      }
      if (candidateVectors.length === 0 && row.face_descriptor_json) {
        try {
          candidateVectors.push(normalizeFaceDescriptor(JSON.parse(String(row.face_descriptor_json))));
        } catch {
          // ignore
        }
      }

      if (!Boolean(row.face_lock_enabled) || candidateVectors.length === 0) {
        throw new Error('Face biometric login is not enabled for this account. Use password login or enroll in Settings.');
      }

      let bestSim = -1;
      for (const vec of candidateVectors) {
        const sim = computeCosineSimilarity(probeDescriptor, vec);
        if (sim > bestSim) bestSim = sim;
      }

      if (bestSim < FACE_SIMILARITY_USERNAME_THRESHOLD) {
        const prevAttempts = Number(row.failed_login_attempts ?? 0);
        const nextAttempts = prevAttempts + 1;
        if (nextAttempts >= 5) {
          const lockUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
          this.db
            .prepare(`UPDATE auth_users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?`)
            .run(nextAttempts, lockUntil, String(row.id));
          throw new Error('Account locked for 15 minutes after 5 failed verification attempts.');
        } else {
          this.db
            .prepare(`UPDATE auth_users SET failed_login_attempts = ?, locked_until = NULL WHERE id = ?`)
            .run(nextAttempts, String(row.id));
          throw new Error('Face verification did not match. Ensure good front lighting or use password login.');
        }
      }

      const session = this.createAuthSession(String(row.id), 'FACE_BIOMETRIC');
      return { ...session, similarity: Number(bestSim.toFixed(4)) };
    }

    // 1-tap auto-match across active, unlocked, non-demo enrolled users
    const enrolledRows = this.db
      .prepare(
        `SELECT fc.user_id, fc.descriptor_json, u.locked_until
         FROM face_captures fc
         JOIN auth_users u ON u.id = fc.user_id
         WHERE u.is_demo = 0 AND u.is_active = 1 AND u.face_lock_enabled = 1`
      )
      .all() as Array<{ user_id: string; descriptor_json: string; locked_until: string | null }>;

    if (enrolledRows.length === 0) {
      throw new Error('No accounts have enrolled camera face captures yet. Sign in with password or register with a face capture first.');
    }

    const bestPerUser = new Map<string, number>();
    const nowMs = Date.now();
    for (const r of enrolledRows) {
      if (r.locked_until && new Date(r.locked_until).getTime() > nowMs) continue;
      try {
        const vec = normalizeFaceDescriptor(JSON.parse(r.descriptor_json));
        const sim = computeCosineSimilarity(probeDescriptor, vec);
        const prev = bestPerUser.get(r.user_id) ?? -1;
        if (sim > prev) {
          bestPerUser.set(r.user_id, sim);
        }
      } catch {
        // ignore invalid vector
      }
    }

    const ranked = Array.from(bestPerUser.entries()).sort((a, b) => b[1] - a[1]);
    if (ranked.length === 0 || ranked[0][1] < FACE_SIMILARITY_AUTO_THRESHOLD) {
      throw new Error('No enrolled face match met the security threshold. Try brighter front lighting or enter your username.');
    }
    if (ranked.length > 1 && ranked[0][1] - ranked[1][1] < FACE_SIMILARITY_MARGIN) {
      throw new Error('Multiple similar captures found. Please enter your username above and scan again.');
    }

    const [matchedUserId, bestSim] = ranked[0];
    const session = this.createAuthSession(matchedUserId, 'FACE_BIOMETRIC');
    return { ...session, similarity: Number(bestSim.toFixed(4)) };
  }

  getAuthSession(
    token: string
  ): { user: AuthUser; authMethod: 'PASSWORD' | 'DEMO_ACCESS' | 'FACE_BIOMETRIC'; csrfToken: string } | null {
    const clean = String(token || '').trim();
    if (!clean) return null;
    const tokenHash = hashSessionToken(clean);

    const row = this.db
      .prepare(
        `SELECT s.auth_method, s.csrf_token, s.expires_at, u.*
         FROM auth_sessions s
         JOIN auth_users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(tokenHash);

    if (!row) return null;
    if (String(row.expires_at) < nowIso() || !Boolean(row.is_active)) {
      this.db.prepare(`DELETE FROM auth_sessions WHERE token = ?`).run(tokenHash);
      return null;
    }

    const rawMethod = String(row.auth_method);
    const authMethod: 'PASSWORD' | 'DEMO_ACCESS' | 'FACE_BIOMETRIC' =
      rawMethod === 'DEMO_ACCESS'
        ? 'DEMO_ACCESS'
        : rawMethod === 'FACE_BIOMETRIC'
        ? 'FACE_BIOMETRIC'
        : 'PASSWORD';
    return {
      authMethod,
      csrfToken: String(row.csrf_token ?? ''),
      user: this.mapAuthUser(row),
    };
  }

  logoutAuthSession(token: string): void {
    const clean = String(token || '').trim();
    if (!clean) return;
    this.db.prepare(`DELETE FROM auth_sessions WHERE token = ?`).run(hashSessionToken(clean));
  }

  logoutOtherUserSessions(userId: string, currentToken: string): void {
    const clean = String(currentToken || '').trim();
    if (!clean) {
      this.logoutAllUserSessions(userId);
      return;
    }
    this.db
      .prepare(`DELETE FROM auth_sessions WHERE user_id = ? AND token != ?`)
      .run(userId, hashSessionToken(clean));
  }

  logoutAllUserSessions(userId: string): void {
    this.db.prepare(`DELETE FROM auth_sessions WHERE user_id = ?`).run(userId);
  }

  // ==================== Admin User Management ====================

  listAllUsersForAdmin(): AdminUserRecord[] {
    return this.db
      .prepare(`SELECT * FROM auth_users ORDER BY is_demo ASC, created_at ASC`)
      .all()
      .map((r) => this.mapAdminUser(r));
  }

  adminCreateUser(
    input: {
      username: string;
      displayName: string;
      email: string;
      role: UserRole;
      password: string;
    },
    actor: ActorContext
  ): AdminUserRecord {
    if (actor.isDemo || actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError('Only real System Administrators can provision user accounts.');
    }
    const username = String(input.username || '').trim().toLowerCase();
    const displayName = String(input.displayName || '').trim() || username;
    const email = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const roleRaw = String(input.role || '').trim().toUpperCase();

    if (!(ALL_USER_ROLES as string[]).includes(roleRaw)) {
      throw new Error('Invalid user role.');
    }
    const role = roleRaw as UserRole;

    if (!/^[a-z0-9_.-]{3,32}$/.test(username) || username.startsWith('demo_')) {
      throw new Error('Invalid username (3-32 chars, cannot start with "demo_").');
    }
    this.validateStrongPassword(password);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Valid email address is required.');
    }

    const existing = this.db
      .prepare(`SELECT id FROM auth_users WHERE username = ?`)
      .get(username);
    if (existing) {
      throw new Error(`Username "${username}" is already registered.`);
    }

    const id = uid('usr');
    const ts = nowIso();
    const { salt, hash } = this.hashPassword(password);

    this.db
      .prepare(
        `INSERT INTO auth_users (
          id, username, display_name, email, role, is_demo, is_active,
          password_salt, password_hash, face_lock_enabled, face_descriptor_json, face_enrolled_at,
          preferred_language, high_contrast, failed_login_attempts, locked_until,
          last_login_at, created_at
        ) VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?, 0, NULL, NULL, 'en', 0, 0, NULL, NULL, ?)`
      )
      .run(id, username, displayName, email, role, salt, hash, ts);

    this.logAudit(
      null,
      actor,
      'ADMIN_USER_CREATED',
      'auth_user',
      id,
      `Admin "${actor.actorId}" provisioned account "${username}" with role ${role}.`
    );

    return this.mapAdminUser(this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(id)!);
  }

  adminUpdateUserRole(targetUserId: string, newRoleRaw: string, actor: ActorContext): AdminUserRecord {
    if (actor.isDemo || actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError('Only real System Administrators can change user roles.');
    }
    const roleUpper = String(newRoleRaw || '').trim().toUpperCase();
    if (!(ALL_USER_ROLES as string[]).includes(roleUpper)) {
      throw new Error('Invalid role specified.');
    }
    const newRole = roleUpper as UserRole;

    const target = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId);
    if (!target) {
      throw new Error('User not found.');
    }
    if (Boolean(target.is_demo)) {
      throw new ForbiddenError('Demo persona accounts cannot be modified.');
    }

    const currentRole = normalizeUserRole(target.role);
    if (currentRole === 'ADMIN' && newRole !== 'ADMIN') {
      const adminCount = this.db
        .prepare(`SELECT COUNT(*) AS c FROM auth_users WHERE role = 'ADMIN' AND is_active = 1 AND is_demo = 0`)
        .get();
      if (Number(adminCount?.c ?? 0) <= 1) {
        throw new Error('Cannot demote the last active System Administrator.');
      }
    }

    this.withTransaction(() => {
      this.db
        .prepare(`UPDATE auth_users SET role = ? WHERE id = ?`)
        .run(newRole, targetUserId);
      // Force re-authentication so new privileges take effect cleanly
      this.logoutAllUserSessions(targetUserId);
      this.logAudit(
        null,
        actor,
        'ADMIN_ROLE_UPDATED',
        'auth_user',
        targetUserId,
        `Admin "${actor.actorId}" changed "${String(target.username)}" role from ${currentRole} to ${newRole}.`,
        { previousRole: currentRole, newRole }
      );
    });

    return this.mapAdminUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId)!
    );
  }

  adminSetUserActive(targetUserId: string, isActive: boolean, actor: ActorContext): AdminUserRecord {
    if (actor.isDemo || actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError('Only real System Administrators can activate or deactivate accounts.');
    }
    const target = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId);
    if (!target) {
      throw new Error('User not found.');
    }
    if (Boolean(target.is_demo)) {
      throw new ForbiddenError('Demo persona accounts cannot be deactivated here.');
    }
    if (actor.userId && actor.userId === targetUserId && !isActive) {
      throw new Error('You cannot deactivate your own active Admin account.');
    }

    this.withTransaction(() => {
      this.db
        .prepare(`UPDATE auth_users SET is_active = ? WHERE id = ?`)
        .run(isActive ? 1 : 0, targetUserId);
      if (!isActive) {
        this.logoutAllUserSessions(targetUserId);
      }
      this.logAudit(
        null,
        actor,
        isActive ? 'ADMIN_USER_ACTIVATED' : 'ADMIN_USER_DEACTIVATED',
        'auth_user',
        targetUserId,
        `Admin "${actor.actorId}" ${isActive ? 'activated' : 'deactivated'} account "${String(target.username)}".`
      );
    });

    return this.mapAdminUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId)!
    );
  }

  adminUnlockUser(targetUserId: string, actor: ActorContext): AdminUserRecord {
    if (actor.isDemo || actor.actorRole !== 'ADMIN') {
      throw new ForbiddenError('Only real System Administrators can unlock accounts.');
    }
    const target = this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId);
    if (!target) {
      throw new Error('User not found.');
    }

    this.db
      .prepare(`UPDATE auth_users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?`)
      .run(targetUserId);

    this.logAudit(
      null,
      actor,
      'ADMIN_USER_UNLOCKED',
      'auth_user',
      targetUserId,
      `Admin "${actor.actorId}" unlocked account "${String(target.username)}".`
    );

    return this.mapAdminUser(
      this.db.prepare(`SELECT * FROM auth_users WHERE id = ?`).get(targetUserId)!
    );
  }
}

export const db = new HvisaDatabase();

