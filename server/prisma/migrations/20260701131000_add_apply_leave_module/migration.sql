ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "designation" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "halfDayPart" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "handoverPerson" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "handoverNotes" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "attachmentUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "medicalCertificateUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "contactDuringLeave" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "addressDuringLeave" TEXT NOT NULL DEFAULT '';
ALTER TABLE "LeaveRequest" ADD COLUMN IF NOT EXISTS "payrollImpact" TEXT NOT NULL DEFAULT 'No payroll impact';

CREATE TABLE "TeamLeaveCalendar" (
    "id" SERIAL NOT NULL,
    "employeeName" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "leaveType" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Approved',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TeamLeaveCalendar_pkey" PRIMARY KEY ("id")
);
