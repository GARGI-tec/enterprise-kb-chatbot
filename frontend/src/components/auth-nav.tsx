"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { CustomUserButton } from "@/components/custom-user-button";

export function AuthNav() {
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isLoaded ? null : isSignedIn ? (
        <CustomUserButton />
      ) : (
        <>
          <Link
            href="/sign-in"
            className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-muted"
          >
            Login
          </Link>
          <Link
            href="/sign-up"
            className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition hover:bg-muted"
          >
            Sign up
          </Link>
        </>
      )}
    </div>
  );
}
