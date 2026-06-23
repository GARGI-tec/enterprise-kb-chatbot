"use client";

import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { Bot } from "lucide-react";

export default function SignUpCatchAll() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#020617] text-white">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-500/10 blur-[120px] animate-pulse" />

      <div className="relative z-10 w-full max-w-md px-6">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-sky-600 flex items-center justify-center shadow-xl shadow-emerald-500/20 mb-4 -rotate-3">
            <Bot className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-center bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400">
            Get Started
          </h1>
          <p className="text-slate-400 text-center mt-2 max-w-xs mx-auto">
            Join the next generation of Enterprise Knowledge Management today.
          </p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl">
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            forceRedirectUrl="/chat"
            fallbackRedirectUrl="/chat"
            appearance={{
              elements: {
                formButtonPrimary: "bg-emerald-500 hover:bg-emerald-600 text-white transition-all duration-200 rounded-full",
                card: "bg-transparent shadow-none",
                headerTitle: "hidden",
                headerSubtitle: "hidden",
                socialButtonsBlockButton: "bg-slate-800 border-white/10 hover:bg-slate-700 text-slate-200 rounded-xl transition-all",
                formFieldInput: "bg-slate-800 border-white/10 text-white rounded-xl",
                footerActionLink: "text-emerald-400 hover:text-emerald-300 font-medium"
              }
            }}
          />
        </div>

        <div className="mt-8 text-center">
          <p className="text-slate-500 text-sm">
            Already have an account?{" "}
            <Link href="/sign-in" className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
