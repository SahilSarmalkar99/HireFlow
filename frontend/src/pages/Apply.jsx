import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowUpRight, BriefcaseBusiness, Building2, CheckCircle2, Clock3, FileText, MapPin, ShieldCheck, Sparkles, UploadCloud } from "lucide-react";
import api from "../api";
import { APPLICATION_FORMS, getInitialFormData } from "../forms/applicationForms";
import ChatbotWidget from "../components/ChatbotWidget";

function FieldInput({ field, value, onChange }) {
  const base = "w-full rounded-xl border hf-field text-sm";
  if (field.type === "radio") return <div className="flex flex-wrap gap-3">{field.options.map(option => <label key={option} className="inline-flex items-center gap-2 rounded-xl border border-[#e1e8e2] bg-white px-4 py-3 text-sm text-[#34463d]"><input type="radio" name={field.name} value={option} checked={value === option} onChange={onChange} required={field.required}/> {option}</label>)}</div>;
  if (field.type === "textarea") return <textarea className={`${base} min-h-24 resize-y`} value={value || ""} onChange={onChange} required={field.required} />;
  if (field.type === "numberedList") return <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: field.count }, (_, index) => <label key={index} className="text-xs font-semibold text-slate-600">{index + 1}. <input className={`${base} mt-1`} value={value?.[index] || ""} onChange={e => onChange(e, index)} placeholder={`Firm ${index + 1}`}/></label>)}</div>;
  return <input className={base} type={field.type || "text"} min={field.min} value={value || ""} onChange={onChange} required={field.required} />;
}

function ApplicationTable({ table, value, onChange }) {
  return <div className="mt-5">
    <h4 className="mb-3 text-sm font-bold text-slate-800">{table.label}</h4>
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="min-w-full border-collapse text-left text-xs">
        <thead className="bg-slate-50"><tr><th className="min-w-44 border-b border-r border-slate-200 p-3 font-semibold text-slate-600">Particulars</th>{table.columns.map(column => <th key={column} className="min-w-44 border-b border-r border-slate-200 p-3 font-semibold text-slate-600">{column}</th>)}</tr></thead>
        <tbody>{table.rows.map((row, rowIndex) => <tr key={row} className="odd:bg-white even:bg-slate-50/50"><th className="border-r border-b border-slate-200 p-3 align-top font-semibold text-slate-700">{row}</th>{table.columns.map(column => <td key={column} className="border-r border-b border-slate-200 p-2"><input aria-label={`${row} - ${column}`} type={table.numericColumns?.includes(column) ? "number" : "text"} min={table.numericColumns?.includes(column) ? 0 : undefined} className="w-full min-w-36 rounded-lg border hf-table-field" value={value?.[rowIndex]?.[column] || ""} onChange={e => onChange(rowIndex, column, e.target.value)} /></td>)}</tr>)}</tbody>
      </table>
    </div>
    {table.requiredTotal !== undefined && <p className="mt-2 text-xs font-semibold text-slate-600">Total points: {(value || []).reduce((sum, row) => sum + (Number(row?.[table.totalColumn]) || 0), 0)} / {table.requiredTotal}</p>}
  </div>;
}

export default function Apply() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [formData, setFormData] = useState({});
  const [resume, setResume] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState("details");

  useEffect(() => {
    api.get(`/public/jobs/${jobId}`)
      .then(response => {
        const foundJob = response.data;
        setJob(foundJob);
        setFormData(getInitialFormData(foundJob.applicationFormType));
      })
      .catch(err => setError(err.response?.data?.message || "This job is unavailable"))
      .finally(() => setLoading(false));
  }, [jobId]);

  const formType = job?.applicationFormType || "article_oom";
  const config = APPLICATION_FORMS[formType] || APPLICATION_FORMS.article_oom;
  const progress = useMemo(() => {
    let total = 0;
    let completed = 0;
    for (const section of config.sections) {
      for (const field of [...(section.fields || []), ...(section.fieldsAfterTables || [])]) {
        const value = formData[field.name];
        if (field.type === "numberedList") {
          for (const item of value || []) {
            total += 1;
            if (String(item || "").trim()) completed += 1;
          }
        } else {
          total += 1;
          if (String(value || "").trim()) completed += 1;
        }
      }
      for (const table of section.tables || []) {
        for (const row of formData[table.name] || []) {
          for (const column of table.columns) {
            total += 1;
            if (String(row?.[column] || "").trim()) completed += 1;
          }
        }
      }
    }
    return total ? Math.round((completed / total) * 100) : 0;
  }, [config, formData]);

  function updateField(name, value) {
    setFormData(current => ({ ...current, [name]: value }));
  }
  function updateTable(tableName, rowIndex, column, value) {
    setFormData(current => ({
      ...current,
      [tableName]: (current[tableName] || []).map((row, index) => index === rowIndex ? { ...row, [column]: value } : row)
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!formData.name?.trim() || !formData.email?.trim() || !formData.mobileNumber?.trim()) {
      setError("Please complete your name, email address and mobile number.");
      return;
    }
    if (!photo) {
      setError("Please upload your photograph to complete the application.");
      return;
    }
    if (!resume) {
      setError("Please upload your resume. It is used for the recruiter's AI-assisted screening.");
      return;
    }
    if (formType === "professional") {
      const criteria = formData.jobAcceptanceCriteria || [];
      const total = criteria.reduce((sum, row) => sum + (Number(row?.["Criteria weight (points)"]) || 0), 0);
      if (total !== 100) {
        setError(`Your job acceptance criteria must total exactly 100 points. Current total: ${total}.`);
        return;
      }
    }
    const body = new FormData();
    body.append("candidateName", formData.name.trim());
    body.append("candidateEmail", formData.email.trim());
    body.append("phone", formData.mobileNumber.trim());
    body.append("applicationFormType", formType);
    body.append("formData", JSON.stringify(formData));
    body.append("resume", resume);
    if (photo) body.append("photo", photo);
    setBusy(true);
    try {
      await api.post(`/public/jobs/${jobId}/apply`, body);
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.response?.data?.message || "Submission failed. Please check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Loading application form…</div>;
  if (done) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="w-full max-w-lg rounded-3xl border border-slate-100 bg-white p-10 text-center shadow-xl"><CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500"/><p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-emerald-600">Application received</p><h1 className="mt-3 text-3xl font-bold text-slate-900">Thank you for applying.</h1><p className="mt-3 leading-7 text-slate-500">Your application for <strong>{job?.title}</strong> has been submitted to {job?.company}. Our recruitment team will review your details.</p><div className="mt-7 rounded-2xl bg-slate-50 p-4 text-left text-sm text-slate-500"><div className="flex items-center gap-2 font-semibold text-slate-700"><ShieldCheck size={17}/> Your information is protected</div><p className="mt-1">Your resume and photo are stored for recruitment purposes. Resume cleanup follows the configured retention policy.</p></div></div></div>;
  if (!job) return <div className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="rounded-2xl bg-white p-8 text-center shadow"><h1 className="text-xl font-bold">This opportunity is unavailable</h1><p className="mt-2 text-sm text-slate-500">{error}</p></div></div>;

  return <div className="neo-brutal min-h-screen bg-[#fffdf5] text-slate-900">
    <header className="border-b border-slate-200/80 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eaf1eb] text-[#2e5142]"><Sparkles size={20}/></span><span className="text-lg font-extrabold tracking-tight">HireFlow</span></div><span className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500">Candidate application portal</span></div></header>
    <main className="mx-auto max-w-6xl px-4 py-7 md:px-5 md:py-10">
      <div className="hf-panel mb-7 overflow-hidden bg-[#f4d64e] p-6 md:p-9"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-black uppercase tracking-[.2em]">{step === "details" ? "Opportunity overview" : "Application form"}</p><span className="hf-chip">{step === "details" ? "01 / 02" : "02 / 02"}</span></div><h1 className="mt-5 text-3xl font-black tracking-tight md:text-5xl">{job.title}</h1><p className="mt-3 flex items-center gap-2 font-bold"><Building2 size={18}/>{job.company}</p><div className="mt-6 flex flex-wrap gap-2">{[[MapPin, job.location], [BriefcaseBusiness, job.employmentType], [Clock3, job.experience]].filter(([, value]) => value).map(([Icon, value], index) => <span key={index} className="hf-chip inline-flex items-center gap-2"><Icon size={14}/>{value}</span>)}</div></div>
      {step === "details" ? <div className="grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
        <section className="hf-panel bg-white p-6 md:p-8"><p className="hf-eyebrow">Role details</p><h2 className="mt-2 text-2xl font-black">About this opportunity</h2><div className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{job.description || "The recruiter has not added a description yet."}</div>
          <div className="mt-8 border-t border-[#e5ebe6] pt-6"><h3 className="text-lg font-black">Required skills</h3>{job.requiredSkills?.length ? <div className="mt-4 flex flex-wrap gap-2">{job.requiredSkills.map((skill, i) => <span className="hf-chip" key={`${skill}-${i}`}>{skill}</span>)}</div> : <p className="mt-2 text-sm text-slate-500">No specific skills were listed.</p>}</div>
        </section>
        <aside className="space-y-4"><section className="hf-panel bg-white p-6"><p className="hf-eyebrow">Before you apply</p><h3 className="mt-2 text-xl font-black">Application checklist</h3><ul className="mt-4 space-y-3 text-sm font-medium text-slate-700"><li>✓ Choose the right application category</li><li>✓ Keep your photo ready (JPG, PNG or WEBP)</li><li>✓ Keep your resume ready (PDF, DOCX or TXT)</li><li>✓ Complete all required declaration fields</li></ul><div className="mt-5 border-t border-[#e5ebe6] pt-4"><p className="text-xs font-bold uppercase tracking-wider">Form type</p><p className="mt-1 font-black">{config.label}</p></div></section><button type="button" onClick={() => { setStep("form"); window.scrollTo({top:0,behavior:"smooth"}); }} className="hf-button w-full bg-[#f4d64e] px-5 py-4 text-base">Proceed to application <ArrowUpRight size={19}/></button></aside>
      </div> : <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={() => { setStep("details"); window.scrollTo({top:0,behavior:"smooth"}); }} className="hf-button bg-white px-4 py-2 text-sm">← Back to job details</button><div className="hf-panel bg-white px-4 py-3"><span className="text-sm font-black">{progress}% completed</span><div className="mt-2 h-2 w-44 max-w-full overflow-hidden border border-[#e5ebe6] bg-white"><div className="h-full bg-[#f4d64e]" style={{ width: `${progress}%` }}/></div></div></div>
      <form onSubmit={submit} className="space-y-6">
        <section className="candidate-form-section rounded-2xl border border-[#e4eae5] bg-white p-5 shadow-[0_5px_20px_rgba(30,50,39,.045)] md:p-7"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-wider text-[#466e5c]">Attachments</p><h2 className="mt-1 text-xl font-bold">Photo and resume</h2></div><div className="grid gap-4 md:grid-cols-2">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center hover:border-[#8aa795]"><UploadCloud className="text-[#466e5c]" size={25}/><span className="mt-2 text-sm font-semibold">{photo ? photo.name : "Upload your photo *"}</span><span className="mt-1 text-xs text-slate-400">JPG, PNG or WEBP · Max 5 MB · Required</span><input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => setPhoto(e.target.files?.[0] || null)}/></label>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d7e2d9] bg-[#f5f8f5] p-6 text-center hover:border-[#789b87]"><FileText className="text-[#2e5142]" size={25}/><span className="mt-2 text-sm font-semibold">{resume ? resume.name : "Upload your resume *"}</span><span className="mt-1 text-xs text-slate-400">PDF, DOCX or TXT · Max 8 MB · Required for AI screening</span><input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" className="hidden" onChange={e => setResume(e.target.files?.[0] || null)}/></label>
        </div></section>
        {config.sections.map((section, sectionIndex) => <section key={section.title} className="candidate-form-section rounded-2xl border border-[#e4eae5] bg-white p-5 shadow-[0_5px_20px_rgba(30,50,39,.045)] md:p-7"><div className="mb-5 flex items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#eaf1eb] text-sm font-bold text-[#2e5142]">{sectionIndex + 1}</span><h2 className="text-xl font-bold">{section.title}</h2></div>
          {section.fields?.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{section.fields.map(field => <label key={field.name} className={`candidate-form-label block text-sm font-semibold text-slate-700 ${field.wide || field.type === "numberedList" ? "sm:col-span-2" : ""}`}>{field.label}{field.required ? " *" : ""}<div className="mt-2"><FieldInput field={field} value={formData[field.name]} onChange={(event, index) => field.type === "numberedList" ? updateField(field.name, formData[field.name].map((v, i) => i === index ? event.target.value : v)) : updateField(field.name, event.target.value)}/></div></label>)}</div>}
          {section.tables?.map(table => <ApplicationTable key={table.name} table={table} value={formData[table.name]} onChange={(row, column, value) => updateTable(table.name, row, column, value)}/>)}
          {section.fieldsAfterTables?.length > 0 && <div className="mt-5 grid gap-4 sm:grid-cols-2">{section.fieldsAfterTables.map(field => <label key={field.name} className={`candidate-form-label block text-sm font-semibold text-slate-700 ${field.wide ? "sm:col-span-2" : ""}`}>{field.label}{field.required ? " *" : ""}<div className="mt-2"><FieldInput field={field} value={formData[field.name]} onChange={event => updateField(field.name, event.target.value)}/></div></label>)}</div>}
        </section>)}
        <section className="candidate-form-section rounded-2xl border border-[#e4eae5] bg-white p-5 shadow-[0_5px_20px_rgba(30,50,39,.045)] md:p-7"><label className="flex items-start gap-3 text-sm leading-6 text-slate-600"><input type="checkbox" required className="mt-1 h-4 w-4 accent-[#2e5142]"/><span>I confirm that the information provided in this application is accurate and complete, and I consent to its use for recruitment and selection purposes.</span></label>{error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}<button disabled={busy} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2e5142] py-4 font-semibold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#263f34] disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Submitting application…" : "Submit complete application"}<ArrowUpRight size={18}/></button><p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-400"><ShieldCheck size={14}/> Your application is submitted securely to the recruitment team.</p></section>
      </form></>}
    </main>
    <ChatbotWidget />
  </div>;
}
