import fs from 'node:fs';
import path from 'node:path';
import { getAntiRepeatContext, recordEpisode } from './historyStore.js';
import { enhanceProjectWithFreeAI } from './aiScriptService.js';
import { renderProjectHeadless } from './headlessRenderer.js';
import { renderPixarCinemaMaster } from './pixarVideoComposer.js';
import { loadYouTubeConfig, uploadVideoToYouTube } from './youtubeService.js';

const AUTOPILOT_PATH = path.resolve(process.cwd(), '.toonforge-autopilot.json');

const DEFAULT_CONFIG = {
  enabled: false,
  scheduleTime: '20:00', // 20:00 WIB = 08:00 AM US Eastern Prime Time
  autoUploadYouTube: true,
  privacyStatus: 'public',
  resolution: '720p',
  durationMode: 'full', // 'full' (5:00) or 'sample' (20s test)
  renderEngine: 'pixar-ai-video', // 'pixar-ai-video' | 'pixar-ai-image' | 'canvas-2d'
  hfToken: '', // Optional 100% free HuggingFace token for expanded daily ZeroGPU quota
  preferredNiche: 'any',
  aiProvider: 'offline', // 'offline' | 'gemini-free' | 'ollama'
  geminiApiKey: '',
  geminiModel: 'gemini-3.1-flash-lite',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  topicQueue: [],
  brand: {
    channelName: 'WonderCraft Toons',
    tagline: 'Original 5-Min Cartoons',
    logoDataUrl: null,
    logoBadgeIcon: 'fox',
    logoAccentColor: '#FF6B6B',
    logoSize: 1.0,
    logoOpacity: 0.94,
    showSubtitles: true,
    outroHeadline: "Don't Forget to LIKE & SUBSCRIBE!",
    outroSubline: 'Join us for a brand-new 5-minute cartoon adventure every day!'
  },
  lastRunDate: null,
  lastRunStatus: null
};

let runtimeState = {
  running: false,
  stage: 'idle',
  percent: 0,
  message: 'Autopilot standing by',
  lastError: null,
  lastResult: null
};

let schedulerInterval = null;

export function loadAutopilotConfig() {
  if (!fs.existsSync(AUTOPILOT_PATH)) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTOPILOT_PATH, 'utf-8'));
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      brand: { ...DEFAULT_CONFIG.brand, ...(parsed.brand || {}) },
      topicQueue: Array.isArray(parsed.topicQueue) ? parsed.topicQueue : []
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveAutopilotConfig(patch) {
  const current = loadAutopilotConfig();
  const allowed = [
    'enabled', 'scheduleTime', 'autoUploadYouTube', 'privacyStatus', 'resolution',
    'durationMode', 'renderEngine', 'preferredNiche', 'aiProvider', 'geminiModel',
    'ollamaUrl', 'ollamaModel'
  ];
  const safePatch = Object.fromEntries(
    allowed.filter((key) => Object.prototype.hasOwnProperty.call(patch, key)).map((key) => [key, patch[key]])
  );
  // Empty password fields mean "keep the saved secret", never erase it accidentally.
  if (typeof patch.hfToken === 'string' && patch.hfToken.trim()) safePatch.hfToken = patch.hfToken.trim();
  if (typeof patch.geminiApiKey === 'string' && patch.geminiApiKey.trim()) safePatch.geminiApiKey = patch.geminiApiKey.trim();
  const next = {
    ...current,
    ...safePatch,
    brand: patch.brand && typeof patch.brand === 'object'
      ? { ...current.brand, ...patch.brand }
      : current.brand,
    topicQueue: Array.isArray(patch.topicQueue)
      ? patch.topicQueue.map((item) => String(item).trim()).filter(Boolean).slice(0, 200)
      : current.topicQueue
  };
  fs.writeFileSync(AUTOPILOT_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function getAutopilotState() {
  const cfg = loadAutopilotConfig();
  // Never return credentials to the browser. The UI receives presence flags only.
  const { geminiApiKey, hfToken, ...publicConfig } = cfg;
  const safeCfg = {
    ...publicConfig,
    geminiApiKey: '',
    hfToken: '',
    hasGeminiKey: Boolean(geminiApiKey && geminiApiKey.trim()),
    hasHfToken: Boolean(hfToken && hfToken.trim())
  };
  return { config: safeCfg, runtime: runtimeState };
}

async function loadSharedEngine() {
  const enginePath = path.resolve(process.cwd(), 'server', 'dist-engine.mjs');
  const url = `file:///${enginePath.replace(/\\/g, '/')}?v=${fs.statSync(enginePath).mtimeMs}`;
  return import(url);
}

export async function runAutopilotCycle({ trigger = 'manual', overrideDurationMode } = {}) {
  if (runtimeState.running) {
    throw new Error('Autopilot is already rendering an episode right now.');
  }

  const cfg = loadAutopilotConfig();
  runtimeState = {
    running: true,
    stage: 'generating',
    percent: 3,
    message: 'Selecting unused viral international topic & rotating style/cast...',
    lastError: null,
    lastResult: null
  };

  try {
    const engine = await loadSharedEngine();
    const antiRepeat = getAntiRepeatContext();

    // Pop next queued custom topic if available, otherwise pick unused from 60+ global bank
    let customTopicTitle = '';
    const remainingQueue = [...(cfg.topicQueue || [])];
    if (remainingQueue.length > 0) {
      customTopicTitle = String(remainingQueue.shift() || '').trim();
    }

    const baseProject = engine.generateUniqueDailyProject({
      usedTopicIds: antiRepeat.usedTopicIds,
      lastArtStyle: antiRepeat.lastArtStyle,
      lastPlotArchetype: antiRepeat.lastPlotArchetype,
      lastLeadCharacter: antiRepeat.lastLeadCharacter,
      lastMusicMood: antiRepeat.lastMusicMood,
      customTopicTitle,
      preferredNiche: cfg.preferredNiche || 'any',
      brand: cfg.brand,
      episodeNumber: antiRepeat.episodeCount + 1
    });

    baseProject.seo.privacyStatus = cfg.privacyStatus || 'private';

    // Optional 100% Free AI Script Writer enhancement
    runtimeState = {
      ...runtimeState,
      stage: 'ai-script',
      percent: 8,
      message:
        cfg.aiProvider === 'offline'
          ? `Prepared unique ${baseProject.plotArchetype} storyboard: "${baseProject.title}"`
          : `Writing fresh 5-minute English cartoon script via ${cfg.aiProvider}...`
    };

    const { project, scriptSource } = await enhanceProjectWithFreeAI({
      project: baseProject,
      aiProvider: cfg.aiProvider,
      geminiApiKey: cfg.geminiApiKey,
      geminiModel: cfg.geminiModel,
      ollamaUrl: cfg.ollamaUrl,
      ollamaModel: cfg.ollamaModel,
      generateYouTubeSEO: engine.generateYouTubeSEO
    });

    project.seo.privacyStatus = cfg.privacyStatus || 'private';

    const durMode = overrideDurationMode || cfg.durationMode || 'full';
    const durationSeconds = durMode === 'sample' ? 20 : 300;
    const width = cfg.resolution === '1080p' ? 1920 : 1280;
    const height = cfg.resolution === '1080p' ? 1080 : 720;

    // Render using selected engine (Default: Real 3D Pixar AI Video via FLUX + Wan 2.2 / AI Horde!)
    const usePixarAi = cfg.renderEngine !== 'canvas-2d';
    const rendered = usePixarAi
      ? await renderPixarCinemaMaster({
          project,
          width,
          height,
          fps: 24,
          durationSeconds,
          enableAiVideo: cfg.renderEngine !== 'pixar-ai-image',
          hfToken: cfg.hfToken || '',
          geminiApiKey: cfg.geminiApiKey || '',
          onProgress: (p) => {
            runtimeState = {
              ...runtimeState,
              stage: p.stage,
              percent: Math.min(92, Math.max(10, Math.round(p.percent * 0.9))),
              message: p.message
            };
          }
        })
      : await renderProjectHeadless({
          project,
          width,
          height,
          fps: 24,
          durationSeconds,
          onProgress: (p) => {
            runtimeState = {
              ...runtimeState,
              stage: p.stage,
              percent: Math.min(92, Math.max(10, Math.round(p.percent * 0.9))),
              message: p.message
            };
          }
        });

    // Optional Automatic Direct Upload to YouTube
    let ytUpload = null;
    let ytNotice = null;
    const ytCfg = loadYouTubeConfig();
    if (cfg.autoUploadYouTube && ytCfg.tokens) {
      runtimeState = {
        ...runtimeState,
        stage: 'uploading',
        percent: 94,
        message: `Uploading "${project.seo.title}" directly to YouTube...`
      };
      try {
        ytUpload = await uploadVideoToYouTube({
          videoPath: rendered.videoPath,
          thumbnailPath: rendered.thumbnailPath,
          srtPath: rendered.srtPath,
          metadata: project.seo
        });
      } catch (err) {
        ytNotice = `Video rendered & saved locally, but YouTube upload failed: ${err.message}`;
      }
    } else if (cfg.autoUploadYouTube && !ytCfg.tokens) {
      ytNotice = 'Video rendered & saved locally (Connect YouTube OAuth in Tab 5 to enable auto-upload).';
    }

    // Consume topic from queue only after successful render
    const todayKey = new Date().toISOString().slice(0, 10);
    saveAutopilotConfig({
      topicQueue: remainingQueue,
      lastRunDate: todayKey,
      lastRunStatus: ytUpload ? `Uploaded to YouTube (${ytUpload.videoId})` : `Rendered (${rendered.sizeMb} MB)`
    });

    const leadChar = project.scenes[1]?.leadCharacter || project.scenes[0]?.leadCharacter;
    const sideChar = project.scenes[1]?.sideCharacter || project.scenes[0]?.sideCharacter;

    const historyItem = recordEpisode({
      topicId: project.topicId,
      title: project.title,
      niche: project.niche,
      artStyle: project.artStyle,
      plotArchetype: project.plotArchetype,
      leadCharacter: leadChar,
      sideCharacter: sideChar,
      musicMood: project.musicMood,
      musicSeed: project.musicSeed,
      scriptSource,
      renderId: rendered.renderId,
      videoUrl: rendered.videoUrl,
      thumbnailUrl: rendered.thumbnailUrl,
      youtubeVideoId: ytUpload?.videoId || null,
      youtubeUrl: ytUpload?.youtubeUrl || null,
      trigger
    });

    runtimeState = {
      running: false,
      stage: 'complete',
      percent: 100,
      message: ytUpload
        ? `Done! Rendered & uploaded "${project.title}" to YouTube!`
        : `Done! Rendered unique episode "${project.title}" (${rendered.sizeMb} MB)`,
      lastError: ytNotice,
      lastResult: {
        historyItem,
        rendered,
        ytUpload,
        scriptSource
      }
    };

    return runtimeState.lastResult;
  } catch (err) {
    runtimeState = {
      running: false,
      stage: 'error',
      percent: 0,
      message: 'Autopilot run failed',
      lastError: err.message,
      lastResult: null
    };
    throw err;
  }
}

export function startDailyAutopilotScheduler() {
  if (schedulerInterval) return;

  schedulerInterval = setInterval(async () => {
    try {
      const cfg = loadAutopilotConfig();
      if (!cfg.enabled || runtimeState.running) return;

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const todayKey = now.toISOString().slice(0, 10);

      if (currentHHMM === cfg.scheduleTime && cfg.lastRunDate !== todayKey) {
        console.log(`[ToonForge Autopilot] Triggering scheduled daily episode at ${currentHHMM}...`);
        await runAutopilotCycle({ trigger: 'daily-schedule' });
      }
    } catch (err) {
      console.error('[ToonForge Autopilot] Scheduled run error:', err.message);
    }
  }, 30000);
}
