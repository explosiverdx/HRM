CREATE TABLE IF NOT EXISTS "GPSVerification" (
  "id" SERIAL NOT NULL,
  "verificationNumber" TEXT NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "attendanceRecordId" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "failureReason" TEXT NOT NULL DEFAULT '',
  "officeName" TEXT NOT NULL DEFAULT 'Hyderabad HQ',
  "officeLatitude" DOUBLE PRECISION NOT NULL DEFAULT 17.4486,
  "officeLongitude" DOUBLE PRECISION NOT NULL DEFAULT 78.3908,
  "allowedRadius" INTEGER NOT NULL DEFAULT 250,
  "distanceFromOffice" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "insideRadius" BOOLEAN NOT NULL DEFAULT true,
  "geofenceStatus" TEXT NOT NULL DEFAULT 'Inside Radius',
  "overrideReason" TEXT NOT NULL DEFAULT '',
  "hrComments" TEXT NOT NULL DEFAULT '',
  "managerComments" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GPSVerification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "GPSVerification_verificationNumber_key" ON "GPSVerification"("verificationNumber");
ALTER TABLE "GPSVerification" ADD CONSTRAINT "GPSVerification_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GPSVerification" ADD CONSTRAINT "GPSVerification_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GPSLog" (
  "id" SERIAL NOT NULL,
  "gpsLogNumber" TEXT NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "attendanceRecordId" INTEGER,
  "gpsVerificationId" INTEGER,
  "logType" TEXT NOT NULL DEFAULT 'Check In',
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "fullAddress" TEXT NOT NULL,
  "city" TEXT NOT NULL DEFAULT '',
  "state" TEXT NOT NULL DEFAULT '',
  "country" TEXT NOT NULL DEFAULT 'India',
  "pincode" TEXT NOT NULL DEFAULT '',
  "accuracyMeters" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "distanceFromOffice" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "gpsProvider" TEXT NOT NULL DEFAULT 'Browser Geolocation',
  "permissionStatus" TEXT NOT NULL DEFAULT 'Granted',
  "networkStatus" TEXT NOT NULL DEFAULT 'Online',
  "gpsStatus" TEXT NOT NULL DEFAULT 'Verified',
  "deviceName" TEXT NOT NULL DEFAULT '',
  "operatingSystem" TEXT NOT NULL DEFAULT '',
  "browser" TEXT NOT NULL DEFAULT '',
  "ipAddress" TEXT NOT NULL DEFAULT '',
  "deviceType" TEXT NOT NULL DEFAULT 'Desktop',
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GPSLog_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "GPSLog_gpsLogNumber_key" ON "GPSLog"("gpsLogNumber");
ALTER TABLE "GPSLog" ADD CONSTRAINT "GPSLog_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GPSLog" ADD CONSTRAINT "GPSLog_attendanceRecordId_fkey" FOREIGN KEY ("attendanceRecordId") REFERENCES "AttendanceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GPSLog" ADD CONSTRAINT "GPSLog_gpsVerificationId_fkey" FOREIGN KEY ("gpsVerificationId") REFERENCES "GPSVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GeofenceLocation" (
  "id" SERIAL NOT NULL,
  "officeName" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "allowedRadius" INTEGER NOT NULL DEFAULT 250,
  "address" TEXT NOT NULL DEFAULT '',
  "city" TEXT NOT NULL DEFAULT '',
  "state" TEXT NOT NULL DEFAULT '',
  "country" TEXT NOT NULL DEFAULT 'India',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GeofenceLocation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "GeofenceLocation_officeName_key" ON "GeofenceLocation"("officeName");

CREATE TABLE IF NOT EXISTS "GPSOverride" (
  "id" SERIAL NOT NULL,
  "gpsVerificationId" INTEGER NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "supportingAttachment" TEXT NOT NULL DEFAULT '',
  "approvedBy" TEXT NOT NULL,
  "comments" TEXT NOT NULL DEFAULT '',
  "approvalDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GPSOverride_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "GPSOverride" ADD CONSTRAINT "GPSOverride_gpsVerificationId_fkey" FOREIGN KEY ("gpsVerificationId") REFERENCES "GPSVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GPSOverride" ADD CONSTRAINT "GPSOverride_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GPSHistory" (
  "id" SERIAL NOT NULL,
  "gpsVerificationId" INTEGER NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "action" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "comments" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GPSHistory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "GPSHistory" ADD CONSTRAINT "GPSHistory_gpsVerificationId_fkey" FOREIGN KEY ("gpsVerificationId") REFERENCES "GPSVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GPSHistory" ADD CONSTRAINT "GPSHistory_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "GPSNotification" (
  "id" SERIAL NOT NULL,
  "employeeId" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GPSNotification_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "GPSNotification" ADD CONSTRAINT "GPSNotification_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
