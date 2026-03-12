"use client";

import { useState, useCallback, type FormEvent, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { confirmPasswordReset } from "@/lib/appwrite/auth";
import {
  HiOutlineLockClosed,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
  HiOutlineArrowLeft,
} from "react-icons/hi2";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId") || "";
  const secret = searchParams.get("secret") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError("");

      if (!userId || !secret) {
        setError("Invalid reset link. Please request a new one.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      setLoading(true);

      try {
        await confirmPasswordReset(userId, secret, password);
        setSuccess(true);
        setTimeout(() => router.push("/login"), 3000);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to reset password";
        if (msg.includes("expired")) {
          setError("This reset link has expired. Please request a new one.");
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [userId, secret, password, confirmPassword, router]
  );

  if (!userId || !secret) {
    return (
      <div className="text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
          <HiOutlineExclamationTriangle className="w-6 h-6 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Invalid reset link</h1>
        <p className="text-sm text-muted mb-6">
          This link is invalid or has expired. Please request a new password reset.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 transition-colors"
        >
          Request new link
        </Link>
      </div>
    );
  }

  return success ? (
    <div className="text-center">
      <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-green-500/10 flex items-center justify-center">
        <HiOutlineCheckCircle className="w-6 h-6 text-green-500" />
      </div>
      <h1 className="text-2xl font-bold text-foreground mb-2">Password reset!</h1>
      <p className="text-sm text-muted mb-6">
        Your password has been updated. Redirecting to sign in...
      </p>
      <Link
        href="/login"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 transition-colors"
      >
        <HiOutlineArrowLeft className="w-4 h-4" />
        Sign in now
      </Link>
    </div>
  ) : (
    <>
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold text-foreground">Set new password</h1>
        <p className="text-sm text-muted mt-1">Enter your new password below.</p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <HiOutlineExclamationTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">
            New password
          </label>
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-line bg-surface text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/60 transition-all text-sm"
              autoComplete="new-password"
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
            >
              {showPassword ? <HiOutlineEyeSlash className="w-4 h-4" /> : <HiOutlineEye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-1.5">
            Confirm new password
          </label>
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-line bg-surface text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500/60 transition-all text-sm"
              autoComplete="new-password"
              minLength={8}
            />
            {confirmPassword.length > 0 && confirmPassword === password && (
              <HiOutlineCheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-amber-500 text-black font-semibold text-sm hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              Resetting...
            </>
          ) : (
            "Reset password"
          )}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <Link href="/" className="flex items-center justify-center gap-2 mb-8 group">
          <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center group-hover:scale-105 transition-transform">
            <span className="text-lg font-bold text-black">B</span>
          </div>
          <span className="text-2xl font-bold text-foreground">Beei</span>
        </Link>

        <div className="bg-card/50 backdrop-blur-xl border border-line rounded-2xl p-8 shadow-2xl shadow-black/10">
          <Suspense fallback={<div className="text-center text-muted text-sm">Loading...</div>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
