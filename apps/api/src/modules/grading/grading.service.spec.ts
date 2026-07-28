import { NotFoundException } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { GradingLevel, ReviewStatus } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

import { GradingService } from './grading.service';

type MockPrismaService = {
  gradingResult: {
    create: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };
};

function createMockPrisma(): MockPrismaService {
  return {
    gradingResult: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
}

describe('GradingService', () => {
  let service: GradingService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createMockPrisma();

    const module: TestingModule = await Test.createTestingModule({
      providers: [GradingService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(GradingService);
  });

  describe('createInitialResult', () => {
    it('auto-approves a high-confidence prediction (requiresReview: false)', async () => {
      prisma.gradingResult.create.mockResolvedValue({ id: 'grading_1' });

      await service.createInitialResult({
        organizationId: 'org_1',
        sessionId: 'session_1',
        inspectionId: 'inspection_1',
        aiPredictionId: 'prediction_1',
        aiSuggestedGrade: GradingLevel.GRADE_A,
        aiConfidence: 0.95,
        requiresReview: false,
      });

      expect(prisma.gradingResult.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            finalGrade: GradingLevel.GRADE_A,
            reviewStatus: ReviewStatus.APPROVED,
            wasOverridden: false,
          }),
        }),
      );
    });

    it('leaves a low-confidence prediction PENDING review', async () => {
      prisma.gradingResult.create.mockResolvedValue({ id: 'grading_2' });

      await service.createInitialResult({
        organizationId: 'org_1',
        sessionId: 'session_2',
        inspectionId: 'inspection_2',
        aiPredictionId: 'prediction_2',
        aiSuggestedGrade: GradingLevel.GRADE_C,
        aiConfidence: 0.4,
        requiresReview: true,
      });

      expect(prisma.gradingResult.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            reviewStatus: ReviewStatus.PENDING,
          }),
        }),
      );
    });
  });

  describe('approve', () => {
    it('throws NotFoundException when the grading result does not belong to the org', async () => {
      prisma.gradingResult.findFirst.mockResolvedValue(null);

      await expect(service.approve('org_1', 'grading_missing', 'membership_1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.gradingResult.update).not.toHaveBeenCalled();
    });

    it('records the reviewer and marks the result APPROVED without changing the grade', async () => {
      prisma.gradingResult.findFirst.mockResolvedValue({ id: 'grading_1' });
      prisma.gradingResult.update.mockResolvedValue({
        id: 'grading_1',
        reviewStatus: ReviewStatus.APPROVED,
      });

      await service.approve('org_1', 'grading_1', 'membership_1');

      expect(prisma.gradingResult.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'grading_1' },
          data: expect.objectContaining({
            reviewStatus: ReviewStatus.APPROVED,
            reviewedByMembershipId: 'membership_1',
          }),
        }),
      );
    });
  });

  describe('override', () => {
    it('sets wasOverridden and stamps the reviewer-provided final grade', async () => {
      prisma.gradingResult.findFirst.mockResolvedValue({ id: 'grading_1' });
      prisma.gradingResult.update.mockResolvedValue({ id: 'grading_1' });

      await service.override('org_1', 'grading_1', 'membership_1', {
        finalGrade: GradingLevel.GRADE_D,
        overrideReason: 'Visible crack the model missed',
      });

      expect(prisma.gradingResult.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            finalGrade: GradingLevel.GRADE_D,
            overrideReason: 'Visible crack the model missed',
            wasOverridden: true,
            reviewStatus: ReviewStatus.OVERRIDDEN,
          }),
        }),
      );
    });
  });
});
