import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth";
import api from "../api";
import { Sparkles, LogOut, BriefcaseBusiness, Users, Plus, Search, ExternalLink, X, CalendarDays, ClipboardList, CalendarClock, MailCheck, RefreshCw, Video, MapPin, Clock3, Trash2, Menu, UserCog, Pencil } from "lucide-react";
import ApplicationFormDetails from "../components/ApplicationFormDetails";
import { APPLICATION_FORMS } from "../forms/applicationForms";
import ChatbotWidget from "../components/ChatbotWidget";
import UserManagement from "../components/UserManagement";

const statuses = ["received", "under_review", "shortlisted", "interview_scheduled", "rejected", "hired"];
const badge = { received: "bg-slate-100 text-slate-700", under_review: "bg-amber-100 text-amber-800", shortlisted: "bg-emerald-100 text-emerald-800", interview_scheduled: "bg-violet-100 text-violet-800", rejected: "bg-rose-100 text-rose-800", hired: "bg-blue-100 text-blue-800" };
const emptyJob = { title: "", company: "B. S. SHAH & Co.", location: "Mumbai", employmentType: "Full-time", experience: "", description: "", requiredSkills: "", applicationFormType: "article_oom" };
const emptyInterview = { startAt: "", timezone: "Asia/Kolkata", meetingLink: "", message: "" };

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [jobs, setJobs] = useState([]); const [apps, setApps] = useState([]);
  const [tab, setTab] = useState("overview"); const [search, setSearch] = useState(""); const [jobFilter, setJobFilter] = useState("");
  const [jobSearch, setJobSearch] = useState(""); const [jobStatusFilter, setJobStatusFilter] = useState("all");
  const [showJob, setShowJob] = useState(false); const [editingJobId, setEditingJobId] = useState(null); const [showChatbot, setShowChatbot] = useState(false); const [selected, setSelected] = useState(null);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [jobForm, setJobForm] = useState(emptyJob); const [interview, setInterview] = useState(emptyInterview);
  const [rescheduling, setRescheduling] = useState(false); const [sendingInterview, setSendingInterview] = useState(false);

  async function load() {
    try { const [j, a] = await Promise.all([api.get("/jobs"), api.get("/applications")]); setJobs(j.data); setApps(a.data); }
    catch (e) { setError(e.response?.data?.message || "Could not load dashboard"); }
  }
  useEffect(() => { load(); }, []);
  const filtered = useMemo(() => apps.filter(a => (!jobFilter || String(a.job?._id) === jobFilter) && (!search || `${a.candidateName} ${a.candidateEmail} ${a.job?.title}`.toLowerCase().includes(search.toLowerCase()))), [apps, jobFilter, search]);

  async function deleteJob(job) {
    if (!window.confirm(`Delete “${job.title}”? This removes the job post. Existing applications will remain in the database.`)) return;
    try { await api.delete(`/jobs/${job._id}`); setNotice(`Job “${job.title}” deleted.`); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not delete job"); }
  }
  function openEditJob(job) {
    setEditingJobId(job._id);
    setJobForm({
      title: job.title || "", company: job.company || "", location: job.location || "",
      employmentType: job.employmentType || "Full-time", experience: job.experience || "",
      description: job.description || "", requiredSkills: (job.requiredSkills || []).join(", "),
      applicationFormType: job.applicationFormType || "article_oom"
    });
    setError("");
    setShowJob(true);
  }
  async function createJob(e) {
    e.preventDefault();
    const payload = { ...jobForm, requiredSkills: jobForm.requiredSkills.split(",").map(x => x.trim()).filter(Boolean) };
    try {
      if (editingJobId) await api.patch(`/jobs/${editingJobId}`, payload);
      else await api.post("/jobs", payload);
      setShowJob(false); setEditingJobId(null); setJobForm(emptyJob); await load();
    } catch (e) { setError(e.response?.data?.message || (editingJobId ? "Could not update job" : "Could not create job")); }
  }
  async function changeStatus(id, status) {
    try { await api.patch(`/applications/${id}/status`, { status }); await load(); setSelected(current => current ? { ...current, status } : current); }
    catch (e) { setError(e.response?.data?.message || "Could not update status"); }
  }
  async function deleteApplicationRecord(application) {
    if (!window.confirm(`Delete candidate ${application.candidateName}'s application for "${application.job?.title || "this position"}"? This cannot be undone.`)) return;
    setError(""); setNotice("");
    try {
      await api.delete(`/applications/${application._id}`);
      setApps(current => current.filter(item => item._id !== application._id));
      if (selected?._id === application._id) setSelected(null);
      setNotice(`Application from ${application.candidateName} deleted.`);
    } catch (e) {
      setError(e.response?.data?.message || "Could not delete candidate application.");
    }
  }
  function openCandidate(candidate) {
    setSelected(candidate); setRescheduling(false); setError(""); setNotice("");
    setInterview(candidate.interviewAt ? {
      startAt: toLocalInput(candidate.interviewAt),
      timezone: candidate.interviewTimezone || "Asia/Kolkata", meetingLink: candidate.meetingLink || "", message: candidate.interviewMessage || ""
    } : emptyInterview);
  }
  async function submitInterview(e) {
    e.preventDefault(); setError(""); setNotice("");
    if (!interview.startAt) return setError("Select an interview date and time.");
    // datetime-local is a local wall-clock value; convert it once to ISO UTC
    // so the API never parses a timezone-ambiguous date string.
    const start = new Date(interview.startAt);
    if (Number.isNaN(start.getTime())) return setError("Select a valid interview date and time.");
    if (start.getTime() <= Date.now()) return setError("Interview date and time must be in the future.");
    if (interview.meetingLink && !/^https?:\/\//i.test(interview.meetingLink)) return setError("Meeting link must start with https:// or http://.");
    setSendingInterview(true);
    try {
      const isoInterviewAt = start.toISOString();
      // Send both names for compatibility with older backend builds.
      const payload = { ...interview, startAt: isoInterviewAt, interviewAt: isoInterviewAt };
      const response = rescheduling
        ? await api.patch(`/applications/${selected._id}/interview/reschedule`, payload)
        : await api.post(`/applications/${selected._id}/interview`, payload);
      setSelected(response.data.application); setRescheduling(false);
      setNotice(response.data.message || "Interview invitation sent.");
      await load();
    } catch (e) {
      console.error("Interview scheduling error:", e.response?.data || e);
      setError(e.response?.data?.message || e.response?.data?.detail || "Could not send interview invitation.");
    } finally { setSendingInterview(false); }
  }

  const counts = { total: apps.length, open: jobs.filter(j => j.status === "open").length, shortlisted: apps.filter(a => a.status === "shortlisted").length, interviews: apps.filter(a => a.status === "interview_scheduled").length };
  const alreadySent = Boolean(selected?.interviewInvitationSentAt);

  return <div className="neo-brutal min-h-screen bg-[#fffdf5]">
    <aside className="fixed inset-y-0 hidden w-64 flex-col border-r-2 border-black bg-[#f7d84a] p-5 text-black lg:flex"><div className="flex items-center gap-3 px-2 py-3 text-xl font-bold"><span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-black bg-[#b8f36b] text-black"><Sparkles/></span>HireFlow</div><p className="mb-3 mt-10 px-3 text-xs font-semibold uppercase tracking-widest text-black/60">Workspace</p>{[["overview", "Overview", ClipboardList], ["jobs", "Job postings", BriefcaseBusiness], ["applications", "Applications", Users], ...(user?.role === "admin" ? [["users", "Users", UserCog]] : [])].map(([id, label, Icon]) => <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${tab === id ? "border-2 border-black bg-white text-black" : "text-black/70 hover:bg-white/40 hover:text-black"}`}><Icon size={18}/>{label}</button>)}<div className="mt-auto rounded-2xl border-2 border-black bg-white/60 p-4"><p className="text-sm font-semibold">{user?.name}</p><p className="mt-1 truncate text-xs text-black/60">{user?.email}</p><button onClick={logout} className="mt-4 flex items-center gap-2 text-sm text-slate-300"><LogOut size={16}/> Sign out</button></div></aside>
    <nav className={`fixed inset-x-3 bottom-3 z-20 grid ${user?.role === "admin" ? "grid-cols-4" : "grid-cols-3"} gap-2 rounded-2xl border-2 border-black bg-[#fffdf5] p-2 shadow-[5px_5px_0_#111] lg:hidden`}>{[["overview","Overview",ClipboardList],["jobs","Jobs",BriefcaseBusiness],["applications","Applicants",Users], ...(user?.role === "admin" ? [["users","Users",UserCog]] : [])].map(([id,label,Icon]) => <button key={id} onClick={() => setTab(id)} className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-black ${tab===id ? "bg-[#b8f36b]" : "bg-transparent"}`}><Icon size={18}/>{label}</button>)}</nav>
    <main className="min-w-0 lg:ml-64"><header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/90 px-5 py-4 backdrop-blur md:px-8"><div><p className="text-xs text-slate-400">Recruiter workspace</p><h1 className="text-xl font-bold capitalize">{tab}</h1></div><div className="flex items-center gap-2"><button onClick={() => setShowChatbot(true)} className="flex items-center gap-2 rounded-xl border border-[#dce5de] bg-white px-3 py-2.5 text-sm font-semibold text-[#263b35] transition hover:bg-[#f6f8f5]"><Sparkles size={17}/> <span className="hidden sm:inline">Ask AI</span></button><button onClick={() => { setEditingJobId(null); setJobForm(emptyJob); setError(""); setShowJob(true); }} className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white"><Plus size={17}/> Post a job</button><button onClick={logout} className="rounded-xl border p-2 lg:hidden"><LogOut size={18}/></button></div></header>
      <div className="mx-auto max-w-7xl space-y-7 p-4 pb-28 sm:p-5 sm:pb-28 md:p-8 md:pb-28">{error && !selected && <div className="flex justify-between rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}<button onClick={() => setError("")}><X size={16}/></button></div>}
        {tab === "overview" && <><div><h2 className="text-2xl font-bold">Good to see you, {user?.name?.split(" ")[0]}</h2><p className="mt-1 text-slate-500">Here is what's happening across your hiring pipeline.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total applicants", counts.total, Users], ["Open positions", counts.open, BriefcaseBusiness], ["Shortlisted", counts.shortlisted, Sparkles], ["Interviews", counts.interviews, CalendarDays]].map(([label, value, Icon]) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-soft"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} className="text-brand"/></div><p className="mt-4 text-3xl font-bold">{value}</p></div>)}</div><section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-soft"><div className="mb-4 flex items-center justify-between"><h3 className="font-bold">Recent applications</h3><button onClick={() => setTab("applications")} className="text-sm font-semibold text-brand">View all</button></div><ApplicationTable items={apps.slice(0, 6)} onSelect={openCandidate} onDelete={deleteApplicationRecord}/></section><section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-soft"><h3 className="mb-4 font-bold">Active job postings</h3><JobTable jobs={jobs.filter(j => j.status === "open").slice(0, 5)} onDelete={deleteJob} onEdit={openEditJob}/></section></>}
        {tab === "jobs" && <section className="rounded-2xl border border-[#e4eae5] bg-white p-5 shadow-[0_5px_20px_rgba(30,50,39,.045)] sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-[#263b35]">Your job postings</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input value={jobSearch} onChange={e=>setJobSearch(e.target.value)} placeholder="Search jobs..." className="w-full min-w-0 rounded-xl border border-[#dce5de] py-2.5 pl-9 pr-3 text-sm sm:w-52"/></div>
              <select value={jobStatusFilter} onChange={e=>setJobStatusFilter(e.target.value)} className="rounded-xl border border-[#dce5de] bg-white px-3 py-2.5 text-sm"><option value="all">Status: All</option><option value="open">Open</option><option value="closed">Closed</option></select>
            </div>
          </div>
          <JobTable jobs={jobs.filter(j => (!jobSearch || `${j.title} ${j.company} ${j.location||""}`.toLowerCase().includes(jobSearch.toLowerCase())) && (jobStatusFilter==="all" || String(j.status).toLowerCase()===jobStatusFilter))} onDelete={deleteJob} onEdit={openEditJob}/>
        </section>}
        {tab === "applications" && <section className="rounded-2xl border bg-white p-5 shadow-soft"><div className="mb-5 flex flex-wrap gap-3"><div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search candidates…" className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm"/></div><select value={jobFilter} onChange={e => setJobFilter(e.target.value)} className="rounded-xl border px-3 text-sm"><option value="">All jobs</option>{jobs.map(j => <option key={j._id} value={j._id}>{j.title}</option>)}</select></div><ApplicationTable items={filtered} onSelect={openCandidate} onDelete={deleteApplicationRecord}/></section>}
        {tab === "users" && user?.role === "admin" && <UserManagement />}
      </div>
    </main>
    <ChatbotWidget open={showChatbot} onClose={() => setShowChatbot(false)} />
    {showJob && <Modal title={editingJobId ? "Edit job posting" : "Create a job posting"} close={() => { setShowJob(false); setEditingJobId(null); setJobForm(emptyJob); }}><form onSubmit={createJob} className="space-y-3"><input required placeholder="Job title" className="w-full rounded-xl border p-3" value={jobForm.title} onChange={e => setJobForm({ ...jobForm, title: e.target.value })}/><input required placeholder="Company" className="w-full rounded-xl border p-3" value={jobForm.company} onChange={e => setJobForm({ ...jobForm, company: e.target.value })}/><div className="grid grid-cols-2 gap-3"><input placeholder="Location" className="rounded-xl border p-3" value={jobForm.location} onChange={e => setJobForm({ ...jobForm, location: e.target.value })}/><input placeholder="Experience e.g. 2+ years" className="rounded-xl border p-3" value={jobForm.experience} onChange={e => setJobForm({ ...jobForm, experience: e.target.value })}/></div><select className="w-full rounded-xl border p-3" value={jobForm.employmentType} onChange={e => setJobForm({ ...jobForm, employmentType: e.target.value })}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select><label className="block text-sm font-semibold text-slate-700">Candidate application form<select required className="mt-1 w-full rounded-xl border p-3 font-normal" value={jobForm.applicationFormType} onChange={e => setJobForm({ ...jobForm, applicationFormType: e.target.value })}>{Object.entries(APPLICATION_FORMS).map(([value, form]) => <option key={value} value={value}>{form.label}</option>)}</select><span className="mt-1 block text-xs font-normal text-slate-500">Candidates opening this job's Apply link will automatically receive this form.</span></label><input placeholder="Required skills (comma separated)" className="w-full rounded-xl border p-3" value={jobForm.requiredSkills} onChange={e => setJobForm({ ...jobForm, requiredSkills: e.target.value })}/><textarea required rows="7" placeholder="Job description (Markdown supported: headings, **bold**, and - bullet lists)" className="w-full rounded-xl border p-3" value={jobForm.description} onChange={e => setJobForm({ ...jobForm, description: e.target.value })}/><button className="w-full rounded-xl bg-brand py-3 font-semibold text-white">{editingJobId ? "Save changes" : "Publish job"}</button></form></Modal>}
    {selected && <Modal title="Candidate review" wide close={() => { setSelected(null); setRescheduling(false); }}><div className="candidate-review-grid grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,.95fr)]"><div className="min-w-0 space-y-5"><div><p className="text-xs font-bold uppercase tracking-widest text-violet-600">Application review</p><h3 className="mt-1 text-2xl font-bold">{selected.candidateName}</h3><p className="mt-1 text-sm text-slate-500">{selected.candidateEmail} · {selected.phone || "No phone"}</p><p className="mt-1 text-sm font-medium">{selected.job?.title}</p></div>
      <div className="rounded-2xl bg-violet-50 p-4"><p className="text-xs font-semibold uppercase text-violet-700">AI match score</p><p className="mt-1 text-3xl font-bold text-violet-800">{selected.score ?? "Pending"}{selected.score != null ? "/10" : ""}</p><p className="mt-2 text-sm text-slate-600">{selected.analysis?.reasoning || selected.agentError || "Analysis is not available yet."}</p></div>
      {selected.resumeUrl && <a className="inline-flex items-center gap-2 text-sm font-semibold text-brand" href={selected.resumeUrl} target="_blank" rel="noreferrer">Open resume <ExternalLink size={15}/></a>}
      <ApplicationFormDetails application={selected}/>
      <div><p className="mb-2 text-sm font-semibold">Matching skills</p><div className="flex flex-wrap gap-2">{(selected.analysis?.matching_skills || []).map(x => <span key={x} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">{x}</span>)}</div><p className="mb-2 mt-3 text-sm font-semibold">Missing skills</p><div className="flex flex-wrap gap-2">{(selected.analysis?.missing_skills || []).map(x => <span key={x} className="rounded-full bg-rose-50 px-2.5 py-1 text-xs text-rose-700">{x}</span>)}</div></div>
      </div><div className="min-w-0 space-y-5"><label className="block text-sm font-semibold">Application status<select value={selected.status} onChange={e => changeStatus(selected._id, e.target.value)} className="mt-2 w-full rounded-xl border p-3">{statuses.map(s => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}</select></label>
      {alreadySent && !rescheduling && <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><div className="flex items-center gap-2 font-semibold text-emerald-800"><MailCheck size={18}/> Interview invitation sent</div><p className="mt-2 text-sm text-emerald-800">Sent on {new Date(selected.interviewInvitationSentAt).toLocaleString()}. The original invitation cannot be sent again.</p><div className="mt-3 space-y-1 text-sm text-emerald-900"><p><strong>Start:</strong> {selected.interviewAt ? new Date(selected.interviewAt).toLocaleString("en-IN", { timeZone: selected.interviewTimezone || "Asia/Kolkata" }) : "—"}</p>{selected.meetingLink && <a className="inline-flex items-center gap-1 font-semibold underline" href={selected.meetingLink} target="_blank" rel="noreferrer">Meeting link <ExternalLink size={13}/></a>}</div><button type="button" onClick={() => { setInterview({ startAt: toLocalInput(selected.interviewAt), timezone: selected.interviewTimezone || "Asia/Kolkata", meetingLink: selected.meetingLink || "", message: selected.interviewMessage || "" }); setRescheduling(true); setError(""); }} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={15}/> Reschedule interview</button></div>}
      {(!alreadySent || rescheduling) && <form onSubmit={submitInterview} className="space-y-3 rounded-2xl border border-slate-200 p-4"><div><h4 className="flex items-center gap-2 font-semibold"><CalendarClock size={18}/>{rescheduling ? "Reschedule interview" : "Schedule interview"}</h4><p className="mt-1 text-xs text-slate-500">{rescheduling ? "The candidate will receive an updated invitation. The original invitation will not be resent." : "The invitation can be sent once. After it is sent, use Reschedule to make changes."}</p></div><label className="block text-xs font-semibold text-slate-600">Interview date & time<input name="startAt" type="datetime-local" required value={interview.startAt} onChange={e => setInterview({ ...interview, startAt: e.target.value })} className="mt-1 w-full rounded-xl border p-3 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Timezone<select name="timezone" value={interview.timezone || "Asia/Kolkata"} onChange={e => setInterview({ ...interview, timezone: e.target.value })} required className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"><option value="Asia/Kolkata">Mumbai, India (IST)</option><option value="UTC">UTC</option><option value="Asia/Dubai">Dubai (GST)</option><option value="Asia/Singapore">Singapore (SGT)</option><option value="Asia/Tokyo">Tokyo (JST)</option><option value="Europe/London">London (GMT/BST)</option><option value="Europe/Paris">Paris (CET/CEST)</option><option value="America/New_York">New York (ET)</option><option value="America/Chicago">Chicago (CT)</option><option value="America/Denver">Denver (MT)</option><option value="America/Los_Angeles">Los Angeles (PT)</option><option value="Australia/Sydney">Sydney (AET)</option></select></label><label className="block text-xs font-semibold text-slate-600">Meeting link (optional)<input type="url" value={interview.meetingLink} onChange={e => setInterview({ ...interview, meetingLink: e.target.value })} className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder="https://meet.google.com/..."/></label><label className="block text-xs font-semibold text-slate-600">Message to candidate<textarea value={interview.message} onChange={e => setInterview({ ...interview, message: e.target.value })} rows="3" className="mt-1 w-full rounded-xl border p-3 text-sm" placeholder="Add instructions or anything the candidate should prepare."/></label>{error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}<div className="flex gap-2"><button disabled={sendingInterview} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-semibold text-white disabled:opacity-60">{sendingInterview ? "Sending…" : rescheduling ? "Confirm reschedule & email" : "Schedule & send invitation"}</button>{rescheduling && <button type="button" onClick={() => setRescheduling(false)} className="rounded-xl border px-4 text-sm font-semibold">Cancel</button>}</div></form>}
      {notice && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      </div></div></Modal>}
  </div>;
}

function JobTable({ jobs, onDelete, onEdit }) {
  async function copyApplyLink(id) {
    const url = `${window.location.origin}/apply/${id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt("Copy application URL", url); }
  }
  return <div className="space-y-3">{jobs.length ? jobs.map(j => <div key={j._id} className="hf-panel flex flex-wrap items-start justify-between gap-4 bg-white p-4 sm:p-5">
    <div className="min-w-0 flex-1">
      <p className="break-words font-bold text-[#20372d]">{j.title}</p>
      <p className="mt-1 text-sm text-slate-500">{j.company} · {j.location || "Remote/unspecified"} · {j.applicationCount || 0} applicants</p>
      <p className="mt-2 text-xs text-slate-500">Form: {APPLICATION_FORMS[j.applicationFormType]?.label || "Articleship — OOM Form"}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a href={`${window.location.origin}/apply/${j._id}`} target="_blank" rel="noreferrer" className="break-all text-xs font-medium text-[#24558a] hover:underline">Apply URL: {window.location.origin}/apply/{j._id}</a>
        <button type="button" onClick={() => copyApplyLink(j._id)} className="inline-flex items-center gap-1 rounded-lg border border-[#dce5de] px-2 py-1 text-xs font-semibold text-[#405148] hover:bg-[#f5f7f4]"><ClipboardList size={13}/> Copy link</button>
      </div>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <span className={`rounded-full border px-3 py-1 text-xs font-medium ${String(j.status).toLowerCase()==="open"?"border-[#cbdccf] bg-[#eef7ef] text-[#3d704d]":"border-slate-200 bg-slate-50 text-slate-500"}`}>{j.status}</span>
      <button type="button" title="Edit job post" onClick={() => onEdit?.(j)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-300" aria-label={`Edit ${j.title}`}><Pencil size={14}/> Edit</button>
      <button type="button" title="Delete job post" onClick={() => onDelete?.(j)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-300" aria-label={`Delete ${j.title}`}><Trash2 size={14}/> Delete</button>
    </div>
  </div>) : <p className="py-10 text-center text-sm text-slate-500">No job postings match your filters.</p>}</div>;
}
function ApplicationTable({ items, onSelect, onDelete }) {
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[760px] text-left text-sm">
      <thead className="text-xs uppercase tracking-wide text-slate-400">
        <tr>
          <th className="pb-3">Candidate</th><th className="pb-3">Position</th><th className="pb-3">AI score</th><th className="pb-3">Status</th><th className="pb-3">Applied</th><th className="pb-3 text-right">Actions</th>
        </tr>
      </thead>
      <tbody>{items.map(a => <tr key={a._id} className="border-t border-slate-100 transition-colors hover:bg-slate-50/70">
        <td className="py-3"><p className="font-semibold text-slate-800">{a.candidateName}</p><p className="text-xs text-slate-400">{a.candidateEmail}</p></td>
        <td className="text-slate-600">{a.job?.title || "—"}</td>
        <td className="font-semibold text-slate-700">{a.score ?? "Pending"}</td>
        <td><span className={`rounded-full px-2.5 py-1 text-xs ${badge[a.status] || badge.received}`}>{a.status?.replaceAll("_", " ")}</span></td>
        <td className="text-slate-500">{new Date(a.createdAt).toLocaleDateString()}</td>
        <td className="py-3">
          <div className="flex min-w-[160px] justify-end gap-2">
            <button type="button" onClick={() => onSelect(a)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#cbdccf] bg-[#f1f7f1] px-3 py-2 text-xs font-bold text-[#315b43] transition hover:border-[#9fbea6] hover:bg-[#e5f1e6] focus:outline-none focus:ring-2 focus:ring-[#a9c8af]" aria-label={`Review ${a.candidateName}`}>
              <ExternalLink size={14}/> Review
            </button>
            <button type="button" onClick={() => onDelete?.(a)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-300" aria-label={`Delete ${a.candidateName}`}>
              <Trash2 size={14}/> Delete
            </button>
          </div>
        </td>
      </tr>)}</tbody>
    </table>
    {!items.length && <p className="py-8 text-center text-sm text-slate-400">No applications found.</p>}
  </div>;
}
function Modal({ title, close, children, wide = false }) { return <div className="fixed inset-0 z-30 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm"><div className={`modal-card ${wide ? "candidate-review-modal max-w-5xl" : "max-w-2xl"} max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl`}><div className="mb-5 flex items-center justify-between"><h3 className="text-lg font-bold">{title}</h3><button onClick={close} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X/></button></div>{children}</div></div>; }
