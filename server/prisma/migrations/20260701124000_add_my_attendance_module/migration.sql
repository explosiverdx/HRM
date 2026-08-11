CREATE TABLE "AttendanceRecord" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "day" TEXT NOT NULL,
    "shift" TEXT NOT NULL DEFAULT 'General',
    "shiftStart" TEXT NOT NULL DEFAULT '09:30',
    "shiftEnd" TEXT NOT NULL DEFAULT '18:00',
    "checkIn" TEXT NOT NULL DEFAULT '',
    "checkOut" TEXT NOT NULL DEFAULT '',
    "breakDuration" TEXT NOT NULL DEFAULT '00:00',
    "totalHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Absent',
    "location" TEXT NOT NULL DEFAULT 'Head Office',
    "approvalStatus" TEXT NOT NULL DEFAULT 'Approved',
    "lateReason" TEXT NOT NULL DEFAULT '',
    "earlyReason" TEXT NOT NULL DEFAULT '',
    "managerComments" TEXT NOT NULL DEFAULT '',
    "hrComments" TEXT NOT NULL DEFAULT '',
    "deviceUsed" TEXT NOT NULL DEFAULT 'Web',
    "workMode" TEXT NOT NULL DEFAULT 'Office',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AttendanceRecord_employeeId_date_key" ON "AttendanceRecord"("employeeId", "date");

CREATE TABLE "AttendanceBreak" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "attendanceRecordId" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL DEFAULT '',
    "duration" TEXT NOT NULL DEFAULT '00:00',
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttendanceBreak_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceLocationLog" (
    "id" SERIAL NOT NULL,
    "attendanceRecordId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "address" TEXT NOT NULL DEFAULT '',
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttendanceLocationLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceDevice" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "attendanceRecordId" INTEGER NOT NULL,
    "deviceName" TEXT NOT NULL DEFAULT 'Chrome on Windows',
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "userAgent" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttendanceDevice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceApproval" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "attendanceRecordId" INTEGER,
    "correctionId" INTEGER,
    "approver" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "comments" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AttendanceApproval_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceHistory" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "attendanceRecordId" INTEGER,
    "correctionId" INTEGER,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttendanceHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceNotification" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AttendanceNotification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Shift" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "breakMinutes" INTEGER NOT NULL DEFAULT 45,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Shift_name_key" ON "Shift"("name");

ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "requestId" TEXT;
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "employeeId" INTEGER;
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "department" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "correctionType" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "currentTime" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "requestedTime" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "attachmentUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AttendanceCorrection" ADD COLUMN IF NOT EXISTS "approvalStage" TEXT NOT NULL DEFAULT 'Manager Approval';
CREATE UNIQUE INDEX IF NOT EXISTS "AttendanceCorrection_requestId_key" ON "AttendanceCorrection"("requestId");

ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceBreak" ADD CONSTRAINT "AttendanceBreak_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceBreak" ADD CONSTRAINT "AttendanceBreak_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceLocationLog" ADD CONSTRAINT "AttendanceLocationLog_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceDevice" ADD CONSTRAINT "AttendanceDevice_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceDevice" ADD CONSTRAINT "AttendanceDevice_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceApproval" ADD CONSTRAINT "AttendanceApproval_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceApproval" ADD CONSTRAINT "AttendanceApproval_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceApproval" ADD CONSTRAINT "AttendanceApproval_correctionId_fkey" FOREIGN KEY ("correctionId") REFERENCES "AttendanceCorrection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceHistory" ADD CONSTRAINT "AttendanceHistory_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceHistory" ADD CONSTRAINT "AttendanceHistory_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceHistory" ADD CONSTRAINT "AttendanceHistory_correctionId_fkey" FOREIGN KEY ("correctionId") REFERENCES "AttendanceCorrection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceNotification" ADD CONSTRAINT "AttendanceNotification_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceCorrection" ADD CONSTRAINT "AttendanceCorrection_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
