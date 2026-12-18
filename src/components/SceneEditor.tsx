import React from 'react';
import {
  Plus,
  Trash2,
  Clock,
  Wand2,
  Camera,
  Sparkles,
  UserCheck,
  MessageSquareText
} from 'lucide-react';
import {
  ActionPose,
  BackgroundId,
  CameraMove,
  CharacterId,
  Emotion,
  PropType,
  Scene,
  SceneAction,
  SfxCue,
  TransitionType,
  VideoProject
} from '../types';
import { CHARACTER_LIST } from '../engine/characters';
import { BACKGROUND_LIST } from '../engine/backgrounds';
import { SCENE_ACTIONS, resolveSceneAction } from '../engine/actionScenes';
import { computeTimeline, getTotalDuration } from '../engine/renderer';
import { formatTimestamp } from '../engine/seoGenerator';

interface Props {
  project: VideoProject;
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onUpdateScene: (idx: number, patch: Partial<Scene>) => void;
  onAddScene: () => void;
  onDeleteScene: (idx: number) => void;
  onAutoBalance5Min: () => void;
  onJumpToTime: (t: number) => void;
}

const EMOTIONS: Emotion[] = ['laughing', 'silly', 'happy', 'excited', 'curious', 'thinking', 'surprised', 'determined', 'warm'];
const POSES: ActionPose[] = ['idle', 'talk', 'wave', 'point', 'jump', 'walk', 'celebrate'];
const CAMERAS: CameraMove[] = ['static', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'dramatic-push'];
const TRANSITIONS: TransitionType[] = ['iris-wipe', 'slide-pop', 'comic-slash', 'cross-fade', 'star-burst'];
const PROPS: PropType[] = ['none', 'lantern', 'magnifying-glass', 'book', 'compass', 'crystal', 'telescope', 'coffee'];
const SFX_CUES: SfxCue[] = ['none', 'boing', 'giggle', 'slide-whistle', 'honk', 'splat', 'pop', 'sparkle', 'whoosh', 'chime', 'fanfare'];

export const SceneEditor: React.FC<Props> = ({
  project,
  selectedIndex,
  onSelectIndex,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
  onAutoBalance5Min,
  onJumpToTime
}) => {
  const [generatingAi, setGeneratingAi] = React.useState(false);
  const [aiStatus, setAiStatus] = React.useState<string | null>(null);
  const timeline = computeTimeline(project.scenes);
  const totalSec = getTotalDuration(project.scenes);
  const active = project.scenes[selectedIndex] || project.scenes[0];

  if (!active) return null;

  const generateRealPixarForScene = async (withVideo: boolean) => {
    setGeneratingAi(true);
    setAiStatus(
      withVideo
        ? 'Generating REAL 3D Pixar CGI + Fluid Wan 2.2 Video (~35–50s, 100% Free)...'
        : 'Generating REAL 3D Pixar CGI still (~12s, 100% Free)...'
    );
    try {
      const res = await fetch('/api/pixar/generate-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene: active,
          project,
          enableAiVideo: withVideo,
          forceRefresh: true
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate Pixar 3D AI visual');
      onUpdateScene(selectedIndex, {
        aiImageUrl: data.aiImageUrl,
        aiVideoUrl: data.aiVideoUrl || undefined
      });
      setAiStatus(
        `Done! ${data.imageProvider}${data.videoProvider ? ` + ${data.videoProvider}` : ''}`
      );
    } catch (e) {
      setAiStatus(`Error: ${(e as Error).message}`);
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Timeline Strip Header */}
      <div className="studio-glass rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              5-Minute Storyboard Timeline ({project.scenes.length} Scenes)
            </h3>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
                totalSec === 300
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              Total: {formatTimestamp(totalSec)} ({totalSec}s)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onAutoBalance5Min}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold transition cursor-pointer"
              title="Automatically scale all scene durations to hit exactly 05:00 (300 seconds)"
            >
              <Clock className="w-3.5 h-3.5" />
              Auto-Snap Exact 5:00
            </button>
            <button
              onClick={onAddScene}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Scene
            </button>
          </div>
        </div>

        {/* Scrollable Horizontal Scene Cards */}
        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {timeline.map((item) => {
            const isSelected = item.index === selectedIndex;
            const badgeStyle =
              item.scene.type === 'intro'
                ? 'bg-amber-500/25 text-amber-200 border-amber-500/40'
                : item.scene.type === 'outro'
                  ? 'bg-rose-500/25 text-rose-200 border-rose-500/40'
                  : 'bg-cyan-500/20 text-cyan-200 border-cyan-500/35';

            return (
              <button
                key={item.scene.id}
                onClick={() => {
                  onSelectIndex(item.index);
                  onJumpToTime(item.startTime + 0.4);
                }}
                className={`min-w-[168px] max-w-[168px] text-left rounded-xl p-2.5 border transition cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-violet-600/25 border-violet-400 shadow-lg shadow-violet-600/20'
                    : 'bg-slate-900/75 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase ${badgeStyle}`}>
                    {item.scene.type}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {formatTimestamp(item.startTime)}
                  </span>
                </div>
                <p className="text-xs font-bold text-white truncate">{item.scene.chapterTitle}</p>
                <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                  {item.scene.narration || 'No dialogue'}
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{item.scene.duration}s</span>
                  <span className="truncate max-w-[90px]">{item.scene.camera}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Scene Director Inspector */}
      <div className="studio-glass rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-violet-400" />
              Editing Scene {selectedIndex + 1}: {active.chapterTitle}
            </h4>
            <p className="text-xs text-slate-400">
              Type: <span className="uppercase font-semibold text-violet-300">{active.type}</span> • Changes update the live animation preview immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={generatingAi}
              onClick={() => generateRealPixarForScene(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {generatingAi ? 'Generating 3D Pixar AI...' : 'Generate Real 3D Pixar Video (Free)'}
            </button>
            <button
              disabled={generatingAi}
              onClick={() => generateRealPixarForScene(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
            >
              3D Pixar Image Only (Fast)
            </button>
            {active.type === 'story' && project.scenes.length > 4 && (
              <button
                onClick={() => onDeleteScene(selectedIndex)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Scene
              </button>
            )}
          </div>
        </div>
        {aiStatus && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-200 font-medium">
            {aiStatus}
          </div>
        )}

        {/* Script / English Narration */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <MessageSquareText className="w-4 h-4 text-cyan-400" />
              English Script & Voiceover Dialogue (Spoken + Subtitles)
            </label>
            <span className="text-[11px] text-slate-400">
              ~{active.narration.trim().split(/\s+/).filter(Boolean).length} words
            </span>
          </div>
          <textarea
            rows={3}
            value={active.narration}
            onChange={(e) => onUpdateScene(selectedIndex, { narration: e.target.value })}
            className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3.5 py-2.5 text-sm text-white focus:border-violet-400 focus:outline-none leading-relaxed"
            placeholder="Write natural English dialogue for international viewers..."
          />
        </div>

        {/* Row 1: Chapter, Duration, Callout Badge, Speaking Character */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Chapter Title (YouTube Timestamp)</label>
            <input
              type="text"
              value={active.chapterTitle}
              onChange={(e) => onUpdateScene(selectedIndex, { chapterTitle: e.target.value })}
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Duration (seconds)</label>
            <input
              type="number"
              min={6}
              max={60}
              value={active.duration}
              onChange={(e) =>
                onUpdateScene(selectedIndex, { duration: Math.max(6, Math.min(60, Number(e.target.value) || 15)) })
              }
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Pop-Up Story Badge</label>
            <input
              type="text"
              value={active.calloutBadge || ''}
              onChange={(e) => onUpdateScene(selectedIndex, { calloutBadge: e.target.value })}
              placeholder="e.g. PLOT TWIST!"
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Active Speaker (Lip-Sync + Voice)</label>
            <select
              value={active.speakingCharacter}
              onChange={(e) =>
                onUpdateScene(selectedIndex, {
                  speakingCharacter: e.target.value as Scene['speakingCharacter']
                })
              }
              className="w-full rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
            >
              <option value="lead">Lead Character</option>
              <option value="side">Co-Star Character</option>
              <option value="narrator">Voiceover Narrator</option>
            </select>
          </div>
        </div>

        {/* Row 2: Characters, Emotions, Poses */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl bg-slate-950/60 border border-white/8 p-3.5 space-y-3">
            <p className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" /> Lead Character Staging
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Character</label>
                <select
                  value={active.leadCharacter}
                  onChange={(e) => onUpdateScene(selectedIndex, { leadCharacter: e.target.value as CharacterId })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                >
                  {CHARACTER_LIST.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Hand Prop</label>
                <select
                  value={active.prop || 'none'}
                  onChange={(e) => onUpdateScene(selectedIndex, { prop: e.target.value as PropType })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white capitalize"
                >
                  {PROPS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Emotion</label>
                <select
                  value={active.leadEmotion}
                  onChange={(e) => onUpdateScene(selectedIndex, { leadEmotion: e.target.value as Emotion })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white capitalize"
                >
                  {EMOTIONS.map((em) => (
                    <option key={em} value={em}>{em}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Animation Pose</label>
                <select
                  value={active.leadPose}
                  onChange={(e) => onUpdateScene(selectedIndex, { leadPose: e.target.value as ActionPose })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white capitalize"
                >
                  {POSES.map((po) => (
                    <option key={po} value={po}>{po}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/60 border border-white/8 p-3.5 space-y-3">
            <p className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" /> Environment, Co-Star & Cinematography
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Animated Background</label>
                <select
                  value={active.background}
                  onChange={(e) => onUpdateScene(selectedIndex, { background: e.target.value as BackgroundId })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                >
                  {BACKGROUND_LIST.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Co-Star Character</label>
                <select
                  value={active.sideCharacter || ''}
                  onChange={(e) =>
                    onUpdateScene(selectedIndex, {
                      sideCharacter: e.target.value ? (e.target.value as CharacterId) : undefined
                    })
                  }
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">None (Solo Shot)</option>
                  {CHARACTER_LIST.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Living Cartoon Action</label>
                <select
                  value={resolveSceneAction(active, selectedIndex)}
                  onChange={(e) => onUpdateScene(selectedIndex, { action: e.target.value as SceneAction })}
                  className="w-full rounded-lg bg-slate-900 border border-emerald-500/40 px-2.5 py-1.5 text-xs text-emerald-200 font-semibold"
                >
                  {SCENE_ACTIONS.map((ac) => (
                    <option key={ac.id} value={ac.id}>
                      {ac.emoji} {ac.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Camera Move</label>
                <select
                  value={active.camera}
                  onChange={(e) => onUpdateScene(selectedIndex, { camera: e.target.value as CameraMove })}
                  className="w-full rounded-lg bg-slate-900 border border-white/10 px-2.5 py-1.5 text-xs text-white capitalize"
                >
                  {CAMERAS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Transition</label>
                  <select
                    value={active.transition}
                    onChange={(e) => onUpdateScene(selectedIndex, { transition: e.target.value as TransitionType })}
                    className="w-full rounded-lg bg-slate-900 border border-white/10 px-2 py-1.5 text-xs text-white"
                  >
                    {TRANSITIONS.map((tr) => (
                      <option key={tr} value={tr}>{tr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-0.5">
                    <Sparkles className="w-3 h-3 text-amber-300" /> SFX
                  </label>
                  <select
                    value={active.sfxCue || 'none'}
                    onChange={(e) => onUpdateScene(selectedIndex, { sfxCue: e.target.value as SfxCue })}
                    className="w-full rounded-lg bg-slate-900 border border-white/10 px-2 py-1.5 text-xs text-white"
                  >
                    {SFX_CUES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
