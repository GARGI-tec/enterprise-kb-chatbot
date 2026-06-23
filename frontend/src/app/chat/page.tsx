"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Send, User, Bot, Loader2, LogOut, Settings, Database, Upload } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function ChatPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [botMessage, setBotMessage] = useState("");
  const [health, setHealth] = useState<{ ok: boolean; errors?: string[] } | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [suggestedDocs, setSuggestedDocs] = useState<any[] | null>(null);
  const [contextSummary, setContextSummary] = useState<string | null>(null);
  const [gapDetected, setGapDetected] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const welcomeShownRef = useRef(false);
  const userEmail = user?.primaryEmailAddress?.emailAddress ?? user?.emailAddresses?.[0]?.emailAddress ?? null;

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace("/sign-in");
      return;
    }

    async function loadToken() {
      try {
        const token = await getToken?.();
        if (token) {
          setAuthToken(token);
        }
      } catch {
        setAuthToken(null);
      }
    }

    loadToken();
  }, [isLoaded, isSignedIn, router, getToken]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (welcomeShownRef.current || messages.length > 0) return;

    welcomeShownRef.current = true;
    const name = user?.firstName || user?.fullName || userEmail || "there";
    setMessages(() => [{ role: "assistant", content: `Welcome ${name}! Ask me anything to get started.` }]);
  }, [isLoaded, isSignedIn, user, userEmail, messages.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchHealth() {
      try {
        const res = await fetch('/api/health', {
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          const errorText =
            (data && (data.error || data.message)) ||
            res.statusText ||
            'Backend health check failed';
          setHealth({ ok: false, errors: [errorText] });
          return;
        }

        const data = await res.json();
        setHealth(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setHealth({ ok: false, errors: ['health check failed', message] });
      }
    }

    fetchHealth();
    return () => controller.abort();
  }, []);

  const { signOut } = useAuth();

  async function handleLogout() {
    try {
      await signOut?.();
    } catch {
      // ignore signOut errors and fall back to client redirect
    }
    window.localStorage.removeItem("kb-chat-user");
    router.replace("/");
  }

  // removed dev-only verify button; auth verification available via backend /auth/verify endpoint if needed

  function handleBotClick() {
    setBotMessage("Hi there! I'm your friendly assistant — ask me anything.");
    setTimeout(() => setBotMessage(""), 4200);
  }

  async function sendMessage() {
    if (!input.trim()) return;
    if (health && !health.ok) {
      toast.error('Chat is unavailable: backend not configured');
      return;
    }

    const userMsg: Message = { role: 'user', content: input };
    const assistantPlaceholder: Message = { role: 'assistant', content: '' };
    const initialMessages = [...messages, userMsg, assistantPlaceholder];
    setMessages(initialMessages);
    setInput('');
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-stream': 'true',
      };

      const token = await getToken?.().catch(() => authToken || undefined);
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
        if (token !== authToken) {
          setAuthToken(token);
        }
      } else if (!process.env.NEXT_PUBLIC_DISABLE_AUTH_CHECK) {
        throw new Error('No auth token available. Please sign in again.');
      }

      const defaultOrganizationId =
        process.env.NEXT_PUBLIC_DEFAULT_ORGANIZATION_ID ||
        (process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true' ? 'dev-org' : undefined);

      if (defaultOrganizationId) {
        headers['x-organization-id'] = defaultOrganizationId;
      }

      if (userEmail) {
        headers['x-dev-user-email'] = userEmail;
        headers['x-dev-user-id'] = user?.id || '';
      }

      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query: input, sessionId }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const data = text ? JSON.parse(text) : null;
        const msg =
          (data && (data.message || data.error)) ||
          res.statusText ||
          'Failed to get response';
        throw new Error(msg);
      }

      if (!res.body) {
        throw new Error('No response stream available from the backend.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      const assistantIndex = initialMessages.length - 1;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex = buffer.indexOf('\n');
        while (newlineIndex >= 0) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);

          if (line) {
            try {
              const event = JSON.parse(line);
              if (event.error) {
                throw new Error(event.error);
              }
                if (event.type === 'session') {
                  setSessionId(event.sessionId);
                }
                if (event.type === 'session') {
                  setSessionId(event.sessionId);
                }
                  if (event.type === 'meta') {
                    setSuggestedDocs(event.suggestedDocuments || null);
                    setContextSummary(event.contextSummary || null);
                    setGapDetected(Boolean(event.gapDetected));
                    continue;
                  }
                  if (event.text) {
                  answer += event.text;
                  setMessages((prev) => {
                    const next = [...prev];
                    next[assistantIndex] = {
                      ...next[assistantIndex],
                      content: answer,
                    };
                    return next;
                  });
                }
            } catch {
              // Ignore malformed intermediate chunks and continue streaming.
            }
          }

          newlineIndex = buffer.indexOf('\n');
        }
      }

      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer.trim());
          if (event.error) {
            throw new Error(event.error);
          }
          if (event.text) {
            answer += event.text;
            setMessages((prev) => {
              const next = [...prev];
              next[assistantIndex] = {
                ...next[assistantIndex],
                content: answer,
              };
              return next;
            });
          }
        } catch {
          // ignore final parse issues
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setMessages((prev) => prev.slice(0, -1));
      toast.error(message || 'AI failed to respond');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.14),transparent_22%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.16),transparent_28%),linear-gradient(180deg,#020617_0%,#050b18_100%)] text-foreground">
      <header className="border-b border-white/15 px-6 py-4 flex items-center justify-between gap-4 bg-slate-950/90 backdrop-blur-2xl shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-sky-500/20 flex items-center justify-center border border-sky-500/30">
              <Bot className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white leading-none">Knowledge Bot</h1>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">Enterprise Edition</p>
            </div>
          </div>
          {userEmail && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
              <User className="w-3 h-3 text-slate-400" />
              <span className="text-xs text-slate-400">{userEmail}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/admin/kb")}
            className="hidden sm:flex gap-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full border border-transparent hover:border-white/10 transition-all"
          >
            <Database className="w-4 h-4" /> KB Manager
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/chat/preferences")}
            className="hidden sm:flex gap-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-full border border-transparent hover:border-white/10 transition-all"
          >
            <Settings className="w-4 h-4" /> Settings
          </Button>
          <Button variant="outline" size="sm" onClick={handleLogout} className="gap-2 text-slate-300 border-white/10 hover:bg-white/5 rounded-full transition-all">
            <LogOut className="w-4 h-4" /> <span className="sm:inline hidden">Logout</span>
          </Button>
        </div>
      </header>

      {health && !health.ok ? (
        <div className="mx-auto max-w-4xl p-4 bg-rose-500/10 border border-rose-500/20 backdrop-blur-md text-rose-200 text-sm text-center rounded-2xl shadow-xl shadow-rose-900/20 mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <p className="font-semibold text-rose-100">Backend Connection Lost</p>
          </div>
          <p className="text-rose-200/70">
            {health.errors?.join(', ') || 'The AI server is not responding.'}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="bg-rose-500/20 text-rose-100 border-rose-500/30 hover:bg-rose-500/30"
            >
              Retry Connection
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.open('https://nextjs.org/docs', '_blank')}
              className="text-rose-300/60 hover:text-rose-300"
            >
              Help Guide
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-1 overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
        <aside className="hidden w-72 shrink-0 border-r border-white/15 bg-slate-950/85 p-4 md:flex flex-col gap-4 backdrop-blur-2xl">
          <div className="space-y-2 floating-panel-small p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Quick tips</p>
            <p className="text-sm leading-6 text-slate-200/80">
              Ask questions about your knowledge base, internal docs, or product guides.
            </p>
          </div>
          <div className="space-y-2 rounded-3xl border border-white/10 bg-slate-950/70 p-4 shadow-sm">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Chat magic</p>
            <ul className="space-y-2 text-sm text-slate-200/80">
              <li>• Ask for policies or internal process help</li>
              <li>• Tap the floating bot for a friendly greeting</li>
              <li>• Everything stays in a clean chat layout</li>
            </ul>
          </div>
        </aside>

        <main className="relative flex-1 flex flex-col overflow-hidden">
          <div className="pointer-events-none absolute right-6 top-28 h-56 w-56 rounded-full border border-fuchsia-400/20 blur-3xl shape-spin" />
          <div className="flex-1 overflow-hidden rounded-[2rem] border border-white/15 bg-slate-950/85 shadow-[0_35px_70px_rgba(15,23,42,0.30)] backdrop-blur-2xl">
            <div ref={scrollRef} className="flex flex-col min-h-[62vh] overflow-y-auto p-6 space-y-6">
              {messages.length === 0 ? (
                <div className="flex min-h-[38vh] flex-col items-center justify-center text-center space-y-4 rounded-[2rem] border border-white/10 bg-slate-950/90 p-10 shadow-[0_35px_70px_rgba(15,23,42,0.30)]">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sky-500/15 text-sky-300 shadow-md shadow-sky-500/20">
                    <Bot className="h-10 w-10" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-white">How can I help you today?</h3>
                    <p className="text-sm text-slate-300 max-w-md">
                      Ask your knowledge base questions, then click the bot for a friendly hi.
                    </p>
                  </div>
                </div>
              ) : null}

              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-4 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "assistant" && (
                    <div className="w-10 h-10 rounded-full bg-sky-500/95 flex items-center justify-center text-slate-950">
                      <Bot className="w-5 h-5" />
                    </div>
                  )}
                  <div className={`max-w-[80%] p-4 rounded-3xl ${msg.role === "user" ? "bg-sky-500 text-slate-950 rounded-br-none" : "bg-slate-900/95 text-slate-100 rounded-bl-none"}`}>
                    <p className="whitespace-pre-wrap leading-relaxed text-sm">{msg.content}</p>
                  </div>
                  {msg.role === "user" && (
                    <div className="w-10 h-10 rounded-full bg-fuchsia-500/85 flex items-center justify-center text-white">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-4 justify-start">
                  <div className="w-10 h-10 rounded-full bg-sky-500/95 flex items-center justify-center text-slate-950">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                  <div className="bg-slate-900/95 p-4 rounded-3xl rounded-bl-none text-slate-100">
                    <span className="animate-pulse">AI is thinking...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-6 bg-slate-950/90 backdrop-blur-2xl">
              <div className="max-w-4xl mx-auto flex flex-col gap-4 sm:flex-row">
                <div className="relative flex-1">
                  <Input
                    placeholder="Ask your knowledge base..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    className="pr-12"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/admin/kb")}
                    className="absolute right-1 top-1 text-slate-400 hover:text-white h-9 w-9 p-0 rounded-full"
                  >
                    <Upload className="w-4 h-4" />
                  </Button>
                </div>
                <Button onClick={sendMessage} disabled={isLoading || !input.trim()} className="sm:w-auto w-full">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>

      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
        {botMessage ? (
          <div className="rounded-3xl border border-primary/20 bg-primary/95 px-4 py-3 text-sm text-primary-foreground shadow-2xl shadow-primary/20">
            {botMessage}
          </div>
        ) : null}

        <button
          onClick={handleBotClick}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-background shadow-[0_30px_80px_rgba(59,130,246,0.4)] transition-transform duration-300 hover:-translate-y-1 active:scale-95 floating-bot"
          aria-label="Friendly chat bot"
        >
          <Bot className="h-7 w-7" />
        </button>
      </div>
    </div>
  );
}
