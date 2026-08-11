import {
  ArrowLeft,
  CalendarCheck,
  Download,
  Eye,
  FileText,
  HeartPulse,
  Mail,
  ShieldCheck,
  Sparkles,
  Wallet,
  CheckCircle2
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const benefits = [
  {
    name: "Health Insurance",
    description: "Comprehensive medical coverage for employee and eligible dependents.",
    eligibility: "All active full-time employees",
    coverage: "Hospitalization, OPD, emergency care, and prescriptions",
    documents: ["Health policy.pdf", "Network hospitals.pdf"],
    status: "Enrolled",
    renewal: "Dec 31, 2026",
    icon: HeartPulse
  },
  {
    name: "Dental Benefits",
    description: "Preventive and restorative dental care coverage.",
    eligibility: "Employees after probation completion",
    coverage: "Annual cleaning, fillings, root canal support",
    documents: ["Dental plan.pdf"],
    status: "Available",
    renewal: "Jan 15, 2027",
    icon: ShieldCheck
  },
  {
    name: "Vision Benefits",
    description: "Eye checkups, lens, and frame reimbursement program.",
    eligibility: "All active employees",
    coverage: "Annual eye exam and frame allowance",
    documents: ["Vision coverage.pdf"],
    status: "Available",
    renewal: "Mar 01, 2027",
    icon: Eye
  },
  {
    name: "Life Insurance",
    description: "Employer-sponsored life insurance protection.",
    eligibility: "All confirmed employees",
    coverage: "Base coverage plus optional top-up",
    documents: ["Life insurance terms.pdf"],
    status: "Enrolled",
    renewal: "Dec 31, 2026",
    icon: ShieldCheck
  },
  {
    name: "Retirement Plans",
    description: "Long-term savings and retirement contribution plans.",
    eligibility: "All payroll employees",
    coverage: "PF, voluntary contribution, retirement advisory",
    documents: ["Retirement guide.pdf"],
    status: "Enrolled",
    renewal: "Apr 01, 2027",
    icon: Wallet
  },
  {
    name: "Wellness Programs",
    description: "Wellbeing, fitness, counseling, and preventive health support.",
    eligibility: "All employees",
    coverage: "Fitness sessions, mental health support, wellness checks",
    documents: ["Wellness calendar.pdf"],
    status: "Open",
    renewal: "Monthly",
    icon: Sparkles
  },
  {
    name: "Employee Discounts",
    description: "Partner discounts for travel, devices, learning, and lifestyle.",
    eligibility: "All active employees",
    coverage: "Partner offers and employee-only coupons",
    documents: ["Discount partners.pdf"],
    status: "Available",
    renewal: "Ongoing",
    icon: CheckCircle2
  },
  {
    name: "Paid Time Off",
    description: "Annual leave, sick leave, casual leave, and holiday benefits.",
    eligibility: "All active employees",
    coverage: "Leave balance, holidays, and time-off policies",
    documents: ["PTO policy.pdf"],
    status: "Active",
    renewal: "Jan 01, 2027",
    icon: CalendarCheck
  }
];

const myBenefits = [
  { title: "Current enrolled benefits", items: ["Health Insurance", "Life Insurance", "Retirement Plans", "Paid Time Off"] },
  { title: "Pending requests", items: ["Dental Benefits enrollment review", "Vision Benefits dependent update"] },
  { title: "Previous benefit history", items: ["Wellness reimbursement approved", "Health policy renewed", "PTO balance carried forward"] }
];

const Field = ({ label, value }) => (
  <div className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value}</p>
  </div>
);

const BenefitsLibrary = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(benefits[0]);

  const summary = useMemo(() => ({
    total: benefits.length,
    active: benefits.filter((benefit) => ["Enrolled", "Active", "Open"].includes(benefit.status)).length,
    enrollment: "75%",
    events: 3
  }), []);

  const downloadBenefit = (benefit) => {
    const content = `
      <html>
        <head><meta charset="utf-8"><title>${benefit.name}</title></head>
        <body>
          <h1>${benefit.name}</h1>
          <p><strong>Description:</strong> ${benefit.description}</p>
          <p><strong>Eligibility:</strong> ${benefit.eligibility}</p>
          <p><strong>Coverage Details:</strong> ${benefit.coverage}</p>
          <p><strong>Enrollment Status:</strong> ${benefit.status}</p>
          <p><strong>Expiry / Renewal Date:</strong> ${benefit.renewal}</p>
          <h2>Documents</h2>
          <ul>${benefit.documents.map((document) => `<li>${document}</li>`).join("")}</ul>
        </body>
      </html>
    `;
    const blob = new Blob([content], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${benefit.name.toLowerCase().replaceAll(" ", "-")}.doc`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-[calc(100vh-160px)] space-y-5 bg-[#f4f4f4] p-4 text-[#161616] lg:p-6">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <button
          type="button"
          onClick={() => navigate("/hr-dashboard")}
          className="mb-3 inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]"
        >
          <ArrowLeft size={16} />
          Back to Employee Self Service
        </button>
        <h2 className="text-2xl font-bold">Benefits Library</h2>
        <p className="mt-1 text-sm font-semibold text-[#525252]">Review available benefits, enrollment status, documents, and benefit history.</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Available Benefits", value: summary.total, icon: FileText },
          { label: "Active Benefits", value: summary.active, icon: ShieldCheck },
          { label: "Enrollment Status", value: summary.enrollment, icon: CheckCircle2 },
          { label: "Upcoming Benefit Events", value: summary.events, icon: CalendarCheck }
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-lg border border-[#e0e0e0] bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#525252]">{label}</p>
              <Icon size={19} className="text-[#0f62fe]" />
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-[#e0e0e0] bg-white p-4">
          <h3 className="text-lg font-bold">Benefit Categories</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {benefits.map(({ name, description, status, icon: Icon }) => (
              <button
                key={name}
                onClick={() => setSelected(benefits.find((benefit) => benefit.name === name))}
                className="rounded-lg border border-[#e0e0e0] bg-white p-4 text-left transition hover:border-[#0f62fe] hover:bg-[#f8fbff]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded border border-[#e0e0e0] bg-[#f4f4f4] text-[#0f62fe]">
                    <Icon size={21} />
                  </span>
                  <span className="rounded border border-[#d0e2ff] bg-[#edf5ff] px-2 py-1 text-xs font-bold text-[#0f62fe]">{status}</span>
                </div>
                <p className="mt-3 text-base font-bold">{name}</p>
                <p className="mt-1 text-sm font-semibold leading-5 text-[#525252]">{description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-[#e0e0e0] bg-white p-4">
          <h3 className="text-lg font-bold">Benefit Details</h3>
          <div className="mt-4 grid gap-3">
            <Field label="Benefit Name" value={selected.name} />
            <Field label="Description" value={selected.description} />
            <Field label="Eligibility" value={selected.eligibility} />
            <Field label="Coverage Details" value={selected.coverage} />
            <Field label="Enrollment Status" value={selected.status} />
            <Field label="Expiry / Renewal Date" value={selected.renewal} />
            <div className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">Documents</p>
              <div className="mt-2 space-y-1">
                {selected.documents.map((document) => <p key={document} className="text-sm font-bold text-[#161616]">{document}</p>)}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-xs font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
              <Eye size={15} />
              View Details
            </button>
            <button onClick={() => downloadBenefit(selected)} className="inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-xs font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
              <Download size={15} />
              Download Benefit Document
            </button>
            <button className="inline-flex h-9 items-center gap-2 rounded bg-[#0f62fe] px-3 text-xs font-bold text-white hover:bg-[#0043ce]">
              <CheckCircle2 size={15} />
              Enroll / Update Selection
            </button>
            <a href="mailto:hr@alishbatech.com" className="inline-flex h-9 items-center gap-2 rounded border border-[#e0e0e0] bg-white px-3 text-xs font-bold text-[#525252] hover:bg-[#f4f4f4]">
              <Mail size={15} />
              Contact HR
            </a>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <h3 className="text-lg font-bold">My Benefits</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {myBenefits.map((group) => (
            <div key={group.title} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
              <p className="text-sm font-bold text-[#161616]">{group.title}</p>
              <div className="mt-3 space-y-2">
                {group.items.map((item) => <p key={item} className="text-xs font-semibold text-[#525252]">{item}</p>)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default BenefitsLibrary;
