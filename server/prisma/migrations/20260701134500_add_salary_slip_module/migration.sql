CREATE TABLE "SalarySlip" (
    "id" SERIAL NOT NULL,
    "slipNumber" TEXT NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "financialYear" TEXT NOT NULL,
    "payPeriod" TEXT NOT NULL,
    "paidDays" DOUBLE PRECISION NOT NULL,
    "lopDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalWorkingDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "presentDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "leaveDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtimeHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lateMarks" INTEGER NOT NULL DEFAULT 0,
    "grossSalary" DOUBLE PRECISION NOT NULL,
    "totalEarnings" DOUBLE PRECISION NOT NULL,
    "totalDeductions" DOUBLE PRECISION NOT NULL,
    "taxDeducted" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pfEsiDeduction" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bonusIncentive" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netSalary" DOUBLE PRECISION NOT NULL,
    "netPayWords" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Generated',
    "paymentDate" TIMESTAMP(3),
    "lastProcessedDate" TIMESTAMP(3),
    "panNumber" TEXT NOT NULL DEFAULT '',
    "bankName" TEXT NOT NULL DEFAULT '',
    "bankAccountNumber" TEXT NOT NULL DEFAULT '',
    "uanNumber" TEXT NOT NULL DEFAULT '',
    "pfNumber" TEXT NOT NULL DEFAULT '',
    "esicNumber" TEXT NOT NULL DEFAULT '',
    "approvalStatus" TEXT NOT NULL DEFAULT 'Approved',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SalarySlip_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SalarySlip_slipNumber_key" ON "SalarySlip"("slipNumber");
CREATE UNIQUE INDEX "SalarySlip_employeeId_month_year_key" ON "SalarySlip"("employeeId", "month", "year");

CREATE TABLE "SalaryEarning" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "component" TEXT NOT NULL, "amount" DOUBLE PRECISION NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalaryEarning_pkey" PRIMARY KEY ("id"));
CREATE TABLE "SalaryDeduction" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "component" TEXT NOT NULL, "amount" DOUBLE PRECISION NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalaryDeduction_pkey" PRIMARY KEY ("id"));
CREATE TABLE "SalaryComponent" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "name" TEXT NOT NULL, "type" TEXT NOT NULL, "amount" DOUBLE PRECISION NOT NULL, "taxable" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalaryComponent_pkey" PRIMARY KEY ("id"));
CREATE TABLE "PayrollRun" ("id" SERIAL NOT NULL, "runNumber" TEXT NOT NULL, "month" INTEGER NOT NULL, "year" INTEGER NOT NULL, "financialYear" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'Processed', "processedBy" TEXT NOT NULL, "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "totalEmployees" INTEGER NOT NULL DEFAULT 0, "grossTotal" DOUBLE PRECISION NOT NULL DEFAULT 0, "netTotal" DOUBLE PRECISION NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PayrollRun_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "PayrollRun_runNumber_key" ON "PayrollRun"("runNumber");
CREATE TABLE "PayrollHistory" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "action" TEXT NOT NULL, "actor" TEXT NOT NULL, "status" TEXT NOT NULL, "notes" TEXT NOT NULL DEFAULT '', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "PayrollHistory_pkey" PRIMARY KEY ("id"));
CREATE TABLE "SalaryPayment" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "bankName" TEXT NOT NULL, "accountNumber" TEXT NOT NULL, "transactionId" TEXT NOT NULL DEFAULT '', "paymentDate" TIMESTAMP(3), "status" TEXT NOT NULL DEFAULT 'Paid', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalaryPayment_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "SalaryPayment_salarySlipId_key" ON "SalaryPayment"("salarySlipId");
CREATE TABLE "SalarySlipDownloadLog" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER NOT NULL, "employeeId" INTEGER NOT NULL, "downloadedBy" TEXT NOT NULL, "format" TEXT NOT NULL, "ipAddress" TEXT NOT NULL DEFAULT '', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalarySlipDownloadLog_pkey" PRIMARY KEY ("id"));
CREATE TABLE "SalarySlipNotification" ("id" SERIAL NOT NULL, "salarySlipId" INTEGER, "employeeId" INTEGER NOT NULL, "title" TEXT NOT NULL, "message" TEXT NOT NULL, "type" TEXT NOT NULL, "isRead" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "SalarySlipNotification_pkey" PRIMARY KEY ("id"));

ALTER TABLE "SalarySlip" ADD CONSTRAINT "SalarySlip_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalaryEarning" ADD CONSTRAINT "SalaryEarning_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalaryDeduction" ADD CONSTRAINT "SalaryDeduction_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalaryComponent" ADD CONSTRAINT "SalaryComponent_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PayrollHistory" ADD CONSTRAINT "PayrollHistory_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalaryPayment" ADD CONSTRAINT "SalaryPayment_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalarySlipDownloadLog" ADD CONSTRAINT "SalarySlipDownloadLog_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalarySlipDownloadLog" ADD CONSTRAINT "SalarySlipDownloadLog_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalarySlipNotification" ADD CONSTRAINT "SalarySlipNotification_salarySlipId_fkey" FOREIGN KEY ("salarySlipId") REFERENCES "SalarySlip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalarySlipNotification" ADD CONSTRAINT "SalarySlipNotification_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
