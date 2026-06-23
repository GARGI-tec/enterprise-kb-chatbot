"use client";

import { useSignIn, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function GoogleSignInButton() {
  const { signIn } = useSignIn();
  const { isLoaded } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    if (!isLoaded || !signIn) return;

    try {
      setIsLoading(true);

      await signIn.create({
        strategy: "oauth_google",
        redirectUrl: "/auth/callback",
        actionCompleteRedirectUrl: "/chat",
        oidcPrompt: "select_account",
      } as any);
    } catch (err) {
      console.error("Google sign-in error:", err);
      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleGoogleSignIn}
      disabled={!isLoaded || isLoading}
      className="w-full bg-slate-800 border-white/10 hover:bg-slate-700 text-slate-200 rounded-xl transition-all"
    >
      {isLoading ? "Signing in..." : "Sign in with Google"}
    </Button>
  );
}
