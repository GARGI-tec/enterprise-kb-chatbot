import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-96px)] max-w-6xl flex-col justify-center px-4 py-8 text-white">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/80 p-10 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl">
        <div className="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-4 inline-flex rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-sm text-sky-200">
              Enterprise chatbot for knowledge work
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Build faster decisions with a smarter company brain.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              Ask anything, summarize documents, detect gaps, and get intelligent answers from your business knowledge base with a clean, secure chat experience.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/chat"
              className="inline-flex items-center justify-center rounded-full bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              Open Chat
            </Link>
            <AuthNav />
          </div>
        </div>

        <div className="grid gap-4 rounded-3xl border border-white/5 bg-white/5 p-6 text-slate-200 sm:grid-cols-3">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Knowledge base</p>
            <p className="mt-3 text-base text-slate-100">Fast retrieval from documents and company data.</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Adaptive results</p>
            <p className="mt-3 text-base text-slate-100">Context-aware answers shaped by role and preference.</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Secure chat</p>
            <p className="mt-3 text-base text-slate-100">Protected routes, Clerk auth, and enterprise-ready UX.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
