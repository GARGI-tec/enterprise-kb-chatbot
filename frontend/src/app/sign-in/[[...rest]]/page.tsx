"use client";

import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Bot } from "lucide-react";

export default function SignInCatchAll() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#020617] text-white">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-sky-500/10 blur-[120px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-500/10 blur-[120px] animate-pulse" />

      <div className="relative z-10 w-full max-w-md px-6 mx-auto">
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-xl shadow-sky-500/20 mb-4 rotate-3">
            <Bot className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-center bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400">
            Welcome Back
          </h1>
          <p className="text-slate-400 text-center mt-2 max-w-xs mx-auto">
            Access your intelligence hub and start chatting with your knowledge base.
          </p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl">
          <div className="mb-6">
            <GoogleSignInButton />
            <div className="flex items-center my-6">
              <div className="flex-1 border-t border-white/10"></div>
              <span className="px-3 text-xs text-slate-400 uppercase tracking-wider">or</span>
              <div className="flex-1 border-t border-white/10"></div>
            </div>
          </div>
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            forceRedirectUrl="/chat"
            fallbackRedirectUrl="/chat"
            appearance={{
              elements: {
                formButtonPrimary: "bg-sky-500 hover:bg-sky-600 text-white transition-all duration-200 rounded-full",
                card: "bg-transparent shadow-none",
                headerTitle: "hidden",
                headerSubtitle: "hidden",
                socialButtonsBlockButton: "bg-slate-800 border-white/10 hover:bg-slate-700 text-slate-200 rounded-xl transition-all",
                formFieldInput: "bg-slate-800 border-white/10 text-white rounded-xl",
                footerActionLink: "text-sky-400 hover:text-sky-300 font-medium"
              }
            }}
          />
        </div>

        <div className="mt-8 text-center">
          <p className="text-slate-500 text-sm">
            New to the platform?{" "}
            <Link href="/sign-up" className="text-sky-400 hover:text-sky-300 font-semibold transition-colors">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
