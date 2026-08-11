CREATE TABLE IF NOT EXISTS "RouteHistory" (
  "id" SERIAL NOT NULL,
  "routeNumber" TEXT NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "employeeName" TEXT NOT NULL,
  "employeeCode" TEXT NOT NULL,
  "department" TEXT NOT NULL DEFAULT '',
  "attendanceRecordId" INTEGER,
  "date" TIMESTAMP(3) NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT NOT NULL DEFAULT '',
  "startLocation" TEXT NOT NULL,
  "endLocation" TEXT NOT NULL DEFAULT '',
  "checkInLocation" TEXT NOT NULL DEFAULT '',
  "checkOutLocation" TEXT NOT NULL DEFAULT '',
  "distanceTravelledKm" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "durationMinutes" INTEGER NOT NULL DEFAULT 0,
  "gpsStatus" TEXT NOT NULL DEFAULT 'Verified',
  "routeStatus" TEXT NOT NULL DEFAULT 'Active',
  "gpsAccuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "deviceInfo" TEXT NOT NULL DEFAULT '',
  "managerComments" TEXT NOT NULL DEFAULT '',
  "hrComments" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteHistory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "RouteHistory_routeNumber_key" ON "RouteHistory"("routeNumber");

CREATE TABLE IF NOT EXISTS "RoutePoint" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "address" TEXT NOT NULL,
  "timestamp" TIMESTAMP(3) NOT NULL,
  "accuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "speed" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "distanceFromPrevious" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "pointType" TEXT NOT NULL DEFAULT 'Movement',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RoutePoint_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RoutePoint" ADD CONSTRAINT "RoutePoint_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RouteDeviation" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER NOT NULL,
  "deviationType" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "severity" TEXT NOT NULL DEFAULT 'Medium',
  "status" TEXT NOT NULL DEFAULT 'Open',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteDeviation_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RouteDeviation" ADD CONSTRAINT "RouteDeviation_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RouteVerification" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "verifiedBy" TEXT NOT NULL DEFAULT '',
  "comments" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteVerification_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RouteVerification" ADD CONSTRAINT "RouteVerification_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RouteOverride" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER NOT NULL,
  "overrideReason" TEXT NOT NULL,
  "supportingAttachment" TEXT NOT NULL DEFAULT '',
  "approvedBy" TEXT NOT NULL,
  "approvalDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "comments" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteOverride_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RouteOverride" ADD CONSTRAINT "RouteOverride_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RouteHistoryLog" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER NOT NULL,
  "action" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "notes" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteHistoryLog_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RouteHistoryLog" ADD CONSTRAINT "RouteHistoryLog_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "RouteNotification" (
  "id" SERIAL NOT NULL,
  "routeHistoryId" INTEGER,
  "employeeId" INTEGER,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RouteNotification_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "RouteNotification" ADD CONSTRAINT "RouteNotification_routeHistoryId_fkey" FOREIGN KEY ("routeHistoryId") REFERENCES "RouteHistory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
