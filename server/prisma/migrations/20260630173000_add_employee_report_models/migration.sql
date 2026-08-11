CREATE TABLE "EmployeeReport" (
    "id" SERIAL NOT NULL,
    "reportNumber" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "employeeName" TEXT NOT NULL,
    "employeeEmail" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "manager" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "joiningDate" TIMESTAMP(3) NOT NULL,
    "employmentType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "attendanceSummary" TEXT NOT NULL DEFAULT '',
    "leaveSummary" TEXT NOT NULL DEFAULT '',
    "payrollSummary" TEXT NOT NULL DEFAULT '',
    "performanceSummary" TEXT NOT NULL DEFAULT '',
    "documents" TEXT NOT NULL DEFAULT '',
    "assets" TEXT NOT NULL DEFAULT '',
    "trainingDetails" TEXT NOT NULL DEFAULT '',
    "historyNotes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportCategory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportSchedule" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "recipients" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ReportSchedule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportExport" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER,
    "exportType" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportExport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportHistory" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportNotification" (
    "id" SERIAL NOT NULL,
    "employeeReportId" INTEGER,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportNotification_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployeeReport_reportNumber_key" ON "EmployeeReport"("reportNumber");
CREATE UNIQUE INDEX "ReportCategory_name_key" ON "ReportCategory"("name");

ALTER TABLE "ReportExport" ADD CONSTRAINT "ReportExport_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ReportHistory" ADD CONSTRAINT "ReportHistory_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReportNotification" ADD CONSTRAINT "ReportNotification_employeeReportId_fkey" FOREIGN KEY ("employeeReportId") REFERENCES "EmployeeReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;
