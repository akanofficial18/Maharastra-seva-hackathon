-- SukshmaVedh (hVISA Insight) Production PostgreSQL 15+ Schema
-- Migration: 001_initial_schema.sql
-- Includes relational foreign keys, scientific data-integrity CHECK constraints,
-- unique sample/QR/run indexes, and composite query indexes.

BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  checksum TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS protocol_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  source_citation TEXT NOT NULL,
  concentration_grid_json JSONB NOT NULL,
  expected_replicates INTEGER NOT NULL DEFAULT 1 CHECK (expected_replicates >= 1),
  default_plated_volume_ml DOUBLE PRECISION NOT NULL DEFAULT 0.1 CHECK (default_plated_volume_ml > 0),
  default_dilution_fraction DOUBLE PRECISION NOT NULL DEFAULT 0.001 CHECK (default_dilution_fraction > 0 AND default_dilution_fraction <= 1),
  incubation_conditions TEXT NOT NULL DEFAULT 'BHI agar, 37 C for 48 hours',
  zero_colony_policy TEXT NOT NULL DEFAULT 'DETECTION_LIMIT'
    CHECK (zero_colony_policy IN ('UNSPECIFIED', 'EXCLUDE_POINT', 'DETECTION_LIMIT', 'FLOOR_ZERO')),
  aggregation_method TEXT NOT NULL DEFAULT 'ARITHMETIC_MEAN_LOG10'
    CHECK (aggregation_method IN ('ARITHMETIC_MEAN_LOG10', 'MEDIAN_LOG10')),
  hvisa_lower_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.90 CHECK (hvisa_lower_threshold > 0),
  visa_upper_threshold DOUBLE PRECISION NOT NULL DEFAULT 1.30 CHECK (visa_upper_threshold > hvisa_lower_threshold),
  interpretation_below_label TEXT NOT NULL,
  interpretation_hvisa_label TEXT NOT NULL,
  interpretation_above_label TEXT NOT NULL,
  disclaimer_text TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS protocol_threshold_history (
  id TEXT PRIMARY KEY,
  protocol_profile_id TEXT NOT NULL REFERENCES protocol_profiles(id) ON DELETE CASCADE,
  previous_version TEXT NOT NULL,
  new_version TEXT NOT NULL,
  change_reason TEXT NOT NULL CHECK (LENGTH(TRIM(change_reason)) >= 5),
  previous_hvisa_lower DOUBLE PRECISION NOT NULL,
  new_hvisa_lower DOUBLE PRECISION NOT NULL,
  previous_visa_upper DOUBLE PRECISION NOT NULL,
  new_visa_upper DOUBLE PRECISION NOT NULL,
  previous_zero_policy TEXT NOT NULL,
  new_zero_policy TEXT NOT NULL,
  previous_aggregation_method TEXT NOT NULL,
  new_aggregation_method TEXT NOT NULL,
  previous_snapshot_json JSONB NOT NULL,
  new_snapshot_json JSONB NOT NULL,
  changed_by TEXT NOT NULL,
  changed_by_role TEXT NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reference_strains (
  id TEXT PRIMARY KEY,
  strain_code TEXT NOT NULL,
  atcc_number TEXT NOT NULL,
  species TEXT NOT NULL,
  description TEXT NOT NULL,
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL UNIQUE,
  sample_id TEXT NOT NULL DEFAULT '',
  collection_location TEXT NOT NULL DEFAULT '',
  sample_type TEXT NOT NULL DEFAULT '',
  associated_facility TEXT NOT NULL DEFAULT '',
  responsible_person TEXT NOT NULL DEFAULT '',
  experiment_date TEXT NOT NULL,
  protocol_profile_id TEXT NOT NULL REFERENCES protocol_profiles(id) ON DELETE RESTRICT,
  reference_strain_id TEXT NOT NULL REFERENCES reference_strains(id) ON DELETE RESTRICT,
  analyst_id TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'VALIDATED', 'CALCULATED', 'CALCULATION_INVALIDATED', 'REVIEWED')),
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL DEFAULT '',
  last_uploaded_by TEXT,
  last_uploaded_at TIMESTAMPTZ,
  last_modified_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS isolates (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  strain_id TEXT NOT NULL,
  strain_role TEXT NOT NULL CHECK (strain_role IN ('REFERENCE_MU3', 'TEST')),
  display_label TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS observations (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  isolate_id TEXT NOT NULL REFERENCES isolates(id) ON DELETE CASCADE,
  strain_id TEXT NOT NULL,
  strain_role TEXT NOT NULL CHECK (strain_role IN ('REFERENCE_MU3', 'TEST')),
  vancomycin_concentration_mg_l DOUBLE PRECISION NOT NULL CHECK (vancomycin_concentration_mg_l >= 0),
  replicate_id TEXT NOT NULL,
  dilution_fraction DOUBLE PRECISION NOT NULL CHECK (dilution_fraction > 0 AND dilution_fraction <= 1),
  plated_volume_ml DOUBLE PRECISION NOT NULL CHECK (plated_volume_ml > 0),
  colony_count DOUBLE PRECISION NOT NULL CHECK (colony_count >= 0),
  data_origin TEXT NOT NULL,
  row_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS calculations (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  calculation_version TEXT NOT NULL,
  protocol_profile_id TEXT NOT NULL REFERENCES protocol_profiles(id) ON DELETE RESTRICT,
  protocol_version TEXT NOT NULL,
  protocol_snapshot_json JSONB NOT NULL,
  mu3_auc DOUBLE PRECISION,
  is_valid BOOLEAN NOT NULL DEFAULT TRUE,
  results_json JSONB NOT NULL,
  calculated_by TEXT NOT NULL,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS qa_flags (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  calculation_id TEXT REFERENCES calculations(id) ON DELETE SET NULL,
  severity TEXT NOT NULL CHECK (severity IN ('BLOCKING', 'WARNING', 'INFO')),
  code TEXT NOT NULL,
  message TEXT NOT NULL,
  resolution_hint TEXT NOT NULL,
  observation_id TEXT,
  row_reference TEXT,
  field_name TEXT,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_by TEXT,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  experiment_id TEXT NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  calculation_id TEXT REFERENCES calculations(id) ON DELETE SET NULL,
  reviewer_id TEXT NOT NULL,
  reviewer_role TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('COMMENT', 'MARKED_REVIEWED', 'RETURNED_FOR_CORRECTION')),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_history (
  id TEXT PRIMARY KEY,
  experiment_id TEXT REFERENCES experiments(id) ON DELETE SET NULL,
  actor_id TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  diff_json JSONB,
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tribal_clusters (
  id TEXT PRIMARY KEY,
  cluster_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  state_name TEXT NOT NULL,
  primary_language TEXT NOT NULL DEFAULT 'hi' CHECK (primary_language IN ('en', 'hi', 'mr')),
  connectivity_profile TEXT NOT NULL DEFAULT 'INTERMITTENT'
    CHECK (connectivity_profile IN ('OFFLINE_FIRST', 'INTERMITTENT', 'ONLINE')),
  referral_lab_name TEXT NOT NULL,
  active_chw_count INTEGER NOT NULL DEFAULT 1 CHECK (active_chw_count >= 1),
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS field_sample_dispatches (
  id TEXT PRIMARY KEY,
  sample_code TEXT NOT NULL UNIQUE,
  qr_token TEXT NOT NULL UNIQUE,
  sample_type TEXT NOT NULL DEFAULT '',
  cluster_id TEXT NOT NULL REFERENCES tribal_clusters(id) ON DELETE CASCADE,
  experiment_id TEXT REFERENCES experiments(id) ON DELETE SET NULL,
  village_name TEXT NOT NULL,
  chw_id TEXT NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL,
  cold_chain_method TEXT NOT NULL DEFAULT 'ICE_BOX_2_8C'
    CHECK (cold_chain_method IN ('ICE_BOX_2_8C', 'PORTABLE_INCUBATOR', 'AMBIENT_CARRIER')),
  transit_hours DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (transit_hours >= 0),
  cold_chain_intact BOOLEAN NOT NULL DEFAULT TRUE,
  cold_chain_evidence_type TEXT NOT NULL DEFAULT 'MANUAL_CONFIRMATION'
    CHECK (cold_chain_evidence_type IN ('MANUAL_CONFIRMATION', 'SENSOR_RECORDED', 'MISSING_EVIDENCE', 'TEMPERATURE_EXCURSION')),
  recorded_temperature_c DOUBLE PRECISION,
  sensor_device_id TEXT NOT NULL DEFAULT '',
  viability_alert TEXT NOT NULL DEFAULT 'OK'
    CHECK (viability_alert IN ('OK', 'DELAY_WARNING', 'COLD_CHAIN_BREACH')),
  status TEXT NOT NULL DEFAULT 'IN_TRANSIT'
    CHECK (status IN ('IN_TRANSIT', 'RECEIVED_AT_LAB', 'REPORT_RETURNED')),
  current_stage TEXT NOT NULL DEFAULT 'IN_TRANSIT'
    CHECK (current_stage IN (
      'SAMPLE_COLLECTED', 'REGISTERED_AT_PHC', 'PREPARED_FOR_DISPATCH', 'DISPATCHED',
      'IN_TRANSIT', 'RECEIVED_AT_LAB', 'SAMPLE_ACCEPTED', 'SAMPLE_REJECTED',
      'PROCESSING_STARTED', 'ANALYSIS_COMPLETED'
    )),
  notes TEXT NOT NULL DEFAULT '',
  synced_from_offline BOOLEAN NOT NULL DEFAULT FALSE,
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sample_journey_events (
  id TEXT PRIMARY KEY,
  dispatch_id TEXT NOT NULL REFERENCES field_sample_dispatches(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN (
    'SAMPLE_COLLECTED', 'REGISTERED_AT_PHC', 'PREPARED_FOR_DISPATCH', 'DISPATCHED',
    'IN_TRANSIT', 'RECEIVED_AT_LAB', 'SAMPLE_ACCEPTED', 'SAMPLE_REJECTED',
    'PROCESSING_STARTED', 'ANALYSIS_COMPLETED'
  )),
  occurred_at TIMESTAMPTZ NOT NULL,
  responsible_user TEXT NOT NULL,
  responsible_role TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  recorded_temperature_c DOUBLE PRECISION,
  cold_chain_evidence_type TEXT,
  sensor_device_id TEXT NOT NULL DEFAULT '',
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mobile_clinic_camps (
  id TEXT PRIMARY KEY,
  camp_code TEXT NOT NULL UNIQUE,
  cluster_id TEXT NOT NULL REFERENCES tribal_clusters(id) ON DELETE CASCADE,
  village_name TEXT NOT NULL,
  camp_date TEXT NOT NULL,
  services_summary TEXT NOT NULL,
  lead_chw_id TEXT NOT NULL,
  expected_households INTEGER NOT NULL DEFAULT 25 CHECK (expected_households >= 1),
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'ACTIVE', 'COMPLETED')),
  is_synthetic_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'LABORATORY_USER'
    CHECK (role IN ('ADMIN', 'ANALYST', 'REVIEWER', 'AUDITOR', 'PHC_COORDINATOR', 'ASHA_CHW', 'LABORATORY_USER')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  auth_method TEXT NOT NULL CHECK (auth_method IN ('PASSWORD', 'DEMO_ACCESS')),
  csrf_token TEXT NOT NULL DEFAULT '',
  is_demo_session BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS password_reset_otps (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  otp_salt TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  resend_count INTEGER NOT NULL DEFAULT 0 CHECK (resend_count >= 0),
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for query performance and uniqueness guarantees
CREATE UNIQUE INDEX IF NOT EXISTS idx_experiments_sample_id_unique
  ON experiments (LOWER(TRIM(sample_id)))
  WHERE TRIM(sample_id) <> '';

CREATE INDEX IF NOT EXISTS idx_observations_experiment ON observations (experiment_id, row_order);
CREATE INDEX IF NOT EXISTS idx_calculations_experiment ON calculations (experiment_id, calculated_at DESC);
CREATE INDEX IF NOT EXISTS idx_qa_flags_experiment ON qa_flags (experiment_id);
CREATE INDEX IF NOT EXISTS idx_reviews_experiment ON reviews (experiment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_experiment ON audit_history (experiment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_history (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_protocol_history ON protocol_threshold_history (protocol_profile_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_dispatches_cluster ON field_sample_dispatches (cluster_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dispatches_stage ON field_sample_dispatches (current_stage);
CREATE INDEX IF NOT EXISTS idx_journey_dispatch ON sample_journey_events (dispatch_id, occurred_at ASC);
CREATE INDEX IF NOT EXISTS idx_camps_cluster ON mobile_clinic_camps (cluster_id, camp_date ASC);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions (user_id, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_user ON password_reset_otps (user_id, created_at DESC);

COMMIT;
