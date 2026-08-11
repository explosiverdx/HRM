ALTER TABLE "GeofenceLocation" ADD COLUMN IF NOT EXISTS "officeCode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "GeofenceLocation" ADD COLUMN IF NOT EXISTS "pincode" TEXT NOT NULL DEFAULT '';
ALTER TABLE "GeofenceLocation" ADD COLUMN IF NOT EXISTS "isDefault" BOOLEAN NOT NULL DEFAULT false;

UPDATE "GeofenceLocation"
SET "officeCode" = CONCAT('OFF-', "id")
WHERE "officeCode" = '';

CREATE UNIQUE INDEX IF NOT EXISTS "GeofenceLocation_officeCode_key" ON "GeofenceLocation"("officeCode");

CREATE TABLE IF NOT EXISTS "OfficeRadiusPolicy" (
  "id" SERIAL NOT NULL,
  "name" TEXT NOT NULL,
  "defaultRadiusMeters" INTEGER NOT NULL DEFAULT 250,
  "graceDistanceMeters" INTEGER NOT NULL DEFAULT 25,
  "minimumGpsAccuracyMeters" INTEGER NOT NULL DEFAULT 50,
  "allowRemoteAttendance" BOOLEAN NOT NULL DEFAULT true,
  "allowManagerOverride" BOOLEAN NOT NULL DEFAULT true,
  "allowHrOverride" BOOLEAN NOT NULL DEFAULT true,
  "autoRejectOutsideRadius" BOOLEAN NOT NULL DEFAULT false,
  "requireAttachmentForOverride" BOOLEAN NOT NULL DEFAULT false,
  "enableFakeLocationDetection" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OfficeRadiusPolicy_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "OfficeRadiusPolicy_name_key" ON "OfficeRadiusPolicy"("name");

CREATE TABLE IF NOT EXISTS "GeofenceLog" (
  "id" SERIAL NOT NULL,
  "logNumber" TEXT NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "attendanceRecordId" INTEGER,
  "officeName" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "distanceFromOffice" DOUBLE PRECISION NOT NULL,
  "allowedRadius" INTEGER NOT NULL,
  "gpsAccuracy" DOUBLE PRECISION NOT NULL,
  "radiusStatus" TEXT NOT NULL,
  "attendanceStatus" TEXT NOT NULL DEFAULT '',
  "validationTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GeofenceLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "GeofenceLog_logNumber_key" ON "GeofenceLog"("logNumber");

CREATE TABLE IF NOT EXISTS "RadiusViolation" (
  "id" SERIAL NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "violationType" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Open',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RadiusViolation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RadiusOverride" (
  "id" SERIAL NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "gpsVerificationId" INTEGER,
  "employeeName" TEXT NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "violationType" TEXT NOT NULL,
  "overrideReason" TEXT NOT NULL,
  "supportingAttachment" TEXT NOT NULL DEFAULT '',
  "approvedBy" TEXT NOT NULL,
  "approvalDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "comments" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Approved',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RadiusOverride_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RadiusHistory" (
  "id" SERIAL NOT NULL,
  "action" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "notes" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RadiusHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "RadiusNotification" (
  "id" SERIAL NOT NULL,
  "employeeId" INTEGER,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RadiusNotification_pkey" PRIMARY KEY ("id")
);
