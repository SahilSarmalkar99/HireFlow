import { useEffect, useState } from "react";
import { Search, CalendarClock, Eye } from "lucide-react";
import api from "../lib/api";
import ScorePill from "../components/ScorePill";
import CandidateModal from "../components/CandidateModal";
export default function Candidates() {
  const [rows,setRows]=useState([]); const [jobs,setJobs]=useState([]); const [search,setSearch]=useState(""); const [jobId,setJobId]=useState(""); const [status,setStatus]=useState(""); const [selected,setSelected]=useState(null); const [error,setError]=useState("");
  const load=()=>api.get("/candidates",{params:{search,jobId,status}}).then(r=>setRows(r.data.candidates)).catch(()=>setError("Unable to load candidates."));
  useEffect(()=>{api.get("/jobs").then(r=>setJobs(r.data.jobs));},[]);
  useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t);},[search,jobId,status]);
  return <><div className="mb-7"><p className="eyebrow">TALENT PIPELINE</p><h1 className="page-title">Candidates</h1><p className="muted">Review applications, AI insights and interview progress.</p></div>
    <div className="panel p-4 mb-4 flex flex-wrap gap-3"><div className="relative flex-1 min-w-48"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input className="field pl-9" placeholder="Search name or email…" value={search} onChange={e=>setSearch(e.target.value)}/></div><select className="field w-auto min-w-40" value={jobId} onChange={e=>setJobId(e.target.value)}><option value="">All jobs</option>{jobs.map(j=><option key={j._id} value={j._id}>{j.title}</option>)}</select><select className="field w-auto min-w-40" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{["New","Under Review","Shortlisted","Interview Scheduled","Selected","Rejected"].map(s=><option key={s}>{s}</option>)}</select></div>
    {error&&<div className="notice">{error}</div>}
    <div className="panel overflow-hidden"><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Candidate</th><th>Applied for</th><th>Experience</th><th>AI score</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(c=><tr key={c._id}><td><div className="font-semibold">{c.name}</div><div className="text-xs text-slate-400">{c.email}</div></td><td>{c.job?.title}</td><td>{c.experienceYears} yrs</td><td><ScorePill score={c.agent?.suitabilityScore}/></td><td><span className="tag tag-gray">{c.status}</span></td><td><button onClick={()=>setSelected(c)} className="text-brand font-semibold inline-flex items-center gap-1"><Eye size={15}/> Review</button></td></tr>)}</tbody></table></div>{rows.length===0&&<div className="p-10 text-center text-slate-500">No candidates match these filters.</div>}</div>
    {selected&&<CandidateModal candidateId={selected._id} onClose={()=>setSelected(null)} onUpdated={load}/>}
  </>;
}
