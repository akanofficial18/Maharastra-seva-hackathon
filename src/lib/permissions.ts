import type { DemoPersonaRole, UserRole } from '../types/hvisa.ts';

export interface RoleDefinition {
  role: UserRole;
  label: string;
  shortLabel: string;
  description: string;
}

export const ALL_USER_ROLES: UserRole[] = [
  'ADMIN',
  'ANALYST',
  'REVIEWER',
  'AUDITOR',
  'PHC_COORDINATOR',
  'ASHA_CHW',
  'LABORATORY_USER',
];

export const PUBLIC_REGISTRATION_ROLE: UserRole = 'LABORATORY_USER';

export const DEMO_PERSONA_ROLES: DemoPersonaRole[] = [
  'ANALYST',
  'REVIEWER',
  'AUDITOR',
  'PHC_COORDINATOR',
  'ASHA_CHW',
];

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  ADMIN: {
    role: 'ADMIN',
    label: 'System Administrator',
    shortLabel: 'Admin',
    description:
      'Manages user accounts, role assignments, account lockouts, protocol profiles, and audit log oversight without altering raw laboratory counts.',
  },
  ANALYST: {
    role: 'ANALYST',
    label: 'Lab Analyst',
    shortLabel: 'Analyst',
    description:
      'Creates experiments, enters or imports raw plate counts, runs validation and PAP-AUC calculations, and exports draft reports.',
  },
  REVIEWER: {
    role: 'REVIEWER',
    label: 'Reviewer / Microbiologist',
    shortLabel: 'Reviewer',
    description:
      'Reviews PAP-AUC calculations, inspects and acknowledges QA flags, configures protocol thresholds, approves or returns runs, and releases PHC status.',
  },
  AUDITOR: {
    role: 'AUDITOR',
    label: 'Quality Auditor',
    shortLabel: 'Auditor',
    description:
      'Read-only compliance access to experiment metadata, raw observations, calculation versions, global audit history, and exported reports.',
  },
  PHC_COORDINATOR: {
    role: 'PHC_COORDINATOR',
    label: 'PHC Coordinator',
    shortLabel: 'PHC Coord',
    description:
      'Registers rural/tribal PHC clusters, manages mobile outreach camps, coordinates cold-chain sample dispatches, and returns anonymized community updates.',
  },
  ASHA_CHW: {
    role: 'ASHA_CHW',
    label: 'ASHA / Community Health Worker',
    shortLabel: 'ASHA / CHW',
    description:
      'Logs anonymized field sample dispatches, uses offline queue sync, and accesses multilingual audio community health education cards.',
  },
  LABORATORY_USER: {
    role: 'LABORATORY_USER',
    label: 'Laboratory User (Standard)',
    shortLabel: 'Lab User',
    description:
      'Authenticated standard laboratory account with read-only access to experiments, PAP-AUC curves, and exported reports until assigned an elevated role by an Admin.',
  },
};

export function normalizeUserRole(raw: unknown): UserRole {
  const upper = String(raw ?? '').trim().toUpperCase();
  if (upper === 'LAB_ANALYST') return 'ANALYST';
  if (upper === 'REVIEWER_MICROBIOLOGIST') return 'REVIEWER';
  if ((ALL_USER_ROLES as string[]).includes(upper)) {
    return upper as UserRole;
  }
  return 'LABORATORY_USER';
}

export interface RolePermissions {
  canViewLabRecords: boolean;
  canViewOutreachRecords: boolean;
  canCreateExperiment: boolean;
  canEditExperimentMetadata: boolean;
  canEditObservations: boolean;
  canImportCsv: boolean;
  canRunValidationAndCalculation: boolean;
  canCreateProtocolProfile: boolean;
  canConfigureProtocolThresholds: boolean;
  canAcknowledgeQaFlags: boolean;
  canSubmitReview: boolean;
  canExportReport: boolean;
  canViewAuditHistory: boolean;
  canManageUsers: boolean;
  canManageFieldOutreach: boolean;
  canManageClustersAndCamps: boolean;
  canLogFieldDispatches: boolean;
  canUpdateDispatchStatus: boolean;
  canReturnCommunityReport: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case 'ADMIN':
      return {
        canViewLabRecords: true,
        canViewOutreachRecords: true,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: false,
        canCreateProtocolProfile: true,
        canConfigureProtocolThresholds: true,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: true,
        canViewAuditHistory: true,
        canManageUsers: true,
        canManageFieldOutreach: true,
        canManageClustersAndCamps: true,
        canLogFieldDispatches: false,
        canUpdateDispatchStatus: false,
        canReturnCommunityReport: false,
      };
    case 'ANALYST':
      return {
        canViewLabRecords: true,
        canViewOutreachRecords: true,
        canCreateExperiment: true,
        canEditExperimentMetadata: true,
        canEditObservations: true,
        canImportCsv: true,
        canRunValidationAndCalculation: true,
        canCreateProtocolProfile: false,
        canConfigureProtocolThresholds: false,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: true,
        canViewAuditHistory: false,
        canManageUsers: false,
        canManageFieldOutreach: true,
        canManageClustersAndCamps: false,
        canLogFieldDispatches: true,
        canUpdateDispatchStatus: true,
        canReturnCommunityReport: false,
      };
    case 'REVIEWER':
      return {
        canViewLabRecords: true,
        canViewOutreachRecords: true,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: true,
        canCreateProtocolProfile: true,
        canConfigureProtocolThresholds: true,
        canAcknowledgeQaFlags: true,
        canSubmitReview: true,
        canExportReport: true,
        canViewAuditHistory: true,
        canManageUsers: false,
        canManageFieldOutreach: true,
        canManageClustersAndCamps: false,
        canLogFieldDispatches: false,
        canUpdateDispatchStatus: true,
        canReturnCommunityReport: true,
      };
    case 'AUDITOR':
      return {
        canViewLabRecords: true,
        canViewOutreachRecords: true,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: false,
        canCreateProtocolProfile: false,
        canConfigureProtocolThresholds: false,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: true,
        canViewAuditHistory: true,
        canManageUsers: false,
        canManageFieldOutreach: false,
        canManageClustersAndCamps: false,
        canLogFieldDispatches: false,
        canUpdateDispatchStatus: false,
        canReturnCommunityReport: false,
      };
    case 'PHC_COORDINATOR':
      return {
        canViewLabRecords: false,
        canViewOutreachRecords: true,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: false,
        canCreateProtocolProfile: false,
        canConfigureProtocolThresholds: false,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: false,
        canViewAuditHistory: false,
        canManageUsers: false,
        canManageFieldOutreach: true,
        canManageClustersAndCamps: true,
        canLogFieldDispatches: true,
        canUpdateDispatchStatus: true,
        canReturnCommunityReport: true,
      };
    case 'ASHA_CHW':
      return {
        canViewLabRecords: false,
        canViewOutreachRecords: true,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: false,
        canCreateProtocolProfile: false,
        canConfigureProtocolThresholds: false,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: false,
        canViewAuditHistory: false,
        canManageUsers: false,
        canManageFieldOutreach: true,
        canManageClustersAndCamps: false,
        canLogFieldDispatches: true,
        canUpdateDispatchStatus: false,
        canReturnCommunityReport: false,
      };
    case 'LABORATORY_USER':
    default:
      return {
        canViewLabRecords: true,
        canViewOutreachRecords: false,
        canCreateExperiment: false,
        canEditExperimentMetadata: false,
        canEditObservations: false,
        canImportCsv: false,
        canRunValidationAndCalculation: false,
        canCreateProtocolProfile: false,
        canConfigureProtocolThresholds: false,
        canAcknowledgeQaFlags: false,
        canSubmitReview: false,
        canExportReport: true,
        canViewAuditHistory: false,
        canManageUsers: false,
        canManageFieldOutreach: false,
        canManageClustersAndCamps: false,
        canLogFieldDispatches: false,
        canUpdateDispatchStatus: false,
        canReturnCommunityReport: false,
      };
  }
}
