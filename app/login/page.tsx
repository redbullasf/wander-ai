"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-orange-50 dark:from-surface-950 dark:via-surface-900 dark:to-surface-950 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-4xl">🧭</span>
          <h1 className="font-display text-3xl font-bold mt-3">Welcome back</h1>
          <p className="text-sm text-surface-800/50 dark:text-surface-200/50 mt-1">Sign in to your WanderAI account</p>
        </div>
        <div className="bg-white dark:bg-surface-900 rounded-2xl p-6 shadow-xl border border-surface-200/60 dark:border-surface-800 space-y-4">
          <div>
            <label className="text-xs font-medium text-surface-800/60 dark:text-surface-200/60 mb-1 block">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full px-4 py-2.5 rounded-xl bg-surface-50 dark:bg-surface-800 text-sm outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          <div>
            <label className="text-xs font-medium text-surface-800/60 dark:text-surface-200/60 mb-1 block">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full px-4 py-2.5 rounded-xl bg-surface-50 dark:bg-surface-800 text-sm outline-none focus:ring-2 focus:ring-brand-500/30" />
          </div>
          <Link href="/dashboard"><Button size="lg" className="w-full">Sign In</Button></Link>
          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-surface-200 dark:border-surface-800" /></div>
            <div className="relative text-center"><span className="bg-white dark:bg-surface-900 px-3 text-xs text-surface-800/40">or</span></div>
          </div>
          <button className="w-full flex items-center justify-center gap-2 bg-surface-50 dark:bg-surface-800 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-surface-100 dark:hover:bg-surface-900 transition">
            <svg className="w-4 h-4" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Continue with Google
          </button>
        </div>
        <p className="text-center text-xs text-surface-800/40 dark:text-surface-200/40 mt-4">
          Don&apos;t have an account? <Link href="/onboarding?mode=start" className="text-brand-500 font-medium">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
