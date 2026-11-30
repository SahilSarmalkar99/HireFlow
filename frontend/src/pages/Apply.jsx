import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  BriefcaseBusiness, MapPin, Clock3, UploadCloud, CheckCircle2,
  Sparkles, ArrowUpRight, ShieldCheck, FileText, Building2
} from "lucide-react";
import api from "../api";
import Field from "../components/Field";

function inlineBold(text) {
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={index} className="font-semibold text-slate-800">{part.slice(2, -2)}</strong>
      : part
  );
}

function JobDescription({ description }) {
  const lines = (description || "").replace(/\r/g, "").split("\n");
  const blocks = [];
  let paragraph = [];
  let bullets = [];
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  const flushBullets = () => {
    if (bullets.length) blocks.push({ type: "list", items: [...bullets] });
    bullets = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushParagraph(); flushBullets(); continue; }
    if (/^#\s+/.test(line)) { flushParagraph(); flushBullets(); continue; }
    const section = line.match(/^\*\*(.+?)\*\*:?$/);
    if (section) {
      flushParagraph(); flushBullets();
      blocks.push({ type: "heading", text: section[1].replace(/:$/, "") });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      bullets.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }
    flushBullets();
    paragraph.push(line);
  }
  flushParagraph(); flushBullets();

  if (!blocks.length) return <p className="whitespace-pre-line text-[15px] leading-8 text-slate-600">{description}</p>;
  return <div className="space-y-5">
    {blocks.map((block, index) => {
      if (block.type === "heading") return <h3 key={index} className="border-b border-slate-100 pb-2 pt-2 text-base font-bold tracking-tight text-slate-900">{block.text}</h3>;
      if (block.type === "list") return <ul key={index} className="space-y-3">{block.items.map((item, i) => <li key={i} className="flex gap-3 text-[15px] leading-7 text-slate-600"><span className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500"/><span>{inlineBold(item)}</span></li>)}</ul>;
      return <p key={index} className="text-[15px] leading-8 text-slate-600">{inlineBold(block.text)}</p>;
    })}
  </div>;
}

export default function Apply() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ candidateName: "", candidateEmail: "", phone: "" });
  const [resume, setResume] = useState(null);

  useEffect(() => {
    api.get(`/public/jobs/${jobId}`)
      .then(response => setJob(response.data))
      .catch(err => setError(err.response?.data?.message || "This job is unavailable"))
      .finally(() => setLoading(false));
  }, [jobId]);

  function change(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (!resume) return setError("Please attach your resume before submitting.");
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    data.append("resume", resume);
    setBusy(true); setError("");
    try {
      await api.post(`/public/jobs/${jobId}/apply`, data);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed. Please try again.");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Loading opportunity…</div>;
  if (done) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-10 text-center shadow-xl shadow-slate-200/60"><CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500"/><p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-emerald-600">Application received</p><h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">You're on your way.</h1><p className="mt-3 leading-7 text-slate-500">Thank you for applying for <strong>{job?.title}</strong>. Our recruitment team will review your application and contact you if you are shortlisted.</p><div className="mt-7 rounded-2xl bg-slate-50 p-4 text-left text-sm text-slate-500"><div className="flex items-center gap-2 font-semibold text-slate-700"><ShieldCheck size={17}/> Your information is protected</div><p className="mt-1">Your resume is processed for recruitment and scheduled for deletion after 7 days.</p></div></div></div>;
  if (!job) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="rounded-2xl bg-white p-8 text-center shadow-soft"><h1 className="text-xl font-bold">This opportunity is unavailable</h1><p className="mt-2 text-sm text-slate-500">{error}</p></div></div>;

  return <div className="min-h-screen bg-[#f7f7fb] text-slate-900">
    <header className="border-b border-slate-200/80 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><Sparkles size={20}/></span><span className="text-lg font-extrabold tracking-tight">HireFlow</span></div><span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500">Careers · Candidate portal</span></div></header>
    <main className="mx-auto max-w-6xl px-5 py-8 md:py-12">
      <div className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-[#211b46] via-[#34256b] to-[#5943a5] p-7 text-white shadow-xl shadow-violet-950/10 md:p-10">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-violet-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300"/> Now accepting applications</p>
        <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight md:text-5xl">{job.title}</h1>
        <p className="mt-3 flex items-center gap-2 text-lg text-violet-100"><Building2 size={19}/>{job.company}</p>
        <div className="mt-7 flex flex-wrap gap-2">{[[MapPin, job.location], [BriefcaseBusiness, job.employmentType], [Clock3, job.experience]].filter(([, value]) => value).map(([Icon, value]) => <span key={value} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-violet-50"><Icon size={15}/>{value}</span>)}</div>
      </div>
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_390px]">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-9">
          <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-600">The opportunity</p><h2 className="mt-2 text-2xl font-bold tracking-tight">About this role</h2><p className="mt-2 text-sm leading-6 text-slate-500">Explore the role, responsibilities and skills we're looking for.</p></div>
          <JobDescription description={job.description}/>
          {job.requiredSkills?.length > 0 && <div className="mt-8 border-t border-slate-100 pt-7"><h3 className="text-base font-bold">Required skills</h3><p className="mt-1 text-sm text-slate-500">The core capabilities for this position.</p><div className="mt-4 flex flex-wrap gap-2">{job.requiredSkills.map(skill => <span key={skill} className="rounded-full border border-violet-100 bg-violet-50 px-3.5 py-2 text-sm font-medium text-violet-800">{skill}</span>)}</div></div>}
        </section>
        <aside className="lg:sticky lg:top-6">
          <form onSubmit={submit} className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-200/50 md:p-7">
            <div><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-600">Take the next step</p><h2 className="mt-2 text-2xl font-bold tracking-tight">Apply for this role</h2><p className="mt-2 text-sm leading-6 text-slate-500">Share your details and upload your latest resume. It usually takes less than 3 minutes.</p></div>
            <div className="h-px bg-slate-100"/>
            <Field label="Full name" name="candidateName" required value={form.candidateName} onChange={change}/>
            <Field label="Email address" name="candidateEmail" type="email" required value={form.candidateEmail} onChange={change}/>
            <Field label="Phone number" name="phone" type="tel" value={form.phone} onChange={change}/>
            <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-violet-300 hover:bg-violet-50/40"><UploadCloud className="mx-auto text-violet-600" size={25}/><span className="mt-3 block text-sm font-semibold text-slate-800">{resume ? resume.name : "Upload your resume"}</span><span className="mt-1 block text-xs text-slate-400">PDF, DOCX or TXT · Maximum 8 MB</span><input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={event => setResume(event.target.files?.[0] || null)}/></label>
            {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 py-3.5 font-semibold text-white shadow-lg shadow-violet-700/20 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Submitting application…" : "Submit application"}<ArrowUpRight size={17}/></button>
            <p className="flex items-start gap-2 text-xs leading-5 text-slate-400"><ShieldCheck size={15} className="mt-0.5 shrink-0"/>Your details are used only for recruitment. Resume files are scheduled for deletion after 7 days.</p>
          </form>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400"><FileText size={14}/> Secure candidate application portal</div>
        </aside>
      </div>
    </main>
    <footer className="mt-10 border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-xs text-slate-400"><span>© {new Date().getFullYear()} HireFlow</span><span>Hiring, made more thoughtful.</span></div></footer>
  </div>;
}
