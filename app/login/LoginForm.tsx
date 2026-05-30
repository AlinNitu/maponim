"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onGoogleSignIn() {
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const origin =
      process.env.NEXT_PUBLIC_APP_URL ??
      (typeof window !== "undefined" ? window.location.origin : "");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback` },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
    // On success the browser is redirected to Google — nothing else to do here.
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onGoogleSignIn}
        disabled={loading}
        className="btn btn-outline w-full !py-3"
      >
        <GoogleIcon />
        {loading ? "Redirecting…" : "Continue with Google"}
      </button>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        fill="#4285F4"
        d="M17.64 9.20455c0-.63818-.05727-1.25182-.16364-1.84091H9v3.48114h4.84364c-.20864 1.125-.84273 2.07818-1.79727 2.71636v2.25818h2.90819c1.70181-1.56682 2.68545-3.87409 2.68545-6.61477z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.46727-.80591 5.95636-2.18045l-2.90818-2.25818c-.80591.54-1.83545.85909-3.04818.85909-2.34409 0-4.32818-1.58318-5.03591-3.71109H.957273v2.33182C2.43818 15.9831 5.48182 18 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.96409 10.71c-.18-.54-.28227-1.11682-.28227-1.71s.10227-1.17.28227-1.71V4.95818H.957273C.347727 6.17318 0 7.54773 0 9c0 1.45227.347727 2.82682.957273 4.04182L3.96409 10.71z"
      />
      <path
        fill="#EA4335"
        d="M9 3.57955c1.32136 0 2.50773.45409 3.44045 1.34591l2.58137-2.58136C13.4632.891818 11.4259 0 9 0 5.48182 0 2.43818 2.01682.957273 4.95818L3.96409 7.29c.70773-2.12591 2.69182-3.71045 5.03591-3.71045z"
      />
    </svg>
  );
}
