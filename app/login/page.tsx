import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return (
    <div className="min-h-screen grid grid-cols-[1fr_480px] bg-zinc-950">
      {/* ── Brand panel ── */}
      <div className="bg-zinc-900 border-r border-zinc-800 p-12 flex flex-col justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded bg-blue-500 flex items-center justify-center font-mono text-xs font-bold text-white shrink-0">
            C
          </div>
          <span className="text-sm font-semibold text-white">ContractOS</span>
        </div>

        <div>
          <h1 className="text-[26px] font-semibold text-white leading-tight tracking-tight mb-3">
            Run every contractor hire on rails.
          </h1>
          <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
            Requisitions, matching, approvals, contracts, and compliance — one
            workflow, one URL per run. No staffing vendor required.
          </p>

          <div className="mt-8 pt-8 border-t border-zinc-800 flex items-center gap-5 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
              SOC 2
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
              SAML SSO
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
              SCIM provisioning
            </span>
          </div>
        </div>

        <p className="text-xs text-zinc-600 font-mono">© 2026 ContractOS</p>
      </div>

      {/* ── Auth panel ── */}
      <div className="flex items-center justify-center p-12 bg-zinc-950">
        <div className="w-full max-w-[340px]">
          <h2 className="text-xl font-semibold text-white mb-1">Sign in</h2>
          <p className="text-sm text-zinc-400 mb-8">Use your work account.</p>

          {/* SSO buttons */}
          <div className="space-y-2.5">
            <Link
              href="/api/auth/login"
              className="flex items-center justify-center gap-2.5 w-full h-11 rounded-md border border-zinc-700 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 hover:border-zinc-600 transition-colors"
            >
              <GoogleIcon />
              Continue with Google
            </Link>
            <Link
              href="/api/auth/login"
              className="flex items-center justify-center gap-2.5 w-full h-11 rounded-md border border-zinc-700 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 hover:border-zinc-600 transition-colors"
            >
              <MicrosoftIcon />
              Continue with Microsoft
            </Link>
            <Link
              href="/api/auth/login"
              className="flex items-center justify-center gap-2.5 w-full h-11 rounded-md border border-zinc-700 bg-zinc-900 text-sm font-medium text-zinc-200 hover:bg-zinc-800 hover:border-zinc-600 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 text-zinc-400" />
              Continue with SAML SSO
            </Link>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="flex-1 h-px bg-zinc-800" />
            <span className="text-xs text-zinc-500">or with email</span>
            <div className="flex-1 h-px bg-zinc-800" />
          </div>

          {/* Email / password */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Work email
              </label>
              <input
                type="email"
                placeholder="you@company.com"
                className="w-full h-9 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full h-9 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              />
              <div className="flex justify-between mt-1.5">
                <a href="#" className="text-xs text-blue-400 hover:text-blue-300">Forgot password?</a>
                <a href="#" className="text-xs text-blue-400 hover:text-blue-300">Use magic link</a>
              </div>
            </div>
            <Link
              href="/api/auth/login"
              className="flex items-center justify-center w-full h-9 rounded-md bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors mt-1"
            >
              Sign in →
            </Link>
          </div>

          <p className="text-xs text-zinc-600 text-center mt-6">
            By signing in you agree to the{" "}
            <a href="#" className="text-blue-400 hover:text-blue-300">Terms</a>{" "}
            and{" "}
            <a href="#" className="text-blue-400 hover:text-blue-300">Privacy Policy</a>.
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 23 23" fill="none">
      <rect x="1" y="1" width="10" height="10" fill="#F25022"/>
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00"/>
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF"/>
      <rect x="12" y="12" width="10" height="10" fill="#FFB900"/>
    </svg>
  );
}
