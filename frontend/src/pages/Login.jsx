
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../auth";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      await login(email, password);
      nav("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to sign in"
      );
    } finally {
      setBusy(false);
    }
  }

  const inputStyle =
    "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition-all focus:border-yellow-400 focus:bg-white focus:ring-4 focus:ring-yellow-100";

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#f4f6f3]">

      {/* LEFT PANEL */}
      <div className="hidden lg:flex flex-col justify-between bg-[#1e2632] p-14 text-white">

        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f5d84e] text-gray-900">
            <Sparkles size={22} />
          </span>
          <span className="text-xl font-bold tracking-tight text-white">
            HireFlow
          </span>
        </div>

        <div className="max-w-lg">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#f5d84e]">
            Recruitment Workspace
          </p>

          <h1 className="text-5xl font-semibold leading-tight text-white">
            Find the right people.
            <span className="block text-[#f5d84e]">
              Move hiring forward.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-base leading-8 text-gray-300">
            Manage open roles, review applicants and
            coordinate interviews from one clear workspace.
          </p>
        </div>

        <p className="text-sm text-gray-400">
          Private recruiter access · Candidate applications are public
        </p>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex min-h-screen items-center justify-center px-6 py-12">

        <form
          onSubmit={submit}
          className="w-full max-w-md space-y-7 rounded-2xl border border-gray-200 bg-white p-8 shadow-xl shadow-gray-200/50 sm:p-10"
        >

          <div className="flex items-center gap-2 text-xl font-bold text-gray-900 lg:hidden">
            <Sparkles className="text-yellow-500" />
            HireFlow
          </div>

          {/* HEADER */}
          <div>
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-[#f5d84e] text-gray-900">
              <LockKeyhole size={23} />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Sign in to your recruiter dashboard.
            </p>
          </div>

          {/* EMAIL */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">
              Work email
            </label>

            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className={inputStyle}
            />
          </div>

          {/* PASSWORD */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-700">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${inputStyle} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-gray-500 transition hover:text-gray-900"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {/* BUTTON */}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#f5d84e] py-3.5 font-semibold text-gray-900 transition-all hover:bg-[#ebce37] hover:shadow-lg hover:shadow-yellow-200/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>

          <p className="text-center text-xs leading-5 text-gray-400">
            Candidate? Open the application link shared with you.
          </p>

        </form>
      </div>
    </div>
  );
}
