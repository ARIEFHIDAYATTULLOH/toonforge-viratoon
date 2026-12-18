import React, { useRef } from 'react';
import { ImagePlus, Trash2, Sparkles, Subtitles, Tv, ThumbsUp } from 'lucide-react';
import { BrandConfig, VideoProject } from '../types';

interface Props {
  project: VideoProject;
  onUpdateProject: (patch: Partial<VideoProject>) => void;
  onUpdateBrand: (patch: Partial<BrandConfig>) => void;
}

const BADGE_ICONS: Array<{ id: BrandConfig['logoBadgeIcon']; label: string; emoji: string }> = [
  { id: 'fox', label: 'Fox Emblem', emoji: '🦊' },
  { id: 'star', label: 'Gold Star', emoji: '★' },
  { id: 'rocket', label: 'Rocket', emoji: '🚀' },
  { id: 'owl', label: 'Wise Owl', emoji: '🦉' },
  { id: 'spark', label: 'Bolt Spark', emoji: '⚡' }
];

const ACCENT_COLORS = ['#FF6B6B', '#4ECDC4', '#F59E0B', '#8B5CF6', '#EC4899', '#10B981'];

export const BrandSettingsPanel: React.FC<Props> = ({
  project,
  onUpdateProject,
  onUpdateBrand
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const { brand } = project;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBrand({ logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Top-Left Persistent Logo Watermark */}
      <div className="studio-glass rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2 text-white">
              <Sparkles className="w-5 h-5 text-violet-400" />
              Persistent Top-Left Logo Watermark
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Appears cleanly in the top-left corner from 0:00 to 5:00 across every scene.
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            ALWAYS ON
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Channel Name</label>
            <input
              type="text"
              value={brand.channelName}
              onChange={(e) => onUpdateBrand({ channelName: e.target.value })}
              className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
              placeholder="WonderCraft Toons"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Logo Subtitle Tag</label>
            <input
              type="text"
              value={brand.tagline}
              onChange={(e) => onUpdateBrand({ tagline: e.target.value })}
              className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none"
              placeholder="Original 5-Min Cartoons"
            />
          </div>
        </div>

        {/* Upload Custom PNG/SVG Logo */}
        <div className="rounded-xl border border-dashed border-white/15 bg-slate-900/50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {brand.logoDataUrl ? (
                <img
                  src={brand.logoDataUrl}
                  alt="Channel Logo"
                  className="w-12 h-12 rounded-full object-cover border-2 border-violet-400"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${brand.logoAccentColor}, #7C3AED)` }}
                >
                  {BADGE_ICONS.find((b) => b.id === brand.logoBadgeIcon)?.emoji || '★'}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-white">
                  {brand.logoDataUrl ? 'Custom Logo Uploaded' : 'Built-in Animated Vector Emblem'}
                </p>
                <p className="text-xs text-slate-400">Upload PNG/SVG/JPG or use the custom vector badge below.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                Upload Logo
              </button>
              {brand.logoDataUrl && (
                <button
                  onClick={() => onUpdateBrand({ logoDataUrl: null })}
                  className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition cursor-pointer"
                  title="Remove custom logo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Built-in Badge Customization */}
        {!brand.logoDataUrl && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">Emblem Icon</label>
              <div className="flex flex-wrap gap-2">
                {BADGE_ICONS.map((icon) => (
                  <button
                    key={icon.id}
                    onClick={() => onUpdateBrand({ logoBadgeIcon: icon.id })}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                      brand.logoBadgeIcon === icon.id
                        ? 'bg-violet-500/25 border-violet-400 text-white'
                        : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span>{icon.emoji}</span>
                    {icon.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">Emblem Accent Color</label>
              <div className="flex items-center gap-2.5">
                {ACCENT_COLORS.map((col) => (
                  <button
                    key={col}
                    onClick={() => onUpdateBrand({ logoAccentColor: col })}
                    className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                      brand.logoAccentColor === col ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Sliders: Size & Opacity */}
        <div className="grid grid-cols-2 gap-4 pt-1">
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Logo Scale</span>
              <span className="font-mono text-violet-300">{Math.round(brand.logoSize * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.65}
              max={1.45}
              step={0.05}
              value={brand.logoSize}
              onChange={(e) => onUpdateBrand({ logoSize: parseFloat(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-300 mb-1">
              <span>Logo Opacity</span>
              <span className="font-mono text-violet-300">{Math.round(brand.logoOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.02}
              value={brand.logoOpacity}
              onChange={(e) => onUpdateBrand({ logoOpacity: parseFloat(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </div>
        </div>
      </div>

      {/* Right: Intro Title Card & Outro Like/Subscribe Settings */}
      <div className="studio-glass rounded-2xl p-6 space-y-5">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2 text-white">
            <Tv className="w-5 h-5 text-cyan-400" />
            Intro Title Card & Outro Call-to-Action
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Customize the opening animated title card (0:00–0:12) and closing Like & Subscribe end-screen (4:38–5:00).
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Opening Intro Title (Shown at 0:00)
            </label>
            <input
              type="text"
              value={project.title}
              onChange={(e) => onUpdateProject({ title: e.target.value })}
              className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Intro Subtitle Ribbon</label>
              <input
                type="text"
                value={project.subtitle}
                onChange={(e) => onUpdateProject({ subtitle: e.target.value })}
                className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Top Episode Tag Pill</label>
              <input
                type="text"
                value={project.episodeTag}
                onChange={(e) => onUpdateProject({ episodeTag: e.target.value })}
                className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <ThumbsUp className="w-4 h-4" />
            Outro End-Screen (Like, Subscribe & Bell Animation)
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Outro Headline</label>
            <input
              type="text"
              value={brand.outroHeadline}
              onChange={(e) => onUpdateBrand({ outroHeadline: e.target.value })}
              className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Outro Sub-Headline</label>
            <input
              type="text"
              value={brand.outroSubline}
              onChange={(e) => onUpdateBrand({ outroSubline: e.target.value })}
              className="w-full rounded-xl bg-slate-900/80 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-900/70 border border-white/10 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Subtitles className="w-5 h-5 text-violet-400" />
            <div>
              <p className="text-sm font-semibold text-white">Burn-in Stylized English Subtitles</p>
              <p className="text-xs text-slate-400">Boosts international retention & mobile watch time</p>
            </div>
          </div>
          <button
            onClick={() => onUpdateBrand({ showSubtitles: !brand.showSubtitles })}
            className={`w-12 h-7 rounded-full transition p-1 cursor-pointer ${
              brand.showSubtitles ? 'bg-violet-600' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition transform ${
                brand.showSubtitles ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};
