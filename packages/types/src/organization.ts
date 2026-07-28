import type { MembershipStatus, Role } from './enums';

/** Fields present on every entity in the system. */
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Fields present on every entity that belongs to a single organization
 * (i.e. everything except platform-global tables like ModelVersion).
 * Enforced at the query layer by the tenant guard (apps/api common/guards).
 */
export interface TenantScopedEntity extends BaseEntity {
  organizationId: string;
}

export interface Organization extends BaseEntity {
  name: string;
  slug: string;
  isActive: boolean;
}

/** Per-tenant configuration knobs — grading thresholds, feature flags, etc. */
export interface OrganizationSettings {
  organizationId: string;
  /** Minimum AI confidence (0-1) below which a prediction requires human review. */
  lowConfidenceReviewThreshold: number;
  /** Whether a reviewer must approve every session before report finalization. */
  requireReviewBeforeFinalization: boolean;
  defaultGradingRulesetVersion: string;
  updatedAt: string;
}

export interface Membership extends BaseEntity {
  organizationId: string;
  userId: string;
  role: Role;
  status: MembershipStatus;
  invitedEmail: string | null;
  invitedAt: string | null;
  joinedAt: string | null;
}

export interface User extends BaseEntity {
  email: string;
  fullName: string;
  isActive: boolean;
}
