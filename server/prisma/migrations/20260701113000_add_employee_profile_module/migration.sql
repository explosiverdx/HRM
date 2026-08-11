-- Employee profile module
CREATE TABLE "EmployeeProfile" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "photoUrl" TEXT NOT NULL DEFAULT '',
    "grade" TEXT NOT NULL DEFAULT '',
    "employmentType" TEXT NOT NULL DEFAULT 'Full Time',
    "probationStatus" TEXT NOT NULL DEFAULT 'Confirmed',
    "confirmationDate" TIMESTAMP(3),
    "workLocation" TEXT NOT NULL DEFAULT 'Head Office',
    "shift" TEXT NOT NULL DEFAULT 'General',
    "reportingManager" TEXT NOT NULL DEFAULT '',
    "hrManager" TEXT NOT NULL DEFAULT '',
    "completionPercent" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeProfile_employeeId_key" ON "EmployeeProfile"("employeeId");

CREATE TABLE "EmployeePersonalInfo" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "fullName" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "gender" TEXT NOT NULL DEFAULT '',
    "bloodGroup" TEXT NOT NULL DEFAULT '',
    "maritalStatus" TEXT NOT NULL DEFAULT '',
    "nationality" TEXT NOT NULL DEFAULT '',
    "personalEmail" TEXT NOT NULL DEFAULT '',
    "mobileNumber" TEXT NOT NULL DEFAULT '',
    "alternateMobileNumber" TEXT NOT NULL DEFAULT '',
    "emergencyContactName" TEXT NOT NULL DEFAULT '',
    "emergencyRelationship" TEXT NOT NULL DEFAULT '',
    "emergencyContactNumber" TEXT NOT NULL DEFAULT '',
    "emergencyAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeePersonalInfo_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeePersonalInfo_profileId_key" ON "EmployeePersonalInfo"("profileId");

CREATE TABLE "EmployeeAddress" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "pinCode" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeAddress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeAddress_profileId_type_key" ON "EmployeeAddress"("profileId", "type");

CREATE TABLE "EmployeeBankDetail" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "bankName" TEXT NOT NULL DEFAULT '',
    "accountHolderName" TEXT NOT NULL DEFAULT '',
    "accountNumber" TEXT NOT NULL DEFAULT '',
    "ifscCode" TEXT NOT NULL DEFAULT '',
    "branchName" TEXT NOT NULL DEFAULT '',
    "upiId" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeBankDetail_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeBankDetail_profileId_key" ON "EmployeeBankDetail"("profileId");

CREATE TABLE "EmployeeEducation" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "qualification" TEXT NOT NULL,
    "universityBoard" TEXT NOT NULL DEFAULT '',
    "passingYear" TEXT NOT NULL DEFAULT '',
    "percentageCgpa" TEXT NOT NULL DEFAULT '',
    "certificateUpload" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeEducation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeExperience" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "previousCompany" TEXT NOT NULL,
    "previousDesignation" TEXT NOT NULL DEFAULT '',
    "experienceDuration" TEXT NOT NULL DEFAULT '',
    "previousSalary" TEXT NOT NULL DEFAULT '',
    "relievingLetter" TEXT NOT NULL DEFAULT '',
    "experienceLetter" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeExperience_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeFamily" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "fatherName" TEXT NOT NULL DEFAULT '',
    "motherName" TEXT NOT NULL DEFAULT '',
    "spouseName" TEXT NOT NULL DEFAULT '',
    "childrenDetails" TEXT NOT NULL DEFAULT '',
    "dependents" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeFamily_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeSkill" (
    "id" SERIAL NOT NULL,
    "profileId" INTEGER NOT NULL,
    "technicalSkills" TEXT NOT NULL DEFAULT '',
    "softSkills" TEXT NOT NULL DEFAULT '',
    "languagesKnown" TEXT NOT NULL DEFAULT '',
    "certifications" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeSkill_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProfileUpdateRequest" (
    "id" SERIAL NOT NULL,
    "requestNumber" TEXT NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "profileId" INTEGER NOT NULL,
    "section" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Manager Review',
    "workflowStage" TEXT NOT NULL DEFAULT 'Employee Submit',
    "beforeData" JSONB NOT NULL,
    "afterData" JSONB NOT NULL,
    "submittedBy" TEXT NOT NULL,
    "managerReviewer" TEXT NOT NULL DEFAULT '',
    "hrVerifier" TEXT NOT NULL DEFAULT '',
    "rejectionReason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProfileUpdateRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProfileUpdateRequest_requestNumber_key" ON "ProfileUpdateRequest"("requestNumber");

CREATE TABLE "ProfileUpdateHistory" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "profileId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT '',
    "beforeData" JSONB,
    "afterData" JSONB,
    "notes" TEXT NOT NULL DEFAULT '',
    "ipAddress" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProfileUpdateHistory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "EmployeeDocument" ADD COLUMN "profileId" INTEGER;
ALTER TABLE "EmployeeDocument" ADD COLUMN "fileUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "EmployeeDocument" ADD COLUMN "fileSize" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "EmployeeDocument" ADD COLUMN "mimeType" TEXT NOT NULL DEFAULT '';
ALTER TABLE "EmployeeDocument" ADD COLUMN "documentNumber" TEXT NOT NULL DEFAULT '';
ALTER TABLE "EmployeeDocument" ALTER COLUMN "serviceCardId" DROP NOT NULL;

ALTER TABLE "EmployeeProfile" ADD CONSTRAINT "EmployeeProfile_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeePersonalInfo" ADD CONSTRAINT "EmployeePersonalInfo_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeAddress" ADD CONSTRAINT "EmployeeAddress_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeBankDetail" ADD CONSTRAINT "EmployeeBankDetail_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeEducation" ADD CONSTRAINT "EmployeeEducation_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeExperience" ADD CONSTRAINT "EmployeeExperience_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeFamily" ADD CONSTRAINT "EmployeeFamily_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeSkill" ADD CONSTRAINT "EmployeeSkill_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileUpdateRequest" ADD CONSTRAINT "ProfileUpdateRequest_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileUpdateRequest" ADD CONSTRAINT "ProfileUpdateRequest_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileUpdateHistory" ADD CONSTRAINT "ProfileUpdateHistory_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfileUpdateHistory" ADD CONSTRAINT "ProfileUpdateHistory_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EmployeeDocument" ADD CONSTRAINT "EmployeeDocument_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "EmployeeProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
