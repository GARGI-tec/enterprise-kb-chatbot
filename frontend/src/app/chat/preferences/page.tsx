"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Settings, Save, ArrowLeft, CheckCircle2 } from "lucide-react";

interface UserPreferences {
  responseStyle?: 'concise' | 'detailed' | 'balanced';
  tonality?: 'professional' | 'friendly' | 'technical';
  includeSourceDocuments?: boolean;
  language?: string;
  theme?: 'light' | 'dark';
  maxResponseLength?: number;
  autoSummary?: boolean;
  conversationStyle?: 'contextual' | 'standalone';
}

export default function PreferencesPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace("/sign-in");
      return;
    }

    async function fetchPreferences() {
      try {
        const token = await getToken();
        const res = await fetch('/api/chat/preferences', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setPrefs(data);
        } else {
          toast.error("Failed to load preferences");
        }
      } catch (err) {
        toast.error("Error fetching preferences");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPreferences();
  }, [isLoaded, isSignedIn, router, getToken]);

  async function handleSave() {
    if (!prefs) return;
    setIsSaving(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/chat/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(prefs),
      });

      if (res.ok) {
        toast.success("Preferences updated successfully!");
      } else {
        toast.error("Failed to save preferences");
      }
    } catch (err) {
      toast.error("Error saving preferences");
    } finally {
      setIsSaving(false);
    }
  }

  if (!isLoaded || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sky-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between bg-slate-950/90 backdrop-blur-xl sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/chat")}
            className="text-slate-400 hover:text-white gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Chat
          </Button>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Settings className="w-5 h-5 text-sky-400" />
            AI Preferences
          </h1>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="gap-2 bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-600/20"
        >
          {isSaving ? "Saving..." : <><Save className="w-4 h-4" /> Save Changes</>}
        </Button>
      </header>

      <main className="max-w-4xl mx-auto p-6 py-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Response Style */}
        <div className="p-6 rounded-3xl border border-white/10 bg-slate-900/50 backdrop-blur-sm space-y-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
            Response Style
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {(['concise', 'balanced', 'detailed'] as const).map((style) => (
              <button
                key={style}
                onClick={() => setPrefs(p => p ? { ...p, responseStyle: style } : null)}
                className={`p-4 rounded-2xl text-left transition-all border ${
                  prefs?.responseStyle === style
                    ? "bg-sky-500/20 border-sky-500/50 text-white shadow-inner"
                    : "bg-slate-800/50 border-white/5 text-slate-400 hover:bg-slate-800 hover:border-white/10"
                }`}
              >
                <div className="font-medium capitalize">{style}</div>
                <div className="text-xs opacity-60">
                  {style === 'concise' && "Brief and to the point"}
                  {style === 'balanced' && "Balanced level of detail"}
                  {style === 'detailed' && "Comprehensive and thorough"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Tonality */}
        <div className="p-6 rounded-3xl border border-white/10 bg-slate-900/50 backdrop-blur-sm space-y-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
            AI Tonality
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {(['professional', 'friendly', 'technical'] as const).map((tone) => (
              <button
                key={tone}
                onClick={() => setPrefs(p => p ? { ...p, tonality: tone } : null)}
                className={`p-4 rounded-2xl text-left transition-all border ${
                  prefs?.tonality === tone
                    ? "bg-purple-500/20 border-purple-500/50 text-white shadow-inner"
                    : "bg-slate-800/50 border-white/5 text-slate-400 hover:bg-slate-800 hover:border-white/10"
                }`}
              >
                <div className="font-medium capitalize">{tone}</div>
                <div className="text-xs opacity-60">
                  {tone === 'professional' && "Formal and business-like"}
                  {tone === 'friendly' && "Conversational and warm"}
                  {tone === 'technical' && "Precise and technical"}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="p-6 rounded-3xl border border-white/10 bg-slate-900/50 backdrop-blur-sm space-y-6 md:col-span-2">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Behavioral Settings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-800/50 border border-white/5">
              <div>
                <div className="text-sm font-medium text-white">Include Sources</div>
                <div className="text-xs text-slate-400">Cite documents in responses</div>
              </div>
              <input
                type="checkbox"
                checked={prefs?.includeSourceDocuments}
                onChange={(e) => setPrefs(p => p ? { ...p, includeSourceDocuments: e.target.checked } : null)}
                className="w-5 h-5 accent-sky-500"
              />
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-800/50 border border-white/5">
              <div>
                <div className="text-sm font-medium text-white">Auto-Summarize</div>
                <div className="text-xs text-slate-400">Summarize docs on upload</div>
              </div>
              <input
                type="checkbox"
                checked={prefs?.autoSummary}
                onChange={(e) => setPrefs(p => p ? { ...p, autoSummary: e.target.checked } : null)}
                className="w-5 h-5 accent-sky-500"
              />
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-800/50 border border-white/5">
              <div>
                <div className="text-sm font-medium text-white">Contextual Memory</div>
                <div className="text-xs text-slate-400">Remember previous conversations</div>
              </div>
              <select
                value={prefs?.conversationStyle}
                onChange={(e) => setPrefs(p => p ? { ...p, conversationStyle: e.target.value as UserPreferences['conversationStyle'] } : null)}
                className="bg-slate-700 text-white text-xs rounded-lg px-2 py-1 border-none focus:ring-2 ring-sky-500"
              >
                <option value="contextual">Contextual</option>
                <option value="standalone">Standalone</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 p-4 rounded-2xl bg-slate-800/50 border border-white/5">
              <div className="text-sm font-medium text-white">Max Response Length</div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  value={prefs?.maxResponseLength || 1000}
                  onChange={(e) => setPrefs(p => p ? { ...p, maxResponseLength: parseInt(e.target.value) } : null)}
                  className="h-8 text-xs"
                />
                <span className="text-xs text-slate-400 self-center">chars</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
