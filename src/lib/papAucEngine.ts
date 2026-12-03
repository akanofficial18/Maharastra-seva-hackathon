import type {
  AggregationMethod,
  CalculationResultPayload,
  CurveConcentrationPoint,
  CurveReplicatePoint,
  ExperimentStatus,
  InterpretationBand,
  Observation,
  ObservationDerived,
  ProtocolProfile,
  QaSeverity,
  ReferenceStrain,
  StrainProfileResult,
  StrainRole,
  TrapezoidalSegment,
  ZeroColonyPolicy,
} from '../types/hvisa.ts';

export const CALCULATION_ENGINE_VERSION = '1.0.0-trapezoidal';

export interface ExperimentMetadataForQa {
  sampleId?: string;
  collectionLocation?: string;
  sampleType?: string;
  associatedFacility?: string;
  responsiblePerson?: string;
}

export interface ValidationContext {
  experimentStatus?: ExperimentStatus;
  expectedRunId?: string;
  referenceStrain?: ReferenceStrain | null;
  experimentMetadata?: ExperimentMetadataForQa;
}

export interface ReferenceIdentityValidationResult {
  valid: boolean;
  isCanonicalMu3: boolean;
  strainId: string | null;
  strainCode: string | null;
  atccNumber: string | null;
  species: string | null;
  reason: string | null;
}

export function validateReferenceStrainIdentity(
  referenceStrain: ReferenceStrain | null | undefined
): ReferenceIdentityValidationResult {
  if (!referenceStrain || !referenceStrain.id?.trim()) {
    return {
      valid: false,
      isCanonicalMu3: false,
      strainId: null,
      strainCode: null,
      atccNumber: null,
      species: null,
      reason:
        'Experiment is missing a selected reference strain record. Select a verified Mu3 (ATCC 700698) reference control before running PAP-AUC calculations.',
    };
  }

  const strainCode = String(referenceStrain.strainCode || '').trim();
  const atccNumber = String(referenceStrain.atccNumber || '').trim();
  const species = String(referenceStrain.species || '').trim();
  const normalizedAtcc = atccNumber.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const normalizedCode = strainCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  const normalizedSpecies = species.toLowerCase();

  const hasAtcc700698 = normalizedAtcc === 'ATCC700698' || normalizedAtcc === '700698';
  const hasMu3Code = normalizedCode.includes('MU3');
  const speciesCompatible =
    normalizedSpecies === '' ||
    normalizedSpecies.includes('staphylococcus aureus') ||
    normalizedSpecies.includes('s. aureus');

  if (!strainCode || !atccNumber) {
    return {
      valid: false,
      isCanonicalMu3: false,
      strainId: referenceStrain.id,
      strainCode: strainCode || null,
      atccNumber: atccNumber || null,
      species: species || null,
      reason: `Selected reference strain "${referenceStrain.id}" is missing a strain code or ATCC identifier.`,
    };
  }

  if (!hasAtcc700698 || !hasMu3Code || !speciesCompatible) {
    return {
      valid: false,
      isCanonicalMu3: false,
      strainId: referenceStrain.id,
      strainCode,
      atccNumber,
      species: species || null,
      reason: `Selected reference strain "${strainCode}" (${atccNumber}${species ? `, ${species}` : ''}) is not validated as Staphylococcus aureus Mu3 (ATCC 700698). PAP-AUC ratio comparisons require a verified same-run Mu3 (ATCC 700698) control.`,
    };
  }

  return {
    valid: true,
    isCanonicalMu3: true,
    strainId: referenceStrain.id,
    strainCode,
    atccNumber,
    species: species || 'Staphylococcus aureus',
    reason: null,
  };
}

function normalizeValidationContext(
  statusOrContext?: ExperimentStatus | ValidationContext
): ValidationContext {
  if (!statusOrContext) return {};
  if (typeof statusOrContext === 'string') {
    return { experimentStatus: statusOrContext };
  }
  return statusOrContext;
}

export interface QaFlagDraft {
  severity: QaSeverity;
  code: string;
  message: string;
  resolutionHint: string;
  observationId: string | null;
  rowReference: string | null;
  fieldName: string | null;
}

export interface CsvParseResult {
  rows: Array<{
    runId: string;
    strainId: string;
    strainRole: StrainRole;
    vancomycinConcentrationMgL: number;
    replicateId: string;
    dilutionFraction: number;
    platedVolumeMl: number;
    colonyCount: number;
    dataOrigin: string;
  }>;
  errors: string[];
}

export function roundTo(value: number, decimals = 6): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeObservationMetrics(
  obs: Pick<
    Observation,
    | 'id'
    | 'strainId'
    | 'strainRole'
    | 'vancomycinConcentrationMgL'
    | 'replicateId'
    | 'colonyCount'
    | 'dilutionFraction'
    | 'platedVolumeMl'
  >,
  zeroPolicy: ZeroColonyPolicy
): ObservationDerived {
  const validInputs =
    Number.isFinite(obs.vancomycinConcentrationMgL) &&
    obs.vancomycinConcentrationMgL >= 0 &&
    Number.isFinite(obs.platedVolumeMl) &&
    obs.platedVolumeMl > 0 &&
    Number.isFinite(obs.dilutionFraction) &&
    obs.dilutionFraction > 0 &&
    obs.dilutionFraction <= 1 &&
    Number.isFinite(obs.colonyCount) &&
    Number.isInteger(obs.colonyCount) &&
    obs.colonyCount >= 0;

  if (!validInputs) {
    return {
      observationId: obs.id,
      strainId: obs.strainId,
      strainRole: obs.strainRole,
      concentrationMgL: obs.vancomycinConcentrationMgL,
      replicateId: obs.replicateId,
      colonyCount: obs.colonyCount,
      dilutionFraction: obs.dilutionFraction,
      platedVolumeMl: obs.platedVolumeMl,
      cfuPerMl: null,
      log10CfuPerMl: null,
      isZeroCensored: false,
      effectiveLog10ForCurve: null,
      handlingNote: 'Invalid raw numeric input; requires correction before calculation.',
      isValidInput: false,
    };
  }

  const denominator = obs.platedVolumeMl * obs.dilutionFraction;
  const cfuPerMl = obs.colonyCount / denominator;

  if (obs.colonyCount === 0) {
    const detectionLimitCfu = 1 / denominator;
    const detectionLimitLog10 = Math.log10(detectionLimitCfu);
    let effectiveLog10ForCurve: number | null = null;
    let handlingNote = 'Zero colonies: censored below detection limit (log10(0) undefined).';

    if (zeroPolicy === 'DETECTION_LIMIT') {
      effectiveLog10ForCurve = roundTo(detectionLimitLog10, 6);
      handlingNote = `Zero colonies preserved; curve uses protocol detection limit floor log10(1 / (${obs.platedVolumeMl} * ${obs.dilutionFraction})) = ${effectiveLog10ForCurve.toFixed(3)}.`;
    } else if (zeroPolicy === 'FLOOR_ZERO') {
      effectiveLog10ForCurve = 0;
      handlingNote = 'Zero colonies preserved; curve uses protocol 0.000 log10 baseline.';
    } else if (zeroPolicy === 'EXCLUDE_POINT') {
      effectiveLog10ForCurve = null;
      handlingNote = 'Zero colonies preserved; point excluded from curve integration per protocol.';
    } else {
      effectiveLog10ForCurve = null;
      handlingNote = 'Zero colonies preserved; protocol zero-colony handling is unspecified (blocking).';
    }

    return {
      observationId: obs.id,
      strainId: obs.strainId,
      strainRole: obs.strainRole,
      concentrationMgL: obs.vancomycinConcentrationMgL,
      replicateId: obs.replicateId,
      colonyCount: obs.colonyCount,
      dilutionFraction: obs.dilutionFraction,
      platedVolumeMl: obs.platedVolumeMl,
      cfuPerMl: 0,
      log10CfuPerMl: null,
      isZeroCensored: true,
      effectiveLog10ForCurve,
      handlingNote,
      isValidInput: true,
    };
  }

  const log10CfuPerMl = roundTo(Math.log10(cfuPerMl), 6);
  return {
    observationId: obs.id,
    strainId: obs.strainId,
    strainRole: obs.strainRole,
    concentrationMgL: obs.vancomycinConcentrationMgL,
    replicateId: obs.replicateId,
    colonyCount: obs.colonyCount,
    dilutionFraction: obs.dilutionFraction,
    platedVolumeMl: obs.platedVolumeMl,
    cfuPerMl: roundTo(cfuPerMl, 4),
    log10CfuPerMl,
    isZeroCensored: false,
    effectiveLog10ForCurve: log10CfuPerMl,
    handlingNote: 'Standard viable count calculation.',
    isValidInput: true,
  };
}

export function aggregateValues(values: number[], method: AggregationMethod): number | null {
  if (values.length === 0) return null;
  if (method === 'MEDIAN_LOG10') {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    return roundTo(median, 6);
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  return roundTo(sum / values.length, 6);
}

export function calculateTrapezoidalAuc(
  points: Array<{ x: number; y: number }>
): { auc: number | null; segments: TrapezoidalSegment[] } {
  if (points.length < 2) {
    return { auc: null, segments: [] };
  }

  const sorted = [...points].sort((a, b) => a.x - b.x);
  const segments: TrapezoidalSegment[] = [];
  let total = 0;

  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    const deltaX = p1.x - p0.x;
    if (deltaX <= 0) {
      continue;
    }
    const meanY = (p0.y + p1.y) / 2;
    const segmentArea = meanY * deltaX;
    segments.push({
      x0: p0.x,
      x1: p1.x,
      y0: roundTo(p0.y, 4),
      y1: roundTo(p1.y, 4),
      deltaX: roundTo(deltaX, 4),
      meanY: roundTo(meanY, 4),
      segmentArea: roundTo(segmentArea, 6),
    });
    total += segmentArea;
  }

  if (segments.length === 0) {
    return { auc: null, segments: [] };
  }

  return {
    auc: roundTo(total, 4),
    segments,
  };
}

export function classifyPapAucRatio(
  ratio: number | null,
  protocol: Pick<
    ProtocolProfile,
    | 'hvisaLowerThreshold'
    | 'visaUpperThreshold'
    | 'interpretationBelowLabel'
    | 'interpretationHvisaLabel'
    | 'interpretationAboveLabel'
  >
): { band: InterpretationBand; label: string; detail: string } {
  if (ratio === null || !Number.isFinite(ratio)) {
    return {
      band: 'NOT_CALCULATED',
      label: 'Ratio not computed',
      detail: 'Valid same-run Mu3 reference and test isolate AUCs are required.',
    };
  }

  if (ratio < protocol.hvisaLowerThreshold) {
    return {
      band: 'BELOW_THRESHOLD',
      label: protocol.interpretationBelowLabel,
      detail: `Ratio ${ratio.toFixed(3)} is below the configured lower boundary (< ${protocol.hvisaLowerThreshold.toFixed(2)}).`,
    };
  }

  if (ratio <= protocol.visaUpperThreshold) {
    return {
      band: 'COMPATIBLE_HVISA',
      label: protocol.interpretationHvisaLabel,
      detail: `Ratio ${ratio.toFixed(3)} falls within the configured hVISA range (${protocol.hvisaLowerThreshold.toFixed(2)} to ${protocol.visaUpperThreshold.toFixed(2)}).`,
    };
  }

  return {
    band: 'EXPERT_REVIEW_VISA_RANGE',
    label: protocol.interpretationAboveLabel,
    detail: `Ratio ${ratio.toFixed(3)} exceeds the configured upper boundary (> ${protocol.visaUpperThreshold.toFixed(2)}); flagged for expert microbiology review without conclusive labeling.`,
  };
}

export function validateExperimentObservations(
  observations: Observation[],
  protocol: ProtocolProfile,
  statusOrContext?: ExperimentStatus | ValidationContext
): QaFlagDraft[] {
  const ctx = normalizeValidationContext(statusOrContext);
  const experimentStatus = ctx.experimentStatus;
  const expectedRunId = ctx.expectedRunId;
  const referenceStrain = ctx.referenceStrain;
  const flags: QaFlagDraft[] = [];

  if (expectedRunId !== undefined) {
    const cleanRunId = expectedRunId.trim();
    if (!cleanRunId || !/^[A-Za-z0-9._-]{2,64}$/.test(cleanRunId)) {
      flags.push({
        severity: 'BLOCKING',
        code: 'INVALID_EXPERIMENT_ID',
        message: `Experiment Run ID "${expectedRunId}" is missing or contains invalid characters.`,
        resolutionHint:
          'Provide a valid alphanumeric experiment Run ID (2-64 characters: letters, numbers, dot, underscore, or dash).',
        observationId: null,
        rowReference: 'Run-level metadata',
        fieldName: 'run_id',
      });
    }
  }

  let refIdentityResult: ReferenceIdentityValidationResult | null = null;
  if (referenceStrain !== undefined) {
    refIdentityResult = validateReferenceStrainIdentity(referenceStrain);
    if (!refIdentityResult.valid) {
      flags.push({
        severity: 'BLOCKING',
        code: 'INVALID_REFERENCE_STRAIN_IDENTITY',
        message:
          refIdentityResult.reason ??
          'Selected reference strain is not a verified Mu3 (ATCC 700698) control.',
        resolutionHint:
          'Select the validated Staphylococcus aureus Mu3 (ATCC 700698) reference strain in Experiment Metadata before computing PAP-AUC ratios.',
        observationId: null,
        rowReference: 'Run-level metadata',
        fieldName: 'reference_strain_id',
      });
    }
  }

  if (ctx.experimentMetadata) {
    const missingMeta: string[] = [];
    if (!ctx.experimentMetadata.collectionLocation?.trim()) missingMeta.push('Collection location');
    if (!ctx.experimentMetadata.sampleType?.trim()) missingMeta.push('Sample type');
    if (!ctx.experimentMetadata.associatedFacility?.trim()) missingMeta.push('Associated PHC / laboratory');
    if (!ctx.experimentMetadata.responsiblePerson?.trim()) missingMeta.push('Responsible person');
    if (missingMeta.length > 0) {
      flags.push({
        severity: 'WARNING',
        code: 'INCOMPLETE_METADATA',
        message: `Incomplete experiment/sample metadata: missing ${missingMeta.join(', ')}.`,
        resolutionHint:
          'Open Experiment Metadata and complete collection location, sample type, associated PHC/laboratory, and responsible person before final QA sign-off.',
        observationId: null,
        rowReference: 'Run-level metadata',
        fieldName: 'metadata',
      });
    }
  }

  if (experimentStatus === 'CALCULATION_INVALIDATED') {
    flags.push({
      severity: 'WARNING',
      code: 'CALCULATION_STALE',
      message: 'Raw observations or protocol settings were modified after the last calculation.',
      resolutionHint: 'Re-run "Validate inputs" and "Calculate PAP-AUC" to produce an up-to-date analysis record.',
      observationId: null,
      rowReference: null,
      fieldName: null,
    });
  }

  if (observations.length === 0) {
    flags.push({
      severity: 'BLOCKING',
      code: 'NO_OBSERVATIONS',
      message: 'No observations entered for this experiment.',
      resolutionHint: 'Enter observation rows or import a CSV dataset containing Mu3 reference and test isolates.',
      observationId: null,
      rowReference: null,
      fieldName: null,
    });
    return flags;
  }

  const replicateKeys = new Map<string, number>();
  const refObservations: Observation[] = [];
  const testObservations: Observation[] = [];

  observations.forEach((obs, idx) => {
    const rowNum = idx + 1;
    const rowLabel = `Row ${rowNum} (${obs.strainId || 'Unassigned'} @ ${obs.vancomycinConcentrationMgL} mg/L, ${obs.replicateId || 'no rep'})`;

    if (!obs.strainId || obs.strainId.trim() === '') {
      flags.push({
        severity: 'BLOCKING',
        code: 'MISSING_STRAIN_ID',
        message: `${rowLabel}: Strain ID is required.`,
        resolutionHint: 'Provide a non-identifying strain identifier.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'strain_id',
      });
    }

    if (!obs.replicateId || obs.replicateId.trim() === '') {
      flags.push({
        severity: 'BLOCKING',
        code: 'MISSING_REPLICATE_ID',
        message: `${rowLabel}: Replicate ID is required.`,
        resolutionHint: 'Provide a replicate identifier such as R1, R2, or R3.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'replicate_id',
      });
    }

    if (!Number.isFinite(obs.vancomycinConcentrationMgL) || obs.vancomycinConcentrationMgL < 0) {
      flags.push({
        severity: 'BLOCKING',
        code: 'NEGATIVE_CONCENTRATION',
        message: `${rowLabel}: Vancomycin concentration cannot be negative.`,
        resolutionHint: 'Enter a concentration >= 0 mg/L.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'vancomycin_concentration_mg_L',
      });
    } else if (obs.vancomycinConcentrationMgL > 128) {
      flags.push({
        severity: 'WARNING',
        code: 'SUSPECT_CONCENTRATION_UNIT',
        message: `${rowLabel}: Vancomycin concentration (${obs.vancomycinConcentrationMgL} mg/L) exceeds 128 mg/L; verify units are mg/L (µg/mL) and not µg/L.`,
        resolutionHint: 'Standard PAP-AUC vancomycin series use mg/L (typically 0 to 16 mg/L). Convert µg/L values by dividing by 1000.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'vancomycin_concentration_mg_L',
      });
    }

    if (!Number.isFinite(obs.platedVolumeMl) || obs.platedVolumeMl <= 0) {
      flags.push({
        severity: 'BLOCKING',
        code: 'INVALID_PLATED_VOLUME',
        message: `${rowLabel}: Plated volume must be greater than 0 mL.`,
        resolutionHint: 'Enter a positive plated volume in mL (e.g. 0.1 for 100 µL).',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'plated_volume_ml',
      });
    } else if (obs.platedVolumeMl > 10) {
      flags.push({
        severity: 'BLOCKING',
        code: 'SUSPECT_PLATED_VOLUME_UNIT',
        message: `${rowLabel}: Plated volume (${obs.platedVolumeMl} mL) exceeds 10 mL; likely a microliter (µL) unit error.`,
        resolutionHint: 'Plated volume must be entered in milliliters (mL), not microliters (µL). For example, enter 0.1 for 100 µL or 0.05 for 50 µL.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'plated_volume_ml',
      });
    }

    if (
      !Number.isFinite(obs.dilutionFraction) ||
      obs.dilutionFraction <= 0 ||
      obs.dilutionFraction > 1
    ) {
      const unitHint =
        Number.isFinite(obs.dilutionFraction) && obs.dilutionFraction > 1
          ? ` Value ${obs.dilutionFraction} looks like a reciprocal dilution factor; enter the fractional dilution instead (e.g. ${roundTo(1 / obs.dilutionFraction, 8)} or 0.001 for 10^-3).`
          : '';
      flags.push({
        severity: 'BLOCKING',
        code: 'INVALID_DILUTION_FRACTION',
        message: `${rowLabel}: Dilution fraction (${obs.dilutionFraction}) must be within (0, 1].${unitHint}`,
        resolutionHint: 'Enter the actual plated fraction in (0, 1] (e.g. 0.001 for a 10^-3 dilution, 1 for undiluted).',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'dilution_fraction',
      });
    }

    if (!Number.isFinite(obs.colonyCount) || obs.colonyCount < 0) {
      flags.push({
        severity: 'BLOCKING',
        code: 'NEGATIVE_COLONY_COUNT',
        message: `${rowLabel}: Colony count cannot be negative.`,
        resolutionHint: 'Enter an integer colony count >= 0.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'colony_count',
      });
    } else if (!Number.isInteger(obs.colonyCount)) {
      flags.push({
        severity: 'BLOCKING',
        code: 'NON_INTEGER_COLONY_COUNT',
        message: `${rowLabel}: Colony count (${obs.colonyCount}) must be a whole integer.`,
        resolutionHint: 'Round or re-enter the exact observed colony count integer.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'colony_count',
      });
    } else if (obs.colonyCount === 0) {
      if (protocol.zeroColonyPolicy === 'UNSPECIFIED') {
        flags.push({
          severity: 'BLOCKING',
          code: 'ZERO_COLONY_UNSPECIFIED_POLICY',
          message: `${rowLabel}: Zero-colony observation requires protocol-defined handling before calculation.`,
          resolutionHint: 'Select a zero-colony handling rule in the active protocol profile (Exclude Point, Detection Limit Floor, or Zero Baseline).',
          observationId: obs.id,
          rowReference: `Row ${rowNum}`,
          fieldName: 'colony_count',
        });
      } else {
        flags.push({
          severity: 'WARNING',
          code: 'ZERO_COLONY_CENSORED',
          message: `${rowLabel}: Zero-colony point requires protocol-defined handling (raw count 0 preserved; active rule: ${protocol.zeroColonyPolicy}).`,
          resolutionHint: 'Verify that the protocol zero-colony rule aligns with laboratory SOP before finalizing review.',
          observationId: obs.id,
          rowReference: `Row ${rowNum}`,
          fieldName: 'colony_count',
        });
      }
    } else if (obs.colonyCount > 300) {
      flags.push({
        severity: 'WARNING',
        code: 'HIGH_COLONY_COUNT_CROWDING',
        message: `${rowLabel}: Colony count (${obs.colonyCount}) exceeds 300 CFU/plate and may be above reliable countable range.`,
        resolutionHint: 'Confirm plate count or check whether a higher dilution plate was intended.',
        observationId: obs.id,
        rowReference: `Row ${rowNum}`,
        fieldName: 'colony_count',
      });
    }

    const repKey = `${obs.strainId.trim().toUpperCase()}::${obs.strainRole}::${roundTo(obs.vancomycinConcentrationMgL, 4)}::${obs.replicateId.trim().toUpperCase()}`;
    const firstSeenRow = replicateKeys.get(repKey);
    if (firstSeenRow !== undefined) {
      flags.push({
        severity: 'BLOCKING',
        code: 'DUPLICATE_REPLICATE_KEY',
        message: `${rowLabel}: Duplicate observation record matches Row ${firstSeenRow} (same strain, role, concentration, and replicate ID).`,
        resolutionHint: `Assign distinct replicate IDs (e.g. R1, R2) or remove Row ${rowNum} or Row ${firstSeenRow}.`,
        observationId: obs.id,
        rowReference: `Row ${rowNum} (conflicts with Row ${firstSeenRow})`,
        fieldName: 'replicate_id',
      });
    } else {
      replicateKeys.set(repKey, rowNum);
    }

    if (obs.strainRole === 'REFERENCE_MU3') {
      refObservations.push(obs);
    } else {
      testObservations.push(obs);
    }
  });

  // Detect mixed run_id origin tags or mismatch with active experiment Run ID
  const runOriginTags = new Set(
    observations
      .map((o) => {
        const match = o.dataOrigin.match(/RUN_ORIGIN=([^;\s]+)/);
        return match ? match[1] : null;
      })
      .filter((v): v is string => v !== null)
  );
  if (runOriginTags.size > 1) {
    const firstMismatch = observations.find((o) => o.dataOrigin.includes('RUN_ORIGIN='));
    flags.push({
      severity: 'BLOCKING',
      code: 'INCOMPATIBLE_RUN_ORIGIN',
      message: `Observations originate from multiple experimental runs (${[...runOriginTags].join(', ')}). Mu3 reference and test isolates must come from the same experimental run.`,
      resolutionHint: 'Remove rows from other runs and import only observations belonging to this run.',
      observationId: firstMismatch?.id ?? null,
      rowReference: firstMismatch ? `${firstMismatch.strainId} (${firstMismatch.dataOrigin})` : null,
      fieldName: 'data_origin',
    });
  } else if (expectedRunId && runOriginTags.size === 1) {
    const [originTag] = [...runOriginTags];
    if (originTag.trim().toUpperCase() !== expectedRunId.trim().toUpperCase()) {
      const firstMismatch = observations.find((o) => o.dataOrigin.includes('RUN_ORIGIN='));
      flags.push({
        severity: 'BLOCKING',
        code: 'EXPERIMENT_RUN_ID_MISMATCH',
        message: `Imported observations carry Run ID "${originTag}", which does not match this experiment's Run ID "${expectedRunId}".`,
        resolutionHint: `Verify you imported the CSV for "${expectedRunId}" or update the experiment Run ID before calculation.`,
        observationId: firstMismatch?.id ?? null,
        rowReference: firstMismatch ? `${firstMismatch.strainId} (RUN_ORIGIN=${originTag})` : null,
        fieldName: 'data_origin',
      });
    }
  }

  // Check presence & identity consistency of same-run Mu3 reference and test isolates
  if (refObservations.length === 0) {
    flags.push({
      severity: 'BLOCKING',
      code: 'MISSING_MU3_REFERENCE',
      message: 'Missing same-run Mu3 (ATCC 700698) reference observations.',
      resolutionHint: 'Add REFERENCE_MU3 observations from the same experimental run before calculating PAP-AUC ratios.',
      observationId: null,
      rowReference: 'Run-level check',
      fieldName: 'strain_role',
    });
  } else {
    const distinctRefIds = Array.from(
      new Set(refObservations.map((o) => o.strainId.trim()).filter(Boolean))
    );
    if (distinctRefIds.length > 1) {
      flags.push({
        severity: 'BLOCKING',
        code: 'MULTIPLE_MU3_REFERENCES',
        message: `Multiple distinct REFERENCE_MU3 strain IDs found in one run (${distinctRefIds.join(', ')}). A single same-run Mu3 reference profile is required.`,
        resolutionHint: 'Use a single consistent Strain ID for all same-run Mu3 reference replicates, or split into separate runs.',
        observationId: refObservations[0]?.id ?? null,
        rowReference: 'Run-level check',
        fieldName: 'strain_id',
      });
    }

    const testStrainIdSet = new Set(
      testObservations.map((o) => o.strainId.trim().toUpperCase()).filter(Boolean)
    );
    for (const refId of distinctRefIds) {
      const upperRef = refId.toUpperCase();
      if (testStrainIdSet.has(upperRef)) {
        flags.push({
          severity: 'BLOCKING',
          code: 'REFERENCE_TEST_STRAIN_COLLISION',
          message: `Strain ID "${refId}" is labeled as both REFERENCE_MU3 and TEST in the same run. Reference and test isolates must have distinct strain identifiers.`,
          resolutionHint: 'Correct the strain_role or strain_id so Mu3 reference rows and test isolate rows are unambiguously separated.',
          observationId: refObservations[0]?.id ?? null,
          rowReference: `Strain ${refId}`,
          fieldName: 'strain_id',
        });
      }

      // Catch explicit conflicting ATCC/NCTC catalog numbers on REFERENCE_MU3 rows (e.g. ATCC 29213 instead of ATCC 700698)
      const otherCatalogMatch = upperRef.match(/\b(ATCC|NCTC)[\s_-]*([0-9]{4,7})\b/);
      if (otherCatalogMatch && otherCatalogMatch[2] !== '700698') {
        flags.push({
          severity: 'BLOCKING',
          code: 'REFERENCE_STRAIN_ID_CONFLICT',
          message: `Reference observation Strain ID "${refId}" specifies ${otherCatalogMatch[1]} ${otherCatalogMatch[2]} instead of Mu3 (ATCC 700698).`,
          resolutionHint: 'PAP-AUC ratios must use Staphylococcus aureus Mu3 (ATCC 700698) as the same-run reference denominator.',
          observationId: refObservations[0]?.id ?? null,
          rowReference: `Strain ${refId}`,
          fieldName: 'strain_id',
        });
      } else {
        const expectedCodeToken = refIdentityResult?.strainCode
          ? refIdentityResult.strainCode.replace(/[^A-Z0-9]/gi, '').toUpperCase()
          : 'MU3';
        const normalizedRefId = upperRef.replace(/[^A-Z0-9]/gi, '');
        const matchesMu3Token =
          normalizedRefId.includes('MU3') ||
          normalizedRefId.includes('700698') ||
          (expectedCodeToken.length > 0 && normalizedRefId.includes(expectedCodeToken));
        if (!matchesMu3Token) {
          flags.push({
            severity: 'WARNING',
            code: 'REFERENCE_STRAIN_ID_MISMATCH',
            message: `Reference observation Strain ID "${refId}" does not explicitly reference Mu3 or ATCC 700698${refIdentityResult?.strainCode ? ` (selected control: ${refIdentityResult.strainCode} / ${refIdentityResult.atccNumber})` : ''}.`,
            resolutionHint: 'Use a clear Mu3 control label (e.g. MU3-REF or MU3-ATCC700698) and confirm this curve came from the verified Mu3 control strain.',
            observationId: refObservations[0]?.id ?? null,
            rowReference: `Strain ${refId}`,
            fieldName: 'strain_id',
          });
        }
      }
    }
  }

  if (testObservations.length === 0) {
    flags.push({
      severity: 'BLOCKING',
      code: 'MISSING_TEST_ISOLATE',
      message: 'No TEST isolate observations found in this run.',
      resolutionHint: 'Add at least one TEST isolate profile to compare against the Mu3 reference.',
      observationId: null,
      rowReference: 'Run-level check',
      fieldName: 'strain_role',
    });
  }

  // Group by strain for grid, protocol parity, & replicate checks
  const strainMap = new Map<string, Observation[]>();
  const rowIndexById = new Map(observations.map((o, idx) => [o.id, idx + 1]));
  for (const obs of observations) {
    const key = `${obs.strainRole}::${obs.strainId}`;
    const list = strainMap.get(key) ?? [];
    list.push(obs);
    strainMap.set(key, list);
  }

  const refConcentrations = new Set(
    refObservations.map((o) => roundTo(o.vancomycinConcentrationMgL, 4))
  );
  const refPlatedVolumes = new Set(refObservations.map((o) => o.platedVolumeMl));

  // Check reference point sufficiency
  if (refObservations.length > 0) {
    const validRefPoints = refObservations.filter((o) => {
      const m = computeObservationMetrics(o, protocol.zeroColonyPolicy);
      return m.isValidInput && m.effectiveLog10ForCurve !== null;
    });
    const uniqueRefConc = new Set(validRefPoints.map((o) => o.vancomycinConcentrationMgL));
    if (uniqueRefConc.size < 2) {
      flags.push({
        severity: 'BLOCKING',
        code: 'INSUFFICIENT_MU3_POINTS',
        message: 'Mu3 reference profile has fewer than 2 valid concentration points for trapezoidal AUC integration.',
        resolutionHint: 'Provide valid colony counts at two or more vancomycin concentrations for REFERENCE_MU3.',
        observationId: refObservations[0]?.id ?? null,
        rowReference: refObservations[0]
          ? `Row ${rowIndexById.get(refObservations[0].id)} (${refObservations[0].strainId})`
          : null,
        fieldName: 'vancomycin_concentration_mg_L',
      });
    }
  }

  for (const [key, strainObs] of strainMap.entries()) {
    const [role, strainId] = key.split('::');
    const concSet = new Set(strainObs.map((o) => roundTo(o.vancomycinConcentrationMgL, 4)));
    const firstRowNum = rowIndexById.get(strainObs[0]?.id ?? '') ?? 1;

    // Check concentration grid parity & protocol compatibility with Mu3 reference
    if (role === 'TEST' && refConcentrations.size > 0) {
      const shared = [...concSet].filter((c) => refConcentrations.has(c));
      const missingFromTest = [...refConcentrations].filter((c) => !concSet.has(c));
      const extraInTest = [...concSet].filter((c) => !refConcentrations.has(c));

      if (shared.length < 2) {
        flags.push({
          severity: 'BLOCKING',
          code: 'INCOMPATIBLE_CONCENTRATION_GRIDS',
          message: `Test isolate ${strainId} and Mu3 reference share fewer than 2 concentration points (${shared.length} overlapping), indicating incompatible protocol grids.`,
          resolutionHint: 'Ensure test isolate and same-run Mu3 reference use matching vancomycin concentration points.',
          observationId: strainObs[0]?.id ?? null,
          rowReference: `Row ${firstRowNum} (${strainId})`,
          fieldName: 'vancomycin_concentration_mg_L',
        });
      } else if (missingFromTest.length > 0 || extraInTest.length > 0) {
        flags.push({
          severity: 'WARNING',
          code: 'CONCENTRATION_GRID_MISMATCH',
          message: `Test isolate ${strainId} concentration grid differs from same-run Mu3 reference (missing: ${missingFromTest.length > 0 ? missingFromTest.join(', ') + ' mg/L' : 'none'}; extra: ${extraInTest.length > 0 ? extraInTest.join(', ') + ' mg/L' : 'none'}).`,
          resolutionHint: 'Verify that test isolate and Mu3 reference share the same concentration series and protocol grid.',
          observationId: strainObs[0]?.id ?? null,
          rowReference: `Row ${firstRowNum} (${strainId})`,
          fieldName: 'vancomycin_concentration_mg_L',
        });
      }

      // Check plated volume compatibility between Test and Reference
      const testVolumes = new Set(strainObs.map((o) => o.platedVolumeMl));
      const incompatibleVols = [...testVolumes].filter((v) => !refPlatedVolumes.has(v));
      if (incompatibleVols.length > 0) {
        const mismatchObs = strainObs.find((o) => !refPlatedVolumes.has(o.platedVolumeMl)) ?? strainObs[0];
        const mRow = rowIndexById.get(mismatchObs.id) ?? firstRowNum;
        flags.push({
          severity: 'WARNING',
          code: 'TEST_REFERENCE_PROTOCOL_MISMATCH',
          message: `Row ${mRow} (${strainId}): Plated volume (${mismatchObs.platedVolumeMl} mL) differs from Mu3 reference (${[...refPlatedVolumes].join(', ')} mL), indicating potentially incompatible assay protocols.`,
          resolutionHint: 'Verify that test isolate and Mu3 reference followed the same SOP plated volume.',
          observationId: mismatchObs.id,
          rowReference: `Row ${mRow} (${strainId} @ ${mismatchObs.vancomycinConcentrationMgL} mg/L)`,
          fieldName: 'plated_volume_ml',
        });
      }
    }

    // Check against protocol grid
    if (protocol.concentrationGrid.length > 0) {
      const missingProtocolPoints = protocol.concentrationGrid.filter(
        (c) => !concSet.has(roundTo(c, 4))
      );
      if (missingProtocolPoints.length > 0) {
        flags.push({
          severity: 'WARNING',
          code: 'MISSING_PROTOCOL_CONCENTRATION',
          message: `Strain ${strainId} is missing protocol concentration point(s): ${missingProtocolPoints.join(', ')} mg/L (expected by ${protocol.name}).`,
          resolutionHint: 'Add missing concentration point(s) or switch to a matching protocol profile.',
          observationId: strainObs[0]?.id ?? null,
          rowReference: `Row ${firstRowNum} (${strainId})`,
          fieldName: 'vancomycin_concentration_mg_L',
        });
      }
    }

    // Check expected replicates per concentration and uneven replicate coverage across concentrations
    const countsByConc = new Map<number, number>();
    for (const o of strainObs) {
      const c = roundTo(o.vancomycinConcentrationMgL, 4);
      countsByConc.set(c, (countsByConc.get(c) ?? 0) + 1);
    }
    const maxObservedReps = Math.max(0, ...countsByConc.values());
    const minRequiredReps = Math.max(protocol.expectedReplicates, 1);
    for (const [conc, count] of countsByConc.entries()) {
      if (protocol.expectedReplicates > 1 && count < minRequiredReps) {
        const targetObs =
          strainObs.find((o) => roundTo(o.vancomycinConcentrationMgL, 4) === conc) ?? strainObs[0];
        const tRow = rowIndexById.get(targetObs.id) ?? firstRowNum;
        flags.push({
          severity: 'WARNING',
          code: 'MISSING_REPLICATES',
          message: `Row ${tRow} (${strainId} @ ${conc} mg/L): Only ${count} replicate(s) recorded; protocol requires ${protocol.expectedReplicates}.`,
          resolutionHint: 'Add missing replicate observations or adjust expected replicates in the protocol profile.',
          observationId: targetObs.id,
          rowReference: `Row ${tRow} (${strainId} @ ${conc} mg/L)`,
          fieldName: 'replicate_id',
        });
      } else if (protocol.expectedReplicates <= 1 && maxObservedReps > 1 && count < maxObservedReps) {
        const targetObs =
          strainObs.find((o) => roundTo(o.vancomycinConcentrationMgL, 4) === conc) ?? strainObs[0];
        const tRow = rowIndexById.get(targetObs.id) ?? firstRowNum;
        flags.push({
          severity: 'WARNING',
          code: 'INCOMPLETE_REPLICATES',
          message: `Row ${tRow} (${strainId} @ ${conc} mg/L): Incomplete replicate series (${count} replicate vs ${maxObservedReps} at other concentrations).`,
          resolutionHint: 'Add the missing replicate plate count(s) or document why fewer replicates were plated at this concentration.',
          observationId: targetObs.id,
          rowReference: `Row ${tRow} (${strainId} @ ${conc} mg/L)`,
          fieldName: 'replicate_id',
        });
      }
    }

    // Check inconsistent plated volumes within a strain
    const volumes = new Set(strainObs.map((o) => o.platedVolumeMl));
    if (volumes.size > 1) {
      flags.push({
        severity: 'WARNING',
        code: 'INCONSISTENT_PLATED_VOLUME',
        message: `Strain ${strainId} uses multiple plated volumes (${[...volumes].join(', ')} mL) across rows.`,
        resolutionHint: 'Confirm that varying plated volumes were intentional and accurately entered.',
        observationId: strainObs[0]?.id ?? null,
        rowReference: `Row ${firstRowNum} (${strainId})`,
        fieldName: 'plated_volume_ml',
      });
    }

    // Check valid points per test strain
    if (role === 'TEST') {
      const validTestPoints = strainObs.filter((o) => {
        const m = computeObservationMetrics(o, protocol.zeroColonyPolicy);
        return m.isValidInput && m.effectiveLog10ForCurve !== null;
      });
      const uniqueTestConc = new Set(validTestPoints.map((o) => o.vancomycinConcentrationMgL));
      if (uniqueTestConc.size < 2) {
        flags.push({
          severity: 'BLOCKING',
          code: 'INSUFFICIENT_TEST_POINTS',
          message: `Test isolate ${strainId} has fewer than 2 valid concentration points for trapezoidal AUC.`,
          resolutionHint: 'Ensure at least 2 concentrations have valid observations.',
          observationId: strainObs[0]?.id ?? null,
          rowReference: `Row ${firstRowNum} (${strainId})`,
          fieldName: 'vancomycin_concentration_mg_L',
        });
      }
    }
  }

  flags.push({
    severity: 'INFO',
    code: 'PROTOCOL_RUN_CONTEXT',
    message: `Verify Mu3 reference and test isolates belong to the same run and protocol (${protocol.name} v${protocol.version}).`,
    resolutionHint: 'No action required unless comparing across runs, which is prohibited.',
    observationId: null,
    rowReference: 'Run-level metadata',
    fieldName: null,
  });

  return flags;
}

export type ValidationSignalLevel = 'RED' | 'AMBER' | 'GREEN';

export interface QaRuleCheckItem {
  id: string;
  label: string;
  level: ValidationSignalLevel;
  detail: string;
}

export interface ValidationStatusSummary {
  level: ValidationSignalLevel;
  label: string;
  blockingCount: number;
  warningCount: number;
  infoCount: number;
  checklist: QaRuleCheckItem[];
}

export function getValidationStatusSummary(
  flags: Array<Pick<QaFlagDraft, 'severity' | 'code' | 'message'>>,
  observationCount: number,
  experimentStatus?: ExperimentStatus
): ValidationStatusSummary {
  const blockingCount = flags.filter((f) => f.severity === 'BLOCKING').length;
  const warningCount = flags.filter((f) => f.severity === 'WARNING').length;
  const infoCount = flags.filter((f) => f.severity === 'INFO').length;

  const level: ValidationSignalLevel =
    blockingCount > 0 || observationCount === 0
      ? 'RED'
      : warningCount > 0 || experimentStatus === 'CALCULATION_INVALIDATED'
      ? 'AMBER'
      : 'GREEN';

  const label =
    level === 'RED'
      ? 'RED: Blocking error'
      : level === 'AMBER'
      ? 'AMBER: Warning requiring review'
      : 'GREEN: Validation complete';

  const statusForCodes = (codes: string[], passDetail: string): { level: ValidationSignalLevel; detail: string } => {
    const matched = flags.filter((f) => codes.includes(f.code));
    if (matched.some((f) => f.severity === 'BLOCKING')) {
      return { level: 'RED', detail: matched.find((f) => f.severity === 'BLOCKING')!.message };
    }
    if (matched.some((f) => f.severity === 'WARNING')) {
      return { level: 'AMBER', detail: matched.find((f) => f.severity === 'WARNING')!.message };
    }
    return { level: 'GREEN', detail: passDetail };
  };

  const checklist: QaRuleCheckItem[] = [
    {
      id: 'missing-ref',
      label: '1. Mu3 (ATCC 700698) reference identity & observations',
      ...statusForCodes(
        [
          'INVALID_REFERENCE_STRAIN_IDENTITY',
          'REFERENCE_STRAIN_ID_CONFLICT',
          'REFERENCE_TEST_STRAIN_COLLISION',
          'REFERENCE_STRAIN_ID_MISMATCH',
          'MISSING_MU3_REFERENCE',
          'INSUFFICIENT_MU3_POINTS',
          'MULTIPLE_MU3_REFERENCES',
          'NO_OBSERVATIONS',
        ],
        'Same-run Mu3 (ATCC 700698) reference identity and profile verified (>= 2 valid points).'
      ),
    },
    {
      id: 'missing-conc',
      label: '2. Concentration series complete',
      ...statusForCodes(
        ['CONCENTRATION_GRID_MISMATCH', 'MISSING_PROTOCOL_CONCENTRATION'],
        'All strains match protocol and Mu3 concentration points.'
      ),
    },
    {
      id: 'invalid-inputs',
      label: '3. Valid colony counts, dilutions, volumes & units',
      ...statusForCodes(
        [
          'MISSING_STRAIN_ID',
          'MISSING_REPLICATE_ID',
          'NEGATIVE_CONCENTRATION',
          'SUSPECT_CONCENTRATION_UNIT',
          'INVALID_PLATED_VOLUME',
          'SUSPECT_PLATED_VOLUME_UNIT',
          'INVALID_DILUTION_FRACTION',
          'NEGATIVE_COLONY_COUNT',
          'NON_INTEGER_COLONY_COUNT',
          'HIGH_COLONY_COUNT_CROWDING',
        ],
        'All counts are non-negative integers; dilutions in (0,1], volumes in mL, and concentrations in mg/L.'
      ),
    },
    {
      id: 'duplicates',
      label: '4. No duplicate observation records',
      ...statusForCodes(
        ['DUPLICATE_REPLICATE_KEY'],
        'All (strain, role, concentration, replicate) keys are unique.'
      ),
    },
    {
      id: 'protocol-compat',
      label: '5. Compatible test & reference protocols & Run ID',
      ...statusForCodes(
        [
          'INVALID_EXPERIMENT_ID',
          'EXPERIMENT_RUN_ID_MISMATCH',
          'INCOMPATIBLE_CONCENTRATION_GRIDS',
          'TEST_REFERENCE_PROTOCOL_MISMATCH',
          'INCONSISTENT_PLATED_VOLUME',
          'INCOMPATIBLE_RUN_ORIGIN',
        ],
        'Test and Mu3 reference share compatible grids, volumes, and experiment Run ID.'
      ),
    },
    {
      id: 'zero-colony',
      label: '6. Zero-colony protocol handling',
      ...statusForCodes(
        ['ZERO_COLONY_UNSPECIFIED_POLICY', 'ZERO_COLONY_CENSORED'],
        'No censored zero-colony observations present.'
      ),
    },
    {
      id: 'replicates',
      label: '7. Replicate completeness',
      ...statusForCodes(
        ['MISSING_REPLICATES', 'INCOMPLETE_REPLICATES'],
        'Replicate counts satisfy protocol expectations.'
      ),
    },
    {
      id: 'recalc',
      label: '8. Calculation synchronized with raw data',
      ...statusForCodes(
        ['CALCULATION_STALE'],
        experimentStatus === 'CALCULATED' || experimentStatus === 'REVIEWED'
          ? 'Latest calculation matches current raw observations.'
          : 'Ready for calculation or awaiting initial run.'
      ),
    },
    {
      id: 'metadata',
      label: '9. Experiment & sample metadata completeness',
      ...statusForCodes(
        ['INCOMPLETE_METADATA'],
        'Collection location, sample type, facility, and responsible person recorded.'
      ),
    },
  ];

  return {
    level,
    label,
    blockingCount,
    warningCount,
    infoCount,
    checklist,
  };
}

function buildStrainProfile(
  strainId: string,
  strainRole: StrainRole,
  strainObs: Observation[],
  derivedById: Map<string, ObservationDerived>,
  protocol: ProtocolProfile
): StrainProfileResult {
  const byConc = new Map<number, Observation[]>();
  for (const obs of strainObs) {
    const c = roundTo(obs.vancomycinConcentrationMgL, 4);
    const list = byConc.get(c) ?? [];
    list.push(obs);
    byConc.set(c, list);
  }

  const sortedConcs = [...byConc.keys()].sort((a, b) => a - b);
  const points: CurveConcentrationPoint[] = [];
  const validCurvePoints: Array<{ x: number; y: number }> = [];

  for (const conc of sortedConcs) {
    const group = byConc.get(conc) ?? [];
    const replicates: CurveReplicatePoint[] = [];
    const effectiveValues: number[] = [];
    let censoredCount = 0;

    for (const obs of group) {
      const d = derivedById.get(obs.id)!;
      replicates.push({
        observationId: obs.id,
        replicateId: obs.replicateId,
        colonyCount: obs.colonyCount,
        cfuPerMl: d.cfuPerMl,
        log10CfuPerMl: d.log10CfuPerMl,
        effectiveLog10: d.effectiveLog10ForCurve,
        isZeroCensored: d.isZeroCensored,
      });
      if (d.isZeroCensored) censoredCount++;
      if (d.isValidInput && d.effectiveLog10ForCurve !== null) {
        effectiveValues.push(d.effectiveLog10ForCurve);
      }
    }

    const aggregated = aggregateValues(effectiveValues, protocol.aggregationMethod);
    points.push({
      concentrationMgL: conc,
      aggregatedLog10CfuPerMl: aggregated,
      replicates,
      includedCount: effectiveValues.length,
      censoredCount,
    });

    if (aggregated !== null) {
      validCurvePoints.push({ x: conc, y: aggregated });
    }
  }

  const { auc, segments } = calculateTrapezoidalAuc(validCurvePoints);

  return {
    strainId,
    strainRole,
    points,
    validCurvePoints,
    segments,
    auc,
    papAucRatio: null,
    interpretationBand: 'NOT_CALCULATED',
    interpretationLabel: strainRole === 'REFERENCE_MU3' ? 'Reference Control (Mu3)' : 'Not calculated',
    interpretationDetail:
      strainRole === 'REFERENCE_MU3'
        ? 'Same-run Mu3 reference denominator for PAP-AUC ratios.'
        : 'Pending ratio calculation.',
    cannotComputeReason: auc === null ? 'Fewer than 2 valid concentration points.' : null,
  };
}

export function runPapAucAnalysis(
  observations: Observation[],
  protocol: ProtocolProfile,
  statusOrContext?: ExperimentStatus | ValidationContext
): {
  canCalculate: boolean;
  flags: QaFlagDraft[];
  payload: CalculationResultPayload | null;
} {
  const ctx = normalizeValidationContext(statusOrContext);
  const flags = validateExperimentObservations(observations, protocol, ctx);
  const hasBlocking = flags.some((f) => f.severity === 'BLOCKING');

  const derivedList = observations.map((obs) =>
    computeObservationMetrics(obs, protocol.zeroColonyPolicy)
  );
  const derivedById = new Map(derivedList.map((d) => [d.observationId, d]));

  if (hasBlocking) {
    return {
      canCalculate: false,
      flags,
      payload: null,
    };
  }

  const refObs = observations.filter((o) => o.strainRole === 'REFERENCE_MU3');
  const testObsByStrain = new Map<string, Observation[]>();
  for (const obs of observations) {
    if (obs.strainRole === 'TEST') {
      const list = testObsByStrain.get(obs.strainId) ?? [];
      list.push(obs);
      testObsByStrain.set(obs.strainId, list);
    }
  }

  const refStrainId = refObs[0]?.strainId ?? 'MU3-REF';
  const refIdentity =
    ctx.referenceStrain !== undefined
      ? validateReferenceStrainIdentity(ctx.referenceStrain)
      : null;

  const referenceProfile = buildStrainProfile(
    refStrainId,
    'REFERENCE_MU3',
    refObs,
    derivedById,
    protocol
  );

  const mu3Auc = referenceProfile.auc;
  const testProfiles: StrainProfileResult[] = [];

  for (const [strainId, strainObs] of testObsByStrain.entries()) {
    const profile = buildStrainProfile(strainId, 'TEST', strainObs, derivedById, protocol);
    if (mu3Auc === null || mu3Auc <= 0) {
      profile.papAucRatio = null;
      profile.interpretationBand = 'NOT_CALCULATED';
      profile.interpretationLabel = 'Ratio not computed';
      profile.cannotComputeReason = 'Same-run Mu3 reference AUC is missing or non-positive.';
    } else if (profile.auc === null) {
      profile.papAucRatio = null;
      profile.interpretationBand = 'NOT_CALCULATED';
      profile.interpretationLabel = 'Ratio not computed';
      profile.cannotComputeReason = 'Test isolate AUC could not be integrated.';
    } else {
      const ratio = roundTo(profile.auc / mu3Auc, 4);
      const classification = classifyPapAucRatio(ratio, protocol);
      profile.papAucRatio = ratio;
      profile.interpretationBand = classification.band;
      profile.interpretationLabel = classification.label;
      profile.interpretationDetail = classification.detail;
      profile.cannotComputeReason = null;
    }
    testProfiles.push(profile);
  }

  return {
    canCalculate: true,
    flags,
    payload: {
      calculationVersion: CALCULATION_ENGINE_VERSION,
      protocolProfileId: protocol.id,
      protocolName: protocol.name,
      protocolVersion: protocol.version,
      sourceCitation: protocol.sourceCitation,
      disclaimerText: protocol.disclaimerText,
      zeroColonyPolicy: protocol.zeroColonyPolicy,
      aggregationMethod: protocol.aggregationMethod,
      hvisaLowerThreshold: protocol.hvisaLowerThreshold,
      visaUpperThreshold: protocol.visaUpperThreshold,
      experimentRunId: ctx.expectedRunId ?? null,
      referenceStrainId: refIdentity?.strainId ?? ctx.referenceStrain?.id ?? null,
      referenceStrainCode: refIdentity?.strainCode ?? ctx.referenceStrain?.strainCode ?? null,
      referenceAtccNumber: refIdentity?.atccNumber ?? ctx.referenceStrain?.atccNumber ?? null,
      referenceSpecies: refIdentity?.species ?? ctx.referenceStrain?.species ?? null,
      referenceIdentityVerified: refIdentity ? refIdentity.valid : false,
      mu3StrainId: refStrainId,
      mu3Auc,
      referenceProfile,
      testProfiles,
      observationDerived: derivedList,
    },
  };
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseObservationsCsv(
  csvText: string,
  expectedRunId?: string
): CsvParseResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      errors: ['CSV must contain a header row and at least one observation row.'],
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const required = [
    'strain_id',
    'strain_role',
    'vancomycin_concentration_mg_l',
    'replicate_id',
    'dilution_fraction',
    'plated_volume_ml',
    'colony_count',
  ];

  // Detect duplicate CSV headers
  const seenHeaders = new Set<string>();
  const duplicateHeaders = new Set<string>();
  for (const h of headers) {
    if (!h) continue;
    if (seenHeaders.has(h)) duplicateHeaders.add(h);
    seenHeaders.add(h);
  }
  if (duplicateHeaders.size > 0) {
    return {
      rows: [],
      errors: [`Duplicate CSV column header(s) found: ${[...duplicateHeaders].join(', ')}`],
    };
  }

  // Detect common unit-mismatch column headers for clear user guidance
  const unitHints: string[] = [];
  if (headers.some((h) => h.includes('volume_ul') || h.includes('volume_µl') || h.includes('microliter'))) {
    unitHints.push('Use "plated_volume_ml" in milliliters (mL), not microliters (µL).');
  }
  if (headers.some((h) => h.includes('concentration_ug_l') || h.includes('concentration_ng'))) {
    unitHints.push('Use "vancomycin_concentration_mg_L" in mg/L (µg/mL).');
  }
  if (headers.some((h) => h === 'dilution_factor' || h === 'dilution_ratio')) {
    unitHints.push('Use "dilution_fraction" in (0, 1] (e.g. 0.001 for 10^-3), not a dilution factor.');
  }

  const missingHeaders = required.filter((col) => !headers.includes(col));
  if (missingHeaders.length > 0) {
    return {
      rows: [],
      errors: [
        `Missing required CSV columns: ${missingHeaders.join(', ')}`,
        ...unitHints,
      ],
    };
  }

  const idxOf = (col: string) => headers.indexOf(col);
  const rows: CsvParseResult['rows'] = [];
  const errors: string[] = [];

  const parseRequiredNumber = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  };

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    if (cells.length !== headers.length) {
      errors.push(
        `Line ${i + 1}: column count (${cells.length}) does not match header count (${headers.length}).`
      );
      continue;
    }

    const strainId = cells[idxOf('strain_id')].trim();
    const replicateId = cells[idxOf('replicate_id')].trim();
    if (!strainId) {
      errors.push(`Line ${i + 1}: strain_id cannot be blank.`);
      continue;
    }
    if (!replicateId) {
      errors.push(`Line ${i + 1}: replicate_id cannot be blank.`);
      continue;
    }

    const rawRole = cells[idxOf('strain_role')].trim().toUpperCase();
    let strainRole: StrainRole;
    if (rawRole === 'REFERENCE_MU3' || rawRole === 'REFERENCE' || rawRole === 'MU3') {
      strainRole = 'REFERENCE_MU3';
    } else if (rawRole === 'TEST') {
      strainRole = 'TEST';
    } else {
      errors.push(
        `Line ${i + 1}: unrecognized strain_role "${cells[idxOf('strain_role')]}". Expected "REFERENCE_MU3" or "TEST".`
      );
      continue;
    }

    const conc = parseRequiredNumber(cells[idxOf('vancomycin_concentration_mg_l')]);
    const dil = parseRequiredNumber(cells[idxOf('dilution_fraction')]);
    const vol = parseRequiredNumber(cells[idxOf('plated_volume_ml')]);
    const count = parseRequiredNumber(cells[idxOf('colony_count')]);

    if (conc === null || dil === null || vol === null || count === null) {
      errors.push(
        `Line ${i + 1}: one or more required numeric fields (concentration, dilution_fraction, plated_volume_ml, colony_count) is empty or non-numeric.`
      );
      continue;
    }

    const runIdIdx = idxOf('run_id');
    const originIdx = idxOf('data_origin');
    const rowRunId = runIdIdx >= 0 ? cells[runIdIdx].trim() : '';
    let dataOrigin =
      originIdx >= 0 && cells[originIdx].trim()
        ? cells[originIdx].trim()
        : 'IMPORTED_CSV';

    if (
      expectedRunId &&
      rowRunId &&
      rowRunId.toUpperCase() !== expectedRunId.trim().toUpperCase()
    ) {
      errors.push(
        `Line ${i + 1}: CSV run_id "${rowRunId}" does not match target experiment Run ID "${expectedRunId}".`
      );
      if (!dataOrigin.includes('RUN_ORIGIN=')) {
        dataOrigin = `${dataOrigin};RUN_ORIGIN=${rowRunId}`;
      }
    }

    rows.push({
      runId: rowRunId,
      strainId,
      strainRole,
      vancomycinConcentrationMgL: conc,
      replicateId,
      dilutionFraction: dil,
      platedVolumeMl: vol,
      colonyCount: count,
      dataOrigin,
    });
  }

  const distinctRunIds = new Set(rows.map((r) => r.runId).filter((r) => r.length > 0));
  if (distinctRunIds.size > 1) {
    for (const r of rows) {
      if (r.runId && !r.dataOrigin.includes('RUN_ORIGIN=')) {
        r.dataOrigin = `${r.dataOrigin};RUN_ORIGIN=${r.runId}`;
      }
    }
  }

  return { rows, errors };
}

export type CsvCanonicalField =
  | 'strain_id'
  | 'strain_role'
  | 'vancomycin_concentration_mg_l'
  | 'replicate_id'
  | 'dilution_fraction'
  | 'plated_volume_ml'
  | 'colony_count'
  | 'run_id'
  | 'data_origin';

export type CsvColumnMapping = Partial<Record<CsvCanonicalField, string>>;

export interface CsvInspectionResult {
  headers: string[];
  rawRows: string[][];
  suggestedMapping: CsvColumnMapping;
  structuralErrors: string[];
}

export interface CsvRowPreview {
  lineNumber: number;
  rawCells: string[];
  status: 'VALID' | 'WARNING' | 'ERROR';
  errors: string[];
  warnings: string[];
  parsedRow: CsvParseResult['rows'][number] | null;
}

export interface CsvValidationPreview {
  headers: string[];
  totalDataRows: number;
  validRowCount: number;
  warningRowCount: number;
  invalidRowCount: number;
  duplicateRowCount: number;
  headerErrors: string[];
  rowResults: CsvRowPreview[];
  validRows: CsvParseResult['rows'];
  canImport: boolean;
}

export const CSV_REQUIRED_FIELDS: CsvCanonicalField[] = [
  'strain_id',
  'strain_role',
  'vancomycin_concentration_mg_l',
  'replicate_id',
  'dilution_fraction',
  'plated_volume_ml',
  'colony_count',
];

const CSV_FIELD_ALIASES: Record<CsvCanonicalField, string[]> = {
  strain_id: ['strain_id', 'strain', 'isolate_id', 'isolate', 'sample_strain'],
  strain_role: ['strain_role', 'role', 'control_role', 'strain_type'],
  vancomycin_concentration_mg_l: [
    'vancomycin_concentration_mg_l',
    'vancomycin_mg_l',
    'concentration_mg_l',
    'conc_mg_l',
    'concentration',
    'conc',
  ],
  replicate_id: ['replicate_id', 'replicate', 'rep_id', 'rep'],
  dilution_fraction: ['dilution_fraction', 'dilution', 'dil_fraction'],
  plated_volume_ml: ['plated_volume_ml', 'volume_ml', 'plated_vol_ml', 'vol_ml'],
  colony_count: ['colony_count', 'colonies', 'cfu_count', 'count'],
  run_id: ['run_id', 'experiment_id', 'experiment_run_id'],
  data_origin: ['data_origin', 'origin', 'source'],
};

export function inspectCsvForImport(csvText: string): CsvInspectionResult {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      headers: [],
      rawRows: [],
      suggestedMapping: {},
      structuralErrors: ['CSV content is empty.'],
    };
  }

  const headers = parseCsvLine(lines[0]);
  const lowerHeaders = headers.map((h) => h.toLowerCase());
  const structuralErrors: string[] = [];

  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const h of lowerHeaders) {
    if (!h) continue;
    if (seen.has(h)) duplicates.add(h);
    seen.add(h);
  }
  if (duplicates.size > 0) {
    structuralErrors.push(`Duplicate CSV column header(s): ${[...duplicates].join(', ')}`);
  }
  if (lines.length < 2) {
    structuralErrors.push('CSV must include a header row and at least one observation data row.');
  }

  const suggestedMapping: CsvColumnMapping = {};
  (Object.keys(CSV_FIELD_ALIASES) as CsvCanonicalField[]).forEach((field) => {
    const aliases = CSV_FIELD_ALIASES[field];
    const matchIdx = lowerHeaders.findIndex((h) => aliases.includes(h));
    if (matchIdx >= 0) {
      suggestedMapping[field] = headers[matchIdx];
    }
  });

  const rawRows = lines.slice(1).map((line) => parseCsvLine(line));
  return {
    headers,
    rawRows,
    suggestedMapping,
    structuralErrors,
  };
}

export function validateCsvWithMapping(
  csvText: string,
  mapping: CsvColumnMapping,
  options: {
    expectedRunId?: string;
    existingKeys?: Set<string>;
  } = {}
): CsvValidationPreview {
  const inspection = inspectCsvForImport(csvText);
  const headerErrors: string[] = [...inspection.structuralErrors];
  const headers = inspection.headers;
  const headerIndexByName = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (!headerIndexByName.has(h)) {
      headerIndexByName.set(h, idx);
    }
  });

  // Check unit-mismatch headers
  const lowerHeaders = headers.map((h) => h.toLowerCase());
  if (lowerHeaders.some((h) => h.includes('volume_ul') || h.includes('volume_µl') || h.includes('microliter'))) {
    headerErrors.push(
      'Detected microliter volume column header (µL). Convert plated volume to milliliters (mL, e.g. 0.1 for 100 µL) before importing.'
    );
  }
  if (lowerHeaders.some((h) => h.includes('concentration_ug_l') || h.includes('concentration_ng'))) {
    headerErrors.push(
      'Detected µg/L or ng concentration header. Vancomycin concentration must be in mg/L (µg/mL).'
    );
  }
  if (lowerHeaders.some((h) => h === 'dilution_factor' || h === 'dilution_ratio')) {
    headerErrors.push(
      'Detected dilution_factor column header. Map or convert to fractional dilution in (0, 1] (e.g. 0.001 for 10^-3).'
    );
  }

  // Validate required column mappings and prevent mapping two fields to the same CSV column
  const usedCols = new Map<string, CsvCanonicalField>();
  for (const field of CSV_REQUIRED_FIELDS) {
    const colName = mapping[field];
    if (!colName || !headerIndexByName.has(colName)) {
      headerErrors.push(`Required field "${field}" is not mapped to a valid CSV column.`);
    } else if (usedCols.has(colName)) {
      headerErrors.push(
        `CSV column "${colName}" is mapped to both "${usedCols.get(colName)}" and "${field}".`
      );
    } else {
      usedCols.set(colName, field);
    }
  }

  const getCell = (cells: string[], field: CsvCanonicalField): string => {
    const colName = mapping[field];
    if (!colName) return '';
    const idx = headerIndexByName.get(colName);
    if (idx === undefined || idx >= cells.length) return '';
    return cells[idx].trim();
  };

  const parseReqNum = (raw: string): number | null => {
    if (raw === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  const seenKeys = new Map<string, number>();
  const rowResults: CsvRowPreview[] = [];
  const validRows: CsvParseResult['rows'] = [];
  let duplicateRowCount = 0;

  // Detect mixed run_id values across rows
  const allRunIds = new Set<string>();
  for (const cells of inspection.rawRows) {
    const rId = getCell(cells, 'run_id');
    if (rId) allRunIds.add(rId);
  }

  inspection.rawRows.forEach((cells, idx) => {
    const lineNumber = idx + 2;
    const rowErrors: string[] = [];
    const rowWarnings: string[] = [];

    if (cells.length !== headers.length) {
      rowErrors.push(
        `Column count (${cells.length}) does not match header count (${headers.length}).`
      );
    }

    const strainId = getCell(cells, 'strain_id');
    const rawRole = getCell(cells, 'strain_role');
    const replicateId = getCell(cells, 'replicate_id');
    const rawConc = getCell(cells, 'vancomycin_concentration_mg_l');
    const rawDil = getCell(cells, 'dilution_fraction');
    const rawVol = getCell(cells, 'plated_volume_ml');
    const rawCount = getCell(cells, 'colony_count');
    const rowRunId = getCell(cells, 'run_id');
    const rawOrigin = getCell(cells, 'data_origin');

    if (!strainId) rowErrors.push('Missing strain_id.');
    if (!replicateId) rowErrors.push('Missing replicate_id.');

    const upperRole = rawRole.toUpperCase();
    let strainRole: StrainRole | null = null;
    if (upperRole === 'REFERENCE_MU3' || upperRole === 'REFERENCE' || upperRole === 'MU3') {
      strainRole = 'REFERENCE_MU3';
    } else if (upperRole === 'TEST') {
      strainRole = 'TEST';
    } else {
      rowErrors.push(
        rawRole
          ? `Unrecognized strain_role "${rawRole}" (expected REFERENCE_MU3 or TEST).`
          : 'Missing strain_role.'
      );
    }

    const conc = parseReqNum(rawConc);
    if (conc === null) {
      rowErrors.push('Missing or non-numeric vancomycin concentration.');
    } else if (conc < 0) {
      rowErrors.push(`Negative concentration (${conc} mg/L).`);
    } else if (conc > 128) {
      rowWarnings.push(`Concentration (${conc} mg/L) exceeds 128 mg/L — verify mg/L units.`);
    }

    const dil = parseReqNum(rawDil);
    if (dil === null) {
      rowErrors.push('Missing or non-numeric dilution_fraction.');
    } else if (dil <= 0 || dil > 1) {
      rowErrors.push(
        `Invalid dilution_fraction (${dil}): must be in (0, 1]${dil > 1 ? ' (use fractional dilution, not factor)' : ''}.`
      );
    }

    const vol = parseReqNum(rawVol);
    if (vol === null) {
      rowErrors.push('Missing or non-numeric plated_volume_ml.');
    } else if (vol <= 0) {
      rowErrors.push(`Invalid plated_volume_ml (${vol}): must be > 0 mL.`);
    } else if (vol > 10) {
      rowErrors.push(
        `Plated volume (${vol} mL) exceeds 10 mL — likely microliters (µL) instead of mL.`
      );
    }

    const count = parseReqNum(rawCount);
    if (count === null) {
      rowErrors.push('Missing or non-numeric colony_count.');
    } else if (count < 0) {
      rowErrors.push(`Negative colony_count (${count}).`);
    } else if (!Number.isInteger(count)) {
      rowErrors.push(`Non-integer colony_count (${count}).`);
    } else if (count === 0) {
      rowWarnings.push('Zero-colony observation (will follow protocol zero-colony handling rule).');
    } else if (count > 300) {
      rowWarnings.push(`High colony count (${count} > 300 CFU/plate crowding warning).`);
    }

    if (
      options.expectedRunId &&
      rowRunId &&
      rowRunId.toUpperCase() !== options.expectedRunId.trim().toUpperCase()
    ) {
      rowErrors.push(
        `CSV run_id "${rowRunId}" does not match target experiment "${options.expectedRunId}".`
      );
    }
    if (allRunIds.size > 1 && rowRunId) {
      rowErrors.push(
        `CSV mixes multiple experimental Run IDs (${[...allRunIds].join(', ')}).`
      );
    }

    if (strainId && strainRole && conc !== null && replicateId) {
      const repKey = `${strainId.toUpperCase()}::${strainRole}::${roundTo(conc, 4)}::${replicateId.toUpperCase()}`;
      const prevLine = seenKeys.get(repKey);
      if (prevLine !== undefined) {
        duplicateRowCount += 1;
        rowErrors.push(`Duplicate record matching CSV line ${prevLine} (same strain, role, concentration, replicate).`);
      } else {
        seenKeys.set(repKey, lineNumber);
        if (options.existingKeys?.has(repKey)) {
          duplicateRowCount += 1;
          rowErrors.push('Duplicate record already exists in current experiment observations.');
        }
      }
    }

    let dataOrigin = rawOrigin || 'IMPORTED_CSV';
    if (rowRunId && allRunIds.size > 1 && !dataOrigin.includes('RUN_ORIGIN=')) {
      dataOrigin = `${dataOrigin};RUN_ORIGIN=${rowRunId}`;
    }

    const parsedRow =
      rowErrors.length === 0 &&
      strainRole !== null &&
      conc !== null &&
      dil !== null &&
      vol !== null &&
      count !== null
        ? {
            runId: rowRunId,
            strainId,
            strainRole,
            vancomycinConcentrationMgL: conc,
            replicateId,
            dilutionFraction: dil,
            platedVolumeMl: vol,
            colonyCount: count,
            dataOrigin,
          }
        : null;

    if (parsedRow) {
      validRows.push(parsedRow);
    }

    rowResults.push({
      lineNumber,
      rawCells: cells,
      status: rowErrors.length > 0 ? 'ERROR' : rowWarnings.length > 0 ? 'WARNING' : 'VALID',
      errors: rowErrors,
      warnings: rowWarnings,
      parsedRow,
    });
  });

  const invalidRowCount = rowResults.filter((r) => r.status === 'ERROR').length;
  const warningRowCount = rowResults.filter((r) => r.status === 'WARNING').length;
  const validRowCount = validRows.length;

  return {
    headers,
    totalDataRows: inspection.rawRows.length,
    validRowCount,
    warningRowCount,
    invalidRowCount,
    duplicateRowCount,
    headerErrors,
    rowResults,
    validRows,
    canImport: headerErrors.length === 0 && invalidRowCount === 0 && validRowCount > 0,
  };
}

export function sanitizeCsvCell(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // Neutralize spreadsheet formula injection on string values (preserve finite numeric literals)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) {
    const asNum = Number(s);
    if (!Number.isFinite(asNum)) {
      s = `'${s}`;
    }
  }
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeObservationsCsv(observations: Observation[], runId: string): string {
  const header =
    'run_id,strain_id,strain_role,vancomycin_concentration_mg_L,replicate_id,dilution_fraction,plated_volume_ml,colony_count,data_origin';
  const lines = observations.map((o) =>
    [
      runId,
      o.strainId,
      o.strainRole,
      o.vancomycinConcentrationMgL,
      o.replicateId,
      o.dilutionFraction,
      o.platedVolumeMl,
      o.colonyCount,
      o.dataOrigin,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [header, ...lines].join('\n');
}

function csvCell(v: string | number | boolean | null | undefined): string {
  return sanitizeCsvCell(v);
}

export function serializeDerivedObservationsCsv(
  observations: Observation[],
  derivedList: ObservationDerived[],
  context: {
    runId: string;
    protocolName: string;
    protocolVersion: string;
    zeroColonyPolicy: ZeroColonyPolicy;
    calculationVersion: string;
    calculatedAt: string;
    isSyntheticDemo: boolean;
  }
): string {
  const derivedById = new Map(derivedList.map((d) => [d.observationId, d]));
  const header = [
    'run_id',
    'data_classification',
    'protocol_name',
    'protocol_version',
    'zero_colony_policy',
    'calculation_version',
    'calculated_at',
    'strain_id',
    'strain_role',
    'vancomycin_concentration_mg_L',
    'replicate_id',
    'dilution_fraction',
    'plated_volume_ml',
    'colony_count',
    'cfu_per_ml',
    'log10_cfu_per_ml',
    'is_zero_censored',
    'effective_log10_for_curve',
    'handling_note',
    'data_origin',
  ].join(',');

  const lines = observations.map((o) => {
    const d = derivedById.get(o.id) ?? computeObservationMetrics(o, context.zeroColonyPolicy);
    return [
      context.runId,
      context.isSyntheticDemo ? 'SYNTHETIC_DEMO_NOT_REAL_LAB_DATA' : 'LABORATORY_RUN',
      context.protocolName,
      context.protocolVersion,
      context.zeroColonyPolicy,
      context.calculationVersion,
      context.calculatedAt,
      o.strainId,
      o.strainRole,
      o.vancomycinConcentrationMgL,
      o.replicateId,
      o.dilutionFraction,
      o.platedVolumeMl,
      o.colonyCount,
      d.cfuPerMl !== null ? d.cfuPerMl : '',
      d.log10CfuPerMl !== null ? d.log10CfuPerMl.toFixed(6) : 'UNDEFINED_LOG10_0',
      d.isZeroCensored ? 'YES' : 'NO',
      d.effectiveLog10ForCurve !== null ? d.effectiveLog10ForCurve.toFixed(6) : 'EXCLUDED',
      d.handlingNote,
      o.dataOrigin,
    ]
      .map(csvCell)
      .join(',');
  });

  return [header, ...lines].join('\n');
}

