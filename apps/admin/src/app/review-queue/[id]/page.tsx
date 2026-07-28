'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { use, useState } from 'react';

import { DefectOverlayViewer } from '../../../components/review/defect-overlay-viewer';
import { GradingOverrideForm } from '../../../components/review/grading-override-form';
import { api, getStoredOrganizationId } from '../../../lib/api';

export default function ReviewInspectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const organizationId = getStoredOrganizationId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const inspectionQuery = useQuery({
    queryKey: ['inspection', organizationId, id],
    queryFn: () => api.cosmeticInspections.getById(organizationId!, id),
    enabled: Boolean(organizationId),
  });

  const reviewMutation = useMutation({
    mutationFn: (input: {
      decision: 'APPROVE' | 'OVERRIDE';
      finalGrade?: string;
      overrideReason?: string;
    }) =>
      api.cosmeticInspections.review(organizationId!, id, {
        ...input,
        dismissedDefectIds: [...dismissed],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['review-queue', organizationId] });
      router.push('/review-queue');
    },
  });

  function toggleDismiss(defectId: string) {
    setDismissed((prev) => {
      const next = new Set(prev);
      if (next.has(defectId)) next.delete(defectId);
      else next.add(defectId);
      return next;
    });
  }

  const inspection = inspectionQuery.data;
  if (!inspection) {
    return <p className="text-muted-foreground">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Cosmetic Inspection Review</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {inspection.captureSet.images.map((image) => (
            <DefectOverlayViewer
              key={image.id}
              imageUrl={image.url}
              dismissedIds={dismissed}
              onToggleDismiss={toggleDismiss}
              defects={inspection.detectedDefects
                .filter((defect) => defect.imageId === image.id)
                .map((defect) => ({
                  id: defect.id,
                  defectType: defect.defectType,
                  severity: defect.severity,
                  confidence: defect.confidence,
                  boundingBox: defect.boundingBox,
                  dismissedByReviewer: defect.dismissedByReviewer,
                }))}
            />
          ))}
        </div>

        {inspection.aiPrediction ? (
          <GradingOverrideForm
            aiSuggestedGrade={inspection.aiPrediction.suggestedGrade}
            aiConfidence={inspection.aiPrediction.confidence}
            isSubmitting={reviewMutation.isPending}
            onApprove={() => reviewMutation.mutate({ decision: 'APPROVE' })}
            onOverride={(finalGrade, reason) =>
              reviewMutation.mutate({ decision: 'OVERRIDE', finalGrade, overrideReason: reason })
            }
          />
        ) : (
          <p className="text-muted-foreground">This inspection has no AI prediction yet.</p>
        )}
      </div>
    </div>
  );
}
