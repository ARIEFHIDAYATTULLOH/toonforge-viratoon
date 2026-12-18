import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Film,
  Palette,
  Stamp,
  Youtube,
  Clapperboard,
  Wand2,
  Music2,
  Mic2,
  Globe2,
  CheckCircle2,
  Bot,
  Shuffle
} from 'lucide-react';
import {
  ArtStyleId,
  BrandConfig,
  CharacterId,
  MusicMood,
  Scene,
  StoryNiche,
  VideoProject,
  YouTubeMetadata
} from './types';
import { ART_STYLE_LIST } from './engine/styles';
import { CHARACTER_LIST } from './engine/characters';
import {
  STORY_TEMPLATES,
  buildProjectFromTemplate,
  calibrateToExactDuration
} from './engine/storyGenerator';
import { generateYouTubeSEO, formatTimestamp } from './engine/seoGenerator';
import { getTotalDuration } from './engine/renderer';
import { StudioPreview } from './components/StudioPreview';
import { SceneEditor } from './components/SceneEditor';
import { BrandSettingsPanel } from './components/BrandSettingsPanel';
import { YouTubePublishSuite } from './components/YouTubePublishSuite';
import { AutopilotPanel } from './components/AutopilotPanel';
import { generateUniqueDailyProject } from './engine/uniqueStoryEngine';

type StudioTab = 'story' | 'timeline' | 'brand' | 'seo' | 'render' | 'autopilot';

const MUSIC_MOODS: Array<{ id: MusicMood; label: string; vibe: string }> = [
  { id: 'cosmic-wonder', label: 'Cosmic Wonder Synth', vibe: 'Sci-Fi & Curiosity' },
  { id: 'whimsical-marimba', label: 'Whimsical Marimba', vibe: 'Playful & Bright' },
  { id: 'retro-swing', label: 'Retro Swing Jazz', vibe: 'Mystery & Detective' },
  { id: 'lofi-cartoon', label: 'Lo-Fi Cozy Beat', vibe: 'Chill Storytelling' },
  { id: 'cozy-adventure', label: 'Cozy Adventure Pluck', vibe: 'Warm & Uplifting' }
];

const VOICE_PRESETS: Array<{ id: VideoProject['voicePreset']; label: string; desc: string }> = [
  { id: 'duet-dynamic', label: 'Funny Kids & Cartoon Duet (Best!)', desc: 'Cute kid voices + goofy cartoon pitch per character' },
  { id: 'us-storyteller', label: 'Playful US Kid Voices', desc: 'Energetic US kids & giggly cat voices' },
  { id: 'uk-cinematic', label: 'Cute British Kid & Goofy Bear', desc: 'Maisie UK kid voice + silly big bear' },
  { id: 'warm-narrator', label: 'Cheerful Kid Storyteller', desc: 'Ana US adorable kid narrator voice' }
];

export default function App() {
  const [project, setProject] = useState<VideoProject>(() =>
    buildProjectFromTemplate(STORY_TEMPLATES[0], 'WonderCraft Toons')
  );
  const [activeTab, setActiveTab] = useState<StudioTab>('story');
  const [currentTime, setCurrentTime] = useState(1.2);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

  // Custom Story Generator Form
  const [customTopic, setCustomTopic] = useState('');
  const [customNiche, setCustomNiche] = useState<StoryNiche>('science-fable');
  const [customLead, setCustomLead] = useState<CharacterId>('kiki-bunny');
  const [customSide, setCustomSide] = useState<CharacterId>('ollie-octopus');
  const [generatingUnique, setGeneratingUnique] = useState(false);
  const [lastScriptSource, setLastScriptSource] = useState<string | null>(null);

  // Preload uploaded custom logo image for Canvas
  useEffect(() => {
    if (!project.brand.logoDataUrl) {
      setLogoImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setLogoImg(img);
    img.src = project.brand.logoDataUrl;
  }, [project.brand.logoDataUrl]);

  const totalDuration = getTotalDuration(project.scenes);

  const updateProject = (patch: Partial<VideoProject>) => {
    setProject((prev) => {
      const next = { ...prev, ...patch };
      if (patch.title || patch.subtitle || patch.artStyle || patch.niche) {
        next.seo = generateYouTubeSEO(next);
      }
      return next;
    });
  };

  const updateBrand = (patch: Partial<BrandConfig>) => {
    setProject((prev) => {
      const next = { ...prev, brand: { ...prev.brand, ...patch } };
      if (patch.channelName) {
        next.seo = generateYouTubeSEO(next);
      }
      return next;
    });
  };

  const updateSeo = (patch: Partial<YouTubeMetadata>) => {
    setProject((prev) => ({ ...prev, seo: { ...prev.seo, ...patch } }));
  };

  const updateScene = (idx: number, patch: Partial<Scene>) => {
    setProject((prev) => {
      const scenes = prev.scenes.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      const next = { ...prev, scenes };
      if (patch.chapterTitle || patch.duration) {
        next.seo = generateYouTubeSEO(next);
      }
      return next;
    });
  };

  const addScene = () => {
    setProject((prev) => {
      const outroIdx = prev.scenes.findIndex((s) => s.type === 'outro');
      const insertAt = outroIdx === -1 ? prev.scenes.length : outroIdx;
      const newScene: Scene = {
        id: `scene-${Date.now()}`,
        type: 'story',
        chapterTitle: `New Twist ${insertAt}`,
        duration: 22,
        background: 'enchanted-forest',
        camera: 'zoom-in',
        transition: 'slide-pop',
        leadCharacter: prev.scenes[1]?.leadCharacter || 'milo-fox',
        sideCharacter: prev.scenes[1]?.sideCharacter || 'pip-robot',
        speakingCharacter: 'lead',
        leadEmotion: 'excited',
        sideEmotion: 'curious',
        leadPose: 'point',
        sidePose: 'idle',
        narration:
          'Suddenly, a brand new clue appeared right before their eyes, changing everything they thought they knew!',
        calloutBadge: 'NEW DISCOVERY!',
        prop: 'lantern',
        sfxCue: 'sparkle'
      };
      const nextScenes = [
        ...prev.scenes.slice(0, insertAt),
        newScene,
        ...prev.scenes.slice(insertAt)
      ];
      const next = { ...prev, scenes: calibrateToExactDuration(nextScenes, 300) };
      next.seo = generateYouTubeSEO(next);
      setSelectedSceneIdx(insertAt);
      return next;
    });
  };

  const deleteScene = (idx: number) => {
    setProject((prev) => {
      const nextScenes = prev.scenes.filter((_, i) => i !== idx);
      const next = { ...prev, scenes: calibrateToExactDuration(nextScenes, 300) };
      next.seo = generateYouTubeSEO(next);
      setSelectedSceneIdx(Math.max(0, idx - 1));
      return next;
    });
  };

  const handleAutoBalance = () => {
    setProject((prev) => {
      const next = { ...prev, scenes: calibrateToExactDuration(prev.scenes, 300) };
      next.seo = generateYouTubeSEO(next);
      return next;
    });
  };

  const handleGenerateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const generated = generateUniqueDailyProject({
      customTopicTitle: customTopic || undefined,
      preferredNiche: customNiche,
      lastArtStyle: project.artStyle,
      lastPlotArchetype: project.plotArchetype,
      lastLeadCharacter: project.scenes[1]?.leadCharacter,
      lastMusicMood: project.musicMood,
      brand: project.brand
    });
    setProject(generated);
    setLastScriptSource(`6-Plot Anti-Repeat Engine (${generated.plotArchetype})`);
    setCurrentTime(1.2);
    setSelectedSceneIdx(0);
  };

  const handleGenerateUniqueFromServer = async () => {
    setGeneratingUnique(true);
    try {
      const res = await fetch('/api/ai/generate-unique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customTopicTitle: customTopic.trim() || undefined,
          preferredNiche: 'any',
          brand: project.brand
        })
      });
      if (res.ok) {
        const data = await res.json();
        setProject(data.project);
        setLastScriptSource(data.scriptSource || 'Unique Anti-Repeat Engine');
        setCurrentTime(1.2);
        setSelectedSceneIdx(0);
        return;
      }
    } catch {
      // Fallback to client-side unique generator if backend offline
    } finally {
      setGeneratingUnique(false);
    }
    const localUnique = generateUniqueDailyProject({
      lastArtStyle: project.artStyle,
      lastPlotArchetype: project.plotArchetype,
      lastLeadCharacter: project.scenes[1]?.leadCharacter,
      lastMusicMood: project.musicMood,
      brand: project.brand
    });
    setProject(localUnique);
    setLastScriptSource('Offline 6-Plot Anti-Repeat Engine');
    setCurrentTime(1.2);
    setSelectedSceneIdx(0);
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'story', label: '1. Story & Art Style', icon: <Palette className="w-4 h-4" /> },
    { id: 'timeline', label: '2. Timeline & Director', icon: <Film className="w-4 h-4" /> },
    { id: 'brand', label: '3. Logo, Intro & Outro', icon: <Stamp className="w-4 h-4" /> },
    { id: 'seo', label: '4. YouTube SEO & Thumbnail', icon: <Youtube className="w-4 h-4" /> },
    { id: 'render', label: '5. Render MP4 & Upload', icon: <Clapperboard className="w-4 h-4" /> },
    { id: 'autopilot', label: '6. Daily Autopilot & AI', icon: <Bot className="w-4 h-4" /> }
  ];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.16),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(6,182,212,0.10),_transparent_50%)] pb-14">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080A12]/85 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-400 flex items-center justify-center shadow-lg shadow-violet-600/30">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">ToonForge Studio</h1>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  100% FREE
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Globe2 className="w-3 h-3 text-cyan-400" />
                Non-Generic 5-Min Cartoon Creator & International YouTube Publisher
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Intro Title • Top-Left Logo • Like & Subscribe Outro
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-violet-500/15 border border-violet-500/35 font-mono font-bold text-violet-200">
              Duration: {formatTimestamp(totalDuration)}
            </div>
          </div>
        </div>

        {/* Step Navigation Bar */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-2.5 flex gap-2 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white border-violet-400/50 shadow-lg shadow-violet-600/25'
                    : 'bg-slate-900/70 text-slate-300 border-white/8 hover:border-white/20 hover:text-white'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 space-y-6">
        {/* Live Cinema Preview always accessible on Story, Timeline, and Brand tabs */}
        {(activeTab === 'story' || activeTab === 'timeline' || activeTab === 'brand') && (
          <StudioPreview
            project={project}
            currentTime={currentTime}
            onTimeChange={setCurrentTime}
            logoImage={logoImg}
            onSelectSceneIndex={setSelectedSceneIdx}
          />
        )}

        {/* TAB 1: STORY GENERATOR & NON-GENERIC ART STYLES */}
        {activeTab === 'story' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 cols: Non-Generic Art Direction + Templates */}
            <div className="lg:col-span-7 space-y-5">
              {/* 5 Bespoke Art Styles */}
              <div className="studio-glass rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Palette className="w-5 h-5 text-violet-400" />
                    Choose Non-Generic Cartoon Art Direction
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Hand-crafted lighting, textures, lineweights, and palettes so your channel looks like an original studio—not generic templates.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {ART_STYLE_LIST.map((st) => {
                    const selected = project.artStyle === st.id;
                    return (
                      <button
                        key={st.id}
                        onClick={() => updateProject({ artStyle: st.id as ArtStyleId })}
                        className={`text-left rounded-xl p-3.5 border transition cursor-pointer ${
                          selected
                            ? 'bg-violet-600/20 border-violet-400 shadow-lg shadow-violet-600/20'
                            : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-2">
                          {[st.palette.skyTop, st.palette.skyBottom, st.palette.accent1, st.palette.accent2, st.palette.accent3].map(
                            (col, idx) => (
                              <span
                                key={idx}
                                className="w-4 h-4 rounded-full border border-white/20"
                                style={{ backgroundColor: col }}
                              />
                            )
                          )}
                        </div>
                        <p className="text-xs font-extrabold text-white">{st.name}</p>
                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{st.tagline}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Curated 5-Minute International Story Blueprints */}
              <div className="studio-glass rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Ready-to-Render 5:00 International Episode Blueprints
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Complete English storytelling arcs crafted for high global watch-time (US, UK, Canada, Australia & worldwide).
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STORY_TEMPLATES.map((tpl) => {
                    const isCurrent = project.title === tpl.title;
                    return (
                      <button
                        key={tpl.id}
                        onClick={() => {
                          const built = buildProjectFromTemplate(tpl, project.brand.channelName);
                          built.brand = { ...built.brand, ...project.brand };
                          built.seo = generateYouTubeSEO(built);
                          setProject(built);
                          setCurrentTime(1.2);
                          setSelectedSceneIdx(0);
                        }}
                        className={`text-left rounded-xl p-3.5 border transition cursor-pointer flex flex-col justify-between ${
                          isCurrent
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-slate-900/75 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 text-cyan-200">
                            {tpl.label}
                          </span>
                          <p className="text-xs font-bold text-white mt-2 leading-snug">{tpl.title}</p>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{tpl.subtitle}</p>
                        </div>
                        <p className="text-[11px] font-semibold text-amber-300 mt-3">
                          Load 5:00 Episode →
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Custom 5-Minute Story Builder + Music & Voice Settings */}
            <div className="lg:col-span-5 space-y-5">
              <form onSubmit={handleGenerateCustom} className="studio-glass rounded-2xl p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Wand2 className="w-5 h-5 text-cyan-400" />
                    Generate Original 5-Min Cartoon From Any Topic
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Type any English story idea — builds a complete 12-scene 5:00 script with intro, twist, chapters & outro for free!
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Your Episode Topic / Story Idea (English)
                  </label>
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. Why Octopuses Have Three Hearts & Blue Blood"
                    className="w-full rounded-xl bg-slate-900/90 border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Niche</label>
                    <select
                      value={customNiche}
                      onChange={(e) => setCustomNiche(e.target.value as StoryNiche)}
                      className="w-full rounded-xl bg-slate-900 border border-white/10 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="science-fable">Silly Inventions</option>
                      <option value="cozy-mystery">Goofy Mystery</option>
                      <option value="hidden-history">Funny Animals</option>
                      <option value="life-philosophy">Kindness Comedy</option>
                      <option value="bedtime-adventure">Kids Adventure</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Lead Hero</label>
                    <select
                      value={customLead}
                      onChange={(e) => setCustomLead(e.target.value as CharacterId)}
                      className="w-full rounded-xl bg-slate-900 border border-white/10 px-2.5 py-2 text-xs text-white"
                    >
                      {CHARACTER_LIST.map((c) => (
                        <option key={c.id} value={c.id}>{c.name.split(' ')[0]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Co-Star</label>
                    <select
                      value={customSide}
                      onChange={(e) => setCustomSide(e.target.value as CharacterId)}
                      className="w-full rounded-xl bg-slate-900 border border-white/10 px-2.5 py-2 text-xs text-white"
                    >
                      {CHARACTER_LIST.map((c) => (
                        <option key={c.id} value={c.id}>{c.name.split(' ')[0]}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={generatingUnique}
                    onClick={handleGenerateUniqueFromServer}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Shuffle className="w-4 h-4" />
                    {generatingUnique ? 'Generating Fresh Episode...' : 'Generate 100% Unique Episode'}
                  </button>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:brightness-110 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 transition cursor-pointer"
                  >
                    ✨ Build From Custom Topic
                  </button>
                </div>
                {lastScriptSource && (
                  <p className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-1.5">
                    Freshly generated via <strong>{lastScriptSource}</strong> • Seed #{project.musicSeed || 1}
                  </p>
                )}
              </form>

              {/* Free Royalty-Free Music & Neural Voice Preset */}
              <div className="studio-glass rounded-2xl p-5 space-y-4">
                <div>
                  <label className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                    <Music2 className="w-4 h-4 text-emerald-400" />
                    Copyright-Free Synthesized Soundtrack (100% Free)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MUSIC_MOODS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => updateProject({ musicMood: m.id })}
                        className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                          project.musicMood === m.id
                            ? 'bg-emerald-500/20 border-emerald-400 text-white'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <p className="font-bold">{m.label}</p>
                        <p className="text-[10px] text-slate-400">{m.vibe}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
                    <Mic2 className="w-4 h-4 text-violet-400" />
                    International English Neural Voiceover (Free Edge TTS)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {VOICE_PRESETS.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => updateProject({ voicePreset: v.id })}
                        className={`text-left px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                          project.voicePreset === v.id
                            ? 'bg-violet-500/20 border-violet-400 text-white'
                            : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <p className="font-bold">{v.label}</p>
                        <p className="text-[10px] text-slate-400">{v.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TIMELINE & DIRECTOR */}
        {activeTab === 'timeline' && (
          <SceneEditor
            project={project}
            selectedIndex={selectedSceneIdx}
            onSelectIndex={setSelectedSceneIdx}
            onUpdateScene={updateScene}
            onAddScene={addScene}
            onDeleteScene={deleteScene}
            onAutoBalance5Min={handleAutoBalance}
            onJumpToTime={setCurrentTime}
          />
        )}

        {/* TAB 3: LOGO, INTRO & OUTRO BRANDING */}
        {activeTab === 'brand' && (
          <BrandSettingsPanel
            project={project}
            onUpdateProject={updateProject}
            onUpdateBrand={updateBrand}
          />
        )}

        {/* TAB 4: YOUTUBE SEO & HIGH-CTR THUMBNAIL STUDIO */}
        {activeTab === 'seo' && (
          <YouTubePublishSuite
            project={project}
            logoImage={logoImg}
            onUpdateSeo={updateSeo}
            mode="seo"
          />
        )}

        {/* TAB 5: RENDER 5-MIN MP4 & DIRECT YOUTUBE UPLOAD */}
        {activeTab === 'render' && (
          <YouTubePublishSuite
            project={project}
            logoImage={logoImg}
            onUpdateSeo={updateSeo}
            mode="render"
          />
        )}

        {/* TAB 6: DAILY AUTOPILOT, FREE AI SCRIPT WRITER & ANTI-REPEAT HISTORY */}
        {activeTab === 'autopilot' && (
          <AutopilotPanel
            brand={project.brand}
            onGoToYouTubeTab={() => setActiveTab('render')}
          />
        )}
      </main>
    </div>
  );
}
