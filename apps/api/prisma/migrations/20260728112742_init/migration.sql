-- CreateEnum
CREATE TYPE "RoleName" AS ENUM ('SUPER_ADMIN', 'ORG_ADMIN', 'REVIEWER', 'TECHNICIAN', 'VIEWER');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('INVITED', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('DRAFT', 'HARDWARE_TESTING', 'COSMETIC_CAPTURE', 'PENDING_REVIEW', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TestStatus" AS ENUM ('PENDING', 'RUNNING', 'PASSED', 'FAILED', 'SKIPPED', 'UNSUPPORTED');

-- CreateEnum
CREATE TYPE "TestExecutionMode" AS ENUM ('AUTOMATED', 'MANUAL', 'HYBRID');

-- CreateEnum
CREATE TYPE "HardwareTestKey" AS ENUM ('SCREEN_DISPLAY', 'TOUCHSCREEN_DIGITIZER', 'FRONT_CAMERA', 'REAR_CAMERA', 'SPEAKER', 'MICROPHONE', 'VIBRATION_MOTOR', 'BATTERY_HEALTH', 'CHARGING_PORT', 'FINGERPRINT_SENSOR', 'FACE_UNLOCK');

-- CreateEnum
CREATE TYPE "ButtonKey" AS ENUM ('POWER', 'VOLUME_UP', 'VOLUME_DOWN', 'HOME', 'MUTE_SWITCH', 'CAMERA_SHUTTER');

-- CreateEnum
CREATE TYPE "SensorKey" AS ENUM ('ACCELEROMETER', 'GYROSCOPE', 'PROXIMITY', 'AMBIENT_LIGHT', 'MAGNETOMETER', 'BAROMETER');

-- CreateEnum
CREATE TYPE "ConnectivityKey" AS ENUM ('WIFI', 'BLUETOOTH', 'CELLULAR', 'NFC', 'GPS', 'USB');

-- CreateEnum
CREATE TYPE "ImagePose" AS ENUM ('FRONT', 'BACK', 'TOP_EDGE', 'BOTTOM_EDGE', 'LEFT_EDGE', 'RIGHT_EDGE', 'SCREEN_CLOSEUP', 'CAMERA_MODULE_CLOSEUP', 'PORTS_CLOSEUP');

-- CreateEnum
CREATE TYPE "DefectType" AS ENUM ('CRACK', 'SCRATCH', 'DENT', 'CHIP', 'PAINT_WEAR', 'DISCOLORATION', 'HOUSING_DAMAGE', 'SCREEN_BURN_IN', 'DEAD_PIXEL', 'CORROSION', 'OTHER');

-- CreateEnum
CREATE TYPE "DefectSeverity" AS ENUM ('MINOR', 'MODERATE', 'SEVERE', 'CRITICAL');

-- CreateEnum
CREATE TYPE "GradingLevel" AS ENUM ('GRADE_A', 'GRADE_B', 'GRADE_C', 'GRADE_D', 'BROKEN');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'NEEDS_REVIEW');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'OVERRIDDEN');

-- CreateEnum
CREATE TYPE "ModelStage" AS ENUM ('TRAINING', 'STAGING', 'CANARY', 'PRODUCTION', 'DEPRECATED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "RetrainingJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('DRAFT', 'FINALIZED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'GRADE_OVERRIDE', 'REVIEW_APPROVE', 'REVIEW_REJECT', 'REPORT_FINALIZE', 'MODEL_PROMOTE', 'RETRAINING_TRIGGER');

-- CreateEnum
CREATE TYPE "CommentEntityType" AS ENUM ('DIAGNOSTIC_SESSION', 'COSMETIC_INSPECTION', 'GRADING_RESULT');

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_settings" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "lowConfidenceReviewThreshold" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
    "requireReviewBeforeFinalization" BOOLEAN NOT NULL DEFAULT true,
    "defaultGradingRulesetVersion" TEXT NOT NULL DEFAULT 'v1',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" "RoleName" NOT NULL,
    "description" TEXT,
    "permissions" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT,
    "roleId" TEXT NOT NULL,
    "status" "MembershipStatus" NOT NULL DEFAULT 'INVITED',
    "invitedEmail" TEXT,
    "invitedAt" TIMESTAMP(3),
    "joinedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_models" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "modelNumber" TEXT NOT NULL,
    "releaseYear" INTEGER,
    "referenceImageUrls" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "device_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "devices" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "deviceModelId" TEXT NOT NULL,
    "serialNumber" TEXT,
    "imei" TEXT,
    "color" TEXT,
    "storageCapacityGb" INTEGER,
    "intakeNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnostic_sessions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdByMembershipId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnostic_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hardware_test_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "testKey" "HardwareTestKey" NOT NULL,
    "executionMode" "TestExecutionMode" NOT NULL,
    "status" "TestStatus" NOT NULL DEFAULT 'PENDING',
    "measuredValue" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "operatorConfirmed" BOOLEAN,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hardware_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "button_test_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "testKey" "ButtonKey" NOT NULL,
    "executionMode" "TestExecutionMode" NOT NULL,
    "status" "TestStatus" NOT NULL DEFAULT 'PENDING',
    "pressCount" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "operatorConfirmed" BOOLEAN,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "button_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor_test_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "testKey" "SensorKey" NOT NULL,
    "executionMode" "TestExecutionMode" NOT NULL,
    "status" "TestStatus" NOT NULL DEFAULT 'PENDING',
    "measuredValue" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "operatorConfirmed" BOOLEAN,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sensor_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connectivity_test_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "testKey" "ConnectivityKey" NOT NULL,
    "executionMode" "TestExecutionMode" NOT NULL,
    "status" "TestStatus" NOT NULL DEFAULT 'PENDING',
    "measuredValue" DOUBLE PRECISION,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "operatorConfirmed" BOOLEAN,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connectivity_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "image_capture_sets" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "isComplete" BOOLEAN NOT NULL DEFAULT false,
    "requiredPoses" "ImagePose"[],
    "capturedPoses" "ImagePose"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "image_capture_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cosmetic_images" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "captureSetId" TEXT NOT NULL,
    "pose" "ImagePose" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "qualityScore" DOUBLE PRECISION,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cosmetic_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cosmetic_inspections" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "captureSetId" TEXT NOT NULL,
    "status" "InspectionStatus" NOT NULL DEFAULT 'PENDING',
    "modelVersionId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cosmetic_inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "detected_defects" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,
    "defectType" "DefectType" NOT NULL,
    "severity" "DefectSeverity" NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "boundingBox" DOUBLE PRECISION[],
    "dismissedByReviewer" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "detected_defects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_predictions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "modelVersionId" TEXT NOT NULL,
    "suggestedGrade" "GradingLevel" NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "requiresReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ai_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grading_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "aiPredictionId" TEXT NOT NULL,
    "aiSuggestedGrade" "GradingLevel" NOT NULL,
    "aiConfidence" DOUBLE PRECISION NOT NULL,
    "finalGrade" "GradingLevel" NOT NULL,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "wasOverridden" BOOLEAN NOT NULL DEFAULT false,
    "reviewedByMembershipId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "overrideReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grading_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_versions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "stage" "ModelStage" NOT NULL DEFAULT 'TRAINING',
    "metrics" JSONB NOT NULL DEFAULT '{}',
    "artifactUri" TEXT NOT NULL,
    "promotedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviewer_feedback" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "inspectionId" TEXT NOT NULL,
    "aiPredictionId" TEXT NOT NULL,
    "reviewedByMembershipId" TEXT NOT NULL,
    "agreedWithPrediction" BOOLEAN NOT NULL,
    "correctedGrade" "GradingLevel",
    "defectCorrections" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reviewer_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retraining_jobs" (
    "id" TEXT NOT NULL,
    "status" "RetrainingJobStatus" NOT NULL DEFAULT 'QUEUED',
    "triggeredByMembershipId" TEXT,
    "baseModelVersionId" TEXT NOT NULL,
    "resultingModelVersionId" TEXT,
    "feedbackSampleCount" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "retraining_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'DRAFT',
    "summary" JSONB NOT NULL,
    "finalizedByMembershipId" TEXT,
    "finalizedAt" TIMESTAMP(3),
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "actorMembershipId" TEXT,
    "action" "AuditAction" NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "entityType" "CommentEntityType" NOT NULL,
    "entityId" TEXT NOT NULL,
    "authorMembershipId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "organization_settings_organizationId_key" ON "organization_settings"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_organizationId_userId_key" ON "memberships"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "device_models_organizationId_idx" ON "device_models"("organizationId");

-- CreateIndex
CREATE INDEX "devices_organizationId_idx" ON "devices"("organizationId");

-- CreateIndex
CREATE INDEX "devices_imei_idx" ON "devices"("imei");

-- CreateIndex
CREATE INDEX "diagnostic_sessions_organizationId_idx" ON "diagnostic_sessions"("organizationId");

-- CreateIndex
CREATE INDEX "diagnostic_sessions_deviceId_idx" ON "diagnostic_sessions"("deviceId");

-- CreateIndex
CREATE INDEX "hardware_test_results_sessionId_idx" ON "hardware_test_results"("sessionId");

-- CreateIndex
CREATE INDEX "button_test_results_sessionId_idx" ON "button_test_results"("sessionId");

-- CreateIndex
CREATE INDEX "sensor_test_results_sessionId_idx" ON "sensor_test_results"("sessionId");

-- CreateIndex
CREATE INDEX "connectivity_test_results_sessionId_idx" ON "connectivity_test_results"("sessionId");

-- CreateIndex
CREATE INDEX "image_capture_sets_sessionId_idx" ON "image_capture_sets"("sessionId");

-- CreateIndex
CREATE INDEX "cosmetic_images_captureSetId_idx" ON "cosmetic_images"("captureSetId");

-- CreateIndex
CREATE INDEX "cosmetic_inspections_captureSetId_idx" ON "cosmetic_inspections"("captureSetId");

-- CreateIndex
CREATE INDEX "cosmetic_inspections_modelVersionId_idx" ON "cosmetic_inspections"("modelVersionId");

-- CreateIndex
CREATE INDEX "detected_defects_inspectionId_idx" ON "detected_defects"("inspectionId");

-- CreateIndex
CREATE INDEX "detected_defects_imageId_idx" ON "detected_defects"("imageId");

-- CreateIndex
CREATE UNIQUE INDEX "ai_predictions_inspectionId_key" ON "ai_predictions"("inspectionId");

-- CreateIndex
CREATE INDEX "ai_predictions_modelVersionId_idx" ON "ai_predictions"("modelVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "grading_results_sessionId_key" ON "grading_results"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "grading_results_inspectionId_key" ON "grading_results"("inspectionId");

-- CreateIndex
CREATE UNIQUE INDEX "grading_results_aiPredictionId_key" ON "grading_results"("aiPredictionId");

-- CreateIndex
CREATE UNIQUE INDEX "model_versions_name_version_key" ON "model_versions"("name", "version");

-- CreateIndex
CREATE INDEX "reviewer_feedback_inspectionId_idx" ON "reviewer_feedback"("inspectionId");

-- CreateIndex
CREATE UNIQUE INDEX "reports_sessionId_key" ON "reports"("sessionId");

-- CreateIndex
CREATE INDEX "audit_logs_organizationId_entityType_entityId_idx" ON "audit_logs"("organizationId", "entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE INDEX "comments_entityType_entityId_idx" ON "comments"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "organization_settings" ADD CONSTRAINT "organization_settings_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_models" ADD CONSTRAINT "device_models_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "devices" ADD CONSTRAINT "devices_deviceModelId_fkey" FOREIGN KEY ("deviceModelId") REFERENCES "device_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_sessions" ADD CONSTRAINT "diagnostic_sessions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_sessions" ADD CONSTRAINT "diagnostic_sessions_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "devices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_sessions" ADD CONSTRAINT "diagnostic_sessions_createdByMembershipId_fkey" FOREIGN KEY ("createdByMembershipId") REFERENCES "memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hardware_test_results" ADD CONSTRAINT "hardware_test_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hardware_test_results" ADD CONSTRAINT "hardware_test_results_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "button_test_results" ADD CONSTRAINT "button_test_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "button_test_results" ADD CONSTRAINT "button_test_results_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_test_results" ADD CONSTRAINT "sensor_test_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_test_results" ADD CONSTRAINT "sensor_test_results_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connectivity_test_results" ADD CONSTRAINT "connectivity_test_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connectivity_test_results" ADD CONSTRAINT "connectivity_test_results_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_capture_sets" ADD CONSTRAINT "image_capture_sets_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "image_capture_sets" ADD CONSTRAINT "image_capture_sets_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cosmetic_images" ADD CONSTRAINT "cosmetic_images_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cosmetic_images" ADD CONSTRAINT "cosmetic_images_captureSetId_fkey" FOREIGN KEY ("captureSetId") REFERENCES "image_capture_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cosmetic_inspections" ADD CONSTRAINT "cosmetic_inspections_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cosmetic_inspections" ADD CONSTRAINT "cosmetic_inspections_captureSetId_fkey" FOREIGN KEY ("captureSetId") REFERENCES "image_capture_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cosmetic_inspections" ADD CONSTRAINT "cosmetic_inspections_modelVersionId_fkey" FOREIGN KEY ("modelVersionId") REFERENCES "model_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detected_defects" ADD CONSTRAINT "detected_defects_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detected_defects" ADD CONSTRAINT "detected_defects_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "cosmetic_inspections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detected_defects" ADD CONSTRAINT "detected_defects_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "cosmetic_images"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_predictions" ADD CONSTRAINT "ai_predictions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_predictions" ADD CONSTRAINT "ai_predictions_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "cosmetic_inspections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_predictions" ADD CONSTRAINT "ai_predictions_modelVersionId_fkey" FOREIGN KEY ("modelVersionId") REFERENCES "model_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_results" ADD CONSTRAINT "grading_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_results" ADD CONSTRAINT "grading_results_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_results" ADD CONSTRAINT "grading_results_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "cosmetic_inspections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_results" ADD CONSTRAINT "grading_results_aiPredictionId_fkey" FOREIGN KEY ("aiPredictionId") REFERENCES "ai_predictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grading_results" ADD CONSTRAINT "grading_results_reviewedByMembershipId_fkey" FOREIGN KEY ("reviewedByMembershipId") REFERENCES "memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviewer_feedback" ADD CONSTRAINT "reviewer_feedback_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviewer_feedback" ADD CONSTRAINT "reviewer_feedback_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "cosmetic_inspections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviewer_feedback" ADD CONSTRAINT "reviewer_feedback_aiPredictionId_fkey" FOREIGN KEY ("aiPredictionId") REFERENCES "ai_predictions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviewer_feedback" ADD CONSTRAINT "reviewer_feedback_reviewedByMembershipId_fkey" FOREIGN KEY ("reviewedByMembershipId") REFERENCES "memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retraining_jobs" ADD CONSTRAINT "retraining_jobs_triggeredByMembershipId_fkey" FOREIGN KEY ("triggeredByMembershipId") REFERENCES "memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retraining_jobs" ADD CONSTRAINT "retraining_jobs_baseModelVersionId_fkey" FOREIGN KEY ("baseModelVersionId") REFERENCES "model_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retraining_jobs" ADD CONSTRAINT "retraining_jobs_resultingModelVersionId_fkey" FOREIGN KEY ("resultingModelVersionId") REFERENCES "model_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "diagnostic_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_finalizedByMembershipId_fkey" FOREIGN KEY ("finalizedByMembershipId") REFERENCES "memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorMembershipId_fkey" FOREIGN KEY ("actorMembershipId") REFERENCES "memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_authorMembershipId_fkey" FOREIGN KEY ("authorMembershipId") REFERENCES "memberships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
