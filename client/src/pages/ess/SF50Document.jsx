import { ArrowLeft, Download, Eye, FileText, History, Printer } from "lucide-react";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const employeeInfo = {
  name: "Deepak Kumar",
  employeeId: "EMP-1001",
  department: "Engineering",
  designation: "Senior Engineer",
  effectiveDate: "June 26, 2026"
};

const documentDetails = {
  personnelActionType: "Position / Employee Data Update",
  actionDate: "June 26, 2026",
  natureOfAction: "Employee record verification",
  authority: "HRMS Personnel Office",
  remarks: "Generated for employee self-service review and official records."
};

const historyRows = [
  { name: "SF-50 Personnel Action - June 2026", date: "Jun 26, 2026", status: "Available" },
  { name: "SF-50 Position Update - March 2026", date: "Mar 12, 2026", status: "Archived" },
  { name: "SF-50 Joining Record - January 2025", date: "Jan 12, 2025", status: "Archived" }
];

const Field = ({ label, value }) => (
  <div className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value}</p>
  </div>
);

const SF50Document = () => {
  const navigate = useNavigate();

const downloadDocument = async (event) => {
  event?.preventDefault();
  event?.stopPropagation();

  const input = document.getElementById("sf50-print-area");

  if (!input) return;

  const canvas = await html2canvas(input, {
    scale: 2,
    useCORS: true,
  });

  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF("p", "mm", "a4");

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

  pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);

  pdf.save("sf-50-document.pdf");
};

  return (
    <div id="sf50-print-area" className="min-h-[calc(100vh-160px)] space-y-5 bg-[#f4f4f4] p-4 text-[#161616] lg:p-6">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <button
          type="button"
          onClick={() => navigate("/hr-dashboard")}
          className="mb-3 inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]"
        >
          <ArrowLeft size={16} />
          Back to Employee Self Service
        </button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Print SF-50</h2>
            <p className="mt-1 text-sm font-semibold text-[#525252]">Review, print, and download your SF-50 personnel action document.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 rounded border border-[#0f62fe] bg-white px-4 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
              <Printer size={16} />
              Print SF-50
            </button>
            <button
              type="button"
                 onClick={downloadDocument}
              className="inline-flex h-10 items-center gap-2 rounded bg-[#0f62fe] px-4 text-white"
            >
              <Download size={16} />
              Download PDF
            </button>
            <a href="#sf50-history" className="inline-flex h-10 items-center gap-2 rounded border border-[#e0e0e0] bg-white px-4 text-sm font-bold text-[#525252] hover:bg-[#f4f4f4]">
              <History size={16} />
              View History
            </a>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
          <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
            <FileText size={18} className="text-[#0f62fe]" />
            <h3 className="text-lg font-bold">Employee Information</h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Employee Name" value={employeeInfo.name} />
            <Field label="Employee ID" value={employeeInfo.employeeId} />
            <Field label="Department" value={employeeInfo.department} />
            <Field label="Position / Designation" value={employeeInfo.designation} />
            <Field label="Effective Date" value={employeeInfo.effectiveDate} />
          </div>
        </section>

        <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
          <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
            <FileText size={18} className="text-[#0f62fe]" />
            <h3 className="text-lg font-bold">SF-50 Document Details</h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Personnel Action Type" value={documentDetails.personnelActionType} />
            <Field label="Action Date" value={documentDetails.actionDate} />
            <Field label="Nature of Action" value={documentDetails.natureOfAction} />
            <Field label="Authority" value={documentDetails.authority} />
            <Field label="Remarks" value={documentDetails.remarks} />
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <h3 className="text-lg font-bold">Document Preview</h3>
        <div className="mt-4 rounded border border-[#c6c6c6] bg-[#fafafa] p-5">
          <div className="mx-auto max-w-3xl border border-[#e0e0e0] bg-white p-6">
            <div className="border-b border-[#161616] pb-3 text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">Standard Form 50</p>
              <h4 className="text-xl font-bold">Notification of Personnel Action</h4>
            </div>
            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <Field label="Name" value={employeeInfo.name} />
              <Field label="Employee ID" value={employeeInfo.employeeId} />
              <Field label="Action" value={documentDetails.natureOfAction} />
              <Field label="Effective Date" value={employeeInfo.effectiveDate} />
              <Field label="Authority" value={documentDetails.authority} />
              <Field label="Remarks" value={documentDetails.remarks} />
            </div>
          </div>
        </div>
      </section>

      <section id="sf50-history" className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <h3 className="text-lg font-bold">SF-50 History</h3>
        <div className="mt-4 overflow-auto rounded border border-[#e0e0e0]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
              <tr>
                {["Document Name", "Date Generated", "Status", "Action"].map((heading) => (
                  <th key={heading} className="px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0]">
              {historyRows.map((row) => (
                <tr key={row.name} className="hover:bg-[#f8fbff]">
                  <td className="px-4 py-3 font-bold">{row.name}</td>
                  <td className="px-4 py-3">{row.date}</td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-[#d0e2ff] bg-[#edf5ff] px-2 py-1 text-xs font-bold text-[#0f62fe]">{row.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button className="inline-flex items-center gap-1 text-xs font-bold text-[#0f62fe]">
                      <Eye size={15} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default SF50Document;
