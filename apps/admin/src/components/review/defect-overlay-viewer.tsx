'use client';

import Image from 'next/image';

import { cn } from '../../lib/utils';

export interface OverlayDefect {
  id: string;
  defectType: string;
  severity: string;
  confidence: number;
  /** Normalized [x, y, width, height] in 0-1 image-relative coordinates. */
  boundingBox: [number, number, number, number];
  dismissedByReviewer: boolean;
}

interface DefectOverlayViewerProps {
  imageUrl: string;
  defects: OverlayDefect[];
  dismissedIds: Set<string>;
  onToggleDismiss: (defectId: string) => void;
}

const SEVERITY_COLOR: Record<string, string> = {
  MINOR: 'border-warning',
  MODERATE: 'border-warning',
  SEVERE: 'border-destructive',
  CRITICAL: 'border-destructive',
};

/**
 * Renders detected-defect bounding boxes over the source image so a
 * reviewer can visually judge each detection. Boxes are absolutely
 * positioned as percentages of the image container, since boundingBox
 * coordinates are already normalized 0-1 by the CV service.
 */
export function DefectOverlayViewer({
  imageUrl,
  defects,
  dismissedIds,
  onToggleDismiss,
}: DefectOverlayViewerProps) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-border"
      style={{ aspectRatio: '4 / 3' }}
    >
      {/* Storage endpoints (S3/MinIO) are configured per-deployment, so
          they aren't known ahead of time for next/image's remotePatterns
          allowlist — unoptimized skips that check while still using the
          same component for consistent layout/fill behavior. */}
      <Image
        src={imageUrl}
        alt="Cosmetic inspection capture"
        fill
        unoptimized
        className="object-contain"
      />

      {defects.map((defect) => {
        const [x, y, width, height] = defect.boundingBox;
        const isDismissed = dismissedIds.has(defect.id) || defect.dismissedByReviewer;

        return (
          <button
            key={defect.id}
            type="button"
            onClick={() => onToggleDismiss(defect.id)}
            className={cn(
              'absolute border-2 transition-opacity',
              SEVERITY_COLOR[defect.severity] ?? 'border-primary',
              isDismissed && 'opacity-30',
            )}
            style={{
              left: `${x * 100}%`,
              top: `${y * 100}%`,
              width: `${width * 100}%`,
              height: `${height * 100}%`,
            }}
            title={`${defect.defectType} (${defect.severity}) — ${Math.round(defect.confidence * 100)}% — click to ${isDismissed ? 'restore' : 'dismiss'}`}
          />
        );
      })}
    </div>
  );
}
