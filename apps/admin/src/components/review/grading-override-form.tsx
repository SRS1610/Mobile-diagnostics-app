'use client';

import { useState } from 'react';

import { cn } from '../../lib/utils';

const GRADE_OPTIONS = ['GRADE_A', 'GRADE_B', 'GRADE_C', 'GRADE_D', 'BROKEN'] as const;

export interface GradingOverrideFormProps {
  aiSuggestedGrade: string;
  aiConfidence: number;
  isSubmitting?: boolean;
  onApprove: () => void;
  onOverride: (finalGrade: string, reason: string) => void;
}

/**
 * Reviewer decision UI: approve the AI's suggested grade as-is, or pick a
 * different final grade and record why. Mirrors the decision shape
 * apps/mobile's ManualReviewScreen submits (decision/finalGrade/overrideReason).
 */
export function GradingOverrideForm({
  aiSuggestedGrade,
  aiConfidence,
  isSubmitting,
  onApprove,
  onOverride,
}: GradingOverrideFormProps) {
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <p className="text-sm text-muted-foreground">AI suggested grade</p>
        <p className="text-xl font-semibold">
          {aiSuggestedGrade}{' '}
          <span className="text-sm font-normal text-muted-foreground">
            ({Math.round(aiConfidence * 100)}% confidence)
          </span>
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm text-muted-foreground">Override grade (optional)</p>
        <div className="flex flex-wrap gap-2">
          {GRADE_OPTIONS.map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => setSelectedGrade(grade === selectedGrade ? null : grade)}
              className={cn(
                'rounded-full px-3 py-1.5 text-sm font-medium',
                grade === selectedGrade
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
            >
              {grade}
            </button>
          ))}
        </div>
      </div>

      {selectedGrade ? (
        <textarea
          className="w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder="Reason for override"
          rows={3}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      ) : null}

      <div className="flex gap-2">
        {selectedGrade ? (
          <button
            type="button"
            disabled={isSubmitting || !reason.trim()}
            onClick={() => onOverride(selectedGrade, reason)}
            className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground disabled:opacity-50"
          >
            Submit Override
          </button>
        ) : (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onApprove}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            Approve AI Grade
          </button>
        )}
      </div>
    </div>
  );
}
