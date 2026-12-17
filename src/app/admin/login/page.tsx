"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { Lock, ArrowLeft, AlertCircle, Loader2 } from "lucide-react";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { checkIsAdmin } from "@/lib/firestore";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(
    Boolean(isFirebaseConfigured && auth)
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const isAdmin = await checkIsAdmin(user);
        if (isAdmin) {
          router.replace("/admin");
          return;
        }
      }
      setCheckingSession(false);
    });
    return () => unsub();
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured || !auth) {
      setError(
        "Firebase is not configured yet. Please add NEXT_PUBLIC_FIREBASE_* environment variables."
      );
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const isAdmin = await checkIsAdmin(cred.user);
      if (!isAdmin) {
        await signOut(auth);
        setError(
          "This account is not authorized as an administrator. Run scripts/set-admin.mjs to grant admin permissions."
        );
        setLoading(false);
        return;
      }
      router.replace("/admin");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to sign in. Please check your credentials.";
      setError(msg);
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#17110F] text-[#F5EBDD]">
        <Loader2 className="h-6 w-6 animate-spin text-[#D6B45B]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#17110F] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#D6B45B]/25 bg-[#241A17] p-6 sm:p-8 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#C6B9A9] hover:text-[#D6B45B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Showroom</span>
          </Link>
          <span className="rounded-full border border-[#D6B45B]/30 bg-[#310D17] px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#D6B45B]">
            Admin Portal
          </span>
        </div>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#D6B45B]/40 bg-[#4B101F] text-[#D6B45B]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-[#F5EBDD]">
            Lakshmi Narayan Jewellers
          </h1>
          <p className="mt-1 text-xs text-[#C6B9A9]">
            Authorized Showroom Administrator Sign In
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-950/40 p-3 text-xs text-amber-200">
            Firebase environment variables are not configured. Add your{" "}
            <code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code> keys in{" "}
            <code className="font-mono">.env.local</code> to enable authentication.
          </div>
        )}

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-medium text-[#D6B45B]"
            >
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@lakshminarayanjewellers.in"
              className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] placeholder:text-[#C6B9A9]/40 focus:border-[#D6B45B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-medium text-[#D6B45B]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#D6B45B]/25 bg-[#17110F] px-3.5 py-2.5 text-sm text-[#F5EBDD] placeholder:text-[#C6B9A9]/40 focus:border-[#D6B45B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#D6B45B] py-3 text-sm font-semibold text-[#17110F] hover:bg-[#e2c574] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Sign In to Dashboard</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
