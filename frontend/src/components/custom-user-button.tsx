"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { LogOut, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function CustomUserButton() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/80 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-900/95"
      >
        <User className="h-4 w-4" />
        {user.firstName || "User"}
      </button>
      
      {isOpen && (
        <div className="absolute right-0 mt-2 w-40 rounded-lg border border-white/10 bg-slate-900 shadow-lg">
          <div className="border-b border-white/10 px-4 py-3 text-sm text-slate-300">
            {user.emailAddresses[0]?.emailAddress}
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-200 transition hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
