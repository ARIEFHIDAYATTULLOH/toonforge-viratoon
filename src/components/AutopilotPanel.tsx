import React, { useEffect, useState } from 'react';
import {
  Bot,
  CalendarClock,
  Sparkles,
  Play,
  CheckCircle2,
  AlertCircle,
  Cpu,
  History,
  Trash2,
  ExternalLink,
  Download,
  Youtube,
  Shuffle,
  Save,
  ListChecks
} from 'lucide-react';
import { BrandConfig, StoryNiche } from '../types';
import { PLOT_ARCHETYPES, VIRAL_TOPIC_BANK } from '../engine/uniqueStoryEngine';

interface Props {
  brand: BrandConfig;
  onGoToYouTubeTab: () => void;
}

interface AutopilotConfig {
  enabled: boolean;
  scheduleTime: string;
  autoUploadYouTube: boolean;
  privacyStatus: 'public' | 'unlisted' | 'private';
  resolution: '1080p' | '720p';
  durationMode: 'full' | 'sample';
  renderEngine?: 'pixar-ai-video' | 'pixar-ai-image' | 'canvas-2d';
  hfToken?: string;
  preferredNiche: StoryNiche | 'any';
  aiProvider: 'offline' | 'gemini-free' | 'ollama';
  geminiApiKey: string;
  geminiModel: string;
  ollamaUrl: string;
  ollamaModel: string;
  topicQueue: string[];
  lastRunDate: string | null;
  lastRunStatus: string | null;
  hasGeminiKey?: boolean;
  hasHfToken?: boolean;
}

interface AutopilotRuntime {
  running: boolean;
  stage: string;
  percent: number;
  message: string;
  lastError: string | null;
  lastResult: {
    rendered?: { videoUrl: string; thumbnailUrl: string; srtUrl: string; metadataTxtUrl: string; sizeMb: number };
    ytUpload?: { youtubeUrl: string; studioUrl: string } | null;
    scriptSource?: string;
    historyItem?: { title: string; artStyle: string; plotArchetype: string; musicSeed: number };
  } | null;
}

interface HistoryEntry {
  id: string;
  createdAt: string;
  topicId: string | null;
  title: string;
  niche: string;
  artStyle: string;
  plotArchetype: string;
  leadCharacter: string;
  sideCharacter: string;
  musicMood: string;
  musicSeed: number;
  scriptSource: string;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  youtubeUrl: string | null;
  trigger: string;
}

export const AutopilotPanel: React.FC<Props> = ({ brand, onGoToYouTubeTab }) => {
  const [cfg, setCfg] = useState<AutopilotConfig | null>(null);
  const [runtime, setRuntime] = useState<AutopilotRuntime | null>(null);
  const [queueText, setQueueText] = useState('');
  const [ytConnected, setYtConnected] = useState(false);
  const [ytChannel, setYtChannel] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [usedCount, setUsedCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const loadAll = async () => {
    try {
      const [apRes, ytRes, histRes] = await Promise.all([
        fetch('/api/autopilot/status'),
        fetch('/api/youtube/status'),
        fetch('/api/history')
      ]);
      if (apRes.ok) {
        const d = await apRes.json();
        setCfg(d.config);
        setRuntime(d.runtime);
        setQueueText((d.config.topicQueue || []).join('\n'));
      }
      if (ytRes.ok) {
        const y = await ytRes.json();
        setYtConnected(Boolean(y.connected));
        setYtChannel(y.channelTitle || null);
      }
      if (histRes.ok) {
        const h = await histRes.json();
        setHistory(h.entries || []);
        const builtInIds = new Set(VIRAL_TOPIC_BANK.map((t) => t.id));
        const usedBuiltIn = new Set((h.antiRepeat?.usedTopicIds || []).filter((id: string) => builtInIds.has(id)));
        setUsedCount(usedBuiltIn.size);
      }
    } catch {
      // ignore transient network errors
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Poll live status while autopilot is running
  useEffect(() => {
    if (!runtime?.running) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch('/api/autopilot/status');
        if (res.ok) {
          const d = await res.json();
          setRuntime(d.runtime);
          if (!d.runtime.running) {
            loadAll();
          }
        }
      } catch {}
    }, 1500);
    return () => clearInterval(timer);
  }, [runtime?.running]);

  const handleSave = async () => {
    if (!cfg) return;
    setSaving(true);
    const topicQueue = queueText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      const res = await fetch('/api/autopilot/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cfg,
          topicQueue,
          brand // Always sync latest Top-Left Logo, Channel Name, Intro/Outro settings!
        })
      });
      if (res.ok) {
        const d = await res.json();
        setCfg(d.config);
        setSavedToast(true);
        setTimeout(() => setSavedToast(false), 2200);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async (durationMode: 'full' | 'sample') => {
    await handleSave();
    const res = await fetch('/api/autopilot/run-now', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ durationMode })
    });
    if (res.ok) {
      setRuntime({
        running: true,
        stage: 'starting',
        percent: 2,
        message: 'Launching headless Autopilot pipeline...',
        lastError: null,
        lastResult: null
      });
    }
  };

  const handleResetHistory = async () => {
    await fetch('/api/history/clear', { method: 'POST' });
    await loadAll();
  };

  if (!cfg) {
    return (
      <div className="studio-glass rounded-2xl p-8 text-center text-sm text-slate-400">
        Loading Daily Autopilot & Anti-Repeat Engine...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Banner: Anti-Repeat Stats + Autopilot Master Switch */}
      <div className="studio-glass studio-glow rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Bot className="w-6 h-6 text-violet-400" />
            <h2 className="text-lg font-extrabold text-white">
              Daily YouTube Autopilot & Anti-Repetition Engine
            </h2>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
              100% FREE
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Every episode automatically rotates <strong>{VIRAL_TOPIC_BANK.length} global topics</strong>,{' '}
            <strong>{PLOT_ARCHETYPES.length} plot archetypes</strong>, <strong>5 art styles</strong>, character pairs, camera choreography, and a unique musical melody seed.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs font-bold text-white">
              {cfg.enabled ? 'Daily Autopilot ON' : 'Daily Autopilot OFF'}
            </p>
            <p className="text-[11px] text-slate-400">
              {cfg.enabled ? `Scheduled daily at ${cfg.scheduleTime}` : 'Toggle ON to publish automatically daily'}
            </p>
          </div>
          <button
            onClick={() => setCfg({ ...cfg, enabled: !cfg.enabled })}
            className={`w-14 h-8 rounded-full p-1 transition cursor-pointer ${
              cfg.enabled ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full bg-white transition transform ${
                cfg.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Live Headless Execution Banner */}
      {runtime && (runtime.running || runtime.lastResult || runtime.lastError) && (
        <div className="studio-glass rounded-2xl p-5 border border-violet-500/35 space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-violet-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              {runtime.message}
            </span>
            <span className="font-mono font-bold text-white">{runtime.percent}%</span>
          </div>
          {runtime.running && (
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500 transition-all duration-300"
                style={{ width: `${runtime.percent}%` }}
              />
            </div>
          )}
          {runtime.lastError && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{runtime.lastError}</span>
            </div>
          )}
          {runtime.lastResult?.rendered && !runtime.running && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
              <div className="md:col-span-5">
                <video
                  controls
                  src={runtime.lastResult.rendered.videoUrl}
                  poster={runtime.lastResult.rendered.thumbnailUrl}
                  className="w-full rounded-xl border border-white/15 bg-black aspect-video"
                />
              </div>
              <div className="md:col-span-7 space-y-2.5 text-xs">
                <p className="text-sm font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {runtime.lastResult.historyItem?.title}
                </p>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200">
                    Style: {runtime.lastResult.historyItem?.artStyle}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200">
                    Plot: {runtime.lastResult.historyItem?.plotArchetype}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
                    Script: {runtime.lastResult.scriptSource}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
                    Music Seed #{runtime.lastResult.historyItem?.musicSeed}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={runtime.lastResult.rendered.videoUrl}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download MP4 ({runtime.lastResult.rendered.sizeMb} MB)
                  </a>
                  <a
                    href={runtime.lastResult.rendered.thumbnailUrl}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-white font-semibold"
                  >
                    Thumbnail PNG
                  </a>
                  <a
                    href={runtime.lastResult.rendered.metadataTxtUrl}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 text-white font-semibold"
                  >
                    SEO Pack TXT
                  </a>
                  {runtime.lastResult.ytUpload && (
                    <a
                      href={runtime.lastResult.ytUpload.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white font-bold"
                    >
                      Watch on YouTube <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main 2-Column Config Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Cols: Schedule + YouTube Auto-Upload + Run Now */}
        <div className="lg:col-span-7 studio-glass rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-cyan-400" />
              Daily Schedule & Auto-Upload Settings
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Keep ToonForge Studio running (or double-click <code className="text-cyan-300">start-toonforge-autopilot.bat</code> in <code className="text-cyan-300">E:\toonforge-studio</code>). Every day at your chosen hour, it renders & uploads a brand-new 5-minute cartoon automatically.
            </p>
          </div>

          {/* Schedule Time + International Prime-Time Presets */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-200">
              Daily Upload Hour (Local PC Clock)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="time"
                value={cfg.scheduleTime}
                onChange={(e) => setCfg({ ...cfg, scheduleTime: e.target.value })}
                className="rounded-xl bg-slate-900 border border-white/15 px-3.5 py-2 text-sm font-mono font-bold text-white"
              />
              {[
                { label: 'US Morning Peak (20:00)', time: '20:00' },
                { label: 'UK / Europe Peak (23:00)', time: '23:00' },
                { label: 'US Evening Peak (05:00)', time: '05:00' }
              ].map((p) => (
                <button
                  key={p.time}
                  onClick={() => setCfg({ ...cfg, scheduleTime: p.time })}
                  className={`px-3 py-2 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                    cfg.scheduleTime === p.time
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                      : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality, Privacy & Niche */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Niche Focus</label>
              <select
                value={cfg.preferredNiche}
                onChange={(e) => setCfg({ ...cfg, preferredNiche: e.target.value as AutopilotConfig['preferredNiche'] })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="any">Rotate All 5 Funny Kids Categories</option>
                <option value="science-fable">Silly Inventions & Lab Giggles</option>
                <option value="cozy-mystery">Goofy Kids Detective Mysteries</option>
                <option value="hidden-history">Funny Animals & Dino Comedy</option>
                <option value="life-philosophy">Funny Kindness Lessons</option>
                <option value="bedtime-adventure">Giggly Kids Adventures</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Resolution</label>
              <select
                value={cfg.resolution}
                onChange={(e) => setCfg({ ...cfg, resolution: e.target.value as '1080p' | '720p' })}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="1080p">1080p Full HD (24fps)</option>
                <option value="720p">720p Fast HD (24fps)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">YouTube Visibility</label>
              <select
                value={cfg.privacyStatus}
                onChange={(e) =>
                  setCfg({ ...cfg, privacyStatus: e.target.value as AutopilotConfig['privacyStatus'] })
                }
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
              >
                <option value="public">Public (Go Live Daily)</option>
                <option value="unlisted">Unlisted (Review First)</option>
                <option value="private">Private (Draft)</option>
              </select>
            </div>
          </div>

          {/* Visual Engine + Optional Free HuggingFace Token */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">
                Autopilot Visual Engine (100% Free)
              </label>
              <select
                value={cfg.renderEngine || 'pixar-ai-video'}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    renderEngine: e.target.value as AutopilotConfig['renderEngine']
                  })
                }
                className="w-full rounded-xl bg-slate-900 border border-emerald-500/35 px-3 py-2 text-xs text-white font-semibold"
              >
                <option value="pixar-ai-video">🎬 Real 3D Pixar AI Video (FLUX + Wan 2.2 — Natural!)</option>
                <option value="pixar-ai-image">🖼️ Real 3D Pixar CGI + 2.5D Motion (Faster)</option>
                <option value="canvas-2d">⚡ Offline 2D Canvas Engine</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Optional Free HuggingFace Token (hf_...)
              </label>
              <input
                type="password"
                value={cfg.hfToken || ''}
                onChange={(e) => setCfg({ ...cfg, hfToken: e.target.value })}
                placeholder={cfg.hasHfToken ? 'Saved token is configured. Leave blank to keep it.' : 'Optional: add token; it is stored locally and never returned.'}
                className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* YouTube Auto-Upload Connection Box */}
          <div className="rounded-xl bg-slate-950/70 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Youtube className={`w-6 h-6 ${ytConnected ? 'text-rose-500' : 'text-slate-500'}`} />
              <div>
                <p className="text-xs font-bold text-white">
                  {ytConnected ? `Auto-Upload Connected: ${ytChannel}` : 'YouTube Account Not Connected Yet'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {ytConnected
                    ? 'Autopilot will upload MP4 + Title + Description + Chapters + Tags + Thumbnail + SRT automatically.'
                    : 'Connect your free YouTube Data API v3 in Tab 5 to unlock 100% hands-free daily publishing.'}
                </p>
              </div>
            </div>
            {ytConnected ? (
              <label className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cfg.autoUploadYouTube}
                  onChange={(e) => setCfg({ ...cfg, autoUploadYouTube: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                Auto-Upload
              </label>
            ) : (
              <button
                onClick={onGoToYouTubeTab}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
              >
                Connect in Tab 5 →
              </button>
            )}
          </div>

          {/* Custom Topic Queue */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-amber-400" />
                Optional Custom Topic Queue (1 English Topic Per Line)
              </label>
              <span className="text-[11px] text-slate-400">
                Leave empty to auto-pick from {VIRAL_TOPIC_BANK.length - usedCount} unused built-in topics
              </span>
            </div>
            <textarea
              rows={3}
              value={queueText}
              onChange={(e) => setQueueText(e.target.value)}
              placeholder={"Why Penguins Never Freeze Their Feet\nThe Lost Lighthouse of Emerald Bay\nHow Honeybees Use Math to Build Hexagons"}
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 p-3 text-xs text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savedToast ? 'Saved & Brand Synced!' : 'Save Autopilot Settings'}
            </button>

            <button
              onClick={() => handleRunNow('full')}
              disabled={runtime?.running}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-extrabold text-xs transition cursor-pointer disabled:opacity-40 shadow-lg shadow-emerald-500/20"
            >
              <Shuffle className="w-4 h-4" />
              Run Full 5:00 (300s) Kids Episode Now
            </button>

            <button
              onClick={() => handleRunNow('sample')}
              disabled={runtime?.running}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-300 font-semibold text-xs transition cursor-pointer disabled:opacity-40"
              title="Only renders first 20 seconds for a quick audio/style check"
            >
              <Play className="w-3.5 h-3.5" />
              Quick 20s Preview Test Only
            </button>
          </div>
        </div>

        {/* Right 5 Cols: Free AI Script Writer ($0) */}
        <div className="lg:col-span-5 studio-glass rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-400" />
              Free AI Script Writer (Optional $0 Upgrade)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose how fresh 5-minute English scripts are authored each day. Always 100% free with automatic offline fallback.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                id: 'offline' as const,
                title: 'Offline 6-Plot Multi-Variation Engine (Default)',
                desc: '100% offline, $0, zero API keys — 60+ global topics × 6 distinct story structures.'
              },
              {
                id: 'gemini-free' as const,
                title: 'Google Gemini Free Tier AI (Recommended for Unlimited Fresh Dialogue)',
                desc: 'Get a free API key at aistudio.google.com — writes 100% original witty cartoon dialogue every day.'
              },
              {
                id: 'ollama' as const,
                title: 'Ollama Local AI (100% Private & Unlimited Offline)',
                desc: 'Uses local models (llama3.2, qwen2.5, gemma3) on your own PC at $0 cost.'
              }
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setCfg({ ...cfg, aiProvider: opt.id })}
                className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                  cfg.aiProvider === opt.id
                    ? 'bg-emerald-500/15 border-emerald-400 text-white'
                    : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <p className="text-xs font-bold">{opt.title}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>

          {cfg.aiProvider === 'gemini-free' && (
            <div className="rounded-xl bg-slate-950/70 border border-emerald-500/30 p-3.5 space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-emerald-300 mb-1">
                  Free Gemini API Key (from aistudio.google.com)
                </label>
                <input
                  type="password"
                  value={cfg.geminiApiKey}
                  onChange={(e) => setCfg({ ...cfg, geminiApiKey: e.target.value })}
                  placeholder={cfg.hasGeminiKey ? 'Saved key is configured. Leave blank to keep it.' : 'Paste Gemini API key (stored locally; never returned).'}
                  className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Model</label>
                <select
                  value={cfg.geminiModel}
                  onChange={(e) => setCfg({ ...cfg, geminiModel: e.target.value })}
                  className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white"
                >
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Verified Free Tier)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Free Tier)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest (Auto Latest)</option>
                </select>
              </div>
            </div>
          )}

          {cfg.aiProvider === 'ollama' && (
            <div className="rounded-xl bg-slate-950/70 border border-cyan-500/30 p-3.5 space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-cyan-300 mb-1">Ollama Server URL</label>
                <input
                  type="text"
                  value={cfg.ollamaUrl}
                  onChange={(e) => setCfg({ ...cfg, ollamaUrl: e.target.value })}
                  className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Installed Ollama Model</label>
                <input
                  type="text"
                  value={cfg.ollamaModel}
                  onChange={(e) => setCfg({ ...cfg, ollamaModel: e.target.value })}
                  placeholder="llama3.2"
                  className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white font-mono"
                />
              </div>
            </div>
          )}

          {/* Topic Bank Coverage Progress */}
          <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200">Built-In Global Topic Bank</span>
              <span className="font-mono text-cyan-300">
                {VIRAL_TOPIC_BANK.length - usedCount} / {VIRAL_TOPIC_BANK.length} Fresh Left
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-violet-500"
                style={{ width: `${Math.min(100, Math.round((usedCount / VIRAL_TOPIC_BANK.length) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Tracked automatically so daily episodes never repeat the same topic, visual style, plot structure, or cast back-to-back.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom: Anti-Repeat Production History Log */}
      <div className="studio-glass rounded-2xl p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-violet-400" />
            Episode History & Anti-Duplicate Tracker ({history.length} Produced)
          </h3>
          {history.length > 0 && (
            <button
              onClick={handleResetHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            No episodes produced yet. Click <strong>Test Autopilot Now (20s Sample)</strong> or render an episode to start tracking!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 12).map((ep) => (
              <div
                key={ep.id}
                className="rounded-xl bg-slate-900/80 border border-white/10 p-3 flex gap-3 items-start"
              >
                {ep.thumbnailUrl && (
                  <img
                    src={ep.thumbnailUrl}
                    alt={ep.title}
                    className="w-24 h-14 rounded-lg object-cover border border-white/15 shrink-0 bg-black"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-bold text-white truncate" title={ep.title}>
                    {ep.title}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {ep.artStyle} • {ep.plotArchetype} • Seed #{ep.musicSeed}
                  </p>
                  <div className="flex items-center gap-2 pt-0.5 text-[11px]">
                    {ep.videoUrl && (
                      <a href={ep.videoUrl} download className="text-emerald-300 hover:underline font-semibold">
                        MP4
                      </a>
                    )}
                    {ep.youtubeUrl && (
                      <a
                        href={ep.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-rose-400 hover:underline font-semibold"
                      >
                        YouTube ↗
                      </a>
                    )}
                    <span className="text-slate-500 ml-auto text-[10px]">
                      {new Date(ep.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
