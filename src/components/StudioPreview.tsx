import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  SkipForward,
  Sparkles,
  Flag,
  Film
} from 'lucide-react';
import { VideoProject } from '../types';
import {
  computeTimeline,
  getTotalDuration,
  renderFrameAtTime,
  renderTransparentOverlayAtTime
} from '../engine/renderer';
import { formatTimestamp } from '../engine/seoGenerator';
import { LivePreviewAudio } from '../engine/liveAudio';

interface Props {
  project: VideoProject;
  currentTime: number;
  onTimeChange: (t: number) => void;
  logoImage: HTMLImageElement | null;
  onSelectSceneIndex?: (idx: number) => void;
}

export const StudioPreview: React.FC<Props> = ({
  project,
  currentTime,
  onTimeChange,
  logoImage,
  onSelectSceneIndex
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [voicePreview, setVoicePreview] = useState(false);

  const audioRef = useRef<LivePreviewAudio | null>(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const totalDuration = getTotalDuration(project.scenes);
  const timeline = computeTimeline(project.scenes);
  const activeItem =
    timeline.find((item) => currentTime >= item.startTime && currentTime < item.endTime) ||
    timeline[timeline.length - 1];

  useEffect(() => {
    audioRef.current = new LivePreviewAudio();
    return () => {
      audioRef.current?.stopAll();
    };
  }, []);

  const activeScene = activeItem?.scene;
  const hasRealAiVisual = Boolean(activeScene?.aiVideoUrl || activeScene?.aiImageUrl);

  // Draw frame (or transparent overlay when REAL 3D Pixar AI video/image is playing underneath!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (hasRealAiVisual) {
      renderTransparentOverlayAtTime(ctx, project, currentTime, canvas.width, canvas.height, logoImage);
    } else {
      renderFrameAtTime(ctx, project, currentTime, canvas.width, canvas.height, logoImage);
    }
  }, [project, currentTime, logoImage, hasRealAiVisual]);

  // Real-time playback loop
  useEffect(() => {
    if (!isPlaying) {
      audioRef.current?.stopAll();
      return;
    }

    audioRef.current?.startMusic(project.musicMood, audioEnabled);

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      const nextTime = currentTimeRef.current + dt;

      if (nextTime >= totalDuration) {
        onTimeChange(0);
        setIsPlaying(false);
        audioRef.current?.stopAll();
        return;
      }

      onTimeChange(nextTime);

      const curTimeline = computeTimeline(project.scenes);
      const curItem = curTimeline.find((i) => nextTime >= i.startTime && nextTime < i.endTime);
      if (curItem && voicePreview && audioEnabled) {
        audioRef.current?.speakSceneIfChanged(curItem.scene.id, curItem.scene.narration, true);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      audioRef.current?.stopAll();
    };
  }, [isPlaying, audioEnabled, voicePreview, project.musicMood, project.scenes, totalDuration, onTimeChange]);

  const jumpToOutro = () => {
    const outro = timeline.find((i) => i.scene.type === 'outro');
    if (outro) {
      onTimeChange(outro.startTime + 0.5);
      onSelectSceneIndex?.(outro.index);
    }
  };

  const jumpToNextScene = () => {
    if (!activeItem) return;
    const next = timeline[Math.min(timeline.length - 1, activeItem.index + 1)];
    if (next) {
      onTimeChange(next.startTime + 0.05);
      onSelectSceneIndex?.(next.index);
    }
  };

  return (
    <div className="studio-glass studio-glow rounded-2xl overflow-hidden">
      {/* Top Cinema Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-slate-950/60 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-200 font-semibold border border-violet-500/30">
            <Film className="w-3.5 h-3.5" />
            16:9 YouTube Master Preview
          </span>
          {activeItem && (
            <span className="text-slate-300 font-medium truncate max-w-[280px] sm:max-w-md">
              Scene {activeItem.index + 1}/{project.scenes.length}:{' '}
              <strong className="text-white">{activeItem.scene.chapterTitle}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              onTimeChange(1.5);
              onSelectSceneIndex?.(0);
            }}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1"
            title="Preview Intro Title Card"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Intro
          </button>
          <button
            onClick={jumpToOutro}
            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1"
            title="Preview Outro Like & Subscribe"
          >
            <Flag className="w-3.5 h-3.5 text-rose-400" />
            Outro CTA
          </button>
          <span
            className={`font-mono font-bold px-2.5 py-1 rounded-lg ${
              Math.abs(totalDuration - 300) <= 1
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            {formatTimestamp(currentTime)} / {formatTimestamp(totalDuration)}
          </span>
        </div>
      </div>

      {/* Live 16:9 HD Cartoon Cinema Viewport (Supports Real 3D Pixar AI Video + Transparent Crisp Overlays!) */}
      <div className="relative bg-black aspect-video w-full flex items-center justify-center overflow-hidden">
        {activeScene?.aiVideoUrl ? (
          <video
            key={activeScene.aiVideoUrl}
            src={activeScene.aiVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : activeScene?.aiImageUrl ? (
          <img
            key={activeScene.aiImageUrl}
            src={activeScene.aiImageUrl}
            alt={activeScene.chapterTitle}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000"
            style={{ transform: `scale(${1 + ((currentTime % 10) / 100)})` }}
          />
        ) : null}

        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="relative z-10 w-full h-full object-contain block"
        />

        {hasRealAiVisual && (
          <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-full bg-emerald-500/90 text-slate-950 font-extrabold text-[10px] tracking-wide shadow-lg">
            ✨ {activeScene?.aiVideoUrl ? 'REAL 3D PIXAR AI VIDEO (WAN 2.2)' : 'REAL 3D PIXAR AI CGI (FLUX)'}
          </div>
        )}
      </div>

      {/* Interactive Scrub Bar + Transport Controls */}
      <div className="px-4 py-3 bg-slate-950/80 border-t border-white/10 space-y-2.5">
        {/* Timeline Scrubber with Scene Segments */}
        <div className="relative">
          <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-800/90 mb-1.5">
            {timeline.map((item) => {
              const pct = (item.scene.duration / Math.max(1, totalDuration)) * 100;
              const isCurrent = activeItem?.index === item.index;
              const segColor =
                item.scene.type === 'intro'
                  ? 'bg-amber-400'
                  : item.scene.type === 'outro'
                    ? 'bg-rose-500'
                    : isCurrent
                      ? 'bg-violet-400'
                      : 'bg-cyan-500/45 hover:bg-cyan-400/70';
              return (
                <button
                  key={item.scene.id}
                  onClick={() => {
                    onTimeChange(item.startTime + 0.05);
                    onSelectSceneIndex?.(item.index);
                  }}
                  style={{ width: `${pct}%` }}
                  className={`h-full border-r border-slate-950/80 transition cursor-pointer ${segColor}`}
                  title={`${formatTimestamp(item.startTime)} — ${item.scene.chapterTitle} (${item.scene.duration}s)`}
                />
              );
            })}
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, totalDuration - 0.05)}
            step={0.1}
            value={currentTime}
            onChange={(e) => onTimeChange(parseFloat(e.target.value))}
            className="w-full accent-violet-500 cursor-pointer h-1.5"
          />
        </div>

        {/* Transport Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pause Preview' : 'Play Live Cartoon'}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                onTimeChange(0);
                onSelectSceneIndex?.(0);
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              title="Restart from 0:00"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={jumpToNextScene}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              title="Next Scene"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAudioEnabled((a) => !a)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                audioEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-slate-900 border-white/10 text-slate-400'
              }`}
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              Preview Music
            </button>
            <button
              onClick={() => setVoicePreview((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                voicePreview
                  ? 'bg-cyan-500/15 border-cyan-500/35 text-cyan-200'
                  : 'bg-slate-900 border-white/10 text-slate-400'
              }`}
              title="Preview speech in browser while playing (Rendered MP4 uses studio Edge Neural English voices!)"
            >
              Voice Preview: {voicePreview ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
