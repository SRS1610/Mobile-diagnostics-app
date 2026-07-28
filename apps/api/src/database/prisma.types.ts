import type { Prisma } from '@prisma/client';

/**
 * Reusable Prisma payload types for the query shapes services actually use.
 * Keeping these centralized avoids re-declaring the same `include`/`select`
 * literal (and its inferred type) in every service that needs it.
 */

export const deviceWithModelInclude = {
  deviceModel: true,
} satisfies Prisma.DeviceInclude;

export type DeviceWithModel = Prisma.DeviceGetPayload<{ include: typeof deviceWithModelInclude }>;

export const sessionWithTestsInclude = {
  device: { include: deviceWithModelInclude },
  hardwareTests: true,
  buttonTests: true,
  sensorTests: true,
  connectivityTests: true,
} satisfies Prisma.DiagnosticSessionInclude;

export type SessionWithTests = Prisma.DiagnosticSessionGetPayload<{
  include: typeof sessionWithTestsInclude;
}>;

export const inspectionWithDefectsInclude = {
  detectedDefects: true,
  aiPrediction: true,
  captureSet: { include: { images: true } },
} satisfies Prisma.CosmeticInspectionInclude;

export type InspectionWithDefects = Prisma.CosmeticInspectionGetPayload<{
  include: typeof inspectionWithDefectsInclude;
}>;

export const gradingResultWithContextInclude = {
  aiPrediction: true,
  inspection: { include: inspectionWithDefectsInclude },
  reviewedByMembership: { include: { user: true } },
} satisfies Prisma.GradingResultInclude;

export type GradingResultWithContext = Prisma.GradingResultGetPayload<{
  include: typeof gradingResultWithContextInclude;
}>;

/** Utility alias for the interactive-transaction client passed into `$transaction((tx) => ...)`. */
export type PrismaTransactionClient = Prisma.TransactionClient;
