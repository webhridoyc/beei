"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  confirmEmailVerification,
  sendVerificationEmail,
  getCurrentUser,
} from "@/lib/appwrite/auth";
import {
  HiOutlineEnvelopeOpen,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineArrowRight,
} from "react-icons/hi2";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId");
  const secret = searchParams.get("secret");

  const [status, setStatus] = useState<"pending" | "verifying" | "verified" | "error">(
    userId && secret ? "verifying" : "pending"
  );
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  // Load user email for display
  useEffect(() => {
    getCurrentUser().then((u) => {
      if (u) setUserEmail(u.email);
    });
  }, []);

  // Auto-verify if URL has userId + secret (clicked from email link)
  useEffect(() => {
    if (userId && secret && status === "verifying") {
      confirmEmailVerification(userId, secret)
        .then(() => {
          setStatus("verified");
          // Redirect to dashboard after 2 seconds
          setTimeout(() => router.push("/dashboard"), 2000);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : "Verification failed";
          if (msg.includes("expired")) {
            setError("This verification link has expired. Please request a new one.");
          } else if (msg.includes("already")) {
            setStatus("verified");
            setTimeout(() => router.push("/dashboard"), 2000);
            return;
          } else {
            setError(msg);
          }
          setStatus("error");
        });
    }
  }, [userId, secret, status, router]);

  const handleResend = useCallback(async () => {
    setResending(true);
    setResent(false);
    try {
      await sendVerificationEmail();
      setResent(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to resend";
      if (msg.includes("already")) {
        setResent(true);
      } else {
        setError(msg);
      }
    } finally {
      setResending(false);
    }
  }, []);

  return (
    <div className="bg-card/50 backdrop-blur-xl border border-line rounded-2xl p-8 shadow-2xl shadow-black/10">
      {status === "verified" ? (
        /* ── Verified Successfully ── */
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">
            <HiOutlineCheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Email verified!</h1>
          <p className="text-sm text-muted mb-6">
            Your account is now active. Redirecting to dashboard...
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 transition-colors"
          >
            Go to Dashboard
            <HiOutlineArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : status === "verifying" ? (
        /* ── Verifying... ── */
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Verifying your email...</h1>
          <p className="text-sm text-muted">Please wait while we confirm your email address.</p>
        </div>
      ) : status === "error" ? (
        /* ── Error ── */
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <HiOutlineExclamationTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Verification failed</h1>
          <p className="text-sm text-red-400 mb-6">{error}</p>
          <button
            onClick={handleResend}
            disabled={resending}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-black text-sm font-semibold hover:bg-amber-400 disabled:opacity-50 transition-colors"
          >
            {resending ? (
              <>
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                Sending...
              </>
            ) : (
              "Resend verification email"
            )}
          </button>
        </div>
      ) : (
        /* ── Pending — waiting for user to check email ── */
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <HiOutlineEnvelopeOpen className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Verify your email</h1>
          <p className="text-sm text-muted mb-1">
            We&apos;ve sent a verification link to
          </p>
          {userEmail && (
            <p className="text-sm font-medium text-foreground mb-6">{userEmail}</p>
          )}
          {!userEmail && (
            <p className="text-sm font-medium text-foreground mb-6">your email address</p>
          )}

          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-surface border border-line">
              <div className="flex items-start gap-3 text-left">
                <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-amber-500">1</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Check your inbox</p>
                  <p className="text-xs text-muted mt-0.5">Look for an email from Beei with the subject &quot;Verification&quot;</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-surface border border-line">
              <div className="flex items-start gap-3 text-left">
                <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-amber-500">2</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Click the verification link</p>
                  <p className="text-xs text-muted mt-0.5">This will confirm your email and activate your account</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-surface border border-line">
              <div className="flex items-start gap-3 text-left">
                <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-amber-500">3</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Start analyzing</p>
                  <p className="text-xs text-muted mt-0.5">You&apos;ll be redirected to the dashboard automatically</p>
                </div>
              </div>
            </div>
          </div>

          {/* Resend */}
          <div className="mt-6 pt-5 border-t border-line">
            <p className="text-xs text-muted mb-3">
              Didn&apos;t receive the email? Check your spam folder or
            </p>
            {resent ? (
              <p className="text-sm text-green-400 flex items-center justify-center gap-1.5">
                <HiOutlineCheckCircle className="w-4 h-4" />
                Verification email sent!
              </p>
            ) : (
              <button
                onClick={handleResend}
                disabled={resending}
                className="text-sm text-amber-500 hover:text-amber-400 font-medium transition-colors disabled:opacity-50"
              >
                {resending ? "Sending..." : "Resend verification email"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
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

        <Suspense
          fallback={
            <div className="bg-card/50 backdrop-blur-xl border border-line rounded-2xl p-8 shadow-2xl shadow-black/10 text-center">
              <div className="w-6 h-6 mx-auto border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
            </div>
          }
        >
          <VerifyEmailContent />
        </Suspense>

        <p className="mt-6 text-center text-xs text-muted/60">
          Wrong email?{" "}
          <Link href="/signup" className="text-amber-500 hover:text-amber-400 transition-colors">
            Sign up again
          </Link>
        </p>
      </div>
    </div>
  );
}
