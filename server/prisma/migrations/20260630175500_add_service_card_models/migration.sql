CREATE TABLE "ServiceCard" (
  "id" SERIAL NOT NULL,
  "employeeId" TEXT NOT NULL,
  "employeeName" TEXT NOT NULL,
  "employeePhoto" TEXT NOT NULL DEFAULT '',
  "department" TEXT NOT NULL,
  "designation" TEXT NOT NULL,
  "reportingManager" TEXT NOT NULL,
  "workLocation" TEXT NOT NULL,
  "employmentType" TEXT NOT NULL,
  "dateOfJoining" TIMESTAMP(3) NOT NULL,
  "employeeStatus" TEXT NOT NULL DEFAULT 'Active',
  "officialEmail" TEXT NOT NULL,
  "phoneNumber" TEXT NOT NULL,
  "dateOfBirth" TIMESTAMP(3),
  "gender" TEXT NOT NULL DEFAULT '',
  "bloodGroup" TEXT NOT NULL DEFAULT '',
  "maritalStatus" TEXT NOT NULL DEFAULT '',
  "nationality" TEXT NOT NULL DEFAULT '',
  "address" TEXT NOT NULL DEFAULT '',
  "emergencyContact" TEXT NOT NULL DEFAULT '',
  "grade" TEXT NOT NULL DEFAULT '',
  "shift" TEXT NOT NULL DEFAULT '',
  "hrManager" TEXT NOT NULL DEFAULT '',
  "totalServicePeriod" TEXT NOT NULL DEFAULT '',
  "currentRoleDuration" TEXT NOT NULL DEFAULT '',
  "leaveBalance" TEXT NOT NULL DEFAULT '',
  "attendancePercentage" TEXT NOT NULL DEFAULT '',
  "pendingRequests" INTEGER NOT NULL DEFAULT 0,
  "completedTrainings" INTEGER NOT NULL DEFAULT 0,
  "assetsAssigned" INTEGER NOT NULL DEFAULT 0,
  "documentsAvailable" INTEGER NOT NULL DEFAULT 0,
  "presentDays" INTEGER NOT NULL DEFAULT 0,
  "absentDays" INTEGER NOT NULL DEFAULT 0,
  "lateCheckIns" INTEGER NOT NULL DEFAULT 0,
  "earlyCheckOuts" INTEGER NOT NULL DEFAULT 0,
  "overtime" TEXT NOT NULL DEFAULT '',
  "monthlyAttendance" TEXT NOT NULL DEFAULT '',
  "casualLeave" TEXT NOT NULL DEFAULT '',
  "sickLeave" TEXT NOT NULL DEFAULT '',
  "annualLeave" TEXT NOT NULL DEFAULT '',
  "compOff" TEXT NOT NULL DEFAULT '',
  "usedLeaves" TEXT NOT NULL DEFAULT '',
  "remainingLeaves" TEXT NOT NULL DEFAULT '',
  "currentCtc" TEXT NOT NULL DEFAULT '',
  "basicSalary" TEXT NOT NULL DEFAULT '',
  "allowances" TEXT NOT NULL DEFAULT '',
  "deductions" TEXT NOT NULL DEFAULT '',
  "netSalary" TEXT NOT NULL DEFAULT '',
  "lastSalaryProcessed" TEXT NOT NULL DEFAULT '',
  "latestRating" TEXT NOT NULL DEFAULT '',
  "reviewCycle" TEXT NOT NULL DEFAULT '',
  "goalsCompleted" TEXT NOT NULL DEFAULT '',
  "managerFeedback" TEXT NOT NULL DEFAULT '',
  "appraisalStatus" TEXT NOT NULL DEFAULT '',
  "qrCode" TEXT NOT NULL DEFAULT '',
  "barcode" TEXT NOT NULL DEFAULT '',
  "employeeSignature" TEXT NOT NULL DEFAULT '',
  "hrSignature" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ServiceCard_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ServiceHistory" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "date" TIMESTAMP(3) NOT NULL,
  "eventType" TEXT NOT NULL,
  "department" TEXT NOT NULL,
  "designation" TEXT NOT NULL,
  "manager" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "remarks" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeDocument" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "documentType" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Available',
  "expiryDate" TIMESTAMP(3),
  "uploadedBy" TEXT NOT NULL DEFAULT 'System',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmployeeDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeAsset" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "assetCode" TEXT NOT NULL,
  "assetType" TEXT NOT NULL,
  "assetName" TEXT NOT NULL,
  "serialNumber" TEXT NOT NULL,
  "assignedDate" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Assigned',
  "returnDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmployeeAsset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeTraining" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "trainingName" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "completionDate" TIMESTAMP(3) NOT NULL,
  "certificate" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Completed',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmployeeTraining_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeServiceRequest" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "requestType" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "priority" TEXT NOT NULL DEFAULT 'Medium',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployeeServiceRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ServiceCardHistory" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER NOT NULL,
  "action" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "notes" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceCardHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ServiceCardNotification" (
  "id" SERIAL NOT NULL,
  "serviceCardId" INTEGER,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "emailSent" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ServiceCardNotification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ServiceCard_employeeId_key" ON "ServiceCard"("employeeId");
ALTER TABLE "ServiceHistory" ADD CONSTRAINT "ServiceHistory_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmployeeDocument" ADD CONSTRAINT "EmployeeDocument_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmployeeAsset" ADD CONSTRAINT "EmployeeAsset_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmployeeTraining" ADD CONSTRAINT "EmployeeTraining_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EmployeeServiceRequest" ADD CONSTRAINT "EmployeeServiceRequest_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ServiceCardHistory" ADD CONSTRAINT "ServiceCardHistory_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ServiceCardNotification" ADD CONSTRAINT "ServiceCardNotification_serviceCardId_fkey" FOREIGN KEY ("serviceCardId") REFERENCES "ServiceCard"("id") ON DELETE SET NULL ON UPDATE CASCADE;
