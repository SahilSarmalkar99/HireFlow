import { useEffect, useState } from "react";
import { Eye, EyeOff, Plus, RefreshCw, ShieldCheck, UserPlus, Users } from "lucide-react";
import api from "../api";

const emptyForm = { name: "", email: "", password: "", role: "recruiter" };
const fieldClass = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#d6b72f] focus:ring-4 focus:ring-yellow-100";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadUsers() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/auth/users");
      setUsers(data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load user accounts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadUsers(); }, []);

  async function createUser(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/auth/users", form);
      setNotice(`${data.user.name} was added successfully.`);
      setForm(emptyForm);
      setShowPassword(false);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create user.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">User management</h2>
          <p className="mt-1 text-sm text-slate-500">Create and manage access to your HireFlow workspace.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck size={15}/> Administrator access
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#fff7cc] text-slate-900"><UserPlus size={19}/></div>
          <div>
            <h3 className="font-bold text-slate-900">Create a user</h3>
            <p className="text-xs text-slate-500">Provide login credentials and assign a workspace role.</p>
          </div>
        </div>

        <form onSubmit={createUser} className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold text-slate-700">
            Full name
            <input className={fieldClass} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Aisha Sharma" autoComplete="name" required/>
          </label>
          <label className="space-y-1.5 text-sm font-semibold text-slate-700">
            Work email
            <input className={fieldClass} type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" autoComplete="email" required/>
          </label>
          <label className="space-y-1.5 text-sm font-semibold text-slate-700">
            Password
            <span className="relative block">
              <input
                className={`${fieldClass} pr-12`}
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="Enter a password"
                autoComplete="new-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-500 hover:text-slate-900"
              >
                {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </span>
            <span className="block text-xs font-normal text-slate-500">No application-imposed password length limit.</span>
          </label>
          <label className="space-y-1.5 text-sm font-semibold text-slate-700">
            Role
            <select className={fieldClass} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              <option value="recruiter">Recruiter</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <div className="md:col-span-2">
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#f5d84e] px-5 py-3 text-sm font-bold text-slate-900 shadow-[3px_3px_0_#111] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? <RefreshCw size={16} className="animate-spin"/> : <Plus size={17}/>}
              {saving ? "Creating user..." : "Create user"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-slate-500"/>
            <h3 className="font-bold text-slate-900">Workspace users</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{users.length}</span>
          </div>
          <button type="button" onClick={loadUsers} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={13} className={loading ? "animate-spin" : ""}/> Refresh
          </button>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading users…</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No user accounts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3 font-semibold">User</th><th className="px-5 py-3 font-semibold">Email</th><th className="px-5 py-3 font-semibold">Role</th><th className="px-5 py-3 font-semibold">Created</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(user => (
                  <tr key={user._id || user.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-800">{user.name}</td>
                    <td className="px-5 py-3 text-slate-600">{user.email}</td>
                    <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.role === "admin" ? "bg-violet-50 text-violet-700" : "bg-emerald-50 text-emerald-700"}`}>{user.role}</span></td>
                    <td className="px-5 py-3 text-slate-500">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
