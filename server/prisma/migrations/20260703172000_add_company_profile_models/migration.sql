CREATE TABLE IF NOT EXISTS "CompanyProfile" (
  "id" SERIAL PRIMARY KEY,
  "companyName" TEXT NOT NULL,
  "legalName" TEXT NOT NULL DEFAULT '',
  "companyCode" TEXT NOT NULL DEFAULT '',
  "industryType" TEXT NOT NULL DEFAULT '',
  "companyType" TEXT NOT NULL DEFAULT '',
  "foundedYear" TEXT NOT NULL DEFAULT '',
  "website" TEXT NOT NULL DEFAULT '',
  "companyEmail" TEXT NOT NULL DEFAULT '',
  "companyPhone" TEXT NOT NULL DEFAULT '',
  "alternatePhone" TEXT NOT NULL DEFAULT '',
  "companyAddress" TEXT NOT NULL DEFAULT '',
  "city" TEXT NOT NULL DEFAULT '',
  "state" TEXT NOT NULL DEFAULT '',
  "country" TEXT NOT NULL DEFAULT '',
  "pinCode" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Active',
  "profileCompletion" INTEGER NOT NULL DEFAULT 0,
  "pendingUpdates" INTEGER NOT NULL DEFAULT 0,
  "documentsUploaded" INTEGER NOT NULL DEFAULT 0,
  "lastUpdated" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyBranding" (
  "id" SERIAL PRIMARY KEY,
  "logoUrl" TEXT NOT NULL DEFAULT '',
  "faviconUrl" TEXT NOT NULL DEFAULT '',
  "letterheadLogoUrl" TEXT NOT NULL DEFAULT '',
  "primaryColor" TEXT NOT NULL DEFAULT '#0f62fe',
  "secondaryColor" TEXT NOT NULL DEFAULT '#2f5597',
  "companyTagline" TEXT NOT NULL DEFAULT '',
  "footerText" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyLegalDetail" (
  "id" SERIAL PRIMARY KEY,
  "cinNumber" TEXT NOT NULL DEFAULT '',
  "gstNumber" TEXT NOT NULL DEFAULT '',
  "panNumber" TEXT NOT NULL DEFAULT '',
  "tanNumber" TEXT NOT NULL DEFAULT '',
  "pfRegistrationNumber" TEXT NOT NULL DEFAULT '',
  "esiRegistrationNumber" TEXT NOT NULL DEFAULT '',
  "professionalTaxNumber" TEXT NOT NULL DEFAULT '',
  "shopsEstablishmentNumber" TEXT NOT NULL DEFAULT '',
  "msmeNumber" TEXT NOT NULL DEFAULT '',
  "registrationCertificateUrl" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyContact" (
  "id" SERIAL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "designation" TEXT NOT NULL DEFAULT '',
  "department" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "contactType" TEXT NOT NULL DEFAULT 'HR Contact',
  "status" TEXT NOT NULL DEFAULT 'Active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyDocument" (
  "id" SERIAL PRIMARY KEY,
  "documentType" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL DEFAULT '',
  "fileSize" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Available',
  "uploadedBy" TEXT NOT NULL DEFAULT 'System',
  "uploadedDate" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyPolicySetting" (
  "id" SERIAL PRIMARY KEY,
  "workingDays" TEXT NOT NULL DEFAULT '',
  "workingHours" TEXT NOT NULL DEFAULT '',
  "weeklyOff" TEXT NOT NULL DEFAULT '',
  "leaveYearStart" TEXT NOT NULL DEFAULT '',
  "payrollCycle" TEXT NOT NULL DEFAULT '',
  "attendancePolicy" TEXT NOT NULL DEFAULT '',
  "noticePeriodPolicy" TEXT NOT NULL DEFAULT '',
  "probationPeriod" TEXT NOT NULL DEFAULT '',
  "holidayCalendar" TEXT NOT NULL DEFAULT '',
  "timezone" TEXT NOT NULL DEFAULT '',
  "currency" TEXT NOT NULL DEFAULT '',
  "dateFormat" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyProfileHistory" (
  "id" SERIAL PRIMARY KEY,
  "fieldChanged" TEXT NOT NULL,
  "oldValue" TEXT NOT NULL DEFAULT '',
  "newValue" TEXT NOT NULL DEFAULT '',
  "changedBy" TEXT NOT NULL DEFAULT 'System',
  "approvalStatus" TEXT NOT NULL DEFAULT 'Pending',
  "ipAddress" TEXT NOT NULL DEFAULT '',
  "device" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyProfileApproval" (
  "id" SERIAL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "requestedDate" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "CompanyNotification" (
  "id" SERIAL PRIMARY KEY,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL DEFAULT '',
  "type" TEXT NOT NULL DEFAULT 'Info',
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "CompanyProfile" ("companyName", "legalName", "companyCode", "industryType", "companyType", "foundedYear", "website", "companyEmail", "companyPhone", "companyAddress", "city", "state", "country", "pinCode", "status", "profileCompletion", "pendingUpdates", "documentsUploaded", "lastUpdated")
SELECT 'AlishbaTech Human Resource', 'AlishbaTech Private Limited', 'AT-HRMS', 'Information Technology', 'Private Limited', '2020', 'https://alishbatech.com', 'hr@alishbatech.com', '+91 98765 43210', 'Sector 62, Noida', 'Noida', 'Uttar Pradesh', 'India', '201301', 'Active', 92, 2, 7, '2026-07-03'
WHERE NOT EXISTS (SELECT 1 FROM "CompanyProfile");

INSERT INTO "CompanyBranding" ("companyTagline", "footerText")
SELECT 'Human Resource Excellence', 'AlishbaTech HRMS'
WHERE NOT EXISTS (SELECT 1 FROM "CompanyBranding");

INSERT INTO "CompanyLegalDetail" ("cinNumber", "gstNumber", "panNumber", "tanNumber", "pfRegistrationNumber", "esiRegistrationNumber", "professionalTaxNumber", "shopsEstablishmentNumber", "msmeNumber")
SELECT 'U72900DL2020PTC000001', '09ABCDE1234F1Z5', 'ABCDE1234F', 'DELA12345B', 'DL/12345/678', 'ESI-987654', 'PT-2026-009', 'SHOP-1029', 'UDYAM-UP-00-0000001'
WHERE NOT EXISTS (SELECT 1 FROM "CompanyLegalDetail");
