export default function ScorePill({ score }) {
  if (score === null || score === undefined) return <span className="text-xs rounded-full px-2.5 py-1 bg-slate-100 text-slate-500">Pending</span>;
  const high = Number(score) > 8;
  return <span className={`text-xs font-semibold rounded-full px-2.5 py-1 ${high ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{Number(score).toFixed(1)}/10 match</span>;
}
