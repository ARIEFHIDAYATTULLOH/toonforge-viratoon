import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  RefreshCw,
  Youtube,
  Clapperboard,
  FileText,
  Image as ImageIcon,
  Hash,
  Tags,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  UploadCloud,
  Sparkles,
  Unlink
} from 'lucide-react';
import { VideoProject, YouTubeMetadata } from '../types';
import { getTotalDuration, renderFrameAtTime, renderYouTubeThumbnail } from '../engine/renderer';
import { formatTimestamp, generateSrtSubtitles, generateYouTubeSEO } from '../engine/seoGenerator';

interface Props {
  project: VideoProject;
  logoImage: HTMLImageElement | null;
  onUpdateSeo: (patch: Partial<YouTubeMetadata>) => void;
  mode: 'seo' | 'render';
}

interface RenderResult {
  renderId: string;
  sizeMb: number;
  usedEngine?: string;
  videoUrl: string;
  thumbnailUrl: string;
  srtUrl: string;
  metadataTxtUrl: string;
}

interface YouTubeStatus {
  configured: boolean;
  connected: boolean;
  channelTitle: string | null;
  clientIdPreview: string;
  redirectUri: string;
}

export const YouTubePublishSuite: React.FC<Props> = ({
  project,
  logoImage,
  onUpdateSeo,
  mode
}) => {
  const thumbCanvasRef = useRef<HTMLCanvasElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Render State
  const [resolution, setResolution] = useState<'1080p' | '720p'>('720p');
  const [renderScope, setRenderScope] = useState<'full' | 'sample'>('full');
  const [visualEngine, setVisualEngine] = useState<'pixar-ai-video' | 'pixar-ai-image' | 'canvas-2d'>('pixar-ai-video');
  const [hfToken, setHfToken] = useState('');
  const [heroAiImg, setHeroAiImg] = useState<HTMLImageElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderStage, setRenderStage] = useState('');
  const [renderPercent, setRenderPercent] = useState(0);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderResult, setRenderResult] = useState<RenderResult | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // YouTube OAuth & Direct Upload State
  const [ytStatus, setYtStatus] = useState<YouTubeStatus | null>(null);
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);
  const [uploadingYt, setUploadingYt] = useState(false);
  const [ytUploadResult, setYtUploadResult] = useState<{
    videoId: string;
    youtubeUrl: string;
    studioUrl: string;
    warnings?: string[];
  } | null>(null);
  const [ytError, setYtError] = useState<string | null>(null);

  const totalDuration = getTotalDuration(project.scenes);
  const tagsString = project.seo.tags.join(', ');

  // Preload hero real 3D Pixar AI image for 1280x720 High-CTR Thumbnail!
  const heroAiUrl = project.scenes[1]?.aiImageUrl || project.scenes[0]?.aiImageUrl || null;
  useEffect(() => {
    if (!heroAiUrl) {
      setHeroAiImg(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setHeroAiImg(img);
    img.src = heroAiUrl;
  }, [heroAiUrl]);

  // Draw live thumbnail preview
  useEffect(() => {
    const canvas = thumbCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderYouTubeThumbnail(ctx, project, canvas.width, canvas.height, logoImage, heroAiImg);
  }, [project, logoImage, heroAiImg, mode]);

  // Fetch YouTube OAuth status
  const refreshYouTubeStatus = async () => {
    try {
      const res = await fetch('/api/youtube/status');
      if (res.ok) {
        const data = await res.json();
        setYtStatus(data);
      }
    } catch {
      // Backend might be offline in static mode
    }
  };

  useEffect(() => {
    refreshYouTubeStatus();
    const onMsg = (ev: MessageEvent) => {
      if (ev.data?.type === 'TOONFORGE_YT_CONNECTED') {
        refreshYouTubeStatus();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const getThumbnailDataUrl = (): string => {
    const off = document.createElement('canvas');
    off.width = 1280;
    off.height = 720;
    const ctx = off.getContext('2d');
    if (ctx) renderYouTubeThumbnail(ctx, project, 1280, 720, logoImage, heroAiImg);
    return off.toDataURL('image/png');
  };

  const downloadThumbnail = () => {
    const a = document.createElement('a');
    a.href = getThumbnailDataUrl();
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-thumbnail.png`;
    a.click();
  };

  const downloadSrt = () => {
    const srt = generateSrtSubtitles(project);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAllMetadataTxt = () => {
    const content = [
      `TITLE:\n${project.seo.title}\n`,
      `ALTERNATIVE VIRAL TITLES:\n${project.seo.altTitles.map((t) => `- ${t}`).join('\n')}\n`,
      `DESCRIPTION:\n${project.seo.description}\n`,
      `HASHTAGS:\n${project.seo.hashtags.join(' ')}\n`,
      `TAGS:\n${project.seo.tags.join(', ')}\n`,
      `PINNED COMMENT:\n${project.seo.pinnedComment}\n`,
      `CATEGORY: ${project.seo.categoryLabel}`,
      `LANGUAGE: English (en)`
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'youtube-seo-pack.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const startRender = async () => {
    setRendering(true);
    setRenderError(null);
    setRenderResult(null);
    setYtUploadResult(null);
    setRenderPercent(2);

    // REAL 3D PIXAR AI CINEMA MODE (FLUX.1-schnell + AI Horde + Wan 2.2 / LTX-Video — 100% Free!)
    if (visualEngine === 'pixar-ai-video' || visualEngine === 'pixar-ai-image') {
      setRenderStage('Starting Real 3D Pixar AI Cinema pipeline (FLUX + Wan 2.2)...');
      try {
        const startRes = await fetch('/api/pixar/render-master', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project,
            resolution,
            durationMode: renderScope,
            enableAiVideo: visualEngine === 'pixar-ai-video',
            hfToken
          })
        });
        const startData = await startRes.json();
        if (!startRes.ok) throw new Error(startData.error || 'Could not start Pixar AI render');

        const poll = async () => {
          try {
            const stRes = await fetch('/api/pixar/render-status');
            const st = await stRes.json();
            setRenderStage(st.message || 'Rendering 3D Pixar AI scenes...');
            setRenderPercent(st.percent || 5);
            if (st.running) {
              setTimeout(poll, 1600);
            } else if (st.error) {
              setRenderError(st.error);
              setRendering(false);
            } else if (st.result) {
              setRenderResult(st.result);
              setRenderPercent(100);
              setRendering(false);
            } else {
              setRendering(false);
            }
          } catch (err) {
            setRenderError((err as Error).message);
            setRendering(false);
          }
        };
        setTimeout(poll, 1200);
      } catch (err) {
        setRenderError((err as Error).message);
        setRendering(false);
      }
      return;
    }

    setRenderStage('Connecting to local FFmpeg studio renderer...');

    const fps = 24;
    const width = resolution === '1080p' ? 1920 : 1280;
    const height = resolution === '1080p' ? 1080 : 720;
    const durationSeconds = renderScope === 'full' ? totalDuration : Math.min(20, totalDuration);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/render`);
    wsRef.current = ws;

    ws.onerror = () => {
      setRenderError('Could not connect to local render server on port 3456. Make sure `npm run dev` is running.');
      setRendering(false);
    };

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'start',
          project,
          fps,
          durationSeconds,
          thumbnailDataUrl: getThumbnailDataUrl(),
          srtContent: generateSrtSubtitles(project)
        })
      );
    };

    ws.onmessage = async (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'status') {
        setRenderStage(msg.message);
        setRenderPercent(msg.percent);
      } else if (msg.type === 'ready-for-frames') {
        const totalFrames = msg.expectedFrames;
        setRenderStage(`Rendering ${totalFrames} animated cartoon frames (${width}x${height} @ ${fps}fps)...`);

        const offCanvas = document.createElement('canvas');
        offCanvas.width = width;
        offCanvas.height = height;
        const ctx = offCanvas.getContext('2d');
        if (!ctx) return;

        for (let f = 0; f < totalFrames; f++) {
          if (ws.readyState !== WebSocket.OPEN) break;
          const t = f / fps;
          renderFrameAtTime(ctx, project, t, width, height, logoImage);

          const blob = await new Promise<Blob | null>((resolve) =>
            offCanvas.toBlob(resolve, 'image/jpeg', 0.88)
          );
          if (blob) {
            const buf = await blob.arrayBuffer();
            ws.send(buf);
          }

          // Smooth UI yield + WebSocket backpressure guard
          while (ws.bufferedAmount > 8 * 1024 * 1024 && ws.readyState === WebSocket.OPEN) {
            await new Promise((r) => setTimeout(r, 15));
          }
          if (f % 8 === 0) {
            const pct = Math.min(98, Math.round((f / totalFrames) * 100));
            setRenderPercent(pct);
            setRenderStage(
              `Animating & encoding frame ${f + 1}/${totalFrames} (${formatTimestamp(t)} / ${formatTimestamp(durationSeconds)})`
            );
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'finish' }));
        }
      } else if (msg.type === 'complete') {
        setRenderPercent(100);
        setRenderStage('Complete! Your YouTube-ready MP4 cartoon is mastered.');
        setRenderResult(msg);
        setRendering(false);
        ws.close();
      } else if (msg.type === 'error') {
        setRenderError(msg.message);
        setRendering(false);
        ws.close();
      }
    };
  };

  const cancelRender = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'cancel' }));
      wsRef.current.close();
    }
    setRendering(false);
    setRenderStage('Cancelled');
  };

  const handleSaveYouTubeCreds = async () => {
    setSavingCreds(true);
    setYtError(null);
    try {
      const res = await fetch('/api/youtube/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, clientSecret })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save credentials');
      await refreshYouTubeStatus();
    } catch (e) {
      setYtError((e as Error).message);
    } finally {
      setSavingCreds(false);
    }
  };

  const handleConnectYouTube = async () => {
    setYtError(null);
    try {
      const res = await fetch('/api/youtube/auth-url');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create OAuth link');
      window.open(data.url, 'toonforge-yt-auth', 'width=560,height=680');
    } catch (e) {
      setYtError((e as Error).message);
    }
  };

  const handleDirectUpload = async () => {
    if (!renderResult) return;
    setUploadingYt(true);
    setYtError(null);
    setYtUploadResult(null);
    try {
      const res = await fetch('/api/youtube/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          renderId: renderResult.renderId,
          metadata: project.seo
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'YouTube upload failed');
      setYtUploadResult(data);
    } catch (e) {
      setYtError((e as Error).message);
    } finally {
      setUploadingYt(false);
    }
  };

  // ======================== MODE 1: SEO & THUMBNAIL SUITE ========================
  if (mode === 'seo') {
    return (
      <div className="space-y-5">
        {/* Top Row: Thumbnail Studio + Title / CTR Optimizer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live High-CTR Thumbnail Maker */}
          <div className="lg:col-span-6 studio-glass rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-amber-400" />
                  1280×720 High-CTR Thumbnail Studio
                </h3>
                <p className="text-xs text-slate-400">Matches your cartoon style, hero character & top-left logo.</p>
              </div>
              <button
                onClick={downloadThumbnail}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/15 bg-black aspect-video">
              <canvas ref={thumbCanvasRef} width={1280} height={720} className="w-full h-full block" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Thumbnail Big Headline</label>
                <input
                  type="text"
                  value={project.seo.thumbnailHeadline}
                  onChange={(e) => onUpdateSeo({ thumbnailHeadline: e.target.value })}
                  className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white font-bold uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Thumbnail Pill Badge</label>
                <input
                  type="text"
                  value={project.seo.thumbnailSubtext}
                  onChange={(e) => onUpdateSeo({ thumbnailSubtext: e.target.value })}
                  className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white uppercase"
                />
              </div>
            </div>
          </div>

          {/* Viral International Title + Hashtags + Export Pack */}
          <div className="lg:col-span-6 studio-glass rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Youtube className="w-5 h-5 text-rose-500" />
                International YouTube SEO Pack (Global English)
              </h3>
              <button
                onClick={() => onUpdateSeo(generateYouTubeSEO(project))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-slate-200 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate SEO
              </button>
            </div>

            {/* Main Title */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300">
                  Primary YouTube Title ({project.seo.title.length}/100 chars)
                </label>
                <button
                  onClick={() => copyText('title', project.seo.title)}
                  className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'title' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'title' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <input
                type="text"
                maxLength={100}
                value={project.seo.title}
                onChange={(e) => onUpdateSeo({ title: e.target.value })}
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3.5 py-2.5 text-sm font-semibold text-white"
              />
              {/* Alternative Viral Titles */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {project.seo.altTitles.map((alt, i) => (
                  <button
                    key={i}
                    onClick={() => onUpdateSeo({ title: alt.slice(0, 100) })}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-violet-500/20 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer truncate max-w-full"
                    title="Click to use this viral title"
                  >
                    Use Alt {i + 1}: {alt}
                  </button>
                ))}
              </div>
            </div>

            {/* Hashtags */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-cyan-400" /> Hashtags
                </label>
                <button
                  onClick={() => copyText('hashtags', project.seo.hashtags.join(' '))}
                  className="text-xs text-violet-300 hover:text-violet-200 flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'hashtags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'hashtags' ? 'Copied' : 'Copy Hashtags'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-900/80 border border-white/10">
                {project.seo.hashtags.map((h) => (
                  <span key={h} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-500/30">
                    {h}
                  </span>
                ))}
              </div>
            </div>

            {/* Quick Exports */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={downloadSrt}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-white transition cursor-pointer"
              >
                <FileText className="w-4 h-4 text-cyan-400" />
                Download English .SRT
              </button>
              <button
                onClick={downloadAllMetadataTxt}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-semibold text-white transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-violet-400" />
                Download Full SEO .TXT
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row: Description (with Timestamps) + Tags & Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 studio-glass rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-white">
                YouTube Description (Auto-Includes Chapters, CTA & Hashtags)
              </label>
              <button
                onClick={() => copyText('desc', project.seo.description)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 text-violet-200 text-xs font-semibold cursor-pointer"
              >
                {copiedKey === 'desc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'desc' ? 'Copied Description!' : 'Copy Description'}
              </button>
            </div>
            <textarea
              rows={12}
              value={project.seo.description}
              onChange={(e) => onUpdateSeo({ description: e.target.value })}
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 p-3.5 text-xs font-mono text-slate-200 leading-relaxed focus:border-violet-400 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-5 studio-glass rounded-2xl p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Tags className="w-4 h-4 text-emerald-400" />
                  YouTube Tags ({tagsString.length}/500 chars)
                </label>
                <button
                  onClick={() => copyText('tags', tagsString)}
                  className="text-xs text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'tags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'tags' ? 'Copied!' : 'Copy Tags'}
                </button>
              </div>
              <textarea
                rows={4}
                value={tagsString}
                onChange={(e) =>
                  onUpdateSeo({
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                  })
                }
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 p-3 text-xs text-slate-200 leading-relaxed focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-200">Engagement Pinned Comment</label>
                <button
                  onClick={() => copyText('pin', project.seo.pinnedComment)}
                  className="text-xs text-violet-300 flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'pin' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </button>
              </div>
              <textarea
                rows={2}
                value={project.seo.pinnedComment}
                onChange={(e) => onUpdateSeo({ pinnedComment: e.target.value })}
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 p-2.5 text-xs text-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={project.seo.categoryId}
                  onChange={(e) =>
                    onUpdateSeo({
                      categoryId: e.target.value,
                      categoryLabel: e.target.options[e.target.selectedIndex].text
                    })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
                >
                  <option value="1">Film & Animation</option>
                  <option value="27">Education</option>
                  <option value="24">Entertainment</option>
                  <option value="28">Science & Technology</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Upload Privacy</label>
                <select
                  value={project.seo.privacyStatus}
                  onChange={(e) =>
                    onUpdateSeo({ privacyStatus: e.target.value as YouTubeMetadata['privacyStatus'] })
                  }
                  className="w-full rounded-xl bg-slate-900 border border-white/10 px-3 py-2 text-xs text-white"
                >
                  <option value="private">Private (Recommended first)</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="public">Public Immediately</option>
                </select>
              </div>
            </div>

            <label className="flex items-center justify-between rounded-xl bg-slate-900/70 border border-white/10 px-3.5 py-2.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-white">Made for Kids (COPPA)</p>
                <p className="text-[11px] text-slate-400">Keep OFF for General/Family audiences to enable comments & higher RPM.</p>
              </div>
              <input
                type="checkbox"
                checked={project.seo.madeForKids}
                onChange={(e) => onUpdateSeo({ madeForKids: e.target.checked })}
                className="w-4 h-4 accent-violet-500"
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  // ======================== MODE 2: RENDER 5-MIN MP4 & DIRECT YOUTUBE UPLOAD ========================
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Local 100% Free FFmpeg Video Renderer */}
      <div className="lg:col-span-7 studio-glass rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-violet-400" />
              100% Free MP4 Master Renderer (Local FFmpeg + Neural Voice)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Renders animated cartoon frames + free English neural voiceovers + copyright-free music & SFX into YouTube H.264 MP4.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shrink-0">
            $0 / FREE
          </span>
        </div>

        {/* Visual Animation Engine Selector (NEW: Real 3D Pixar AI Video Default!) */}
        <div className="rounded-xl bg-slate-900/75 border border-emerald-500/30 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-emerald-300">
              Animation Visual Quality Engine (100% Free)
            </label>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200">
              NATURAL 3D PIXAR MOTION
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'pixar-ai-video' as const, label: '🎬 Real 3D Pixar Video', desc: 'FLUX + Wan 2.2 fluid AI motion' },
              { id: 'pixar-ai-image' as const, label: '🖼️ 3D Pixar + 2.5D Pan', desc: 'Faster FLUX/SDXL CGI motion' },
              { id: 'canvas-2d' as const, label: '⚡ Offline 2D Canvas', desc: 'Instant render, no internet' }
            ].map((eng) => (
              <button
                key={eng.id}
                onClick={() => setVisualEngine(eng.id)}
                className={`text-left px-3 py-2 rounded-xl border transition cursor-pointer ${
                  visualEngine === eng.id
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-slate-950 border-white/10 text-slate-400 hover:border-white/25'
                }`}
              >
                <p className="text-xs font-bold">{eng.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{eng.desc}</p>
              </button>
            ))}
          </div>
          {visualEngine !== 'canvas-2d' && (
            <input
              type="password"
              value={hfToken}
              onChange={(e) => setHfToken(e.target.value)}
              placeholder="Optional: Free HuggingFace Token (hf_...) for higher daily ZeroGPU quota (works empty too!)"
              className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-500"
            />
          )}
        </div>

        {/* Render Options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3.5">
            <label className="block text-xs font-bold text-slate-300 mb-2">Render Duration Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setRenderScope('full')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  renderScope === 'full'
                    ? 'bg-violet-600/30 border-violet-400 text-white'
                    : 'bg-slate-950 border-white/10 text-slate-400'
                }`}
              >
                Full {formatTimestamp(totalDuration)} Master
              </button>
              <button
                onClick={() => setRenderScope('sample')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  renderScope === 'sample'
                    ? 'bg-cyan-600/30 border-cyan-400 text-white'
                    : 'bg-slate-950 border-white/10 text-slate-400'
                }`}
              >
                Quick 20s Sample
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-slate-900/70 border border-white/10 p-3.5">
            <label className="block text-xs font-bold text-slate-300 mb-2">Export Resolution (24fps Cinema)</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setResolution('1080p')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  resolution === '1080p'
                    ? 'bg-violet-600/30 border-violet-400 text-white'
                    : 'bg-slate-950 border-white/10 text-slate-400'
                }`}
              >
                1080p Full HD
              </button>
              <button
                onClick={() => setResolution('720p')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  resolution === '720p'
                    ? 'bg-emerald-600/30 border-emerald-400 text-white'
                    : 'bg-slate-950 border-white/10 text-slate-400'
                }`}
              >
                720p Fast HD
              </button>
            </div>
          </div>
        </div>

        {/* Checklist included in render */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          {[
            'Animated Intro Title',
            'Top-Left Logo (0:00–5:00)',
            'Free English Voices + BGM',
            'Like & Subscribe Outro'
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/5 border border-white/8 text-slate-200"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>

        {/* Render Action Button */}
        {!rendering ? (
          <button
            onClick={startRender}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-600 hover:brightness-110 text-white font-bold text-sm shadow-xl shadow-violet-600/30 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            Render {renderScope === 'full' ? `Full ${formatTimestamp(totalDuration)}` : '20s Sample'} YouTube MP4 ({resolution})
          </button>
        ) : (
          <div className="rounded-2xl bg-slate-950/80 border border-violet-500/35 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-violet-200">{renderStage}</span>
              <span className="font-mono font-bold text-white">{renderPercent}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-fuchsia-500 transition-all duration-300"
                style={{ width: `${renderPercent}%` }}
              />
            </div>
            <button
              onClick={cancelRender}
              className="text-xs text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
            >
              Cancel Render
            </button>
          </div>
        )}

        {renderError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 p-3.5 text-xs text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{renderError}</span>
          </div>
        )}

        {/* Rendered Master Output Player & Downloads */}
        {renderResult && (
          <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Master Video Ready ({renderResult.sizeMb} MB)
              </div>
              {renderResult.usedEngine && (
                <span className="text-[11px] text-slate-300 bg-slate-900/80 px-2.5 py-1 rounded-full">
                  Voice: {renderResult.usedEngine}
                </span>
              )}
            </div>

            <video
              controls
              src={renderResult.videoUrl}
              className="w-full rounded-xl border border-white/15 bg-black aspect-video"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                href={renderResult.videoUrl}
                download
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
              >
                <Download className="w-3.5 h-3.5" /> Video MP4
              </a>
              <a
                href={renderResult.thumbnailUrl}
                download
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Thumbnail
              </a>
              <a
                href={renderResult.srtUrl}
                download
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition"
              >
                <FileText className="w-3.5 h-3.5" /> .SRT Subs
              </a>
              <a
                href={renderResult.metadataTxtUrl}
                download
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition"
              >
                <Download className="w-3.5 h-3.5" /> SEO Pack
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Right: Direct Upload to YouTube (100% Free Official YouTube Data API v3) */}
      <div className="lg:col-span-5 studio-glass rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Youtube className="w-5 h-5 text-rose-500" />
            Direct Upload to YouTube (Free API)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Automatically uploads your MP4, Title, Description, Chapters, Hashtags, Tags, Thumbnail & English Captions using Google's free YouTube Data API v3.
          </p>
        </div>

        {ytStatus?.connected ? (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-300 font-semibold">Connected Channel</p>
                <p className="text-sm font-bold text-white">{ytStatus.channelTitle}</p>
              </div>
              <button
                onClick={async () => {
                  await fetch('/api/youtube/disconnect', { method: 'POST' });
                  refreshYouTubeStatus();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-rose-500/20 text-xs text-slate-300 hover:text-rose-200 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" /> Disconnect
              </button>
            </div>

            <button
              disabled={!renderResult || uploadingYt}
              onClick={handleDirectUpload}
              className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                renderResult && !uploadingYt
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <UploadCloud className="w-5 h-5" />
              {uploadingYt
                ? 'Uploading Video + Metadata to YouTube...'
                : renderResult
                  ? `Upload Directly to YouTube (${project.seo.privacyStatus.toUpperCase()})`
                  : 'Render MP4 First to Enable Direct Upload'}
            </button>

            {ytUploadResult && (
              <div className="rounded-xl bg-slate-950/80 border border-emerald-400/40 p-3.5 space-y-2 text-xs">
                <p className="font-bold text-emerald-300">Uploaded to YouTube Successfully!</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={ytUploadResult.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                  >
                    Watch Video <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={ytUploadResult.studioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 text-white font-semibold"
                  >
                    Open YouTube Studio <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                {ytUploadResult.warnings && ytUploadResult.warnings.length > 0 && (
                  <p className="text-amber-300">{ytUploadResult.warnings.join(' ')}</p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-3.5 text-xs text-slate-300 space-y-1.5">
              <p className="font-bold text-white flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-amber-400" />
                Free 1-Time Setup (Google Cloud Console — $0)
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-400">
                <li>Create a free project at <span className="text-cyan-300">console.cloud.google.com</span></li>
                <li>Enable <strong>YouTube Data API v3</strong> (Free quota: 10,000 units/day)</li>
                <li>Create OAuth Client ID (Web Application) & add Authorized Redirect URI:</li>
              </ol>
              <div className="flex items-center justify-between gap-2 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-white/10 font-mono text-[11px] text-emerald-300">
                <span className="truncate">http://localhost:3456/api/youtube/oauth2callback</span>
                <button
                  onClick={() => copyText('redirect', 'http://localhost:3456/api/youtube/oauth2callback')}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  {copiedKey === 'redirect' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="Google OAuth Client ID"
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white"
              />
              <input
                type="password"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                placeholder="Google OAuth Client Secret"
                className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-xs text-white"
              />
              <div className="flex gap-2">
                <button
                  disabled={savingCreds || !clientId || !clientSecret}
                  onClick={handleSaveYouTubeCreds}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-bold text-white transition cursor-pointer"
                >
                  Save Free OAuth Keys
                </button>
                <button
                  disabled={!ytStatus?.configured}
                  onClick={handleConnectYouTube}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-xs font-bold text-white transition cursor-pointer"
                >
                  Connect YouTube Account
                </button>
              </div>
            </div>
          </div>
        )}

        {ytError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 p-3 text-xs text-rose-200">
            {ytError}
          </div>
        )}

        {/* Always-available Zero-Setup Manual Upload Shortcut */}
        <div className="border-t border-white/10 pt-3.5 space-y-2">
          <p className="text-xs font-bold text-slate-300">Prefer Manual Upload (No OAuth Needed)?</p>
          <p className="text-[11px] text-slate-400">
            Download your MP4 + Thumbnail + .SRT + SEO Pack on the left, then drop directly into YouTube Studio:
          </p>
          <a
            href="https://studio.youtube.com/"
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/15 text-xs font-bold text-white transition"
          >
            Open YouTube Studio Upload <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
