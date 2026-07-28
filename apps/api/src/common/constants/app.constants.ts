export const API_GLOBAL_PREFIX = 'api/v1';

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Default confidence threshold below which an AI prediction requires human review. */
export const DEFAULT_LOW_CONFIDENCE_REVIEW_THRESHOLD = 0.75;

export const BULLMQ_QUEUES = {
  COSMETIC_INSPECTION: 'cosmetic-inspection',
  RETRAINING: 'retraining',
  REPORT_GENERATION: 'report-generation',
} as const;
