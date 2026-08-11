import {
  BadgeCheck,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  UsersRound,
  WalletCards
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AlishbaLogoMark from "../../components/AlishbaLogoMark";
import { useAuth } from "../../context/AuthContext";

const Login = () => {
  const [form, setForm] = useState({ email: "admin@hrms.com", password: "Admin@12345" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(form);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const capabilities = [
    "Employee Management",
    "Attendance Tracking",
    "Leave Management",
    "Payroll Automation",
    "Performance Reviews",
    "Recruitment",
    "Compliance"
  ];

  const features = [
    {
      title: "Employee Management",
      description: "Manage your entire workforce from one dashboard.",
      icon: UsersRound
    },
    {
      title: "Attendance",
      description: "Real-time attendance tracking with reports.",
      icon: CalendarCheck2
    },
    {
      title: "Payroll",
      description: "Automate salary processing.",
      icon: WalletCards
    },
    {
      title: "Secure Login",
      description: "JWT Authentication & Role Based Access.",
      icon: ShieldCheck
    }
  ];

  const trustItems = [
    { title: "Protected by JWT Authentication", icon: Fingerprint },
    { title: "Role Based Access", icon: BadgeCheck },
    { title: "256-bit Secure Session", icon: KeyRound }
  ];

  return (
    <main className="login-shell min-h-screen overflow-hidden bg-[#F8FAFC] text-[#0F172A] lg:grid lg:grid-cols-[45%_55%]">
      <section className="login-brand-panel relative flex min-h-[52vh] overflow-hidden bg-[linear-gradient(145deg,#020617_0%,#0F172A_42%,#1E40AF_100%)] px-6 py-8 text-white sm:px-10 lg:min-h-screen lg:items-center lg:px-12 xl:px-16">
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:linear-gradient(rgba(255,255,255,.85)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.85)_1px,transparent_1px)] [background-size:40px_40px]" />
        <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#38BDF8]/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-6 right-[-7rem] h-80 w-80 rounded-full bg-[#06B6D4]/20 blur-3xl" />
        <div className="pointer-events-none absolute left-[52%] top-[18%] h-36 w-36 rounded-full border border-white/10 bg-white/5 blur-sm" />
        <div className="pointer-events-none absolute right-[16%] top-[8%] h-3 w-3 rounded-full bg-[#38BDF8]/70 blur-[1px]" />
        <div className="pointer-events-none absolute bottom-[22%] left-[10%] h-2 w-2 rounded-full bg-white/70 blur-[1px]" />

        <div className="relative z-10 flex w-full flex-col gap-10 py-2 lg:justify-between lg:py-0">
          <div>
            <div className="login-logo-lockup animate-fade-in flex items-center gap-3">
              <div className="grid h-16 w-16 place-items-center rounded-2xl border border-white/15 bg-white shadow-[0_18px_45px_rgba(56,189,248,0.18)]">
                <AlishbaLogoMark className="h-12 w-12" />
              </div>
              <div>
                <p className="text-xl font-extrabold leading-tight tracking-wide text-white">AlishbaTech</p>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#38BDF8]">HRMS</p>
              </div>
            </div>

            <div className="animate-fade-in mt-12 max-w-2xl lg:mt-20">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-[#BAE6FD] shadow-2xl shadow-blue-950/20 backdrop-blur-xl">
                <Sparkles size={14} />
                Enterprise HR Intelligence
              </div>
              <h1 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-[-0.02em] text-white sm:text-5xl xl:text-[3.45rem]">
                Empower your workforce with one intelligent HR platform.
              </h1>
              <div className="mt-8 grid max-w-xl grid-cols-1 gap-3 text-sm font-semibold text-blue-50/90 sm:grid-cols-2">
                {capabilities.map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <CheckCircle2 className="shrink-0 text-[#38BDF8]" size={17} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="animate-fade-in grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {features.map(({ title, description, icon: Icon }) => (
              <div key={title} className="group rounded-3xl border border-white/12 bg-white/[0.085] p-4 shadow-[0_24px_70px_rgba(2,6,23,0.22)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-[#38BDF8]/45 hover:bg-white/[0.13] hover:shadow-[0_28px_80px_rgba(56,189,248,0.18)]">
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-2xl bg-white/95 text-[#1E40AF] shadow-lg shadow-blue-950/20 transition duration-300 group-hover:text-[#06B6D4]">
                  <Icon size={20} strokeWidth={2.2} />
                </div>
                <p className="text-sm font-extrabold text-white">{title}</p>
                <p className="mt-2 text-xs font-medium leading-5 text-blue-100/75">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative grid min-h-[48vh] place-items-center overflow-hidden px-5 py-10 sm:px-8 lg:min-h-screen lg:p-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(56,189,248,0.16),transparent_28%),radial-gradient(circle_at_82%_74%,rgba(37,99,235,0.12),transparent_26%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:linear-gradient(#0F172A_1px,transparent_1px),linear-gradient(90deg,#0F172A_1px,transparent_1px)] [background-size:36px_36px]" />
        <div className="pointer-events-none absolute right-12 top-12 h-24 w-24 rounded-full bg-[#38BDF8]/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-16 left-12 h-32 w-32 rounded-full bg-[#2563EB]/10 blur-3xl" />

        <form onSubmit={submit} className="animate-card-float relative z-10 w-full max-w-[29rem] rounded-[32px] border border-white bg-white p-6 shadow-[0_32px_90px_rgba(15,23,42,0.14)] sm:p-8">
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <div className="mb-7 flex items-center gap-3">
                <div className="grid h-14 w-14 place-items-center rounded-2xl border border-slate-100 bg-white shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
                  <AlishbaLogoMark className="h-12 w-12" />
                </div>
                <div>
                  <p className="text-lg font-extrabold leading-tight text-[#0F172A]">AlishbaTech</p>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2563EB]">HRMS</p>
                </div>
              </div>
              <h2 className="text-3xl font-extrabold tracking-[-0.02em] text-[#0F172A]">Welcome Back</h2>
              <p className="mt-3 text-sm font-medium leading-6 text-slate-500">Sign in to your AlishbaTech HRMS account.</p>
            </div>
          </div>

          {error && <p className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

          <div className="space-y-5">
            <label className="block text-sm font-bold text-[#0F172A]">
              Email
              <span className="mt-2 flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 text-slate-400 shadow-sm transition duration-300 hover:border-blue-200 hover:bg-white focus-within:border-[#2563EB] focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.12),0_12px_34px_rgba(37,99,235,0.10)]">
                <Mail size={19} strokeWidth={2.2} />
                <input className="h-full w-full bg-transparent text-sm font-semibold text-[#0F172A] outline-none placeholder:text-slate-400" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </span>
            </label>
            <label className="block text-sm font-bold text-[#0F172A]">
              Password
              <span className="mt-2 flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 text-slate-400 shadow-sm transition duration-300 hover:border-blue-200 hover:bg-white focus-within:border-[#2563EB] focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.12),0_12px_34px_rgba(37,99,235,0.10)]">
                <LockKeyhole size={19} strokeWidth={2.2} />
                <input className="h-full w-full bg-transparent text-sm font-semibold text-[#0F172A] outline-none placeholder:text-slate-400" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <Eye className="shrink-0 text-slate-400" size={19} strokeWidth={2.2} />
              </span>
            </label>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 text-sm">
            <label className="flex items-center gap-2 font-semibold text-slate-600">
              <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]" />
              Remember Me
            </label>
            <a className="font-bold text-[#2563EB] transition duration-300 hover:text-[#1E40AF]" href="#" onClick={(event) => event.preventDefault()}>
              Forgot Password
            </a>
          </div>

          <button className="login-button mt-7 inline-flex h-14 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#1E40AF] via-[#2563EB] to-[#06B6D4] px-5 text-sm font-bold text-white shadow-[0_18px_38px_rgba(37,99,235,0.28)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_48px_rgba(37,99,235,0.34)] disabled:cursor-not-allowed disabled:opacity-60" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </button>

          <div className="mt-7 grid gap-3 border-t border-slate-100 pt-6">
            {trustItems.map(({ title, icon: Icon }) => (
              <div key={title} className="flex items-center gap-3 text-xs font-bold text-slate-500">
                <span className="grid h-7 w-7 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <Icon size={15} strokeWidth={2.3} />
                </span>
                {title}
              </div>
            ))}
          </div>
        </form>
      </section>
    </main>
  );
};

export default Login;
