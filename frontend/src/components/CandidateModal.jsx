import { useEffect, useState } from "react";
import { X, CalendarClock, FileText } from "lucide-react";
import api from "../lib/api";
import ScorePill from "./ScorePill";
export default function CandidateModal({ candidateId, onClose, onUpdated }) {
  const [candidate, setCandidate] = useState(null); const [status, setStatus] = useState(""); const [notes, setNotes] = useState(""); const [error, setError] = useState("");
  const [interview, setInterview] = useState({ startAt: "", endAt: "", timezone: "Asia/Kolkata", meetingLink: "", message: "" });
  const load = () => api.get(`/candidates/${candidateId}`).then(r => { setCandidate(r.data.candidate); setStatus(r.data.candidate.status); setNotes(r.data.candidate.recruiterNotes || ""); });
  useEffect(() => { load(); }, [candidateId]);
  async function save() { try { await api.patch(`/candidates/${candidateId}/status`, { status, recruiterNotes: notes }); await load(); onUpdated(); } catch (e) { setError(e.response?.data?.message || "Update failed."); } }

async function schedule(e) {
  e.preventDefault();
  setError("");

  try {
    if (!interview.startAt) {
      setError("Please select an interview date and time.");
      return;
    }

    const start = new Date(interview.startAt);

    if (Number.isNaN(start.getTime())) {
      setError("Please select a valid interview date.");
      return;
    }

    if (start <= new Date()) {
      setError("Interview date must be in the future.");
      return;
    }

    const payload = {
      startAt: start.toISOString(),
      timezone: interview.timezone,
      meetingLink: interview.meetingLink,
      message: interview.message
    };

    await api.post(`/candidates/${candidateId}/interview`, payload);

    await load();
    onUpdated();
    setError("");
  } catch (e) {
    console.error("Interview scheduling error:", e.response?.data || e);

    setError(
      e.response?.data?.message ||
      "Could not schedule interview."
    );
  }
}

  if (!candidate) return <div className="modal-backdrop"><div className="modal-card">Loading candidate…</div></div>;
  return <div className="modal-backdrop items-start overflow-y-auto py-6"><div className="modal-card max-w-3xl"><div className="flex justify-between"><div><p className="eyebrow">APPLICATION REVIEW</p><h2 className="text-2xl font-bold">{candidate.name}</h2><p className="muted">{candidate.email} · {candidate.phone}</p></div><button onClick={onClose}><X /></button></div>
    {error && <div className="notice my-3">{error}</div>}
    <div className="grid sm:grid-cols-3 gap-3 my-5"><div className="subpanel"><div className="muted text-xs">AI suitability</div><div className="text-xl font-bold mt-1">{candidate.agent?.suitabilityScore ?? "Pending"}{candidate.agent?.suitabilityScore != null ? "/10" : ""}</div><ScorePill score={candidate.agent?.suitabilityScore} /></div><div className="subpanel"><div className="muted text-xs">Experience</div><div className="text-xl font-bold mt-1">{candidate.experienceYears} years</div></div><div className="subpanel"><div className="muted text-xs">Resume retention</div><div className="text-sm font-semibold mt-2">{candidate.resume?.deleted ? "Expired / deleted" : candidate.resume?.expiresAt ? `Until ${new Date(candidate.resume.expiresAt).toLocaleDateString()}` : "Unavailable"}</div></div></div>
    <section className="mb-5"><h3 className="font-semibold mb-2">Agent assessment</h3><p className="text-sm text-slate-600">{candidate.agent?.summary || "No assessment available."}</p><div className="flex flex-wrap gap-2 mt-3">{candidate.agent?.matchedSkills?.map(s => <span className="tag tag-green" key={s}>{s}</span>)}{candidate.agent?.missingSkills?.map(s => <span className="tag tag-red" key={s}>Missing: {s}</span>)}</div><p className="text-xs text-slate-500 mt-2">{candidate.agent?.experienceAssessment}</p><p className="text-xs text-amber-700 mt-3">AI score is a heuristic decision-support signal, not a hiring probability. Verify resume claims and assess candidates consistently.</p></section>
    <div className="border-t pt-4"><h3 className="font-semibold mb-3">Recruiter decision</h3><div className="grid sm:grid-cols-2 gap-3"><select className="field" value={status} onChange={e => setStatus(e.target.value)}>{["New", "Under Review", "Shortlisted", "Interview Scheduled", "Selected", "Rejected"].map(s => <option key={s}>{s}</option>)}</select><button className="btn-primary" onClick={save}>Save decision</button></div><textarea className="field mt-3 min-h-20" placeholder="Internal recruiter notes…" value={notes} onChange={e => setNotes(e.target.value)} /></div>
    <form onSubmit={schedule} className="border-t mt-5 pt-4"><h3 className="font-semibold flex items-center gap-2 mb-3"><CalendarClock size={18} /> Schedule interview</h3><div className="grid sm:grid-cols-2 gap-3"><div><label className="label">Start time</label><input className="field" type="datetime-local" required value={interview.startAt} onChange={e => setInterview({ ...interview, startAt: e.target.value })} /></div><div><label className="label">End time</label><input className="field" type="datetime-local" required value={interview.endAt} onChange={e => setInterview({ ...interview, endAt: e.target.value })} /></div><div><label className="label">Timezone</label><select className="field bg-white" value={interview.timezone || "Asia/Kolkata"} onChange={e => setInterview({ ...interview, timezone: e.target.value })} required><option value="Asia/Kolkata">Mumbai, India (IST)</option><option value="UTC">UTC</option><option value="Asia/Dubai">Dubai (GST)</option><option value="Asia/Singapore">Singapore (SGT)</option><option value="Asia/Tokyo">Tokyo (JST)</option><option value="Europe/London">London (GMT/BST)</option><option value="Europe/Paris">Paris (CET/CEST)</option><option value="America/New_York">New York (ET)</option><option value="America/Chicago">Chicago (CT)</option><option value="America/Denver">Denver (MT)</option><option value="America/Los_Angeles">Los Angeles (PT)</option><option value="Australia/Sydney">Sydney (AET)</option></select></div><div><label className="label">Meeting link</label><input className="field" type="url" value={interview.meetingLink} onChange={e => setInterview({ ...interview, meetingLink: e.target.value })} placeholder="https://meet.google.com/..." /></div></div><label className="label mt-3">Message to candidate</label><textarea className="field min-h-16" value={interview.message} onChange={e => setInterview({ ...interview, message: e.target.value })} /><button className="btn-primary mt-3" type="submit">Send interview invitation</button></form>
    <div className="text-xs text-slate-400 mt-4 flex items-center gap-2"><FileText size={14} /> Resume files are retained for 7 days after submission.</div>
  </div></div>;
}
