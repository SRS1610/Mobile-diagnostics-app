import type { TenantScopedEntity } from './organization';

/**
 * A catalog entry describing a device SKU (e.g. "iPhone 13, 128GB, Blue").
 * DeviceModel is intentionally platform-global-ish but scoped per org so
 * organizations can maintain their own catalog/pricing without collisions.
 */
export interface DeviceModel extends TenantScopedEntity {
  manufacturer: string;
  modelName: string;
  modelNumber: string;
  releaseYear: number | null;
  /** Reference images/specs used to drive capture-pose guidance per model. */
  referenceImageUrls: string[];
  isActive: boolean;
}

/** A single physical unit intake for diagnostics — one IMEI/serial. */
export interface Device extends TenantScopedEntity {
  deviceModelId: string;
  serialNumber: string | null;
  imei: string | null;
  color: string | null;
  storageCapacityGb: number | null;
  /** Free-form intake notes captured by the technician at drop-off. */
  intakeNotes: string | null;
}

export interface DeviceWithModel extends Device {
  deviceModel: DeviceModel;
}
