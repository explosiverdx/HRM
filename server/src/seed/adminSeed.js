import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || "admin@hrms.com";

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (!existing) {
    const hashedPassword = await bcrypt.hash(
      process.env.ADMIN_PASSWORD || "Admin@12345",
      10
    );

    await prisma.user.create({
      data: {
        name: process.env.ADMIN_NAME || "System Admin",
        email,
        password: hashedPassword,
        role: "admin",
        status: "active",
      },
    });

    console.log(`Admin seeded: ${email}`);
  } else {
    console.log(`Admin already exists: ${email}`);
  }

  const department = await prisma.department.upsert({
    where: { name: "Human Resources" },
    update: {},
    create: { name: "Human Resources", description: "People operations and employee services" },
  });

  const employee = await prisma.employee.upsert({
    where: { employeeId: "EMP-1001" },
    update: {},
    create: {
      employeeId: "EMP-1001",
      firstName: "Aarav",
      lastName: "Sharma",
      email: "aarav.sharma@hrms.com",
      phone: "9876543210",
      departmentId: department.id,
      designation: "HR Executive",
      joiningDate: new Date("2024-04-15"),
      salary: 620000,
      status: "active",
    },
  });

  const profile = await prisma.employeeProfile.upsert({
    where: { employeeId: employee.id },
    update: {},
    create: {
      employeeId: employee.id,
      grade: "G5",
      employmentType: "Full Time",
      probationStatus: "Confirmed",
      confirmationDate: new Date("2024-10-15"),
      workLocation: "Hyderabad HQ",
      shift: "General",
      reportingManager: "Neha Verma",
      hrManager: "Priya Menon",
      personalInfo: {
        create: {
          fullName: "Aarav Sharma",
          dateOfBirth: new Date("1994-08-12"),
          gender: "Male",
          bloodGroup: "B+",
          maritalStatus: "Single",
          nationality: "Indian",
          personalEmail: "aarav.personal@example.com",
          mobileNumber: "9876543210",
          alternateMobileNumber: "9876500000",
          emergencyContactName: "Rohit Sharma",
          emergencyRelationship: "Brother",
          emergencyContactNumber: "9876512345",
          emergencyAddress: "Banjara Hills, Hyderabad",
        },
      },
      addresses: {
        create: [
          { type: "Current", addressLine: "Flat 402, Lake View Residency", city: "Hyderabad", state: "Telangana", country: "India", pinCode: "500081" },
          { type: "Permanent", addressLine: "House 18, Civil Lines", city: "Jaipur", state: "Rajasthan", country: "India", pinCode: "302006" },
        ],
      },
      bankDetail: {
        create: {
          bankName: "HDFC Bank",
          accountHolderName: "Aarav Sharma",
          accountNumber: "50100234567890",
          ifscCode: "HDFC0001234",
          branchName: "Madhapur",
          upiId: "aarav@hdfcbank",
        },
      },
      education: {
        create: [{ qualification: "MBA HR", universityBoard: "Osmania University", passingYear: "2018", percentageCgpa: "8.4 CGPA", certificateUpload: "mba-certificate.pdf" }],
      },
      experience: {
        create: [{ previousCompany: "PeopleFirst Services", previousDesignation: "HR Associate", experienceDuration: "3 years", previousSalary: "480000", relievingLetter: "relieving-letter.pdf", experienceLetter: "experience-letter.pdf" }],
      },
      family: {
        create: [{ fatherName: "Mahesh Sharma", motherName: "Kavita Sharma", spouseName: "", childrenDetails: "", dependents: "2" }],
      },
      skills: {
        create: [{ technicalSkills: "HRMS, Payroll, Excel", softSkills: "Communication, Conflict Resolution", languagesKnown: "English, Hindi, Telugu", certifications: "SHRM Foundation" }],
      },
    },
  });

  await prisma.employeeDocument.createMany({
    data: [
      { profileId: profile.id, documentType: "Aadhaar", documentNumber: "123456789012", fileName: "aadhaar.pdf", fileUrl: "/uploads/employee-documents/aadhaar.pdf", mimeType: "application/pdf", status: "Verified", uploadedBy: "System" },
      { profileId: profile.id, documentType: "PAN", documentNumber: "ABCDE1234F", fileName: "pan.pdf", fileUrl: "/uploads/employee-documents/pan.pdf", mimeType: "application/pdf", status: "Pending", uploadedBy: "System" },
    ],
    skipDuplicates: true,
  });

  await prisma.profileUpdateHistory.create({
    data: {
      employeeId: employee.id,
      profileId: profile.id,
      action: "Profile Seeded",
      actor: "System",
      section: "Profile",
      notes: "Dummy employee profile data added",
    },
  });

  await prisma.shift.upsert({
    where: { name: "General" },
    update: {},
    create: { name: "General", startTime: "09:30", endTime: "18:00", breakMinutes: 45 },
  });

  const breakTypeSeed = [
    ["Lunch Break", 45],
    ["Tea Break", 15],
    ["Short Break", 10],
    ["Medical Break", 30],
    ["Personal Break", 20],
    ["Official Break", 30],
    ["Emergency Break", 30],
    ["Prayer Break", 15],
    ["Other", 15],
  ];
  for (const [name, allowedDuration] of breakTypeSeed) {
    await prisma.breakType.upsert({
      where: { name },
      update: { allowedDuration, isActive: true },
      create: { name, allowedDuration, isActive: true },
    });
  }

  const attendanceSeed = [
    ["2026-07-01", "Present", "09:25", "18:08", "00:42", 8.72, 0.22, "Hyderabad HQ", "Office"],
    ["2026-06-30", "Late", "09:58", "18:20", "00:35", 8.37, 0, "Hyderabad HQ", "Office"],
    ["2026-06-29", "Work From Home", "09:32", "18:02", "00:45", 8.5, 0, "Remote", "Work From Home"],
    ["2026-06-28", "Week Off", "", "", "00:00", 0, 0, "Hyderabad HQ", "Office"],
    ["2026-06-27", "Half Day", "09:28", "13:30", "00:20", 3.7, 0, "Hyderabad HQ", "Office"],
    ["2026-06-26", "Overtime", "09:20", "20:05", "00:50", 9.92, 1.42, "Hyderabad HQ", "Office"],
    ["2026-06-25", "Absent", "", "", "00:00", 0, 0, "Hyderabad HQ", "Office"],
  ];

  for (const [dateText, status, checkIn, checkOut, breakDuration, totalHours, overtimeHours, location, workMode] of attendanceSeed) {
    const date = new Date(dateText);
    const record = await prisma.attendanceRecord.upsert({
      where: { employeeId_date: { employeeId: employee.id, date } },
      update: {},
      create: {
        employeeId: employee.id,
        date,
        day: date.toLocaleDateString("en-US", { weekday: "long" }),
        shift: "General",
        shiftStart: "09:30",
        shiftEnd: "18:00",
        checkIn,
        checkOut,
        breakDuration,
        totalHours,
        overtimeHours,
        status,
        location,
        workMode,
        approvalStatus: status === "Absent" ? "Pending" : "Approved",
        lateReason: status === "Late" ? "Traffic delay" : "",
        earlyReason: status === "Half Day" ? "Personal appointment" : "",
        managerComments: status === "Late" ? "Monitor punctuality this week" : "",
        hrComments: status === "Absent" ? "Awaiting correction request" : "",
        deviceUsed: "Chrome on Windows",
        breaks: checkIn ? { create: { employeeId: employee.id, startTime: "13:00", endTime: "13:42", duration: breakDuration, status: "Closed" } } : undefined,
        locations: checkIn ? { create: [{ type: "Check In", address: location }, { type: "Check Out", address: location }] } : undefined,
        devices: checkIn ? { create: { employeeId: employee.id, deviceName: "Chrome on Windows", ipAddress: "127.0.0.1", userAgent: "Seed" } } : undefined,
        history: { create: { employeeId: employee.id, action: "Attendance Seeded", actor: "System", notes: status } },
      },
    });
    await prisma.attendanceApproval.create({
      data: { employeeId: employee.id, attendanceRecordId: record.id, approver: "Neha Verma", stage: "Manager Approval", status: record.approvalStatus },
    });
  }

  await prisma.geofenceLocation.upsert({
    where: { officeName: "Hyderabad HQ" },
    update: { officeCode: "HYD-HQ", latitude: 17.4486, longitude: 78.3908, allowedRadius: 250, isDefault: true, isActive: true, pincode: "500081" },
    create: { officeName: "Hyderabad HQ", officeCode: "HYD-HQ", latitude: 17.4486, longitude: 78.3908, allowedRadius: 250, address: "Madhapur, Hyderabad", city: "Hyderabad", state: "Telangana", country: "India", pincode: "500081", isDefault: true },
  });

  await prisma.officeRadiusPolicy.upsert({
    where: { name: "Default Attendance Radius Policy" },
    update: { defaultRadiusMeters: 250, graceDistanceMeters: 25, minimumGpsAccuracyMeters: 50, isActive: true },
    create: { name: "Default Attendance Radius Policy", defaultRadiusMeters: 250, graceDistanceMeters: 25, minimumGpsAccuracyMeters: 50, allowRemoteAttendance: true, allowManagerOverride: true, allowHrOverride: true, autoRejectOutsideRadius: false, requireAttachmentForOverride: false, enableFakeLocationDetection: true },
  });

  const gpsSeed = [
    ["GPS-EMP-1001-001", "GPSLOG-EMP-1001-001", "Verified", "", 17.4487, 78.3909, 18, 84, true, "Inside Radius", "Check In"],
    ["GPS-EMP-1001-002", "GPSLOG-EMP-1001-002", "Failed", "Low Accuracy", 17.4512, 78.3931, 78, 315, false, "Outside Radius", "Check Out"],
    ["GPS-EMP-1001-003", "GPSLOG-EMP-1001-003", "Pending", "Location Permission Denied", 17.4486, 78.3908, 0, 0, true, "Pending Review", "Check In"],
  ];
  for (const [verificationNumber, gpsLogNumber, status, failureReason, latitude, longitude, accuracyMeters, distanceFromOffice, insideRadius, geofenceStatus, logType] of gpsSeed) {
    const record = await prisma.attendanceRecord.findFirst({ where: { employeeId: employee.id }, orderBy: { date: "desc" } });
    const verification = await prisma.gPSVerification.upsert({
      where: { verificationNumber },
      update: { status, failureReason, distanceFromOffice, insideRadius, geofenceStatus },
      create: {
        verificationNumber,
        employeeId: employee.id,
        attendanceRecordId: record?.id,
        status,
        failureReason,
        distanceFromOffice,
        insideRadius,
        geofenceStatus,
        logs: {
          create: {
            gpsLogNumber,
            employeeId: employee.id,
            attendanceRecordId: record?.id,
            logType,
            latitude,
            longitude,
            fullAddress: "Hyderabad HQ, Madhapur, Hyderabad",
            city: "Hyderabad",
            state: "Telangana",
            country: "India",
            pincode: "500081",
            accuracyMeters,
            distanceFromOffice,
            gpsStatus: status,
            deviceName: "Chrome on Windows",
            operatingSystem: "Windows",
            browser: "Chrome",
            ipAddress: "127.0.0.1",
            deviceType: "Desktop",
          },
        },
        history: { create: { employeeId: employee.id, action: `GPS ${status}`, actor: "System", comments: failureReason || "Seed GPS verification" } },
      },
    });
    await prisma.gPSLog.upsert({
      where: { gpsLogNumber },
      update: { gpsVerificationId: verification.id, gpsStatus: status, accuracyMeters, distanceFromOffice },
      create: {
        gpsLogNumber,
        employeeId: employee.id,
        attendanceRecordId: record?.id,
        gpsVerificationId: verification.id,
        logType,
        latitude,
        longitude,
        fullAddress: "Hyderabad HQ, Madhapur, Hyderabad",
        city: "Hyderabad",
        state: "Telangana",
        country: "India",
        pincode: "500081",
        accuracyMeters,
        distanceFromOffice,
        gpsStatus: status,
      },
    });
  }

  await prisma.gPSNotification.createMany({
    data: [
      { employeeId: employee.id, title: "GPS Verified Successfully", message: "Today check-in GPS is verified.", type: "GPS Verified Successfully" },
      { employeeId: employee.id, title: "GPS Failed", message: "One GPS record requires review.", type: "GPS Failed" },
      { employeeId: employee.id, title: "Outside Office Radius", message: "A check-out location was outside office radius.", type: "Outside Office Radius" },
    ],
  });

  const existingGeofenceLog = await prisma.geofenceLog.findFirst({ where: { logNumber: "GEO-SEED-1001" } });
  if (!existingGeofenceLog) {
    await prisma.geofenceLog.create({
      data: { logNumber: "GEO-SEED-1001", employeeId: employee.id, officeName: "Hyderabad HQ", latitude: 17.4512, longitude: 78.3931, distanceFromOffice: 315, allowedRadius: 250, gpsAccuracy: 78, radiusStatus: "Outside Radius", attendanceStatus: "Late" },
    });
  }

  const existingRadiusViolation = await prisma.radiusViolation.findFirst({ where: { employeeId: employee.id, violationType: "Outside Office Radius" } });
  if (!existingRadiusViolation) {
    await prisma.radiusViolation.create({ data: { employeeId: employee.id, violationType: "Outside Office Radius", description: "Employee check-out was 315 meters away from Hyderabad HQ" } });
  }

  const existingRadiusOverride = await prisma.radiusOverride.findFirst({ where: { employeeId: employee.id, violationType: "Outside Office Radius" } });
  if (!existingRadiusOverride) {
    await prisma.radiusOverride.create({ data: { employeeId: employee.id, employeeName: "Aarav Sharma", date: new Date("2026-07-01"), violationType: "Outside Office Radius", overrideReason: "Approved after HR review", approvedBy: "Priya Menon", comments: "Employee was at client gate within campus" } });
  }

  await prisma.radiusNotification.createMany({
    data: [
      { employeeId: employee.id, title: "Employee Outside Office Radius", message: "One radius log needs HR review.", type: "Employee Outside Office Radius" },
      { employeeId: employee.id, title: "GPS Accuracy Low", message: "Accuracy was below policy threshold.", type: "GPS Accuracy Low" },
      { employeeId: employee.id, title: "Override Approved", message: "Radius override was approved by HR.", type: "Override Approved" },
    ],
  });

  const routeRecord = await prisma.attendanceRecord.findFirst({ where: { employeeId: employee.id }, orderBy: { date: "desc" } });
  const route = await prisma.routeHistory.upsert({
    where: { routeNumber: "RTE-EMP-1001-001" },
    update: {},
    create: {
      routeNumber: "RTE-EMP-1001-001",
      employeeId: employee.id,
      employeeName: "Aarav Sharma",
      employeeCode: "EMP-1001",
      department: "Human Resources",
      attendanceRecordId: routeRecord?.id,
      date: new Date("2026-07-01"),
      startTime: "09:25",
      endTime: "18:08",
      startLocation: "Hyderabad HQ Gate",
      endLocation: "Hyderabad HQ Parking",
      checkInLocation: "Hyderabad HQ, Madhapur",
      checkOutLocation: "Hyderabad HQ, Madhapur",
      distanceTravelledKm: 6.8,
      durationMinutes: 523,
      gpsStatus: "Verified",
      routeStatus: "Completed",
      gpsAccuracy: 18,
      deviceInfo: "Chrome on Windows",
      points: {
        create: [
          { latitude: 17.4486, longitude: 78.3908, address: "Hyderabad HQ Gate", timestamp: new Date("2026-07-01T03:55:00.000Z"), accuracy: 18, speed: 0, distanceFromPrevious: 0, pointType: "Check-in" },
          { latitude: 17.4491, longitude: 78.3915, address: "Madhapur Main Road", timestamp: new Date("2026-07-01T06:20:00.000Z"), accuracy: 22, speed: 18, distanceFromPrevious: 0.9, pointType: "Movement Started" },
          { latitude: 17.4502, longitude: 78.3922, address: "Client Gate", timestamp: new Date("2026-07-01T07:30:00.000Z"), accuracy: 25, speed: 0, distanceFromPrevious: 1.4, pointType: "Break Started" },
          { latitude: 17.4495, longitude: 78.3917, address: "Madhapur Main Road", timestamp: new Date("2026-07-01T08:20:00.000Z"), accuracy: 20, speed: 12, distanceFromPrevious: 1.2, pointType: "Movement Continued" },
          { latitude: 17.4487, longitude: 78.3909, address: "Hyderabad HQ Parking", timestamp: new Date("2026-07-01T12:38:00.000Z"), accuracy: 18, speed: 0, distanceFromPrevious: 3.3, pointType: "Check-out" },
        ],
      },
      deviations: { create: [{ deviationType: "Long Stop", description: "Stopped near client gate for 42 minutes", severity: "Low", status: "Reviewed" }] },
      verifications: { create: { status: "Verified", verifiedBy: "System", comments: "Seed route verified" } },
      logs: { create: [{ action: "Route Started", actor: "System", notes: "Check-in captured" }, { action: "Route Completed", actor: "System", notes: "Check-out captured" }] },
      notifications: { create: { employeeId: employee.id, title: "Route Completed", message: "Today route history is ready.", type: "Route Completed" } },
    },
  });

  await prisma.routeNotification.createMany({
    data: [
      { routeHistoryId: route.id, employeeId: employee.id, title: "Route Started", message: "Route tracking started at check-in.", type: "Route Started" },
      { routeHistoryId: route.id, employeeId: employee.id, title: "Route Deviation Detected", message: "Long stop detected near client gate.", type: "Route Deviation Detected" },
      { routeHistoryId: route.id, employeeId: employee.id, title: "Route Verified", message: "Route has been verified.", type: "Route Verified" },
    ],
  });

  await prisma.attendanceCorrection.upsert({
    where: { requestId: "ACR-SEED-1001" },
    update: {},
    create: {
      requestId: "ACR-SEED-1001",
      employeeId: employee.id,
      employeeName: "Aarav Sharma",
      employeeCode: "EMP-1001",
      department: "Human Resources",
      date: new Date("2026-06-25"),
      issue: "Missing Punch",
      correctionType: "Missing Punch",
      currentTime: "",
      requestedTime: "09:35 - 18:00",
      reason: "Biometric device was unavailable",
      approver: "Neha Verma",
      status: "Pending",
      approvalStage: "Manager Approval",
      approvals: { create: { employeeId: employee.id, approver: "Neha Verma", stage: "Manager Approval", status: "Pending" } },
      history: { create: { employeeId: employee.id, action: "Correction Seeded", actor: "System", notes: "Pending correction request" } },
    },
  });

  await prisma.attendanceCorrection.upsert({
    where: { requestId: "BCR-SEED-1001" },
    update: {},
    create: {
      requestId: "BCR-SEED-1001",
      employeeId: employee.id,
      employeeName: "Aarav Sharma",
      employeeCode: "EMP-1001",
      department: "Human Resources",
      date: new Date("2026-06-30"),
      issue: "Missing Break End",
      correctionType: "Missing Break End",
      currentTime: "13:00 -",
      requestedTime: "13:00 - 13:42",
      reason: "Forgot to end lunch break after returning to work",
      approver: "Neha Verma",
      status: "Pending",
      approvalStage: "Manager Approval",
      approvals: { create: { employeeId: employee.id, approver: "Neha Verma", stage: "Manager Approval", status: "Pending" } },
      history: { create: { employeeId: employee.id, action: "Break Correction Seeded", actor: "System", notes: "Pending break correction request" } },
    },
  });

  const existingHoliday = await prisma.holiday.findFirst({ where: { name: "Company Foundation Day", date: new Date("2026-07-05") } });
  if (!existingHoliday) {
    await prisma.holiday.create({ data: { name: "Company Foundation Day", date: new Date("2026-07-05"), type: "Holiday", location: "All" } });
  }

  await prisma.attendanceNotification.createMany({
    data: [
      { employeeId: employee.id, title: "Check-in reminder", message: "Your shift starts at 09:30", type: "Check-in Reminder" },
      { employeeId: employee.id, title: "Correction submitted", message: "Your missing punch request is pending manager approval", type: "Correction Submitted" },
      { employeeId: employee.id, title: "Overtime approved", message: "Overtime for 26 Jun was approved", type: "Overtime Approved" },
    ],
  });

  const notificationPreferences = ["Attendance", "Leave", "Payroll", "Approvals", "Help Desk", "Announcements", "Security Alerts"];
  for (const category of notificationPreferences) {
    await prisma.notificationPreference.upsert({
      where: { employeeId_category: { employeeId: employee.id, category } },
      update: {},
      create: { employeeId: employee.id, category, emailNotifications: true, inAppNotifications: true, smsNotifications: false, pushNotifications: true },
    });
  }

  const notificationTemplates = [
    ["Leave Approval", "Leave", "Leave request approved", "Your leave request has been approved.", "High"],
    ["Security Alert", "Security Alerts", "Security alert", "A security event needs your attention.", "Critical"],
    ["Payroll Update", "Payroll", "Salary slip generated", "Your salary slip is ready.", "Medium"],
  ];
  for (const [name, category, subject, body, priority] of notificationTemplates) {
    await prisma.notificationTemplate.upsert({
      where: { name },
      update: { category, subject, body, priority, isActive: true },
      create: { name, category, subject, body, priority },
    });
  }

  const employeeNotifications = [
    ["NOT-EMP-1001-001", "Leave request approved", "Your casual leave request for 10 Jul to 11 Jul has been approved by your manager.", "Leave", "High", "Read", false, "Leave", "LR-SEED-1001", "/employees/leave-status"],
    ["NOT-EMP-1001-002", "Attendance correction pending", "Your missing punch correction is waiting for manager approval.", "Attendance", "Medium", "Unread", true, "Attendance", "ACR-SEED-1001", "/employees/my-attendance"],
    ["NOT-EMP-1001-003", "Salary slip generated", "June 2026 salary slip is available for download.", "Payroll", "Medium", "Unread", false, "Salary Slip", "SS-EMP-1001-2026-06", "/employees/salary-slip"],
    ["NOT-EMP-1001-004", "Profile update approved", "Your profile update request has been approved by HR.", "Profile Updates", "Low", "Read", false, "Profile", "PROFILE-1001", "/employees/my-profile"],
    ["NOT-EMP-1001-005", "Document verification required", "Please upload a clear PAN document for HR verification.", "Documents", "High", "Action Required", true, "Documents", "DOC-PAN-1001", "/employees/my-profile"],
    ["NOT-EMP-1001-006", "Help desk ticket updated", "IT support updated your laptop access ticket.", "Help Desk", "Medium", "Unread", true, "Help Desk", "HD-1001", "/help-desk"],
    ["NOT-EMP-1001-007", "New company announcement", "Town hall is scheduled for Friday at 4 PM.", "Announcements", "Low", "Unread", false, "Announcements", "ANN-2026-07", "/"],
    ["NOT-EMP-1001-008", "Password/security alert", "A new login was detected from Chrome on Windows.", "Security Alerts", "Critical", "Unread", true, "Security", "SEC-1001", "/settings"],
    ["NOT-EMP-1001-009", "Training assigned", "Compliance awareness training has been assigned to you.", "Training", "Medium", "Unread", true, "Training", "TRN-1001", "/performance"],
  ];

  for (const [notificationId, title, message, category, priority, status, actionRequired, relatedModule, relatedRequestId, relatedUrl] of employeeNotifications) {
    const notification = await prisma.notification.upsert({
      where: { notificationId },
      update: { title, message, fullMessage: message, type: category, category, priority, status, isRead: status === "Read", actionRequired, relatedModule, relatedRequestId, relatedUrl, employeeId: employee.id },
      create: {
        notificationId,
        title,
        message,
        fullMessage: message,
        type: category,
        category,
        priority,
        status,
        isRead: status === "Read",
        actionRequired,
        relatedModule,
        relatedRequestId,
        relatedUrl,
        employeeId: employee.id,
        recipients: { create: { employeeId: employee.id, role: "employee", status, isRead: status === "Read", readAt: status === "Read" ? new Date() : null } },
        actions: { create: { label: "Open Related Page", actionType: "open", targetUrl: relatedUrl, status: actionRequired ? "Pending" : "Optional" } },
        history: { create: { action: "Notification Created", actor: "System", notes: category } },
      },
    });
    await prisma.notificationRecipient.upsert({
      where: { notificationId_employeeId: { notificationId: notification.id, employeeId: employee.id } },
      update: { status, isRead: status === "Read", readAt: status === "Read" ? new Date() : null },
      create: { notificationId: notification.id, employeeId: employee.id, role: "employee", status, isRead: status === "Read", readAt: status === "Read" ? new Date() : null },
    });
  }

  const leaveTypeSeed = [
    ["Casual Leave", true], ["Sick Leave", true], ["Earned Leave", true], ["Annual Leave", true],
    ["Maternity Leave", true], ["Paternity Leave", true], ["Emergency Leave", true], ["Bereavement Leave", true],
    ["Marriage Leave", true], ["Study Leave", true], ["Leave Without Pay", false], ["Comp Off", true],
    ["Half Day", true], ["Work From Home", true], ["Short Leave", true], ["Outdoor Duty", true],
  ];
  for (const [name, isPaid] of leaveTypeSeed) {
    await prisma.leaveType.upsert({ where: { name }, update: { isPaid, isActive: true }, create: { name, isPaid, isActive: true } });
  }

  const balanceSeed = [
    ["Casual Leave", 12, 3, 9, 1],
    ["Sick Leave", 10, 2, 8, 0],
    ["Earned Leave", 18, 5, 13, 0],
    ["Annual Leave", 20, 4, 16, 2],
    ["Comp Off", 4, 1, 3, 0],
    ["Work From Home", 12, 2, 10, 1],
    ["Leave Without Pay", 0, 0, 0, 0],
  ];
  for (const [leaveType, allocated, used, remaining, pending] of balanceSeed) {
    await prisma.leaveBalance.upsert({
      where: { employeeCode_leaveType: { employeeCode: employee.employeeId, leaveType } },
      update: { allocated, used, remaining, pending, employeeName: "Aarav Sharma" },
      create: { employeeCode: employee.employeeId, employeeName: "Aarav Sharma", leaveType, allocated, used, remaining, pending },
    });
  }

  const leaveRequest = await prisma.leaveRequest.upsert({
    where: { requestId: "LR-SEED-1001" },
    update: {},
    create: {
      requestId: "LR-SEED-1001",
      employeeName: "Aarav Sharma",
      employeeCode: "EMP-1001",
      employeeEmail: "aarav.sharma@hrms.com",
      department: "Human Resources",
      designation: "HR Executive",
      manager: "Neha Verma",
      leaveType: "Casual Leave",
      startDate: new Date("2026-07-10"),
      endDate: new Date("2026-07-11"),
      totalDays: 2,
      halfDayOption: "None",
      reason: "Family function",
      emergencyContact: "9876512345",
      handoverPerson: "Priya Menon",
      handoverNotes: "Daily HRMS follow-ups handed over",
      contactDuringLeave: "9876543210",
      addressDuringLeave: "Jaipur, Rajasthan",
      currentApprover: "Neha Verma",
      status: "Pending",
      approvals: { create: [{ approver: "Neha Verma", stage: "Reporting Manager Approval", status: "Pending" }, { approver: "HR Team", stage: "HR Verification", status: "Pending" }] },
      history: { create: { action: "Leave Submitted", actor: "System", status: "Pending", notes: "Seed leave request" } },
      comments: { create: { author: "System", message: "Dummy leave request created" } },
      notifications: { create: { title: "Leave submitted", message: "Casual Leave request is pending manager approval", type: "Leave Submitted" } },
    },
  });

  const existingTeamLeave = await prisma.teamLeaveCalendar.findFirst({ where: { employeeCode: "EMP-1002", startDate: new Date("2026-07-10") } });
  if (!existingTeamLeave) {
    await prisma.teamLeaveCalendar.create({ data: { employeeName: "Riya Kapoor", employeeCode: "EMP-1002", department: "Human Resources", leaveType: "Annual Leave", startDate: new Date("2026-07-10"), endDate: new Date("2026-07-12"), status: "Approved" } });
  }

  const existingLeaveCalendar = await prisma.leaveCalendar.findFirst({ where: { employeeCode: "EMP-1001", startDate: new Date("2026-07-10") } });
  if (!existingLeaveCalendar) {
    await prisma.leaveCalendar.create({ data: { employeeName: "Aarav Sharma", employeeCode: "EMP-1001", leaveType: "Casual Leave", startDate: new Date("2026-07-10"), endDate: new Date("2026-07-11"), status: "Pending", source: "Employee" } });
  }

  console.log(`Leave seed data ready: ${leaveRequest.requestId}`);

  const salarySlip = await prisma.salarySlip.upsert({
    where: { employeeId_month_year: { employeeId: employee.id, month: 6, year: 2026 } },
    update: {},
    create: {
      slipNumber: "SS-EMP-1001-2026-06",
      employeeId: employee.id,
      month: 6,
      year: 2026,
      financialYear: "2026-2027",
      payPeriod: "June 2026",
      paidDays: 28,
      lopDays: 1,
      totalWorkingDays: 30,
      presentDays: 24,
      leaveDays: 2,
      overtimeHours: 6.5,
      lateMarks: 2,
      grossSalary: 85000,
      totalEarnings: 92000,
      totalDeductions: 11250,
      taxDeducted: 4500,
      pfEsiDeduction: 3600,
      bonusIncentive: 7000,
      netSalary: 80750,
      netPayWords: "Eighty thousand seven hundred fifty only",
      status: "Paid",
      paymentDate: new Date("2026-06-30"),
      lastProcessedDate: new Date("2026-06-29"),
      panNumber: "ABCDE1234F",
      bankName: "HDFC Bank",
      bankAccountNumber: "50100234567890",
      uanNumber: "100200300400",
      pfNumber: "PF/HYD/12345",
      esicNumber: "ESIC1234567",
      approvalStatus: "Approved",
      earnings: {
        create: [
          { component: "Basic Salary", amount: 42000 },
          { component: "HRA", amount: 18000 },
          { component: "Conveyance Allowance", amount: 2500 },
          { component: "Medical Allowance", amount: 1500 },
          { component: "Special Allowance", amount: 18000 },
          { component: "Performance Bonus", amount: 4000 },
          { component: "Incentive", amount: 3000 },
          { component: "Overtime", amount: 2500 },
          { component: "Arrears", amount: 500 },
          { component: "Other Earnings", amount: 0 },
        ],
      },
      deductions: {
        create: [
          { component: "Provident Fund", amount: 3000 },
          { component: "ESI", amount: 600 },
          { component: "Professional Tax", amount: 200 },
          { component: "TDS / Income Tax", amount: 4500 },
          { component: "Loan Deduction", amount: 1000 },
          { component: "Advance Salary", amount: 0 },
          { component: "Leave Without Pay Deduction", amount: 1500 },
          { component: "Late Deduction", amount: 450 },
          { component: "Other Deductions", amount: 0 },
        ],
      },
      payment: { create: { bankName: "HDFC Bank", accountNumber: "50100234567890", transactionId: "TXN-202606-1001", paymentDate: new Date("2026-06-30"), status: "Paid" } },
      history: { create: { action: "Salary Slip Generated", actor: "Payroll Team", status: "Paid", notes: "June payroll processed" } },
      notifications: { create: { employeeId: employee.id, title: "Salary credited", message: "June 2026 salary has been credited", type: "Salary Credited" } },
    },
  });

  await prisma.payrollRun.upsert({
    where: { runNumber: "PR-2026-06" },
    update: {},
    create: { runNumber: "PR-2026-06", month: 6, year: 2026, financialYear: "2026-2027", status: "Processed", processedBy: "Payroll Team", totalEmployees: 1, grossTotal: 92000, netTotal: 80750 },
  });

  console.log(`Salary slip seed data ready: ${salarySlip.slipNumber}`);

  console.log("Employee profile seed data ready");
  process.exit(0);
};

seedAdmin().catch((error) => {
  console.error(error);
  process.exit(1);
});
