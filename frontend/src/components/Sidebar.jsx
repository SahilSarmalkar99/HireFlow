import { NavLink } from "react-router-dom";
import { LayoutDashboard, BriefcaseBusiness, Users, LogOut, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
const links = [
  ["/", "Overview", LayoutDashboard],
  ["/jobs", "Jobs", BriefcaseBusiness],
  ["/candidates", "Candidates", Users]
];
export default function Sidebar() {
  const { user, logout } = useAuth();
  return <aside className="w-64 shrink-0 bg-white border-r border-slate-200 min-h-screen p-5 flex flex-col">
    <div className="flex items-center gap-3 px-2 mb-10">
      <div className="h-10 w-10 rounded-xl bg-brand text-white grid place-items-center"><Sparkles size={20}/></div>
      <div><div className="font-bold text-lg tracking-tight">TalentFlow</div><div className="text-xs text-slate-500">AI recruitment</div></div>
    </div>
    <div className="text-[11px] uppercase tracking-widest font-semibold text-slate-400 px-3 mb-3">Workspace</div>
    <nav className="space-y-1">{links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/"} className={({isActive}) => `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${isActive ? "bg-indigo-50 text-brand" : "text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/>{label}</NavLink>)}</nav>
    <div className="mt-auto border-t pt-4">
      <div className="px-2 mb-3"><div className="text-sm font-semibold">{user?.name}</div><div className="text-xs text-slate-500">{user?.email}</div></div>
      <button onClick={logout} className="flex items-center gap-2 text-sm text-slate-500 hover:text-red-600 px-3 py-2"><LogOut size={17}/> Sign out</button>
    </div>
  </aside>;
}
